// Public entry of the allocation module (CONTEXT D22): other code imports only from here.
export { AllocationModule } from './allocation.module.js';
export { AllocationRoundService, type ReplayReport } from './application/allocation-round.service.js';
export { AllocationViewService, type PublishedRoundFacts } from './application/allocation-view.service.js';
// Nominations of published rounds, read and moved by HR review (US-5.3, CONTEXT D64).
export {
  type CampaignNomination,
  NominationService,
  type PublishedNomination,
  type PublishedRound,
  type ReviewGroup,
} from './application/nomination.service.js';
// Supplementary rounds and closing (US-5.5, CONTEXT D67): review registers HR's deadlines; US-6.5
// lists the unplaced students.
export { type ReviewGate, ReviewGateRegistry } from './application/review-gate.js';
export { CampaignCloseService } from './application/campaign-close.service.js';
export { SupplementaryRoundService } from './application/supplementary-round.service.js';
// The engine a round runs; a test puts a faulty one in its place (US-5.2 AC-4).
export {
  ALLOCATION_ENGINES,
  type AllocationEngine,
  type AllocationEngines,
  DEFERRED_ACCEPTANCE_ENGINE,
  GLOBAL_OPTIMIZATION_ENGINE,
} from './application/engine.js';
