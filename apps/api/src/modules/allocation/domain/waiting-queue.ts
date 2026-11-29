// The waiting queue of a supplementary round (PRD GĐ10, US-5.5, CONTEXT D66, D67). Pure: the
// caller passes the campaign's nominations of published rounds and its preferences, and gets who the
// next round considers, at which JDs, how many seats each JD has left and what keeps the center
// from opening the round or closing the campaign.

import { compareCodeUnits } from './compare.js';
import type { JdId, StudentId } from './types.js';

/** Codes of `NOMINATION_STATES` (@srm/shared), repeated here: the domain imports nothing. */
export type NominationState =
  | 'NOMINATED'
  | 'INTERVIEW'
  | 'HR_REJECTED'
  | 'PASSED'
  | 'RESERVE'
  | 'INTERVIEW_FAILED'
  | 'ACCEPTED'
  | 'DECLINED'
  | 'CLOSED';

/** BR-08: a student has at most one nomination in these states. */
export const RUNNING_NOMINATION_STATES: ReadonlySet<NominationState> = new Set(['NOMINATED', 'INTERVIEW', 'PASSED', 'RESERVE']);

/**
 * "Đang trong quy trình" of C_j(r): the running nominations, those still waiting for HR included,
 * so a JD whose HR has not answered yet gets no more than its share (CONTEXT D67).
 */
export const IN_PROCESS_STATES: ReadonlySet<NominationState> = RUNNING_NOMINATION_STATES;

/** `campaigns.config.offer_decline_policy` (Q4, BR-16, CONTEXT D66). */
export type DeclinePolicy = 'DEMOTE' | 'EXCLUDE';

/** A nomination of a published round of the campaign. */
export interface CampaignNomination {
  id: number;
  studentId: StudentId;
  jdId: JdId;
  status: NominationState;
}

/** A preference as the queue reads it; `status` is the application status (`WAITING_NEXT_ROUND`…). */
export interface QueuePreference {
  studentId: StudentId;
  jdId: JdId;
  status: string;
}

/** A pair nominated before that ended (BR-12): never nominated again. */
export interface EndedPair {
  studentId: StudentId;
  jdId: JdId;
  nominationId: number;
  status: NominationState;
}

export interface NextRoundQueue<P extends QueuePreference> {
  /** The preferences the next round ranks, in the order given. */
  candidates: P[];
  /** Students with at least one candidate, in StudentId order. */
  students: StudentId[];
  /** BR-16 DEMOTE: students of the round who declined or let an offer expire, with those nominations. */
  demoted: Map<StudentId, number[]>;
  /** BR-16 EXCLUDE: students who would be in the queue but are not considered any more. */
  excluded: Map<StudentId, number[]>;
  /** BR-12: the ended pairs of the round's students. */
  endedPairs: EndedPair[];
}

export const pairKey = (studentId: StudentId, jdId: JdId): string => `${studentId}:${jdId}`;

/**
 * GĐ10 step 3: the next round considers students with no running nomination (BR-08) and no accepted
 * offer (BR-15), at the preferences still waiting for a round (`WAITING_NEXT_ROUND`), never at a JD
 * they were nominated to before (BR-12). A student with a declined or expired offer (DECLINED) ranks
 * last (`DEMOTE`) or is left out (`EXCLUDE`) for every remaining round (CONTEXT D66).
 */
export function nextRoundQueue<P extends QueuePreference>(
  nominations: readonly CampaignNomination[],
  preferences: readonly P[],
  policy: DeclinePolicy,
): NextRoundQueue<P> {
  const busy = new Set<StudentId>();
  const declined = new Map<StudentId, number[]>();
  const nominated = new Set<string>();
  for (const nomination of nominations) {
    nominated.add(pairKey(nomination.studentId, nomination.jdId));
    if (RUNNING_NOMINATION_STATES.has(nomination.status) || nomination.status === 'ACCEPTED') busy.add(nomination.studentId);
    if (nomination.status === 'DECLINED') declined.set(nomination.studentId, [...(declined.get(nomination.studentId) ?? []), nomination.id]);
  }

  const waiting = preferences.filter(
    (preference) =>
      preference.status === 'WAITING_NEXT_ROUND' &&
      !busy.has(preference.studentId) &&
      !nominated.has(pairKey(preference.studentId, preference.jdId)),
  );
  const excluded = new Map<StudentId, number[]>();
  const demoted = new Map<StudentId, number[]>();
  for (const studentId of new Set(waiting.map((preference) => preference.studentId))) {
    const ids = declined.get(studentId);
    if (!ids) continue;
    (policy === 'EXCLUDE' ? excluded : demoted).set(studentId, [...ids].sort((a, b) => a - b));
  }
  const candidates = waiting.filter((preference) => !excluded.has(preference.studentId));
  const students = [...new Set(candidates.map((preference) => preference.studentId))].sort(compareCodeUnits);
  const inRound = new Set(students);
  const endedPairs = nominations
    .filter((nomination) => inRound.has(nomination.studentId))
    .map(({ id, studentId, jdId, status }) => ({ studentId, jdId, nominationId: id, status }))
    .sort((a, b) => compareCodeUnits(a.studentId, b.studentId) || a.nominationId - b.nominationId);
  return { candidates, students, demoted, excluded, endedPairs };
}

/** Of one JD, for C_j(r) (PRD GĐ10). */
export interface SeatCount {
  /** ACCEPTED. */
  accepted: number;
  /** NOMINATED, INTERVIEW, PASSED, RESERVE (CONTEXT D67). */
  inProcess: number;
}

/** Accepted and in-process nominations per JD; a JD with none is missing (both 0). */
export function seatCounts(nominations: readonly CampaignNomination[]): Map<JdId, SeatCount> {
  const counts = new Map<JdId, SeatCount>();
  for (const nomination of nominations) {
    const count = counts.get(nomination.jdId) ?? { accepted: 0, inProcess: 0 };
    if (nomination.status === 'ACCEPTED') count.accepted += 1;
    else if (IN_PROCESS_STATES.has(nomination.status)) count.inProcess += 1;
    else continue;
    counts.set(nomination.jdId, count);
  }
  return counts;
}

/** Codes of `SUPPLEMENTARY_BLOCKERS` (@srm/shared), in the order they are reported. */
export type SupplementaryBlocker =
  | 'CAMPAIGN_PHASE'
  | 'LATEST_ROUND_NOT_PUBLISHED'
  | 'ROUND_ALREADY_OPEN'
  | 'R_MAX_REACHED'
  | 'REVIEW_PENDING'
  | 'QUEUE_EMPTY'
  | 'NO_CAPACITY';

export interface SupplementaryState {
  /** The campaign is in ALLOCATION_REVIEW or SUPPLEMENTARY. */
  phaseAllowed: boolean;
  /** The newest round of the campaign; null before round 1. */
  latestRound: { roundNo: number; published: boolean } | null;
  /** The round after `latestRound` is already open (not run yet). */
  nextOpened: boolean;
  /** `campaigns.config.r_max`. */
  rMax: number;
  /** Nominations of the newest round still NOMINATED before HR's deadline. */
  reviewPending: number;
  /** Students the next round would consider. */
  queueSize: number;
  /** JDs the queue's candidate preferences name. */
  candidateJdIds: readonly string[];
  /** C_j(r) by JD; may list JDs nobody in the queue ranked. */
  capacity: readonly { jdId: string; capacity: number }[];
}

/** AC-1, AC-5: why round `latestRound + 1` cannot be opened now; empty when it can. */
export function supplementaryBlockers(state: SupplementaryState): SupplementaryBlocker[] {
  const blockers: SupplementaryBlocker[] = [];
  if (!state.phaseAllowed) blockers.push('CAMPAIGN_PHASE');
  const latest = state.latestRound;
  if (!latest?.published) {
    blockers.push('LATEST_ROUND_NOT_PUBLISHED');
    return blockers;
  }
  if (latest.roundNo + 1 > state.rMax) blockers.push('R_MAX_REACHED');
  else if (state.nextOpened) blockers.push('ROUND_ALREADY_OPEN');
  if (state.reviewPending > 0) blockers.push('REVIEW_PENDING');
  if (state.queueSize === 0) {
    blockers.push('QUEUE_EMPTY');
  } else {
    // A seat on a JD nobody in the queue ranked places no one: the round would nominate nobody.
    const ranked = new Set(state.candidateJdIds);
    if (!state.capacity.some((row) => row.capacity > 0 && ranked.has(row.jdId))) blockers.push('NO_CAPACITY');
  }
  return blockers;
}

/** Codes of `CAMPAIGN_CLOSE_BLOCKERS` (@srm/shared). */
export type CloseBlocker = 'CAMPAIGN_PHASE' | 'NO_PUBLISHED_ROUND' | 'DRAFT_ROUND' | 'ACTIVE_NOMINATIONS';

/** AC-7 (CONTEXT D67): why the campaign cannot be closed now; empty when it can. */
export function closeBlockers(state: {
  phaseAllowed: boolean;
  publishedRounds: number;
  draftRound: boolean;
  runningNominations: number;
}): CloseBlocker[] {
  const blockers: CloseBlocker[] = [];
  if (!state.phaseAllowed) blockers.push('CAMPAIGN_PHASE');
  if (state.publishedRounds === 0) blockers.push('NO_PUBLISHED_ROUND');
  if (state.draftRound) blockers.push('DRAFT_ROUND');
  if (state.runningNominations > 0) blockers.push('ACTIVE_NOMINATIONS');
  return blockers;
}
