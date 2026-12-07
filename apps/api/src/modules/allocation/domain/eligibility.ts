// BR-07 (US-5.2 AC-2, CONTEXT D73): only a pair whose test was taken with S_test ≥ θ_test enters
// the engine. The hard filter and θ_cv no longer keep a pair out: the student chose the JD, and a
// low S_cv already lowers S_final. Every other preference is kept with its reasons, for the
// snapshot (BR-17) and for "why am I not at A?" (NFR-4). Scores are integers ×100.

import { InvalidAllocationInputError } from './errors.js';
import type { JdId, StudentId } from './types.js';

/**
 * Codes of `ALLOCATION_EXCLUSION_REASONS` (@srm/shared), repeated here: the domain imports nothing.
 * HARD_FILTER and BELOW_THETA_CV are only in snapshots of rounds before CONTEXT D73.
 */
export type ExclusionReason = 'HARD_FILTER' | 'BELOW_THETA_CV' | 'BELOW_THETA_TEST' | 'TEST_NOT_TAKEN';

/** One preference of a student as the round reads it. */
export interface CandidatePair {
  studentId: StudentId;
  jdId: JdId;
  /** NV rank of the student, 1 first. */
  preferenceRank: number;
  /** `match_results.eligible` of the pair and the codes of its `ineligible_reasons`; kept in the snapshot, no longer a reason. */
  hardFilter: { eligible: boolean; codes: string[] };
  /** ×100; null while the pair is not scored yet. */
  sCv: number | null;
  /** ×100; null when the test was never taken (the preference is CLOSED, BR-06). */
  sTest: number | null;
  /** ×100; null before grading. */
  sFinal: number | null;
}

export interface Thresholds {
  /** θ_cv ×100: stored with the snapshot (BR-17), no longer a reason (CONTEXT D73). */
  thetaCv: number;
  /** θ_test ×100. */
  thetaTest: number;
}

export interface ExcludedPair extends CandidatePair {
  /** At least one, in the order of `ExclusionReason`. */
  reasons: ExclusionReason[];
}

export interface Eligibility {
  eligible: CandidatePair[];
  excluded: ExcludedPair[];
}

/** The reasons BR-07 keeps a pair out of the engine; empty when it may be nominated. */
export function exclusionReasons(pair: CandidatePair, thresholds: Thresholds): ExclusionReason[] {
  const reasons: ExclusionReason[] = [];
  // A graded preference always has its S_cv (S_final is computed from it); `filterEligible`
  // refuses one that has none.
  if (pair.sTest === null) reasons.push('TEST_NOT_TAKEN');
  else if (pair.sTest < thresholds.thetaTest) reasons.push('BELOW_THETA_TEST');
  return reasons;
}

/** Splits the preferences by BR-07, keeping their order. An eligible pair always has its S_cv and S_final. */
export function filterEligible(pairs: readonly CandidatePair[], thresholds: Thresholds): Eligibility {
  const eligible: CandidatePair[] = [];
  const excluded: ExcludedPair[] = [];
  for (const pair of pairs) {
    const reasons = exclusionReasons(pair, thresholds);
    if (reasons.length > 0) excluded.push({ ...pair, reasons });
    else if (pair.sFinal === null || pair.sCv === null) {
      throw new InvalidAllocationInputError(`pair ${pair.studentId} × ${pair.jdId} is eligible without S_cv or S_final`);
    } else eligible.push(pair);
  }
  return { eligible, excluded };
}
