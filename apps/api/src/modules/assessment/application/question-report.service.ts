import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  type AcceptQuestionReportRequest,
  EXAM_PART_OF_TYPE,
  type MyQuestionReport,
  type QuestionStatus,
  type QuestionReportDecision,
  type QuestionReportQueue,
  type QuestionReportQueueQuery,
  type QuestionReportRequest,
  type RejectQuestionReportRequest,
  type ReportedQuestion,
  USABLE_QUESTION_STATES,
} from '@srm/shared';
import type { AuthUser } from '../../../common/auth/index.js';
import { Clock } from '../../../common/clock/index.js';
import {
  AppealWindowClosedError,
  EntityNotFoundError,
  errorMessage,
  QuestionAlreadyReportedError,
  QuestionNotCountedError,
  QuestionReportAlreadyResolvedError,
  RowVersionConflictError,
} from '../../../common/errors/index.js';
import { ADVISORY_LOCK_KEYS, lockEntityInTx } from '../../../common/scheduling/advisory-lock.js';
import { StateTransitionService } from '../../../common/state/index.js';
import { uniqueViolation } from '../../../db/errors.js';
import { questionReportLifecycle } from '../../../db/lifecycles.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database, DbTx } from '../../../db/types.js';
import { type Actor, AuditService, userActor } from '../../audit/index.js';
import { CampaignService } from '../../campaign/index.js';
import { JdService } from '../../company/index.js';
import { UserDirectory } from '../../iam/index.js';
import { DEDUPE_KEYS, NotificationService, type PendingNotifications } from '../../notification/index.js';
import { studentIdOf } from '../../student/index.js';
import { appealDeadlineOf, isAppealOpen } from '../domain/appeal-window.js';
import { ASSESSMENT_AUDIT_ACTIONS, QUESTION_BANK_ENTITY, QUESTION_REPORT_ENTITY } from '../domain/audit-actions.js';
import { questionNoOf } from '../domain/manual-grade.js';
import { AppealsRepository, type QuestionReportRecord, type ReportedQuestionRow } from '../infrastructure/appeals.repository.js';
import { ExamSessionsRepository } from '../infrastructure/exam-sessions.repository.js';
import { QuestionBanksRepository } from '../infrastructure/question-banks.repository.js';
import { QuestionBankService } from './question-bank.service.js';
import { RegradeService } from './regrade.service.js';

const isUsable = (status: QuestionStatus) => (USABLE_QUESTION_STATES as readonly QuestionStatus[]).includes(status);

/** A report as its student sees it: nothing of the question's answer (AGENTS › Invariant 8). */
export function myReportOf(report: QuestionReportRecord): MyQuestionReport {
  return {
    reportId: report.id,
    questionId: report.questionId,
    status: report.status,
    reason: report.reason,
    createdAt: report.createdAt.toISOString(),
    resolutionNote: report.resolutionNote,
    resolvedAt: report.resolvedAt?.toISOString() ?? null,
  };
}

/**
 * Reports of a wrong question (FR-24, US-4.6 AC-4, AC-5, CONTEXT D69). A student reports a question
 * of their own paper once, while taking the test or within the appeal window. CENTER rejects a
 * report with a note, or accepts it: in one transaction the question is retired through
 * `retireQuestion()` (the bank's version rising by one, audited) and every open report of it is
 * closed; then every published paper with it is graded again without it (`RegradeService`, whose
 * sweep catches up whatever fails here). Reports reach CENTER without their student (BR-03).
 */
@Injectable()
export class QuestionReportService {
  private readonly logger = new Logger(QuestionReportService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly clock: Clock,
    private readonly appeals: AppealsRepository,
    private readonly sessions: ExamSessionsRepository,
    private readonly banks: QuestionBanksRepository,
    private readonly questionBanks: QuestionBankService,
    private readonly campaigns: CampaignService,
    private readonly jds: JdService,
    private readonly directory: UserDirectory,
    private readonly notifications: NotificationService,
    private readonly audit: AuditService,
    private readonly transitions: StateTransitionService,
    private readonly regrade: RegradeService,
  ) {}

  /**
   * AC-4: `POST /api/questions/{id}/reports`. 404 unless the question is on the paper (parts A, B)
   * of the student's own session; 409 QUESTION_NOT_COUNTED for a retired question; 409
   * APPEAL_WINDOW_CLOSED once the results' appeal window has passed; 409 QUESTION_ALREADY_REPORTED
   * the second time (by the unique key). Checked and inserted under the session's row lock, as
   * `AppealService.request` (AC-7).
   */
  async report(user: AuthUser, questionId: number, body: QuestionReportRequest): Promise<MyQuestionReport> {
    const studentId = studentIdOf(user);
    const found = await this.banks.findQuestion(questionId);
    const own = found ? await this.sessions.findByStudentAndBank(studentId, found.bankId) : undefined;
    if (!found || !own?.questionIds.includes(questionId)) throw new EntityNotFoundError('question', questionId);
    try {
      const created = await this.db.transaction(async (tx) => {
        const session = await this.sessions.lock(tx, own.id);
        if (!session) throw new EntityNotFoundError('question', questionId);
        const question = await this.banks.findQuestion(questionId, tx);
        if (question?.status === 'RETIRED') throw new QuestionNotCountedError(questionId);
        if (session.resultsPublishedAt !== null) {
          const bank = await this.banks.findById(found.bankId, tx);
          const campaign = await this.campaigns.getSettings(bank!.campaignId);
          const deadline = appealDeadlineOf(session.resultsPublishedAt, campaign.config.appeal_window_hours);
          if (!isAppealOpen(deadline, this.clock.now())) throw new AppealWindowClosedError(session.id, 'PASSED', deadline);
        }
        const row = await this.appeals.insertReport(tx, { questionId, sessionId: session.id, studentId, reason: body.reason });
        await this.audit.record(tx, {
          actor: userActor(user),
          action: ASSESSMENT_AUDIT_ACTIONS.QUESTION_REPORTED,
          entity: QUESTION_REPORT_ENTITY,
          entityId: row.id,
          after: { questionId, sessionId: session.id, reason: body.reason },
        });
        return row;
      });
      return myReportOf(created);
    } catch (error) {
      if (uniqueViolation(error) === 'question_reports_student_question_key') throw new QuestionAlreadyReportedError(questionId);
      throw error;
    }
  }

  /** AC-5, AC-9: the campaign's reported questions with their answer and reports; 404 for no such campaign. */
  async queue(campaignId: number, query: QuestionReportQueueQuery): Promise<QuestionReportQueue> {
    await this.campaigns.getSettings(campaignId);
    const { questions, reports } = await this.appeals.listReportQueue(campaignId, query.status);
    const cards = await this.jds.listCardsByIds([...new Set(questions.map((question) => question.jdId))]);
    const cardOf = new Map(cards.map((card) => [card.jdId, card]));
    const items = questions.map((question) => reportedQuestionOf(question, reports, cardOf.get(question.jdId)));
    const firstReportAt = (item: ReportedQuestion) => item.reports[0]!.createdAt;
    items.sort((a, b) => b.openCount - a.openCount || firstReportAt(a).localeCompare(firstReportAt(b)) || a.id - b.id);
    return { items };
  }

  /**
   * AC-5: the report REJECTED with CENTER's note, under its row lock; 404 for no such report; 409
   * QUESTION_REPORT_ALREADY_RESOLVED once decided, checked first; 409 ROW_VERSION_CONFLICT on a
   * stale row version. Its student hears of it in the app.
   */
  async reject(user: AuthUser, reportId: number, body: RejectQuestionReportRequest): Promise<QuestionReportDecision> {
    const actor = userActor(user);
    let pending: PendingNotifications[] = [];
    const decision = await this.db.transaction(async (tx) => {
      const report = await this.lockOpen(tx, reportId, body.rowVersion);
      await this.close(tx, report, 'REJECTED', actor, body.note, body.rowVersion);
      pending = await this.notifyResolved(tx, [report], false);
      const question = await this.banks.findQuestion(report.questionId, tx);
      const bank = await this.banks.findById(question!.bankId, tx);
      return {
        reportId,
        status: 'REJECTED' as const,
        questionId: report.questionId,
        questionStatus: question!.status,
        bankVersion: bank!.version,
        closedReports: 1,
        regradedSessions: 0,
      };
    });
    for (const notice of pending) await this.notifications.push(notice);
    return decision;
  }

  /**
   * AC-5, AC-6: under the QUESTION_BANK lock of the JD and the report's row lock: 409 when the
   * campaign is closed or cancelled, then as `reject`. The question is retired through
   * `retireQuestion()` unless it was already, and every open report of it is ACCEPTED, each student
   * notified in the app. After the commit, the papers with it are graded again; a failure there is
   * left to the regrade sweep (LESSONS §44).
   */
  async accept(user: AuthUser, reportId: number, body: AcceptQuestionReportRequest): Promise<QuestionReportDecision> {
    const found = await this.appeals.findReport(reportId);
    if (!found) throw new EntityNotFoundError(QUESTION_REPORT_ENTITY, reportId);
    const question = await this.banks.findQuestion(found.questionId);
    const owner = question ? await this.banks.findById(question.bankId) : undefined;
    if (!question || !owner) throw new EntityNotFoundError(QUESTION_BANK_ENTITY, found.questionId);
    const actor = userActor(user);
    const note = body.note || null;
    let pending: PendingNotifications[] = [];
    const decision = await this.db.transaction(async (tx) => {
      await this.campaigns.assertNotFinal(owner.campaignId, { tx });
      await lockEntityInTx(tx, ADVISORY_LOCK_KEYS.QUESTION_BANK, owner.jdId);
      const report = await this.lockOpen(tx, reportId, body.rowVersion);
      const current = await this.banks.findQuestion(report.questionId, tx);
      if (!current) throw new EntityNotFoundError(QUESTION_BANK_ENTITY, report.questionId);
      let bankVersion: number;
      if (isUsable(current.status)) {
        const retired = await this.questionBanks.retireQuestion({
          questionId: current.id,
          actor,
          reason: `question report ${reportId} accepted by CENTER`,
          expectedRowVersion: current.rowVersion,
          tx,
        });
        bankVersion = retired.bankVersion;
      } else {
        bankVersion = (await this.banks.findById(owner.id, tx))!.version;
      }
      const open = await this.appeals.lockOpenReportsOf(tx, report.questionId);
      for (const other of open) {
        const expected = other.id === report.id ? body.rowVersion : other.rowVersion;
        await this.close(tx, other, 'ACCEPTED', actor, note, expected);
      }
      pending = await this.notifyResolved(tx, open, true);
      const after = await this.banks.findQuestion(report.questionId, tx);
      return {
        reportId,
        status: 'ACCEPTED' as const,
        questionId: report.questionId,
        questionStatus: after!.status,
        bankVersion,
        closedReports: open.length,
      };
    });
    for (const notice of pending) await this.notifications.push(notice);
    let regradedSessions: number | null;
    try {
      regradedSessions = await this.regrade.regradeQuestion(decision.questionId);
    } catch (error) {
      this.logger.error(`question ${decision.questionId}: regrade after acceptance failed: ${errorMessage(error)}`);
      regradedSessions = null;
    }
    return { ...decision, regradedSessions };
  }

  /** The report locked; 404, then 409 once decided, then 409 on a stale row version. */
  private async lockOpen(tx: DbTx, reportId: number, rowVersion: number): Promise<QuestionReportRecord> {
    const report = await this.appeals.lockReport(tx, reportId);
    if (!report) throw new EntityNotFoundError(QUESTION_REPORT_ENTITY, reportId);
    if (report.status !== 'OPEN') throw new QuestionReportAlreadyResolvedError(reportId, report.status);
    if (report.rowVersion !== rowVersion) {
      throw new RowVersionConflictError(QUESTION_REPORT_ENTITY, reportId, rowVersion, report.rowVersion);
    }
    return report;
  }

  private async close(
    tx: DbTx,
    report: QuestionReportRecord,
    to: 'REJECTED' | 'ACCEPTED',
    actor: Actor,
    note: string | null,
    expectedRowVersion: number,
  ): Promise<void> {
    await this.transitions.transitionTo({
      lifecycle: questionReportLifecycle,
      id: report.id,
      to,
      actor,
      reason: to === 'REJECTED' ? 'question report rejected by CENTER' : 'question report accepted by CENTER',
      expectedRowVersion,
      set: {
        resolvedBy: actor.kind === 'USER' ? actor.userId : null,
        resolvedAt: this.clock.now(),
        resolutionNote: note,
      },
      tx,
    });
  }

  /** AC-5: `QUESTION_REPORT_RESOLVED` to each reporter, in the app only (CONTEXT D69). */
  private async notifyResolved(
    tx: DbTx,
    reports: readonly QuestionReportRecord[],
    accepted: boolean,
  ): Promise<PendingNotifications[]> {
    if (reports.length === 0) return [];
    const userIds = await this.directory.userIdsByStudent([...new Set(reports.map((report) => report.studentId))]);
    const all: PendingNotifications[] = [];
    for (const report of reports) {
      const recipients = userIds.get(report.studentId) ?? [];
      if (recipients.length === 0) continue;
      const session = await this.sessions.findById(report.sessionId, tx);
      const bank = session ? await this.banks.findById(session.bankId, tx) : undefined;
      if (!session || !bank) continue;
      const [card] = await this.jds.listCardsByIds([bank.jdId]);
      const notice = await this.notifications.notify(
        {
          type: 'QUESTION_REPORT_RESOLVED',
          payload: {
            campaignId: bank.campaignId,
            sessionId: session.id,
            jdTitle: card?.title ?? `JD #${bank.jdId}`,
            companyName: card?.companyName ?? '',
            questionNo: questionNoOf(session.questionIds, report.questionId),
            accepted,
          },
          userIds: recipients,
          channels: ['IN_APP'],
          dedupeKey: DEDUPE_KEYS.questionReportResolved(report.id),
        },
        { tx },
      );
      all.push(notice);
    }
    return all;
  }
}

/** One question of CENTER's queue, with its answer, as US-4.11 shows a question of the bank. */
function reportedQuestionOf(
  question: ReportedQuestionRow,
  reports: readonly QuestionReportRecord[],
  card: { title: string; companyName: string } | undefined,
): ReportedQuestion {
  const own = reports.filter((report) => report.questionId === question.id);
  return {
    id: question.id,
    status: question.status,
    part: EXAM_PART_OF_TYPE[question.type],
    type: question.type,
    skill: question.skill,
    difficulty: question.difficulty,
    stem: question.content.stem,
    options: question.content.options,
    correctOption: question.answerKey.correct_option,
    explanation: question.answerKey.explanation,
    sampleAnswer: question.answerKey.sample_answer,
    rubric: question.rubric,
    jdId: question.jdId,
    jdTitle: card?.title ?? `JD #${question.jdId}`,
    companyName: card?.companyName ?? '',
    openCount: own.filter((report) => report.status === 'OPEN').length,
    reports: own.map((report) => ({
      reportId: report.id,
      rowVersion: report.rowVersion,
      status: report.status,
      reason: report.reason,
      createdAt: report.createdAt.toISOString(),
      resolutionNote: report.resolutionNote,
      resolvedAt: report.resolvedAt?.toISOString() ?? null,
    })),
  };
}
