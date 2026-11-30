import { Inject, Injectable } from '@nestjs/common';
import type { AppealQueueQuery, AppealStatus, ExamPart, QuestionRubric } from '@srm/shared';
import { and, asc, count, desc, eq, inArray, isNotNull, isNull, type SQL, sql } from 'drizzle-orm';
import { RowVersionConflictError } from '../../../common/errors/index.js';
import { examAnswers, examAppeals, examSessions, questionBanks, questionReports, questions } from '../../../db/schema/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database, DbTx } from '../../../db/types.js';
import { EXAM_ANSWER_ENTITY } from '../domain/audit-actions.js';
import { hasRetiredToExclude } from './exam-grading.repository.js';

export type AppealRecord = typeof examAppeals.$inferSelect;
export type QuestionReportRecord = typeof questionReports.$inferSelect;

/** An appeal of the queue, with what numbers and scores its answer. */
export interface AppealQueueRow {
  appealId: number;
  answerId: number;
  sessionId: number;
  questionId: number;
  questionIds: number[];
  jdId: number;
  skill: string;
  rubric: QuestionRubric;
  status: AppealStatus;
  reason: string;
  requestedAt: Date;
  oldScore: number;
  newScore: number | null;
  resolvedAt: Date | null;
}

/** A session of the campaign waiting for CENTER to score it by its other part (AC-6). */
export interface SessionToScoreRow {
  sessionId: number;
  rowVersion: number;
  jdId: number;
  emptyPart: ExamPart;
  sTest: number;
}

/** A reported question with its bank's JD, for CENTER's queue. */
export type ReportedQuestionRow = typeof questions.$inferSelect & { jdId: number };

/** Appeals and reports of `core.exam_appeals` and `core.question_reports` (US-4.6, CONTEXT D69). */
@Injectable()
export class AppealsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  // --- Appeals ---------------------------------------------------------------------------------------

  async findAppealByAnswer(answerId: number, tx: DbTx | Database = this.db): Promise<AppealRecord | undefined> {
    const [row] = await tx.select().from(examAppeals).where(eq(examAppeals.answerId, answerId));
    return row;
  }

  /** The appeal row locked `FOR UPDATE` in `tx`. */
  async lockAppeal(tx: DbTx, id: number): Promise<AppealRecord | undefined> {
    const [row] = await tx.select().from(examAppeals).where(eq(examAppeals.id, id)).for('update');
    return row;
  }

  async appealsOfSession(sessionId: number): Promise<AppealRecord[]> {
    return this.db.select().from(examAppeals).where(eq(examAppeals.sessionId, sessionId)).orderBy(asc(examAppeals.id));
  }

  async insertAppeal(
    tx: DbTx,
    values: Pick<AppealRecord, 'answerId' | 'sessionId' | 'studentId' | 'reason' | 'oldScore' | 'requestedAt'>,
  ): Promise<AppealRecord> {
    const [row] = await tx.insert(examAppeals).values(values).returning();
    return row!;
  }

  /**
   * AC-2: the answer's score from CENTER's regrade, with a new row version. An answer of a closed
   * session only changes through an appeal from here on.
   */
  async writeAppealScore(tx: DbTx, answerId: number, rowVersion: number, finalScoreX100: number): Promise<number> {
    const [row] = await tx
      .update(examAnswers)
      .set({ finalScore: finalScoreX100 / 100, rowVersion: rowVersion + 1 })
      .where(and(eq(examAnswers.id, answerId), eq(examAnswers.rowVersion, rowVersion)))
      .returning({ rowVersion: examAnswers.rowVersion });
    if (!row) throw new RowVersionConflictError(EXAM_ANSWER_ENTITY, answerId, rowVersion);
    return row.rowVersion;
  }

  /**
   * AC-2: a page of the campaign's appeals of `query.status`, oldest first, with how many there are
   * in all. Every condition is in SQL, so the page and the total count the same rows.
   */
  async listAppealQueue(campaignId: number, query: AppealQueueQuery): Promise<{ rows: AppealQueueRow[]; total: number }> {
    const filter = and(
      eq(questionBanks.campaignId, campaignId),
      query.status === 'REQUESTED' ? eq(examAppeals.status, 'REQUESTED') : undefined,
    );
    const from = () =>
      this.db
        .select({
          appealId: examAppeals.id,
          answerId: examAppeals.answerId,
          sessionId: examAppeals.sessionId,
          questionId: examAnswers.questionId,
          questionIds: examSessions.questionIds,
          jdId: questionBanks.jdId,
          skill: questions.skill,
          rubric: questions.rubric,
          status: examAppeals.status,
          reason: examAppeals.reason,
          requestedAt: examAppeals.requestedAt,
          oldScore: examAppeals.oldScore,
          newScore: examAppeals.newScore,
          resolvedAt: examAppeals.resolvedAt,
        })
        .from(examAppeals)
        .innerJoin(examAnswers, eq(examAnswers.id, examAppeals.answerId))
        .innerJoin(questions, eq(questions.id, examAnswers.questionId))
        .innerJoin(examSessions, eq(examSessions.id, examAppeals.sessionId))
        .innerJoin(questionBanks, eq(questionBanks.id, examSessions.bankId));
    const [totals] = await this.db
      .select({ total: count() })
      .from(examAppeals)
      .innerJoin(examSessions, eq(examSessions.id, examAppeals.sessionId))
      .innerJoin(questionBanks, eq(questionBanks.id, examSessions.bankId))
      .where(filter);
    const rows = await from()
      .where(filter)
      // Waiting ones first; within each group, oldest request first.
      .orderBy(desc(sql`${examAppeals.status} = 'REQUESTED'`), asc(examAppeals.requestedAt), asc(examAppeals.id))
      .limit(query.limit)
      .offset(query.offset);
    return { rows: rows.map((row) => ({ ...row, rubric: row.rubric! })), total: totals?.total ?? 0 };
  }

  /** AC-6: sessions of the campaign whose empty part waits for CENTER, by id. */
  async sessionsToScore(campaignId: number): Promise<SessionToScoreRow[]> {
    const rows = await this.db
      .select({
        sessionId: examSessions.id,
        rowVersion: examSessions.rowVersion,
        jdId: questionBanks.jdId,
        emptyPart: examSessions.emptyPart,
        sTest: examSessions.sTest,
      })
      .from(examSessions)
      .innerJoin(questionBanks, eq(questionBanks.id, examSessions.bankId))
      .where(
        and(eq(questionBanks.campaignId, campaignId), isNotNull(examSessions.emptyPart), isNull(examSessions.emptyPartResolvedAt)),
      )
      .orderBy(asc(examSessions.id));
    // Both set on a published session (CHECK `exam_sessions_empty_part_published_check`).
    return rows.map((row) => ({ ...row, emptyPart: row.emptyPart!, sTest: row.sTest! }));
  }

  // --- Question reports ------------------------------------------------------------------------------

  async findReport(id: number, tx: DbTx | Database = this.db): Promise<QuestionReportRecord | undefined> {
    const [row] = await tx.select().from(questionReports).where(eq(questionReports.id, id));
    return row;
  }

  /** The report row locked `FOR UPDATE` in `tx`. */
  async lockReport(tx: DbTx, id: number): Promise<QuestionReportRecord | undefined> {
    const [row] = await tx.select().from(questionReports).where(eq(questionReports.id, id)).for('update');
    return row;
  }

  /** The student's reports of their session, by question id. */
  async reportsOfSession(sessionId: number, studentId: number): Promise<QuestionReportRecord[]> {
    return this.db
      .select()
      .from(questionReports)
      .where(and(eq(questionReports.sessionId, sessionId), eq(questionReports.studentId, studentId)))
      .orderBy(asc(questionReports.questionId));
  }

  async insertReport(
    tx: DbTx,
    values: Pick<QuestionReportRecord, 'questionId' | 'sessionId' | 'studentId' | 'reason'>,
  ): Promise<QuestionReportRecord> {
    const [row] = await tx.insert(questionReports).values(values).returning();
    return row!;
  }

  /** The open reports of a question, locked in id order, so two acceptances close them one after the other. */
  async lockOpenReportsOf(tx: DbTx, questionId: number): Promise<QuestionReportRecord[]> {
    return tx
      .select()
      .from(questionReports)
      .where(and(eq(questionReports.questionId, questionId), eq(questionReports.status, 'OPEN')))
      .orderBy(asc(questionReports.id))
      .for('update');
  }

  /**
   * AC-5, AC-9: the reported questions of the campaign with their reports; with `OPEN`, only the
   * questions with a report still open. Most open reports first, then the oldest report first.
   */
  async listReportQueue(
    campaignId: number,
    status: 'OPEN' | 'ALL',
  ): Promise<{ questions: ReportedQuestionRow[]; reports: QuestionReportRecord[] }> {
    const ofCampaign: SQL = sql`${questionReports.questionId} in (select ${questions.id} from ${questions} join ${questionBanks} on ${questionBanks.id} = ${questions.bankId} where ${questionBanks.campaignId} = ${campaignId})`;
    const reports = await this.db
      .select()
      .from(questionReports)
      .where(
        and(
          ofCampaign,
          status === 'OPEN'
            ? sql`${questionReports.questionId} in (select r.question_id from ${questionReports} r where r.status = 'OPEN')`
            : undefined,
        ),
      )
      .orderBy(asc(questionReports.createdAt), asc(questionReports.id));
    const questionIds = [...new Set(reports.map((report) => report.questionId))];
    if (questionIds.length === 0) return { questions: [], reports: [] };
    const rows = await this.db
      .select({ question: questions, jdId: questionBanks.jdId })
      .from(questions)
      .innerJoin(questionBanks, eq(questionBanks.id, questions.bankId))
      .where(inArray(questions.id, questionIds));
    return { questions: rows.map((row) => ({ ...row.question, jdId: row.jdId })), reports };
  }

  // --- Holds (THRESHOLD_HOLDS) -----------------------------------------------------------------------

  /**
   * AC-7, CONTEXT D69: the sessions among `sessionIds` whose preference must wait: an appeal still
   * REQUESTED; an OPEN report, by anyone, of a question of the paper; a retired question of the
   * published paper not left out of the scores yet; or an empty part waiting for CENTER.
   */
  async heldSessionIds(sessionIds: readonly number[], tx: DbTx | Database = this.db): Promise<Set<number>> {
    const held = new Set<number>();
    for (let start = 0; start < sessionIds.length; start += 500) {
      const ids = sessionIds.slice(start, start + 500);
      const rows = await tx
        .select({ id: examSessions.id })
        .from(examSessions)
        .where(
          and(
            inArray(examSessions.id, ids),
            sql`(
              exists (select 1 from ${examAppeals} a where a.session_id = ${examSessions.id} and a.status = 'REQUESTED')
              or exists (select 1 from ${questionReports} r where r.status = 'OPEN' and r.question_id = any(${examSessions.questionIds}))
              or (${examSessions.emptyPart} is not null and ${examSessions.emptyPartResolvedAt} is null)
              or ${hasRetiredToExclude}
            )`,
          ),
        );
      for (const row of rows) held.add(row.id);
    }
    return held;
  }

  /** The status of each question among `questionIds`. */
  async questionStatuses(questionIds: readonly number[], tx: DbTx | Database = this.db): Promise<Map<number, string>> {
    if (questionIds.length === 0) return new Map();
    const rows = await tx
      .select({ id: questions.id, status: questions.status })
      .from(questions)
      .where(inArray(questions.id, [...questionIds]));
    return new Map(rows.map((row) => [row.id, row.status]));
  }
}
