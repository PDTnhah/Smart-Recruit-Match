// Allocation Engine (US-5.1): pure TypeScript, no framework, DB, AI, clock or randomness
// (AGENTS › Invariant 9). US-5.2, US-5.5 and the simulation of US-6.4 build the input and call it.

export { computeCapacity, type CapacityInput } from './capacity.js';
export { checkStability, type StabilityReport, type StabilityViolation } from './check-stability.js';
export { buildCompareAt, buildRankKeyAt, compareRankKeys } from './compare.js';
export { deferredAcceptance } from './deferred-acceptance.js';
export { InvalidAllocationInputError, NonStrictComparatorError } from './errors.js';
export { toCentiScore } from './score.js';
export type {
  AllocationInput,
  AllocationResult,
  AssignmentDuals,
  GlobalAssignmentInput,
  GlobalAssignmentResult,
  JdId,
  Price,
  RankKey,
  StudentId,
} from './types.js';
// Global assignment (US-5.9, CONTEXT D77): the other engine a campaign can choose, and its check.
export { checkOptimality, type OptimalityReport, type OptimalityViolation } from './check-optimality.js';
export { comparePrice, forcedPairLoss, globalAssignment, weightOf } from './global-assignment.js';
// Round inputs, snapshot and explanation (US-5.2): pure as well, read by the allocation service.
export {
  type CandidatePair,
  type Eligibility,
  type ExcludedPair,
  type ExclusionReason,
  exclusionReasons,
  filterEligible,
  type Thresholds,
} from './eligibility.js';
export {
  type AiProvenance,
  type AllocationConfigSnapshot,
  type AllocationInputSnapshot,
  algorithmOf,
  buildConfigSnapshot,
  buildInputSnapshot,
  canonicalJson,
  type SnapshotCapacity,
  type SnapshotExclusion,
  type SnapshotPair,
  type SnapshotQueue,
  snapshotToEngineInput,
  type StoredDuals,
  type StoredEngineResult,
  dualsOf,
  toStoredResult,
} from './snapshot.js';
export {
  explainOutcome,
  type Outcome,
  type OutcomeItem,
  type OutcomeReason,
  type RoundEngine,
  studentOutcome,
  type StudentOutcome,
} from './explain.js';
export { compareCodeUnits } from './compare.js';
// The close report of US-6.5: stability of a published round, AI results it rests on.
export { aiProvenanceOf, countBlockingPairs, totalSFinal } from './round-report.js';
// Supplementary rounds (US-5.5): the waiting queue, seats left, what blocks opening or closing.
export {
  type CampaignNomination,
  type CloseBlocker,
  closeBlockers,
  type DeclinePolicy,
  type EndedPair,
  IN_PROCESS_STATES,
  nextRoundQueue,
  type NextRoundQueue,
  type NominationState,
  pairKey,
  type QueuePreference,
  RUNNING_NOMINATION_STATES,
  type SeatCount,
  seatCounts,
  type SupplementaryBlocker,
  supplementaryBlockers,
  type SupplementaryState,
} from './waiting-queue.js';
