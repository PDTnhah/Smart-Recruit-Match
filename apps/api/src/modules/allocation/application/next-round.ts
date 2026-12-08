import type { JobDescriptionStatus } from '@srm/shared';
import { type AllocationJd, JdService } from '../../company/index.js';
import {
  computeCapacity,
  type DeclinePolicy,
  nextRoundQueue,
  type SeatCount,
  seatCounts,
  type SnapshotCapacity,
  type SnapshotQueue,
} from '../domain/index.js';
import type { CampaignNominationRecord } from '../infrastructure/allocation-round.repository.js';

// Inputs of the round after the newest published one (PRD GĐ10, US-5.5, CONTEXT D66, D67): the
// domain's waiting queue with the numeric ids of the tables, and C_j(r) of every JD. Shared by the
// run of round r, the overview and the opening of a supplementary round, so all three agree.

/** JDs that still take students; any other has capacity 0 (BR-02). */
export const JD_TAKING_STUDENTS: ReadonlySet<JobDescriptionStatus> = new Set(['APPROVED', 'RECRUITING']);

export interface WaitingQueue<P> {
  /** Preferences the round ranks, in the order given. */
  candidates: P[];
  /** Students with at least one candidate, by id. */
  students: number[];
  /** BR-16 DEMOTE: students of the round with the nominations they declined. */
  demoted: Map<number, number[]>;
  /** BR-16 EXCLUDE: students left out, with those nominations. */
  excluded: Map<number, number[]>;
  /** What the round's snapshot keeps of it (BR-17). */
  snapshot: SnapshotQueue;
}

/** `nextRoundQueue` of the domain over the campaign's nominations and preferences. */
export function waitingQueueOf<P extends { studentId: number; jdId: number; status: string }>(
  nominations: readonly CampaignNominationRecord[],
  preferences: readonly P[],
  policy: DeclinePolicy,
): WaitingQueue<P> {
  const result = nextRoundQueue(
    nominations.map((nomination) => ({
      id: nomination.id,
      studentId: String(nomination.studentId),
      jdId: String(nomination.jdId),
      status: nomination.status,
    })),
    preferences.map((preference) => ({
      studentId: String(preference.studentId),
      jdId: String(preference.jdId),
      status: preference.status,
      preference,
    })),
    policy,
  );
  const byStudent = (map: ReadonlyMap<string, number[]>) => [...map].map(([studentId, nominationIds]) => ({ studentId, nominationIds }));
  return {
    candidates: result.candidates.map((candidate) => candidate.preference),
    students: result.students.map(Number),
    demoted: new Map([...result.demoted].map(([studentId, ids]) => [Number(studentId), ids])),
    excluded: new Map([...result.excluded].map(([studentId, ids]) => [Number(studentId), ids])),
    snapshot: { policy, demoted: byStudent(result.demoted), excluded: byStudent(result.excluded), endedPairs: result.endedPairs },
  };
}

/** Accepted and in-process nominations per JD id. */
export function seatsByJd(nominations: readonly CampaignNominationRecord[]): Map<number, SeatCount> {
  const counts = seatCounts(
    nominations.map((nomination) => ({
      id: nomination.id,
      studentId: String(nomination.studentId),
      jdId: String(nomination.jdId),
      status: nomination.status,
    })),
  );
  return new Map([...counts].map(([jdId, count]) => [Number(jdId), count]));
}

export interface RoundCapacity {
  /** By JD id. */
  rows: SnapshotCapacity[];
  jds: Map<number, AllocationJd>;
}

/**
 * C_j(r) of every approved JD of the campaign and of `jdIds`: `computeCapacity(quota, accepted,
 * inProcess, k)` with the counts of published rounds (none in round 1); 0 for a JD no longer taking
 * students.
 */
export async function roundCapacity(
  jds: JdService,
  campaignId: number,
  jdIds: readonly number[],
  seats: ReadonlyMap<number, SeatCount>,
  k: number,
): Promise<RoundCapacity> {
  const approved = await jds.listApprovedForMatching(campaignId);
  const records = await jds.listAllocationJds([...new Set([...jdIds, ...approved.map((jd) => jd.jdId)])]);
  const rows = records.map((jd) => {
    const components = { quota: jd.quota, ...(seats.get(jd.jdId) ?? { accepted: 0, inProcess: 0 }), k };
    return {
      jdId: String(jd.jdId),
      capacity: JD_TAKING_STUDENTS.has(jd.status) ? computeCapacity(components) : 0,
      ...components,
      jdStatus: jd.status,
    };
  });
  return { rows, jds: new Map(records.map((jd) => [jd.jdId, jd])) };
}
