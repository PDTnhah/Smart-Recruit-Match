import { Inject, Injectable, Logger } from '@nestjs/common';
import type { CampaignStatus, RunningNomination, SupplementaryOverview, UnplacedStudent } from '@srm/shared';
import { Clock } from '../../../common/clock/index.js';
import { errorMessage, RMaxReachedError, SupplementaryRoundNotReadyError } from '../../../common/errors/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database, DbTx } from '../../../db/types.js';
import type { Actor } from '../../audit/index.js';
import { CampaignService, type CampaignSettings, type SupplementaryRound } from '../../campaign/index.js';
import { JdService } from '../../company/index.js';
import { UserDirectory } from '../../iam/index.js';
import { PreferenceAllocationService } from '../../matching/index.js';
import { DEDUPE_KEYS, NotificationService, type PendingNotifications } from '../../notification/index.js';
import { StudentService } from '../../student/index.js';
import { closeBlockers, RUNNING_NOMINATION_STATES, supplementaryBlockers, type SupplementaryBlocker } from '../domain/index.js';
import {
  AllocationRoundRepository,
  type CampaignNominationRecord,
} from '../infrastructure/allocation-round.repository.js';
import { type RoundCapacity, roundCapacity, seatsByJd, type WaitingQueue, waitingQueueOf } from './next-round.js';
import { ReviewGateRegistry } from './review-gate.js';

/** A supplementary round opens, and a campaign closes, from either allocation phase (CONTEXT D67). */
export const AFTER_ALLOCATION_PHASES: readonly CampaignStatus[] = ['ALLOCATION_REVIEW', 'SUPPLEMENTARY'];

/** What the overview, the opening and the close all read, in one transaction. */
interface Facts {
  campaign: CampaignSettings;
  rounds: { id: number; roundNo: number; status: 'DRAFT' | 'PUBLISHED' }[];
  opened: SupplementaryRound[];
  nominations: CampaignNominationRecord[];
  queue: WaitingQueue<{ studentId: number; jdId: number; status: string }>;
  capacity: RoundCapacity;
  review: { pending: number; dueAt: Date | null };
  supplementRequested: Set<number>;
  blockers: SupplementaryBlocker[];
  /** Students who chose preferences in the campaign. */
  studentIds: number[];
}

/**
 * Supplementary rounds of GĐ10 (FR-32, US-5.5 AC-1, AC-2, CONTEXT D67): what the next round would
 * look like, and opening it once HR has answered (or its deadline passed), students wait and a JD
 * has a seat. Running it is `AllocationRoundService.run`. No LLM (AGENTS › Invariant 2).
 */
@Injectable()
export class SupplementaryRoundService {
  private readonly logger = new Logger(SupplementaryRoundService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly clock: Clock,
    private readonly repository: AllocationRoundRepository,
    private readonly campaigns: CampaignService,
    private readonly preferences: PreferenceAllocationService,
    private readonly jds: JdService,
    private readonly students: StudentService,
    private readonly users: UserDirectory,
    private readonly notifications: NotificationService,
    private readonly gates: ReviewGateRegistry,
  ) {}

  /** AC-2: read in one transaction, so the counts agree with each other. */
  async overview(campaignId: number): Promise<SupplementaryOverview> {
    const campaign = await this.campaigns.getSettings(campaignId);
    return this.db.transaction(async (tx) => this.toView(await this.factsOf(tx, campaign)));
  }

  /**
   * AC-1, AC-5: with the campaign row `FOR UPDATE`, so two openings or an opening and a run go one
   * at a time and HR decisions (`FOR SHARE`) are seen or wait (LESSONS §38). The campaign moves to
   * SUPPLEMENTARY and the round is recorded through the campaign module; the queue's students hear
   * of it in the app, pushed after commit (LESSONS §44).
   */
  async open(campaignId: number, actor: Actor): Promise<SupplementaryOverview> {
    const { view, pending, phaseChange } = await this.db.transaction(async (tx) => {
      const campaign = await this.campaigns.assertPhase(campaignId, AFTER_ALLOCATION_PHASES, { tx, lock: 'update' });
      const facts = await this.factsOf(tx, campaign);
      const latest = facts.rounds.at(-1);
      const roundNo = (latest?.roundNo ?? 0) + 1;
      if (facts.blockers.includes('R_MAX_REACHED')) throw new RMaxReachedError(campaignId, campaign.config.r_max);
      if (facts.blockers.length > 0) {
        throw new SupplementaryRoundNotReadyError(campaignId, latest ? roundNo : null, facts.blockers, {
          pending: facts.review.pending,
          dueAt: facts.review.dueAt?.toISOString() ?? null,
        });
      }
      const { phaseChange } = await this.campaigns.openSupplementaryRound(campaignId, roundNo, actor, { tx });
      const notices = await this.notifyQueue(tx, campaign, roundNo, facts.queue.students);
      const after = await this.factsOf(tx, await this.campaigns.getSettings(campaignId, { tx }));
      return { view: await this.toView(after), pending: notices, phaseChange };
    });
    if (phaseChange) this.campaigns.announcePhaseChange(phaseChange, actor.kind);
    if (pending) {
      try {
        await this.notifications.push(pending);
      } catch (error) {
        // Stored and committed: the bell shows it on the next load (LESSONS §44).
        this.logger.warn(`campaign ${campaignId}: supplementary round notices not pushed: ${errorMessage(error)}`);
      }
    }
    return view;
  }

  /** Every fact the card and the checks need; `campaign` read by the caller. */
  private async factsOf(tx: DbTx, campaign: CampaignSettings): Promise<Facts> {
    const rounds = await this.repository.roundStates(campaign.id, tx);
    const opened = await this.campaigns.supplementaryRoundsOf(campaign.id, { tx });
    const nominations = await this.repository.campaignNominations(campaign.id, tx);
    const rows = await this.preferences.listRows(campaign.id, { tx });
    const queue = waitingQueueOf(nominations, rows, campaign.config.offer_decline_policy);
    const running = nominations.filter((nomination) => RUNNING_NOMINATION_STATES.has(nomination.status));
    const capacity = await roundCapacity(
      this.jds,
      campaign.id,
      [...queue.candidates.map((preference) => preference.jdId), ...running.map((nomination) => nomination.jdId)],
      seatsByJd(nominations),
      campaign.config.k,
    );
    const latest = rounds.at(-1);
    const review = latest?.status === 'PUBLISHED' ? await this.reviewPending(tx, campaign.id, latest.roundNo, nominations) : { pending: 0, dueAt: null };
    const next = latest ? latest.roundNo + 1 : null;
    const blockers = supplementaryBlockers({
      phaseAllowed: AFTER_ALLOCATION_PHASES.includes(campaign.status),
      latestRound: latest ? { roundNo: latest.roundNo, published: latest.status === 'PUBLISHED' } : null,
      nextOpened: opened.some((round) => round.roundNo === next),
      rMax: campaign.config.r_max,
      reviewPending: review.pending,
      queueSize: queue.students.length,
      candidateJdIds: queue.candidates.map((preference) => String(preference.jdId)),
      capacity: capacity.rows,
    });
    return {
      campaign,
      rounds,
      opened,
      nominations,
      queue,
      capacity,
      review,
      supplementRequested: await this.gates.get().supplementRequestedJdIds(campaign.id),
      blockers,
      studentIds: [...new Set(rows.map((row) => row.studentId))],
    };
  }

  /**
   * GĐ10 step 1: nominations of the newest round still NOMINATED before HR's deadline for their JD
   * (`review` owns the deadlines, CONTEXT D65), and the last of those deadlines. One past it no
   * longer blocks: its seat stays counted in C_j(r) (CONTEXT D67).
   */
  private async reviewPending(
    tx: DbTx,
    campaignId: number,
    roundNo: number,
    nominations: readonly CampaignNominationRecord[],
  ): Promise<{ pending: number; dueAt: Date | null }> {
    const waiting = nominations.filter((nomination) => nomination.roundNo === roundNo && nomination.status === 'NOMINATED');
    if (waiting.length === 0) return { pending: 0, dueAt: null };
    const round = await this.repository.latestPublishedRound(tx, campaignId);
    if (!round) return { pending: 0, dueAt: null };
    const deadlines = await this.gates
      .get()
      .deadlinesOf({ roundId: round.id, campaignId, publishedAt: round.publishedAt }, [...new Set(waiting.map((n) => n.jdId))]);
    const now = this.clock.now().getTime();
    let dueAt: Date | null = null;
    let pending = 0;
    for (const nomination of waiting) {
      const due = deadlines.get(nomination.jdId);
      // A JD without a deadline is still waiting: never open over HR's head by mistake.
      if (due && due.getTime() <= now) continue;
      pending += 1;
      if (due && (!dueAt || due > dueAt)) dueAt = due;
    }
    return { pending, dueAt };
  }

  /** AC-1 (CONTEXT D67): in the app only, written in `tx`. */
  private async notifyQueue(
    tx: DbTx,
    campaign: CampaignSettings,
    roundNo: number,
    studentIds: readonly number[],
  ): Promise<PendingNotifications | null> {
    const userIds = [...(await this.users.userIdsByStudent(studentIds)).values()].flat();
    if (userIds.length === 0) return null;
    return this.notifications.notify(
      {
        type: 'SUPPLEMENTARY_ROUND_OPENED',
        payload: { campaignId: campaign.id, campaignName: campaign.name, roundNo },
        userIds,
        channels: ['IN_APP'],
        dedupeKey: DEDUPE_KEYS.supplementaryRoundOpened(campaign.id, roundNo),
      },
      { tx },
    );
  }

  private async toView(facts: Facts): Promise<SupplementaryOverview> {
    const { campaign, rounds, opened, nominations, queue, capacity, review, blockers } = facts;
    const latest = rounds.at(-1) ?? null;
    const rMax = campaign.config.r_max;
    const nextNo = latest?.status === 'PUBLISHED' && latest.roundNo < rMax ? latest.roundNo + 1 : null;
    const nextOpened = opened.find((round) => round.roundNo === nextNo);

    const running = nominations.filter((nomination) => RUNNING_NOMINATION_STATES.has(nomination.status));
    const placed = new Set(nominations.filter((nomination) => nomination.status === 'ACCEPTED').map((n) => n.studentId));
    const unplacedIds = facts.studentIds.filter((studentId) => !placed.has(studentId));
    const records = await this.students.allocationRecords([...unplacedIds, ...running.map((nomination) => nomination.studentId)]);
    const unplaced: UnplacedStudent[] = unplacedIds
      .map((studentId) => ({ studentId, studentCode: records.get(studentId)?.studentCode ?? '', fullName: records.get(studentId)?.fullName ?? '' }))
      .sort(byStudentCode);
    const runningView: RunningNomination[] = running.map((nomination) => ({
      nominationId: nomination.id,
      roundNo: nomination.roundNo,
      studentId: nomination.studentId,
      studentCode: records.get(nomination.studentId)?.studentCode ?? '',
      fullName: records.get(nomination.studentId)?.fullName ?? '',
      jdId: nomination.jdId,
      jdTitle: capacity.jds.get(nomination.jdId)?.title ?? `JD #${nomination.jdId}`,
      status: nomination.status,
    }));
    const close = closeBlockers({
      phaseAllowed: AFTER_ALLOCATION_PHASES.includes(campaign.status),
      publishedRounds: rounds.filter((round) => round.status === 'PUBLISHED').length,
      draftRound: rounds.some((round) => round.status === 'DRAFT'),
      runningNominations: running.length,
    });

    return {
      campaignId: campaign.id,
      campaignStatus: campaign.status,
      campaignRowVersion: campaign.rowVersion,
      rMax,
      roundsRun: rounds.length,
      roundsLeft: Math.max(0, rMax - rounds.length),
      latestRound: latest,
      nextRound: nextNo === null ? null : { roundNo: nextNo, opened: nextOpened !== undefined, openedAt: nextOpened?.openedAt.toISOString() ?? null },
      queue: { students: queue.students.length, demoted: queue.demoted.size, excluded: queue.excluded.size },
      jds: capacity.rows
        .filter((row) => row.capacity > 0)
        .map((row) => {
          const jd = capacity.jds.get(Number(row.jdId))!;
          return {
            jdId: jd.jdId,
            title: jd.title,
            companyName: jd.companyName,
            quota: row.quota,
            accepted: row.accepted,
            inProcess: row.inProcess,
            capacity: row.capacity,
            supplementRequested: facts.supplementRequested.has(jd.jdId),
          };
        })
        .sort((a, b) => a.title.localeCompare(b.title, 'vi') || a.jdId - b.jdId),
      open: {
        allowed: blockers.length === 0,
        blockers,
        reviewPending: review.pending,
        reviewDueAt: review.dueAt?.toISOString() ?? null,
      },
      close: { allowed: close.length === 0, blockers: close, running: runningView, unplaced },
    };
  }
}

const byStudentCode = (a: { studentCode: string; studentId: number }, b: { studentCode: string; studentId: number }) =>
  (a.studentCode < b.studentCode ? -1 : a.studentCode > b.studentCode ? 1 : 0) || a.studentId - b.studentId;
