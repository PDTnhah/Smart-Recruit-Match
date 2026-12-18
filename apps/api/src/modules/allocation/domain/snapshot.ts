// BR-17 (US-5.2 AC-3): a round keeps what it ran on, so it can be run again with the same result
// when a student complains. The snapshot holds IDs, student codes and numbers only, never a name or
// an email; arrays are sorted and `canonicalJson` sorts keys, so the same input always serializes
// to the same text.

import type { AllocationAlgorithm } from '@srm/shared';
import { buildCompareAt, buildRankKeyAt, compareCodeUnits } from './compare.js';
import type { ExclusionReason } from './eligibility.js';
import { InvalidAllocationInputError } from './errors.js';
import type {
  AllocationResult,
  AssignmentDuals,
  GlobalAssignmentInput,
  GlobalAssignmentResult,
  JdId,
  Price,
  RankKey,
  StudentId,
} from './types.js';
import type { DeclinePolicy, NominationState } from './waiting-queue.js';

/** The AI result an input rests on (BR-17, AGENTS › Invariant 12). */
export interface AiProvenance {
  model: string;
  promptVersion: string;
}

/** A pair the engine ranks: an eligible preference with its rank key at the JD. */
export interface SnapshotPair {
  studentId: StudentId;
  jdId: JdId;
  preferenceRank: number;
  /** `preferences.id` of the pair: a nomination refers to it. */
  preferenceId: number;
  rankKey: RankKey;
  /** The Matching Agent's result S_cv came from; null when it had no LLM part. */
  matching: AiProvenance | null;
  /** The Grader passes of the test's essays, distinct, sorted; empty without an essay graded by AI. */
  grading: AiProvenance[];
}

/** A preference BR-07 kept out, with why (AC-2) and what scores it had (×100). */
export interface SnapshotExclusion {
  studentId: StudentId;
  jdId: JdId;
  preferenceRank: number;
  reasons: ExclusionReason[];
  /** Codes of the pair's `ineligible_reasons` (`MAJOR_NOT_ALLOWED`…); empty when it passed. */
  hardFilterCodes: string[];
  sCv: number | null;
  sTest: number | null;
  sFinal: number | null;
}

/**
 * C_j and what it was computed from (PRD GĐ10: ⌈(quota − accepted) × k⌉ − inProcess); `inProcess`
 * counts NOMINATED, INTERVIEW, PASSED and RESERVE of published rounds (CONTEXT D67), 0 in round 1.
 */
export interface SnapshotCapacity {
  jdId: JdId;
  capacity: number;
  quota: number;
  accepted: number;
  inProcess: number;
  k: number;
  /** The JD's status when the round ran; one that takes no student has capacity 0. */
  jdStatus: string;
}

/**
 * Who a supplementary round considered and why (US-5.5 AC-3, BR-12, BR-16); absent in round 1.
 * Every list by student, then nomination id.
 */
export interface SnapshotQueue {
  /** `campaigns.config.offer_decline_policy` as the round read it. */
  policy: DeclinePolicy;
  /** DEMOTE: students ranked after every other, with the nominations they declined or let expire. */
  demoted: { studentId: StudentId; nominationIds: number[] }[];
  /** EXCLUDE: students left out of the round, with those nominations. */
  excluded: { studentId: StudentId; nominationIds: number[] }[];
  /** Pairs of the round's students nominated before, which ended and are not nominated again. */
  endedPairs: { studentId: StudentId; jdId: JdId; nominationId: number; status: NominationState }[];
}

export interface AllocationInputSnapshot {
  roundNo: number;
  /** By student, then NV rank: each student's valid preferences in order. */
  pairs: SnapshotPair[];
  /** By student, then NV rank. */
  excluded: SnapshotExclusion[];
  /** By JD. */
  capacity: SnapshotCapacity[];
  /** Rounds 2 and up (US-5.5). */
  queue?: SnapshotQueue;
}

/** `campaigns.config` as the round read it (θ_cv, θ_test, α, β, k, N_NV…) and the system version. */
export interface AllocationConfigSnapshot {
  config: Record<string, unknown>;
  systemVersion: string;
}

/** The engine's own output, before any manual adjustment, as JSON. */
export interface StoredEngineResult {
  /** By JD; each list best-ranked first. */
  held: { jdId: JdId; students: StudentId[] }[];
  unassigned: StudentId[];
  /** Global assignment only (US-5.9): Σ of the held pairs, (S_final, S_test) ×100. */
  objective?: Price;
  /** Global assignment only: the dual prices, so the round is explained without solving it again. */
  duals?: StoredDuals;
}

/** `AssignmentDuals` as JSON: students by StudentId, JDs by JdId. */
export interface StoredDuals {
  students: { studentId: StudentId; price: Price }[];
  jds: { jdId: JdId; price: Price }[];
  demotedJds: { jdId: JdId; price: Price }[];
}

/**
 * The engine a round ran (US-5.9, BR-17), from its config snapshot. Rounds run before US-5.9 have no
 * `allocation_algorithm` there: they ran Deferred Acceptance.
 */
export function algorithmOf(configSnapshot: AllocationConfigSnapshot): AllocationAlgorithm {
  return configSnapshot.config.allocation_algorithm === 'GLOBAL_OPTIMIZATION' ? 'GLOBAL_OPTIMIZATION' : 'DEFERRED_ACCEPTANCE';
}

/** The stored prices back as maps; null for a Deferred Acceptance round. */
export function dualsOf(result: StoredEngineResult): AssignmentDuals | null {
  if (!result.duals) return null;
  return {
    students: new Map(result.duals.students.map((row) => [row.studentId, row.price])),
    jds: new Map(result.duals.jds.map((row) => [row.jdId, row.price])),
    demotedJds: new Map(result.duals.demotedJds.map((row) => [row.jdId, row.price])),
  };
}

const byStudentThenRank = (
  a: { studentId: StudentId; preferenceRank: number },
  b: { studentId: StudentId; preferenceRank: number },
) => compareCodeUnits(a.studentId, b.studentId) || a.preferenceRank - b.preferenceRank;

const byProvenance = (a: AiProvenance, b: AiProvenance) =>
  compareCodeUnits(a.model, b.model) || compareCodeUnits(a.promptVersion, b.promptVersion);

/** Sorts every list, so equal content gives an equal snapshot whatever order it was read in. */
export function buildInputSnapshot(input: AllocationInputSnapshot): AllocationInputSnapshot {
  const pairs = input.pairs
    .map((pair) => ({ ...pair, rankKey: { ...pair.rankKey }, grading: distinctProvenance(pair.grading) }))
    .sort(byStudentThenRank);
  const excluded = input.excluded
    .map((pair) => ({ ...pair, reasons: [...pair.reasons], hardFilterCodes: [...pair.hardFilterCodes].sort(compareCodeUnits) }))
    .sort(byStudentThenRank);
  const capacity = input.capacity.map((row) => ({ ...row })).sort((a, b) => compareCodeUnits(a.jdId, b.jdId));
  assertUnique(
    [...pairs, ...excluded].map((pair) => `${pair.studentId}:${pair.preferenceRank}`),
    'student has two preferences of one rank',
  );
  assertUnique(
    capacity.map((row) => row.jdId),
    'JD listed twice in capacity',
  );
  const queue = input.queue && {
    policy: input.queue.policy,
    demoted: sortedByStudent(input.queue.demoted),
    excluded: sortedByStudent(input.queue.excluded),
    endedPairs: input.queue.endedPairs
      .map((pair) => ({ ...pair }))
      .sort((a, b) => compareCodeUnits(a.studentId, b.studentId) || a.nominationId - b.nominationId),
  };
  return { roundNo: input.roundNo, pairs, excluded, capacity, ...(queue && { queue }) };
}

function sortedByStudent(list: readonly { studentId: StudentId; nominationIds: number[] }[]) {
  return list
    .map((entry) => ({ studentId: entry.studentId, nominationIds: [...entry.nominationIds].sort((a, b) => a - b) }))
    .sort((a, b) => compareCodeUnits(a.studentId, b.studentId));
}

export function buildConfigSnapshot(config: Record<string, unknown>, systemVersion: string): AllocationConfigSnapshot {
  return { config: sortKeys(config) as Record<string, unknown>, systemVersion };
}

/**
 * What the engine runs on, read from the snapshot alone: `replayRound` uses nothing else. Carries the
 * scores too (`rankKeyAt`), which only the global assignment reads.
 */
export function snapshotToEngineInput(snapshot: AllocationInputSnapshot): GlobalAssignmentInput {
  const preferences = new Map<StudentId, JdId[]>();
  const rankKeys = new Map<JdId, Map<StudentId, RankKey>>();
  for (const pair of [...snapshot.pairs].sort(byStudentThenRank)) {
    const list = preferences.get(pair.studentId);
    if (list) list.push(pair.jdId);
    else preferences.set(pair.studentId, [pair.jdId]);
    let keys = rankKeys.get(pair.jdId);
    if (!keys) {
      keys = new Map();
      rankKeys.set(pair.jdId, keys);
    }
    keys.set(pair.studentId, pair.rankKey);
  }
  return {
    preferences,
    capacity: new Map(snapshot.capacity.map((row) => [row.jdId, row.capacity])),
    compareAt: buildCompareAt(rankKeys),
    rankKeyAt: buildRankKeyAt(rankKeys),
  };
}

export function toStoredResult(result: AllocationResult | GlobalAssignmentResult): StoredEngineResult {
  const stored: StoredEngineResult = {
    held: [...result.held.entries()]
      .sort(([a], [b]) => compareCodeUnits(a, b))
      .map(([jdId, students]) => ({ jdId, students: [...students] })),
    unassigned: [...result.unassigned].sort(compareCodeUnits),
  };
  if (!('duals' in result)) return stored;
  const byKey = <K extends string>(prices: ReadonlyMap<K, Price>) =>
    [...prices].sort(([a], [b]) => compareCodeUnits(a, b)).map(([key, price]) => ({ key, price: { ...price } }));
  return {
    ...stored,
    objective: { ...result.objective },
    duals: {
      students: byKey(result.duals.students).map(({ key, price }) => ({ studentId: key, price })),
      jds: byKey(result.duals.jds).map(({ key, price }) => ({ jdId: key, price })),
      demotedJds: byKey(result.duals.demotedJds).map(({ key, price }) => ({ jdId: key, price })),
    },
  };
}

/** JSON with object keys sorted at every level; arrays keep their order. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value === null || typeof value !== 'object') return value;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, field]) => field !== undefined)
    .sort(([a], [b]) => compareCodeUnits(a, b));
  return Object.fromEntries(entries.map(([key, field]) => [key, sortKeys(field)]));
}

function distinctProvenance(list: readonly AiProvenance[]): AiProvenance[] {
  const seen = new Map<string, AiProvenance>();
  for (const item of list) seen.set(`${item.model}\u0000${item.promptVersion}`, { model: item.model, promptVersion: item.promptVersion });
  return [...seen.values()].sort(byProvenance);
}

function assertUnique(keys: readonly string[], message: string): void {
  const seen = new Set<string>();
  for (const key of keys) {
    if (seen.has(key)) throw new InvalidAllocationInputError(`${message}: ${key}`);
    seen.add(key);
  }
}
