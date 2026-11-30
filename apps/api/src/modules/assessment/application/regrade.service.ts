import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  type CampaignStatus,
  type ExamPart,
  type ScoreRemainingPartRequest,
  type ScoreRemainingPartResult,
  toHundredths,
} from '@srm/shared';
import type { AuthUser } from '../../../common/auth/index.js';
import { Clock } from '../../../common/clock/index.js';
import {
  EntityNotFoundError,
  errorMessage,
  ExamNothingToScoreError,
  RowVersionConflictError,
} from '../../../common/errors/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database, DbTx } from '../../../db/types.js';
import { type Actor, AuditService, SYSTEM_ACTOR, userActor } from '../../audit/index.js';
import { CampaignService } from '../../campaign/index.js';
import { JdService } from '../../company/index.js';
import { UserDirectory } from '../../iam/index.js';
import { type GradingPreference, PreferenceGradingService } from '../../matching/index.js';
import { DEDUPE_KEYS, NotificationService, type PendingNotifications } from '../../notification/index.js';
import { ASSESSMENT_AUDIT_ACTIONS, EXAM_SESSION_ENTITY } from '../domain/audit-actions.js';
import { scoreSession } from '../domain/regrade.js';
import { computeSFinal } from '../domain/scoring.js';
import { ExamGradingRepository } from '../infrastructure/exam-grading.repository.js';
import { type ExamSessionRecord, ExamSessionsRepository } from '../infrastructure/exam-sessions.repository.js';
import { QuestionBanksRepository } from '../infrastructure/question-banks.repository.js';
import { paperOf, partWeightsOf } from './grading.service.js';

/** Why the scores of a published session were computed again, the audit's `reason`. */
export const REGRADE_REASONS = {
  APPEAL_RESOLVED: 'APPEAL_RESOLVED',
  QUESTION_RETIRED: 'QUESTION_RETIRED',
  SCORED_BY_REMAINING_PART: 'SCORED_BY_REMAINING_PART',
} as const;

export type RegradeReason = (typeof REGRADE_REASONS)[keyof typeof REGRADE_REASONS];

/** A session's scores × 100 and the S_final of its preference, before or after. */
interface ScoreSnapshot {
  scoreAX100: number;
  scoreBX100: number;
  sTestX100: number;
  excludedQuestionIds: number[];
  sFinalX100: number | null;
}

/**
 * What `rescoreInTx` did:
 * - REGRADED: the scores changed (and S_final, while the preference is TEST_GRADED);
 * - UNCHANGED: the scores are what they were, e.g. a run again (AC-6: idempotent);
 * - HELD: a part that weighs something has no question left; `empty_part` names it, the scores
 *   stand and the preference waits for CENTER.
 */
export type RescoreOutcome =
  | { kind: 'REGRADED'; before: ScoreSnapshot; after: ScoreSnapshot }
  | { kind: 'UNCHANGED'; after: ScoreSnapshot }
  | { kind: 'HELD'; part: ExamPart; after: ScoreSnapshot };

/** The session the outcome is about, for the caller's notice. */
export interface RescoreResult {
  outcome: RescoreOutcome;
  session: ExamSessionRecord;
  campaignId: number;
  jdId: number;
}

const x100 = (value: number | null): number | null => (value === null ? null : toHundredths(value));

/** Sessions per regrade page. */
const PAGE = 100;

/** Phases whose published papers the regrade sweep grades again: those with results, not final. */
const REGRADE_PHASES: readonly CampaignStatus[] = ['TESTING', 'ALLOCATION_REVIEW', 'SUPPLEMENTARY'];

/**
 * The scores of a published session computed again (FR-24, US-4.6 AC-3, AC-6, CONTEXT D69): after
 * an appeal, a retired question, or CENTER scoring one part alone. The pure functions of US-4.4 and
 * `scoreSession` compute them (AGENTS › Invariants 1, 9); results stay published (CONTEXT D53).
 * Locks the session, then its preference, as publishing does.
 */
@Injectable()
export class RegradeService {
  private readonly logger = new Logger(RegradeService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly clock: Clock,
    private readonly sessions: ExamSessionsRepository,
    private readonly grading: ExamGradingRepository,
    private readonly banks: QuestionBanksRepository,
    private readonly preferences: PreferenceGradingService,
    private readonly campaigns: CampaignService,
    private readonly jds: JdService,
    private readonly directory: UserDirectory,
    private readonly notifications: NotificationService,
    private readonly audit: AuditService,
  ) {}

  /**
   * In `tx`, under the session's row lock: the scores of the paper without its retired questions,
   * from the answers' final scores; S_final of a TEST_GRADED preference from its stored S_cv. Writes
   * nothing when nothing changed. Throws for a session without published results.
   */
  async rescoreInTx(tx: DbTx, sessionId: number, actor: Actor, reason: RegradeReason): Promise<RescoreResult> {
    const session = await this.sessions.lock(tx, sessionId);
    if (!session) throw new EntityNotFoundError(EXAM_SESSION_ENTITY, sessionId);
    if (session.resultsPublishedAt === null || session.sTest === null || session.scoreA === null || session.scoreB === null) {
      throw new Error(`exam session ${sessionId}: no published results to compute again`);
    }
    const bank = await this.banks.findById(session.bankId, tx);
    if (!bank) throw new Error(`exam session ${sessionId}: question bank ${session.bankId} not found`);
    const rows = await this.grading.paperQuestions(session.questionIds, tx);
    const answers = await this.grading.answersOf(sessionId, tx);
    const scores = new Map(
      answers.flatMap((answer) => (answer.finalScore === null ? [] : [[answer.questionId, toHundredths(answer.finalScore)] as const])),
    );
    const scoring = scoreSession({
      paper: paperOf(session, rows),
      retiredIds: new Set(rows.filter((row) => row.status === 'RETIRED').map((row) => row.id)),
      weights: partWeightsOf(bank.blueprint),
      scores,
      resolvedEmptyPart: session.emptyPartResolvedAt === null ? null : session.emptyPart,
    });
    const preference = await this.preferences.lockForGrading(session.studentId, bank.jdId, { tx });
    const before: ScoreSnapshot = {
      scoreAX100: toHundredths(session.scoreA),
      scoreBX100: toHundredths(session.scoreB),
      sTestX100: toHundredths(session.sTest),
      excludedQuestionIds: session.excludedQuestionIds,
      sFinalX100: x100(preference?.sFinal ?? null),
    };
    const result = (outcome: RescoreOutcome): RescoreResult => ({ outcome, session, campaignId: bank.campaignId, jdId: bank.jdId });

    // Every question retired: nothing to score, the scores stand (and no sweep lists it again).
    if (scoring.kind === 'NOTHING_LEFT') return result({ kind: 'UNCHANGED', after: before });
    if (scoring.kind === 'EMPTY_PART') {
      if (session.emptyPart === scoring.part && session.emptyPartResolvedAt === null) {
        return result({ kind: 'UNCHANGED', after: before });
      }
      await this.grading.writeEmptyPart(tx, sessionId, session.rowVersion, { emptyPart: scoring.part, resolvedAt: null });
      await this.audit.record(tx, {
        actor,
        action: ASSESSMENT_AUDIT_ACTIONS.EXAM_REGRADE_HELD,
        entity: EXAM_SESSION_ENTITY,
        entityId: sessionId,
        after: { emptyPart: scoring.part, retiredQuestionIds: scoring.excludedIds },
        reason,
      });
      return result({ kind: 'HELD', part: scoring.part, after: before });
    }

    const unchanged =
      scoring.sTestX100 === before.sTestX100 &&
      scoring.scoreAX100 === before.scoreAX100 &&
      scoring.scoreBX100 === before.scoreBX100 &&
      sameIds(scoring.excludedIds, session.excludedQuestionIds) &&
      JSON.stringify(scoring.skillScores) === JSON.stringify(session.skillScores);
    if (unchanged) return result({ kind: 'UNCHANGED', after: before });

    await this.grading.writeScores(tx, sessionId, session.rowVersion, {
      scoreAX100: scoring.scoreAX100,
      scoreBX100: scoring.scoreBX100,
      sTestX100: scoring.sTestX100,
      skillScores: scoring.skillScores,
      excludedQuestionIds: scoring.excludedIds,
    });
    const sFinalX100 = await this.recomputeSFinal(tx, preference, scoring.sTestX100, bank.campaignId, actor, reason);
    const after: ScoreSnapshot = {
      scoreAX100: scoring.scoreAX100,
      scoreBX100: scoring.scoreBX100,
      sTestX100: scoring.sTestX100,
      excludedQuestionIds: scoring.excludedIds,
      sFinalX100: sFinalX100 ?? before.sFinalX100,
    };
    await this.audit.record(tx, {
      actor,
      action: ASSESSMENT_AUDIT_ACTIONS.EXAM_REGRADED,
      entity: EXAM_SESSION_ENTITY,
      entityId: sessionId,
      before: snapshotOf(before, session.emptyPartResolvedAt === null ? null : session.emptyPart),
      after: snapshotOf(after, scoring.uncountedPart),
      reason,
    });
    return result({ kind: 'REGRADED', before, after });
  }

  /**
   * AC-6: one published session with a retired question, in its own transaction; its student hears
   * of new scores in the app. A conflict or a failure is logged: the regrade sweep tries again.
   */
  async regradeSession(sessionId: number): Promise<RescoreOutcome['kind'] | 'CONFLICT'> {
    let pending: PendingNotifications | null = null;
    try {
      const kind = await this.db.transaction(async (tx) => {
        const rescored = await this.rescoreInTx(tx, sessionId, SYSTEM_ACTOR, REGRADE_REASONS.QUESTION_RETIRED);
        if (rescored.outcome.kind === 'REGRADED') pending = await this.notifyRegraded(tx, rescored);
        return rescored.outcome.kind;
      });
      if (pending) await this.notifications.push(pending);
      return kind;
    } catch (error) {
      if (error instanceof RowVersionConflictError) {
        this.logger.log(`exam session ${sessionId}: changed meanwhile; the regrade sweep tries again`);
        return 'CONFLICT';
      }
      throw error;
    }
  }

  /**
   * After a question is retired (AC-5, AC-6): every published session whose paper has it, each in
   * its own transaction. Returns how many changed (regraded or held). The regrade sweep catches up
   * whatever fails here.
   */
  async regradeQuestion(questionId: number): Promise<number> {
    let changed = 0;
    let afterId: number | undefined;
    for (;;) {
      const ids = await this.grading.listToRegrade(PAGE, { questionId, ...(afterId === undefined ? {} : { afterId }) });
      for (const sessionId of ids) {
        try {
          const kind = await this.regradeSession(sessionId);
          if (kind === 'REGRADED' || kind === 'HELD') changed += 1;
        } catch (error) {
          this.logger.error(`exam session ${sessionId}: not regraded: ${errorMessage(error)}`);
        }
      }
      if (ids.length < PAGE) return changed;
      afterId = ids.at(-1);
    }
  }

  /**
   * The regrade sweep (AC-6): every published session with a retired question not left out yet, of
   * the campaigns still running; a closed or cancelled campaign keeps its scores.
   */
  async regradeAll(): Promise<number[]> {
    const changed: number[] = [];
    for (const status of REGRADE_PHASES) {
      for (const campaign of await this.campaigns.listSettingsInPhase(status)) {
        let afterId: number | undefined;
        for (;;) {
          const ids = await this.grading.listToRegrade(PAGE, { campaignId: campaign.id, ...(afterId === undefined ? {} : { afterId }) });
          for (const sessionId of ids) {
            try {
              const kind = await this.regradeSession(sessionId);
              if (kind === 'REGRADED' || kind === 'HELD') changed.push(sessionId);
            } catch (error) {
              this.logger.error(`exam session ${sessionId}: not regraded: ${errorMessage(error)}`);
            }
          }
          if (ids.length < PAGE) break;
          afterId = ids.at(-1);
        }
      }
    }
    return changed;
  }

  /**
   * AC-6 (CONTEXT D69): CENTER scores a session whose part lost every question by its other part
   * alone. 404 for no such session; 409 ROW_VERSION_CONFLICT on a stale row version; 409
   * EXAM_NOTHING_TO_SCORE when the session does not wait for it; 409 CAMPAIGN_PHASE_MISMATCH for a
   * closed or cancelled campaign. With no question left at all, the scores stand (`NOTHING_LEFT`).
   */
  async scoreRemainingPart(user: AuthUser, sessionId: number, body: ScoreRemainingPartRequest): Promise<ScoreRemainingPartResult> {
    let pending: PendingNotifications | null = null;
    const result = await this.db.transaction(async (tx) => {
      const session = await this.sessions.lock(tx, sessionId);
      if (!session) throw new EntityNotFoundError(EXAM_SESSION_ENTITY, sessionId);
      if (session.rowVersion !== body.rowVersion) {
        throw new RowVersionConflictError(EXAM_SESSION_ENTITY, sessionId, body.rowVersion, session.rowVersion);
      }
      if (session.emptyPart === null || session.emptyPartResolvedAt !== null) {
        throw new ExamNothingToScoreError(sessionId, 'NOT_WAITING');
      }
      const bank = await this.banks.findById(session.bankId, tx);
      if (!bank) throw new Error(`exam session ${sessionId}: question bank ${session.bankId} not found`);
      await this.campaigns.assertNotFinal(bank.campaignId, { tx });
      await this.grading.writeEmptyPart(tx, sessionId, session.rowVersion, {
        emptyPart: session.emptyPart,
        resolvedAt: this.clock.now(),
      });
      const rescored = await this.rescoreInTx(tx, sessionId, userActor(user), REGRADE_REASONS.SCORED_BY_REMAINING_PART);
      if (rescored.outcome.kind === 'HELD') throw new ExamNothingToScoreError(sessionId, 'NO_QUESTION_LEFT');
      if (rescored.outcome.kind === 'REGRADED') pending = await this.notifyRegraded(tx, rescored);
      const { after } = rescored.outcome;
      return { sessionId, sTest: after.sTestX100 / 100, sFinal: after.sFinalX100 === null ? null : after.sFinalX100 / 100 };
    });
    if (pending) await this.notifications.push(pending);
    return result;
  }

  /** S_final of a TEST_GRADED preference from its stored S_cv and the new S_test; null otherwise. */
  private async recomputeSFinal(
    tx: DbTx,
    preference: GradingPreference | undefined,
    sTestX100: number,
    campaignId: number,
    actor: Actor,
    reason: RegradeReason,
  ): Promise<number | null> {
    if (preference?.status !== 'TEST_GRADED' || preference.sCv === null) {
      if (preference) this.logger.log(`preference ${preference.id} is ${preference.status}: S_final not computed again`);
      return null;
    }
    const campaign = await this.campaigns.getSettings(campaignId);
    const sFinalX100 = computeSFinal(toHundredths(preference.sCv), sTestX100, {
      alphaX100: toHundredths(campaign.config.alpha),
      betaX100: toHundredths(campaign.config.beta),
    });
    if (preference.sFinal !== null && toHundredths(preference.sFinal) === sFinalX100) return sFinalX100;
    return this.preferences.updateSFinal(preference, sFinalX100, actor, reason, { tx });
  }

  /** AC-6: `EXAM_REGRADED` to the student, in the app only (CONTEXT D69). */
  async notifyRegraded(tx: DbTx, rescored: RescoreResult): Promise<PendingNotifications | null> {
    if (rescored.outcome.kind !== 'REGRADED') return null;
    const { before, after } = rescored.outcome;
    const [userIds, [card]] = await Promise.all([
      this.directory.userIdsByStudent([rescored.session.studentId]),
      this.jds.listCardsByIds([rescored.jdId]),
    ]);
    const recipients = userIds.get(rescored.session.studentId) ?? [];
    if (recipients.length === 0) return null;
    return this.notifications.notify(
      {
        type: 'EXAM_REGRADED',
        payload: {
          campaignId: rescored.campaignId,
          sessionId: rescored.session.id,
          jdTitle: card?.title ?? `JD #${rescored.jdId}`,
          companyName: card?.companyName ?? '',
          oldSTest: before.sTestX100 / 100,
          newSTest: after.sTestX100 / 100,
        },
        userIds: recipients,
        channels: ['IN_APP'],
        dedupeKey: DEDUPE_KEYS.examRegraded(rescored.session.id, rescored.session.rowVersion),
      },
      { tx },
    );
  }
}

function sameIds(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && [...a].sort((x, y) => x - y).every((id, index) => id === [...b].sort((x, y) => x - y)[index]);
}

function snapshotOf(snapshot: ScoreSnapshot, uncountedPart: ExamPart | null) {
  return {
    scoreA: snapshot.scoreAX100 / 100,
    scoreB: snapshot.scoreBX100 / 100,
    sTest: snapshot.sTestX100 / 100,
    excludedQuestionIds: snapshot.excludedQuestionIds,
    uncountedPart,
    sFinal: snapshot.sFinalX100 === null ? null : snapshot.sFinalX100 / 100,
  };
}
