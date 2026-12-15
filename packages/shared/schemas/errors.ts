import { z } from 'zod';

/** Error codes the Core Backend returns (AD-8, CONTEXT D25). Later stories append to this list. */
export const API_ERROR_CODES = [
  'INVALID_TRANSITION',
  'TRANSITION_CONDITION_FAILED',
  'ROW_VERSION_CONFLICT',
  'ENTITY_NOT_FOUND',
  // Authentication, authorization and validation (US-1.3, CONTEXT D25).
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'FORBIDDEN',
  'VALIDATION_FAILED',
  'EMAIL_TAKEN',
  'STUDENT_CODE_TAKEN',
  'ROLE_NOT_ALLOWED',
  // Campaign setup and phase checks (US-1.4, CONTEXT D27).
  'CAMPAIGN_CONFIG_LOCKED',
  'CAMPAIGN_PHASE_MISMATCH',
  // Companies, HR invitations, JDs and file uploads (US-1.5, CONTEXT D28).
  'INVITATION_INVALID',
  'JD_NOT_EDITABLE',
  'FILE_TOO_LARGE',
  'UNSUPPORTED_FILE_TYPE',
  // Data-processing consent and CV submission (US-1.6, CONTEXT D30).
  'CONSENT_REQUIRED',
  'TERMS_OUTDATED',
  'CV_SUBMISSION_CONFLICT',
  // JD requirements confirmation and versioning (US-2.3, CONTEXT D35).
  'JD_REQUIREMENTS_NOT_EDITABLE',
  // Skill catalogue review (US-2.5, CONTEXT D39).
  'SKILL_NAME_TAKEN',
  // Skill taxonomy (US-2.7, CONTEXT D43).
  'SKILL_IMPLICATION_CYCLE',
  'SKILL_NOT_APPROVED',
  // Profile review by the student (US-2.6, CONTEXT D40).
  'CV_PROFILE_NOT_EDITABLE',
  // Reuse of a CV confirmed in another campaign (US-1.11, CONTEXT D72).
  'CV_NOT_REUSABLE',
  // Matching runs (US-3.2, CONTEXT D46).
  'MATCHING_RUN_IN_PROGRESS',
  'MATCHING_RUN_TOO_LARGE',
  'AI_UNAVAILABLE',
  // Preference lists (US-3.3, CONTEXT D47): one code per rule a list breaks.
  'PREFERENCES_TOO_MANY',
  'PREFERENCE_JD_NOT_OPEN',
  'PREFERENCE_DUPLICATE_JD',
  'PREFERENCE_RANK_NOT_CONTIGUOUS',
  'PREFERENCES_INCOMPLETE',
  // Exam blueprint and question bank (US-4.1, US-4.2, CONTEXT D49, D50).
  'JD_NOT_APPROVED',
  'QUESTION_BANK_LOCKED',
  'QUESTION_GENERATION_RUNNING',
  'NOTHING_TO_VALIDATE',
  'QUESTION_BANK_JD_OUTDATED',
  'QUESTION_BANK_INCOMPLETE',
  'BANK_NOT_LOCKED',
  // Sample review of a question bank (US-4.9).
  'QUESTION_NOT_REVIEWABLE',
  // CENTER rejects a question by hand (US-4.11).
  'QUESTION_NOT_REJECTABLE',
  // CENTER and HR add questions by hand or from a file (US-4.13, CONTEXT D62).
  'MANUAL_QUESTIONS_INVALID',
  'QUESTION_IMPORT_FILE_INVALID',
  // Exam room (US-4.3, CONTEXT D51).
  'EXAM_ALREADY_TAKEN',
  'EXAM_CLOSED',
  'EXAM_ANSWER_INVALID',
  'EXAM_BANK_INCOMPLETE',
  'PREFERENCE_NOT_PENDING_TEST',
  // Grading (US-4.4, CONTEXT D53).
  'EXAM_NOT_CLOSED',
  // Manual grading (US-4.5, CONTEXT D54).
  'EXAM_ANSWER_ALREADY_GRADED',
  // Appeals and question reports (US-4.6, CONTEXT D69).
  'APPEAL_WINDOW_CLOSED',
  'APPEAL_NOT_ESSAY',
  'APPEAL_ALREADY_REQUESTED',
  'APPEAL_ALREADY_RESOLVED',
  'QUESTION_ALREADY_REPORTED',
  'QUESTION_REPORT_ALREADY_RESOLVED',
  'QUESTION_NOT_COUNTED',
  'EXAM_NOTHING_TO_SCORE',
  // Allocation rounds (US-5.2, CONTEXT D64).
  'ALLOCATION_IN_PROGRESS',
  'ALLOCATION_NOT_READY',
  'ALLOCATION_ROUND_PUBLISHED',
  'ALLOCATION_UNSTABLE',
  'ALLOCATION_NOT_OPTIMAL', // US-5.9, CONTEXT D77
  'NOMINATION_NOT_ELIGIBLE',
  'NOMINATION_OVER_CAPACITY',
  'NOMINATION_STUDENT_ACTIVE',
  // HR review of nominations (US-5.3, CONTEXT D65).
  'NOMINATION_ALREADY_DECIDED',
  'SUPPLEMENT_NOT_ALLOWED',
  'REVIEW_DEADLINE_NOT_LATER',
  // Interviews and internship offers (US-5.4, CONTEXT D66).
  'NOMINATION_NOT_IN_INTERVIEW',
  'INTERVIEW_ALREADY_SCHEDULED',
  'INTERVIEW_RESCHEDULE_ALREADY_REQUESTED',
  'INTERVIEW_TIME_NOT_FUTURE',
  'INTERVIEW_RESERVE_PLACES_LEFT',
  'OFFER_EXPIRED',
  'OFFER_ALREADY_ANSWERED',
  // Supplementary rounds and closing a campaign (US-5.5, CONTEXT D67).
  'SUPPLEMENTARY_ROUND_NOT_READY',
  'SUPPLEMENTARY_ROUND_NOT_OPEN',
  'R_MAX_REACHED',
  'CAMPAIGN_CLOSE_BLOCKED',
  'NOMINATION_PAIR_ENDED',
  // Deleting a campaign that other rows still refer to (US-1.10, CONTEXT D56).
  'CAMPAIGN_HAS_DATA',
  // Own account, password reset, student roster, account administration (US-1.12…1.15, CONTEXT D74).
  'CURRENT_PASSWORD_WRONG',
  'RESET_TOKEN_INVALID',
  'ROSTER_IMPORT_INVALID',
  'ROSTER_EMAIL_NOT_EDITABLE',
  'ACCOUNT_ALREADY_ACTIVE',
  'CANNOT_LOCK_SELF',
  'LAST_ADMIN',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

/** Body of every domain error response: a stable machine code plus a human-readable message. */
export const ApiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.record(z.string(), z.unknown()).optional(),
});

export type ApiError = z.infer<typeof ApiErrorSchema>;
