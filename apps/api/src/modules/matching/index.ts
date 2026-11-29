// Public entry of the matching module (CONTEXT D22): other code imports only from here.
export { MatchingModule } from './matching.module.js';
export { MATCHING_PHASES, RunMatchingService } from './application/run-matching.service.js';
export { RecomputeScvService, type ScvRecompute } from './application/recompute-scv.js';
export { type ExamPreference, PreferenceExamService } from './application/preference-exam.service.js';
export { type GradingPreference, PreferenceGradingService } from './application/preference-grading.service.js';
export { type AllocationPreference, PreferenceAllocationService } from './application/preference-allocation.service.js';
export { PreferenceReviewService, type ReviewedPreferenceStatus } from './application/preference-review.service.js';
// Counts for the campaign dashboard (US-6.1), with US-3.4's competition level so both screens agree.
export { type PreferenceStats, PreferenceStatsService } from './application/preference-stats.service.js';
export { competitionLevel } from './domain/competition.js';
export {
  PREFERENCES_AUTO_ASSIGNED,
  PREFERENCES_REPLACED,
  type PreferencesAutoAssignedEvent,
  type PreferencesReplacedEvent,
} from './domain/events.js';
