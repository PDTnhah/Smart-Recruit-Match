// NFR-4 (US-5.2 AC-13): "why am I not at A?". For each preference a student ranked above the JD
// they hold (every preference when they hold none), the reason, read from the round's snapshot and
// its nominations alone. The center sees the figures behind it; the student sees only the reason
// and their own score (PRD › Personas). A round of the global assignment (US-5.9, CONTEXT D77)
// ignores the order of preferences, so every preference but the one held is explained, from the
// engine's stored result; on request, with the exact loss of total S_final (`forcedPairLoss`).

import type { AllocationAlgorithm } from '@srm/shared';
import { compareRankKeys } from './compare.js';
import type { ExclusionReason } from './eligibility.js';
import { forcedPairLoss } from './global-assignment.js';
import { type AllocationInputSnapshot, snapshotToEngineInput, type StoredEngineResult } from './snapshot.js';
import type { JdId, RankKey, StudentId } from './types.js';

/** Codes of `ALLOCATION_OUTCOME_REASONS` (@srm/shared). */
export type OutcomeReason =
  | 'FULL_WITH_HIGHER_RANKED'
  | 'ZERO_CAPACITY'
  | 'NOT_ELIGIBLE'
  | 'DEMOTED'
  | 'MANUAL_ADJUSTMENT'
  | 'GLOBAL_OPTIMUM';

/** The engine a round ran and its own result (`round.engineResult`); omitted, Deferred Acceptance. */
export interface RoundEngine {
  algorithm: AllocationAlgorithm;
  result: StoredEngineResult;
}

export interface OutcomeItem {
  jdId: JdId;
  preferenceRank: number;
  reason: OutcomeReason;
  /** With NOT_ELIGIBLE: the rules of BR-07 the pair failed. */
  exclusionReasons: ExclusionReason[];
  /** The student's S_final ×100 at the JD; null when the pair has none. */
  sFinal: number | null;
  capacity: number;
  held: number;
  /** The lowest-ranked student the JD holds; null when it holds nobody. */
  lowestHeld: { studentId: StudentId; studentCode: string; sFinal: number } | null;
  /**
   * GLOBAL_OPTIMUM with `withLoss` only: by how much (S_final ×100) the round's best total falls when
   * the student must hold the JD; 0 for a tie. Null otherwise.
   */
  loss: number | null;
}

export interface Outcome {
  studentId: StudentId;
  nominatedJdId: JdId | null;
  items: OutcomeItem[];
}

/** What the student may see of an outcome: no other student's score or rank. */
export interface StudentOutcome {
  nominatedJdId: JdId | null;
  items: Pick<OutcomeItem, 'jdId' | 'preferenceRank' | 'reason' | 'exclusionReasons' | 'sFinal'>[];
}

/**
 * `held` is the round's nominations as they stand, after any manual adjustment: by JD, the
 * students it holds. A preference the engine would have given (a free seat, or a holder the student
 * outranks) is not at the student only because the center changed the draft: MANUAL_ADJUSTMENT.
 */
export function explainOutcome(
  snapshot: AllocationInputSnapshot,
  held: ReadonlyMap<JdId, readonly StudentId[]>,
  studentId: StudentId,
  engine?: RoundEngine,
  /** Global assignment only: solve again for each GLOBAL_OPTIMUM item's loss (the center's explanation). */
  options: { withLoss?: boolean } = {},
): Outcome {
  const keyAt = new Map<string, RankKey>(snapshot.pairs.map((pair) => [`${pair.jdId}:${pair.studentId}`, pair.rankKey]));
  const capacityOf = new Map(snapshot.capacity.map((row) => [row.jdId, row.capacity]));
  const nominatedJdId = [...held].find(([, students]) => students.includes(studentId))?.[0] ?? null;

  const preferences = [
    ...snapshot.pairs.filter((pair) => pair.studentId === studentId).map((pair) => ({ ...pair, excluded: null })),
    ...snapshot.excluded.filter((pair) => pair.studentId === studentId).map((pair) => ({ ...pair, excluded: pair })),
  ].sort((a, b) => a.preferenceRank - b.preferenceRank);
  const heldRank = preferences.find((pair) => pair.jdId === nominatedJdId)?.preferenceRank ?? Number.POSITIVE_INFINITY;
  const global = engine?.algorithm === 'GLOBAL_OPTIMIZATION' ? globalContext(snapshot, engine.result, options.withLoss === true) : null;

  const items = preferences
    .filter((pair) => (global ? pair.jdId !== nominatedJdId : pair.preferenceRank < heldRank))
    .map((pair): OutcomeItem => {
      const holders = held.get(pair.jdId) ?? [];
      const capacity = capacityOf.get(pair.jdId) ?? 0;
      const lowest = lowestOf(holders, (student) => keyAt.get(`${pair.jdId}:${student}`));
      const base = {
        jdId: pair.jdId,
        preferenceRank: pair.preferenceRank,
        capacity,
        held: holders.length,
        lowestHeld: lowest ? { studentId: lowest.studentId, studentCode: lowest.key.studentCode, sFinal: lowest.key.sFinal } : null,
        loss: null,
      };
      if (pair.excluded) {
        return { ...base, reason: 'NOT_ELIGIBLE', exclusionReasons: [...pair.excluded.reasons], sFinal: pair.excluded.sFinal };
      }
      const own = pair.rankKey;
      if (global) {
        const { reason, loss } = global.reasonAt(studentId, pair.jdId, capacity, holders.length);
        return { ...base, reason, loss, exclusionReasons: [], sFinal: own.sFinal };
      }
      return { ...base, reason: reasonAt(own, holders.length, capacity, lowest?.key), exclusionReasons: [], sFinal: own.sFinal };
    });

  return { studentId, nominatedJdId, items };
}

export function studentOutcome(outcome: Outcome): StudentOutcome {
  return {
    nominatedJdId: outcome.nominatedJdId,
    items: outcome.items.map(({ jdId, preferenceRank, reason, exclusionReasons, sFinal }) => ({
      jdId,
      preferenceRank,
      reason,
      exclusionReasons: [...exclusionReasons],
      sFinal,
    })),
  };
}

/**
 * Reasons of a global-assignment round, against the engine's own result: the engine put the student
 * at the JD, or the JD has a seat the engine had filled (only an adjustment keeps the student out),
 * the JD's seats went to students who are not demoted
 * (BR-16: phase 1 comes first), or holding the pair would not raise the total (GLOBAL_OPTIMUM).
 */
function globalContext(snapshot: AllocationInputSnapshot, result: StoredEngineResult, withLoss: boolean) {
  const engineHeld = new Map(result.held.map((row) => [row.jdId, row.students]));
  let input: ReturnType<typeof snapshotToEngineInput> | undefined;
  const lossAt = (studentId: StudentId, jdId: JdId): number | null => {
    if (!withLoss) return null;
    input ??= snapshotToEngineInput(snapshot);
    return forcedPairLoss(input, studentId, jdId);
  };
  // As `globalAssignment` splits its phases: a student with one demoted pair is demoted (BR-16).
  const demoted = new Set(snapshot.pairs.filter((pair) => pair.rankKey.demoted).map((pair) => pair.studentId));
  const regularHeld = (jdId: JdId) => (engineHeld.get(jdId) ?? []).filter((student) => !demoted.has(student)).length;
  return {
    reasonAt(studentId: StudentId, jdId: JdId, capacity: number, holders: number): { reason: OutcomeReason; loss: number | null } {
      if (capacity === 0) return { reason: 'ZERO_CAPACITY', loss: null };
      const engineHolders = engineHeld.get(jdId) ?? [];
      // The engine put the student here, or an adjustment freed a seat the engine had filled.
      if (engineHolders.includes(studentId) || holders < engineHolders.length) return { reason: 'MANUAL_ADJUSTMENT', loss: null };
      const isDemoted = demoted.has(studentId);
      if (isDemoted && regularHeld(jdId) >= capacity) return { reason: 'DEMOTED', loss: null };
      return { reason: 'GLOBAL_OPTIMUM', loss: lossAt(studentId, jdId) };
    },
  };
}

function reasonAt(own: RankKey, holders: number, capacity: number, lowest: RankKey | undefined): OutcomeReason {
  if (capacity === 0) return 'ZERO_CAPACITY';
  // A free seat, or a holder ranked below the student: the engine would have placed the student.
  if (holders < capacity || lowest === undefined || compareRankKeys(own, lowest) < 0) return 'MANUAL_ADJUSTMENT';
  // BR-16: ranked below the lowest holder only because of the demotion.
  if (own.demoted && !lowest.demoted && compareRankKeys({ ...own, demoted: false }, lowest) < 0) return 'DEMOTED';
  return 'FULL_WITH_HIGHER_RANKED';
}

/**
 * The lowest-ranked of `students` by their rank keys at the JD. A holder with no key there (added
 * by hand outside BR-07, which the service refuses) is skipped.
 */
function lowestOf(
  students: readonly StudentId[],
  keyOf: (student: StudentId) => RankKey | undefined,
): { studentId: StudentId; key: RankKey } | undefined {
  let lowest: { studentId: StudentId; key: RankKey } | undefined;
  for (const studentId of students) {
    const key = keyOf(studentId);
    if (key && (!lowest || compareRankKeys(key, lowest.key) > 0)) lowest = { studentId, key };
  }
  return lowest;
}
