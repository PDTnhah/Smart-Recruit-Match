import { Inject, Injectable } from '@nestjs/common';
import type {
  AppealDetail,
  AppealQueue,
  AppealQueueQuery,
  AppealRequest,
  AppealResolutionRequest,
  AppealResolutionResult,
  ExamAppeal,
} from '@srm/shared';
import type { AuthUser } from '../../../common/auth/index.js';
import { Clock } from '../../../common/clock/index.js';
import {
  AppealAlreadyRequestedError,
  AppealAlreadyResolvedError,
  AppealNotEssayError,
  AppealWindowClosedError,
  EntityNotFoundError,
  QuestionNotCountedError,
  RowVersionConflictError,
} from '../../../common/errors/index.js';
import { StateTransitionService } from '../../../common/state/index.js';
import { uniqueViolation } from '../../../db/errors.js';
import { appealLifecycle } from '../../../db/lifecycles.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database, DbTx } from '../../../db/types.js';
import { AuditService, userActor } from '../../audit/index.js';
import { CampaignService } from '../../campaign/index.js';
import { JdService, type ShortlistJdCard } from '../../company/index.js';
import { UserDirectory } from '../../iam/index.js';
import { DEDUPE_KEYS, NotificationService, type PendingNotifications } from '../../notification/index.js';
import { studentIdOf } from '../../student/index.js';
import { appealDeadlineOf, isAppealOpen } from '../domain/appeal-window.js';
import { APPEAL_ENTITY, ASSESSMENT_AUDIT_ACTIONS, EXAM_ANSWER_ENTITY, EXAM_SESSION_ENTITY } from '../domain/audit-actions.js';
import { rubricPoints } from '../domain/essay-pass.js';
import { aiPassesOf, manualGradeOf, questionNoOf } from '../domain/manual-grade.js';
import { type AppealRecord, AppealsRepository } from '../infrastructure/appeals.repository.js';
import { type ExamSessionRecord, ExamSessionsRepository } from '../infrastructure/exam-sessions.repository.js';
import { ManualGradingRepository, type ManualGradingRow } from '../infrastructure/manual-grading.repository.js';
import { QuestionBanksRepository } from '../infrastructure/question-banks.repository.js';
import { REGRADE_REASONS, RegradeService } from './regrade.service.js';

/** An appeal as its student sees it: CENTER's criteria stay with staff (AGENTS › Invariant 8). */
export function examAppealOf(appeal: AppealRecord): ExamAppeal {
  return {
    appealId: appeal.id,
    status: appeal.status,
    reason: appeal.reason,
    requestedAt: appeal.requestedAt.toISOString(),
    oldScore: appeal.oldScore,
    newScore: appeal.newScore,
    note: appeal.resolution?.note ?? null,
    resolvedAt: appeal.resolvedAt?.toISOString() ?? null,
  };
}

/**
 * Appeals of an essay's score (FR-24, US-4.6 AC-1–AC-3, AD-2, CONTEXT D69). The student of the
 * session appeals an essay once within `appeal_window_hours` of the results, by `Clock`. CENTER
 * grades it again per rubric criterion; code adds them into the answer's final score, and the
 * session's S_test, skill map and S_final are computed again in the same transaction, with the
 * audit of the old and new scores. CENTER's responses show nothing of the student (BR-03). No LLM.
 */
@Injectable()
export class AppealService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly clock: Clock,
    private readonly appeals: AppealsRepository,
    private readonly manual: ManualGradingRepository,
    private readonly sessions: ExamSessionsRepository,
    private readonly banks: QuestionBanksRepository,
    private readonly campaigns: CampaignService,
    private readonly jds: JdService,
    private readonly directory: UserDirectory,
    private readonly notifications: NotificationService,
    private readonly audit: AuditService,
    private readonly transitions: StateTransitionService,
    private readonly regrade: RegradeService,
  ) {}

  /**
   * AC-1: `POST /api/exam-answers/{id}/appeal`. 404 unless the answer is of the student's own
   * session; 400 APPEAL_NOT_ESSAY for a multiple-choice answer; 409 APPEAL_WINDOW_CLOSED before the
   * results or past the window; 409 QUESTION_NOT_COUNTED for a retired question; 409
   * APPEAL_ALREADY_REQUESTED the second time (also by the unique key, under a race). The checks and
   * the insert run under the session's row lock, which the threshold sweep takes before it reads
   * the holds (AC-7): an appeal in by the deadline holds the preference, one after it is refused.
   */
  async request(user: AuthUser, answerId: number, body: AppealRequest): Promise<ExamAppeal> {
    const studentId = studentIdOf(user);
    const row = await this.manual.findForGrading(answerId);
    const found = row ? await this.sessions.findById(row.sessionId) : undefined;
    if (!row || !found || found.studentId !== studentId) throw new EntityNotFoundError(EXAM_ANSWER_ENTITY, answerId);
    if (row.type !== 'ESSAY') throw new AppealNotEssayError(answerId);

    try {
      const appeal = await this.db.transaction(async (tx) => {
        const session = await this.sessions.lock(tx, found.id);
        if (!session) throw new EntityNotFoundError(EXAM_ANSWER_ENTITY, answerId);
        await this.assertWindowOpen(session, tx);
        const status = (await this.appeals.questionStatuses([row.questionId], tx)).get(row.questionId);
        if (status === 'RETIRED') throw new QuestionNotCountedError(row.questionId);
        if (await this.appeals.findAppealByAnswer(answerId, tx)) throw new AppealAlreadyRequestedError(answerId);
        const created = await this.appeals.insertAppeal(tx, {
          answerId,
          sessionId: session.id,
          studentId,
          reason: body.reason,
          oldScore: row.finalScore ?? 0,
          requestedAt: this.clock.now(),
        });
        await this.audit.record(tx, {
          actor: userActor(user),
          action: ASSESSMENT_AUDIT_ACTIONS.APPEAL_REQUESTED,
          entity: APPEAL_ENTITY,
          entityId: created.id,
          after: { answerId, sessionId: session.id, questionId: row.questionId, oldScore: created.oldScore, reason: body.reason },
        });
        return created;
      });
      return examAppealOf(appeal);
    } catch (error) {
      if (uniqueViolation(error) === 'exam_appeals_answer_id_key') throw new AppealAlreadyRequestedError(answerId);
      throw error;
    }
  }

  /** AC-2, AC-6, AC-9: the campaign's appeals, and its sessions waiting to be scored by one part. */
  async queue(campaignId: number, query: AppealQueueQuery): Promise<AppealQueue> {
    await this.campaigns.getSettings(campaignId);
    const [{ rows, total }, waiting] = await Promise.all([
      this.appeals.listAppealQueue(campaignId, query),
      this.appeals.sessionsToScore(campaignId),
    ]);
    const cards = await this.jds.listCardsByIds([...new Set([...rows, ...waiting].map((row) => row.jdId))]);
    const cardOf = new Map(cards.map((card) => [card.jdId, card]));
    const jdOf = (jdId: number) => ({
      jdTitle: cardOf.get(jdId)?.title ?? `JD #${jdId}`,
      companyName: cardOf.get(jdId)?.companyName ?? '',
    });
    return {
      items: rows.map((row) => ({
        appealId: row.appealId,
        answerId: row.answerId,
        sessionId: row.sessionId,
        ...jdOf(row.jdId),
        questionNo: questionNoOf(row.questionIds, row.questionId),
        skill: row.skill,
        maxPoints: rubricPoints(row.rubric),
        status: row.status,
        reason: row.reason,
        requestedAt: row.requestedAt.toISOString(),
        oldScore: row.oldScore,
        newScore: row.newScore,
        resolvedAt: row.resolvedAt?.toISOString() ?? null,
      })),
      total,
      sessionsToScore: waiting.map((row) => ({
        sessionId: row.sessionId,
        rowVersion: row.rowVersion,
        ...jdOf(row.jdId),
        emptyPart: row.emptyPart,
        sTest: row.sTest,
      })),
    };
  }

  /** AC-2: what CENTER needs to grade the appeal of the answer; 404 when it has none. */
  async detail(answerId: number): Promise<AppealDetail> {
    const [row, appeal] = await Promise.all([this.manual.findForGrading(answerId), this.appeals.findAppealByAnswer(answerId)]);
    if (!row?.rubric || !appeal) throw new EntityNotFoundError(APPEAL_ENTITY, answerId);
    const [card] = await this.jds.listCardsByIds([row.jdId]);
    return detailOf(row, appeal, card);
  }

  /**
   * AC-2, AC-3: in one transaction, under the session's row lock, then the appeal's and the
   * answer's: 404 for an answer without an appeal; 409 CAMPAIGN_PHASE_MISMATCH for a closed or
   * cancelled campaign; 409 APPEAL_ALREADY_RESOLVED once resolved,
   * checked first; 409 ROW_VERSION_CONFLICT on a stale row version; 400 when the criteria do not
   * follow the rubric. Writes the new final score with the audit of the old and new, the appeal's
   * RESOLVED, and the session's scores computed again; the student hears of it in the app.
   */
  async resolve(answerId: number, body: AppealResolutionRequest, user: AuthUser): Promise<AppealResolutionResult> {
    const found = await this.appeals.findAppealByAnswer(answerId);
    if (!found) throw new EntityNotFoundError(APPEAL_ENTITY, answerId);
    const actor = userActor(user);
    let pending: PendingNotifications | null = null;
    const result = await this.db.transaction(async (tx) => {
      const session = await this.sessions.lock(tx, found.sessionId);
      if (!session) throw new EntityNotFoundError(EXAM_SESSION_ENTITY, found.sessionId);
      const bank = await this.banks.findById(session.bankId, tx);
      if (!bank) throw new Error(`exam session ${session.id}: question bank ${session.bankId} not found`);
      await this.campaigns.assertNotFinal(bank.campaignId, { tx });
      const appeal = await this.appeals.lockAppeal(tx, found.id);
      if (!appeal) throw new EntityNotFoundError(APPEAL_ENTITY, answerId);
      if (appeal.status !== 'REQUESTED') throw new AppealAlreadyResolvedError(appeal.id);
      if (appeal.rowVersion !== body.rowVersion) {
        throw new RowVersionConflictError(APPEAL_ENTITY, appeal.id, body.rowVersion, appeal.rowVersion);
      }
      const answer = await this.manual.lockForGrade(tx, answerId);
      if (!answer?.rubric) throw new EntityNotFoundError(EXAM_ANSWER_ENTITY, answerId);
      const grade = manualGradeOf(answer.rubric, body.criteria, body.note);
      const resolvedAt = this.clock.now();
      await this.transitions.transitionTo({
        lifecycle: appealLifecycle,
        id: appeal.id,
        to: 'RESOLVED',
        actor,
        reason: 'appeal graded again by CENTER',
        expectedRowVersion: body.rowVersion,
        set: { newScore: grade.finalScoreX100 / 100, resolution: grade.stored, resolvedBy: user.userId, resolvedAt },
        tx,
      });
      const rowVersion = await this.appeals.writeAppealScore(tx, answerId, answer.rowVersion, grade.finalScoreX100);
      await this.audit.record(tx, {
        actor,
        action: ASSESSMENT_AUDIT_ACTIONS.EXAM_ANSWER_REGRADED_ON_APPEAL,
        entity: EXAM_ANSWER_ENTITY,
        entityId: answerId,
        before: { finalScore: answer.finalScore, rowVersion: answer.rowVersion },
        after: {
          appealId: appeal.id,
          finalScore: grade.finalScoreX100 / 100,
          criteria: grade.stored.criteria,
          note: grade.stored.note,
          rowVersion,
        },
      });
      const rescored = await this.regrade.rescoreInTx(tx, session.id, actor, REGRADE_REASONS.APPEAL_RESOLVED);
      const { after } = rescored.outcome;
      const [card] = await this.jds.listCardsByIds([answer.jdId]);
      pending = await this.notifyResolved(tx, session, answer, grade.finalScoreX100, appeal, rescored.campaignId, card);
      const [row, resolved] = await Promise.all([
        this.manual.findForGrading(answerId, tx),
        this.appeals.findAppealByAnswer(answerId, tx),
      ]);
      return {
        detail: detailOf(row!, resolved!, card),
        session: { sTest: after.sTestX100 / 100, sFinal: after.sFinalX100 === null ? null : after.sFinalX100 / 100 },
      };
    });
    if (pending) await this.notifications.push(pending);
    return result;
  }

  /** AC-1: 409 unless the session's results are out and `appeal_window_hours` have not passed. */
  private async assertWindowOpen(session: ExamSessionRecord, tx: DbTx): Promise<void> {
    if (session.resultsPublishedAt === null) throw new AppealWindowClosedError(session.id, 'NOT_PUBLISHED', null);
    const bank = await this.banks.findById(session.bankId, tx);
    if (!bank) throw new Error(`exam session ${session.id}: question bank ${session.bankId} not found`);
    const campaign = await this.campaigns.getSettings(bank.campaignId);
    const deadline = appealDeadlineOf(session.resultsPublishedAt, campaign.config.appeal_window_hours);
    if (!isAppealOpen(deadline, this.clock.now())) throw new AppealWindowClosedError(session.id, 'PASSED', deadline);
  }

  /** AC-3: `APPEAL_RESOLVED` to the student, with the old and new points, in the app only (CONTEXT D69). */
  private async notifyResolved(
    tx: DbTx,
    session: ExamSessionRecord,
    answer: ManualGradingRow,
    newScoreX100: number,
    appeal: AppealRecord,
    campaignId: number,
    card: ShortlistJdCard | undefined,
  ): Promise<PendingNotifications | null> {
    const recipients = (await this.directory.userIdsByStudent([session.studentId])).get(session.studentId) ?? [];
    if (recipients.length === 0) return null;
    return this.notifications.notify(
      {
        type: 'APPEAL_RESOLVED',
        payload: {
          campaignId,
          sessionId: session.id,
          jdTitle: card?.title ?? `JD #${answer.jdId}`,
          companyName: card?.companyName ?? '',
          questionNo: questionNoOf(session.questionIds, answer.questionId),
          maxPoints: rubricPoints(answer.rubric!),
          oldScore: appeal.oldScore,
          newScore: newScoreX100 / 100,
        },
        userIds: recipients,
        channels: ['IN_APP'],
        dedupeKey: DEDUPE_KEYS.appealResolved(appeal.id),
      },
      { tx },
    );
  }
}

/** The grading pane of US-4.5 with the appeal (AC-2); a whitelist without the student (BR-03). */
function detailOf(row: ManualGradingRow, appeal: AppealRecord, card: ShortlistJdCard | undefined): AppealDetail {
  const rubric = row.rubric!;
  const manualGrade =
    row.manualGrading && row.gradedAt
      ? {
          criteria: row.manualGrading.criteria,
          note: row.manualGrading.note,
          finalScore: appeal.oldScore,
          gradedAt: row.gradedAt.toISOString(),
        }
      : null;
  return {
    answerId: row.answerId,
    sessionId: row.sessionId,
    rowVersion: appeal.rowVersion,
    jdTitle: card?.title ?? `JD #${row.jdId}`,
    companyName: card?.companyName ?? '',
    questionNo: questionNoOf(row.questionIds, row.questionId),
    skill: row.skill,
    stem: row.stem,
    rubric: rubric.map((criterion) => ({ criterion: criterion.criterion, maxPoints: criterion.max_points })),
    maxPoints: rubricPoints(rubric),
    sampleAnswer: row.sampleAnswer,
    answerText: 'text' in row.answer ? row.answer.text : '',
    reasons: row.reasons,
    aiPasses: aiPassesOf(row.aiGrading),
    manualGrade,
    appealId: appeal.id,
    status: appeal.status,
    appealReason: appeal.reason,
    requestedAt: appeal.requestedAt.toISOString(),
    oldScore: appeal.oldScore,
    resolution:
      appeal.resolution && appeal.newScore !== null && appeal.resolvedAt
        ? {
            criteria: appeal.resolution.criteria,
            note: appeal.resolution.note,
            newScore: appeal.newScore,
            resolvedAt: appeal.resolvedAt.toISOString(),
          }
        : null,
  };
}
