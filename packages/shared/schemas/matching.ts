import { z } from 'zod';
import { GPA_SCALE_MAX, POSITION_GROUPS, SkillLevelSchema } from '../contracts/jd.js';
import {
  type EvidenceCheck,
  type MatchAssessment,
  type MatchCriteria,
  MatchEducationSchema,
  MatchLanguageVerdictSchema,
  MatchSkillVerdictSchema,
  PROJECT_SCORE_MAX,
} from '../contracts/matching.js';
import { SKILL_ZONES } from '../contracts/skills.js';
import { APPLICATION_STATES } from '../states/application.js';
import { CAMPAIGN_STATES } from '../states/campaign.js';
import { ALLOCATION_ALGORITHMS, PREFERENCES_MAX } from './campaign.js';
import type { ApiErrorCode } from './errors.js';
import { WORK_MODES } from './job-description.js';

// Hard filter of GĐ3 (FR-14, US-3.1, CONTEXT D41): code checks the hard conditions of a JD before
// any LLM call, and a pair that fails is "Không đủ điều kiện" with one reason per failed condition.

/**
 * What the hard filter reads about a student. Nothing else is accepted: photo, gender, date of
 * birth, hometown, religion and marital status never reach a scoring step (BR-03).
 */
export const HardFilterFactsSchema = z.strictObject({
  major: z.string().trim().min(1).max(200).nullable(),
  /** Read from the confirmed profile by US-3.2 (CONTEXT D46); null when it cannot be. */
  yearOfStudy: z.int().min(1).max(6).nullable(),
  /** `students.gpa`, on the 4-point scale of `min_gpa`. */
  gpa4: z.number().min(0).max(GPA_SCALE_MAX).multipleOf(0.01).nullable(),
  /** Each language with its level and each certificate name of the confirmed profile, as written. */
  languageCertificates: z.array(z.string().trim().min(1).max(200)).max(50),
});

export type HardFilterFacts = z.output<typeof HardFilterFactsSchema>;

export const INELIGIBLE_REASON_CODES = [
  'MAJOR_NOT_ALLOWED',
  'MAJOR_MISSING',
  'YEAR_BELOW_MIN',
  'YEAR_MISSING',
  'GPA_BELOW_MIN',
  'GPA_MISSING',
  'LANGUAGE_NOT_MET',
] as const;

export type IneligibleReasonCode = (typeof INELIGIBLE_REASON_CODES)[number];

const reason = <C extends IneligibleReasonCode, R extends z.ZodType, A extends z.ZodType>(
  code: C,
  required: R,
  actual: A,
) => z.strictObject({ code: z.literal(code), required, actual });

const majors = z.array(z.string());

/** One failed condition: what the JD requires and what the student has (`null` when unknown). */
export const IneligibleReasonSchema = z.discriminatedUnion('code', [
  reason('MAJOR_NOT_ALLOWED', majors, z.string()),
  reason('MAJOR_MISSING', majors, z.null()),
  reason('YEAR_BELOW_MIN', z.int(), z.int()),
  reason('YEAR_MISSING', z.int(), z.null()),
  reason('GPA_BELOW_MIN', z.number(), z.number()),
  reason('GPA_MISSING', z.number(), z.null()),
  // One reason per required language; `actual` lists the student's languages and certificates.
  reason('LANGUAGE_NOT_MET', z.string(), z.array(z.string())),
]);

export type IneligibleReason = z.output<typeof IneligibleReasonSchema>;

// --- Stored result of a pair (US-3.2 AC-12, NFR-4, CONTEXT D46) -------------------------------------
// What core.match_results keeps for one CV × JD pair, so the shortlist (US-3.3) explains every score
// without asking the LLM again.

/** The S_cv criteria in PRD › S_cv table order. */
export const SCV_CRITERIA = ['must_have', 'nice_to_have', 'project', 'education', 'language'] as const;

export type ScvCriterion = (typeof SCV_CRITERIA)[number];

const nonNegativeInt = () => z.int().min(0);

/**
 * One row per criterion. Values are rounded one by one for display; S_cv comes from the exact
 * fractions, so the contributions may add up to it ± 1.
 */
export const ScvBreakdownRowSchema = z.object({
  criterion: z.enum(SCV_CRITERIA),
  applicable: z.boolean(),
  /** sᵢ × 100; null when the criterion is empty. */
  scoreX100: nonNegativeInt().nullable(),
  /** wᵢ from the campaign config, in basis points. */
  weightBp: nonNegativeInt(),
  /** wᵢ after redistribution: 0 when empty, the applicable ones sum to 10 000 (± rounding). */
  effectiveWeightBp: nonNegativeInt(),
  /** wᵢ·sᵢ × 100 with the effective weight. */
  contributionX100: nonNegativeInt(),
});

export type ScvBreakdownRow = z.output<typeof ScvBreakdownRowSchema>;

/** How much of one field of work the JD needs and the CV covers (US-3.5 AC-9); display only. */
export const MatchZoneCoverageSchema = z.object({
  zone: z.enum(SKILL_ZONES),
  /** Weights of the JD skills in the zone, must-have and nice-to-have alike, × 100. */
  demandWeightX100: nonNegativeInt(),
  /** Weighted share met, MET = 1 and PARTIAL = 0.5, × 100: an integer 0–10 000. */
  coverageX100: nonNegativeInt().max(10_000),
});

export type MatchZoneCoverage = z.output<typeof MatchZoneCoverageSchema>;

/** A JD skill the CV shows only in part or not at all, listed by code from the verdicts (AC-12). */
export const MatchGapSchema = z.object({
  skill: z.string(),
  group: z.enum(['must_have', 'nice_to_have']),
  levelRequired: SkillLevelSchema,
  verdict: z.enum(['PARTIAL', 'NOT_MET']),
});

export type MatchGap = z.output<typeof MatchGapSchema>;

/** The criteria code judges (CONTEXT D42): every verdict but the project score, with zones and gaps. */
export type MatchCodeCriteria = Omit<MatchCriteria, 'project_relevance'> & {
  zones: MatchZoneCoverage[];
  gaps: MatchGap[];
};

/** What the Matching Agent returned for the pair, with the check of each quote (CONTEXT D46). */
export type StoredMatchAssessment = MatchAssessment & { evidence_check: EvidenceCheck[] };

// --- Matching runs (US-3.2 AC-1, AC-13) -----------------------------------------------------------

/** RUNNING until the last result of its job; a run with nothing to send ends SUCCEEDED at once. */
export const MATCH_RUN_STATUSES = ['RUNNING', 'SUCCEEDED', 'PARTIAL', 'FAILED'] as const;

export type MatchRunStatus = (typeof MATCH_RUN_STATUSES)[number];

const count = () => z.int().min(0);

/** Body of `202` from `POST /api/campaigns/{id}/matching-runs`: what the run stored and sent. */
export const MatchingRunSchema = z.object({
  runId: z.int().positive(),
  /** The `ai.match.run` job; null when every pair was ineligible, outside the top M or scored. */
  jobId: z.uuid().nullable(),
  status: z.enum(MATCH_RUN_STATUSES),
  rulesVersion: z.string(),
  /** Prompt the campaign is pinned to; null when the run takes the active one (CONTEXT D46). */
  promptVersion: z.string().nullable(),
  pairsTotal: count(),
  pairsIneligible: count(),
  pairsSkipped: count(),
  pairsCached: count(),
  pairsSent: count(),
});

export type MatchingRun = z.output<typeof MatchingRunSchema>;

// --- Shortlist and preferences (FR-15, FR-16, US-3.3, CONTEXT D47) -----------------------------------
// `GET /api/me/shortlist` explains every suggestion from the stored result (NFR-4), without the LLM;
// `PUT /api/me/preferences` replaces the student's whole list. The subject always comes from the
// access token (AGENTS › Invariant 7).

/**
 * NO_CONFIRMED_CV: the student has no active confirmed CV in the campaign. SCORING: a matching run
 * of the campaign is running, or the CV has no result yet. READY: the lists are final for now, and
 * may be empty.
 */
export const SHORTLIST_STATES = ['NO_CONFIRMED_CV', 'SCORING', 'READY'] as const;

export type ShortlistState = (typeof SHORTLIST_STATES)[number];

const recordId = () => z.int().positive();

/** What the card of a JD shows. */
export const ShortlistJdSchema = z.object({
  id: recordId(),
  title: z.string(),
  companyName: z.string(),
  positionGroup: z.enum(POSITION_GROUPS).nullable(),
  location: z.string().nullable(),
  workMode: z.enum(WORK_MODES).nullable(),
});

export type ShortlistJd = z.output<typeof ShortlistJdSchema>;

/** The project score of the Matching Agent with its quotes; a quote not found in the CV is flagged (D46). */
export const ShortlistProjectSchema = z.object({
  score: z.int().min(0).max(PROJECT_SCORE_MAX),
  reason: z.string(),
  quotes: z.array(z.object({ quote: z.string(), matched: z.boolean() })),
});

// Competition level of GĐ4 step 2 (FR-17, US-3.4, CONTEXT D48): preferences of a JD per its quota,
// counted by code, never by the LLM (AGENTS › Invariant 2). Every rank counts as one preference.

export const COMPETITION_LEVELS = ['LOW', 'MEDIUM', 'HIGH'] as const;

export type CompetitionLevel = (typeof COMPETITION_LEVELS)[number];

export const COMPETITION_LEVEL_LABELS: Readonly<Record<CompetitionLevel, string>> = {
  LOW: 'Thấp',
  MEDIUM: 'Trung bình',
  HIGH: 'Cao',
};

/** How many preferences a JD has, its quota, and the level they give. */
export const JdCompetitionSchema = z.object({
  nvCount: z.int().min(0),
  quota: recordId(),
  level: z.enum(COMPETITION_LEVELS),
});

export type JdCompetition = z.output<typeof JdCompetitionSchema>;

/**
 * "Phù hợp – ít cạnh tranh" (CONTEXT D48): every JD of the shortlist at level LOW. The API sets
 * `lowCompetitionSuggestion` with it, and the web applies it to levels pushed over SSE.
 */
export function isLowCompetitionSuggestion(competition: JdCompetition): boolean {
  return competition.level === 'LOW';
}

/**
 * Data of the `competition.updated` SSE event (`SERVER_EVENTS.COMPETITION_UPDATED`): the new level
 * of the JDs one change touched, sent to the students of the campaign. Nothing about the student
 * who made the change (AC-3).
 */
export const CompetitionUpdatedEventSchema = z.object({
  campaignId: recordId(),
  items: z.array(JdCompetitionSchema.extend({ jdId: recordId() })).min(1),
});

export type CompetitionUpdatedEvent = z.output<typeof CompetitionUpdatedEventSchema>;

/**
 * The whole explanation of a pair's S_cv (US-3.3 AC-1, AC-16, AC-17), read from the stored result.
 * HR's nomination detail shows a part of it (`NominationMatchSchema`, US-5.3).
 */
export const JdMatchSchema = z.object({
  sCv: z.number().min(0).max(100),
  breakdown: z.array(ScvBreakdownRowSchema),
  skills: z.object({ must_have: z.array(MatchSkillVerdictSchema), nice_to_have: z.array(MatchSkillVerdictSchema) }),
  zones: z.array(MatchZoneCoverageSchema),
  language: MatchLanguageVerdictSchema.nullable(),
  education: MatchEducationSchema,
  project: ShortlistProjectSchema,
  gaps: z.array(MatchGapSchema),
  strengths: z.array(z.string()),
  suggestions: z.array(z.string()),
  summary: z.string(),
});

export type JdMatch = z.output<typeof JdMatchSchema>;

/**
 * Where a JD stands for the student (US-3.7, CONTEXT D73). Every one of them can be chosen; only
 * SUGGESTED is on the shortlist (eligible, S_cv ≥ θ_cv).
 * - BELOW_THRESHOLD: eligible and scored, S_cv below θ_cv;
 * - INELIGIBLE: fails a hard condition; scored too once the student chose it;
 * - NOT_SCORED: eligible, outside the top M of the CV or left to staff: scored once chosen;
 * - PENDING: not judged yet, or waiting for the LLM.
 */
export const STUDENT_JD_FITS = ['SUGGESTED', 'BELOW_THRESHOLD', 'INELIGIBLE', 'NOT_SCORED', 'PENDING'] as const;

export type StudentJdFit = (typeof STUDENT_JD_FITS)[number];

/** The card of a JD in the student's list of the campaign's JDs. */
export const StudentJdCardSchema = ShortlistJdSchema.extend({
  quota: recordId(),
  internshipPeriod: z.string().nullable(),
  allowance: z.string().nullable(),
  /** The company uploaded the original PDF/DOCX: `GET /api/files/student-jd:{id}/url`. */
  hasFile: z.boolean(),
});

export type StudentJdCard = z.output<typeof StudentJdCardSchema>;

/** One JD of the campaign as the student sees it (US-3.7 AC-1). */
export const StudentJdItemSchema = z.object({
  jd: StudentJdCardSchema,
  fit: z.enum(STUDENT_JD_FITS),
  /** One per failed hard condition; empty unless `fit` is INELIGIBLE. */
  ineligibleReasons: z.array(IneligibleReasonSchema),
  /** Null until the pair has an S_cv with the campaign's pinned prompt. */
  match: JdMatchSchema.nullable(),
  /** Rank of the JD in the student's saved list; null when not chosen. */
  preferenceRank: recordId().nullable(),
  /** Preferences of all students for the JD, now (US-3.4 AC-4). */
  competition: JdCompetitionSchema,
  /** "Phù hợp – ít cạnh tranh": the JD is suggested and its level is LOW (CONTEXT D48). */
  lowCompetitionSuggestion: z.boolean(),
});

export type StudentJdItem = z.output<typeof StudentJdItemSchema>;

/** Body of `GET /api/me/jds/{id}` (US-3.7 AC-2): what the company published, no internal requirements. */
export const StudentJdDetailSchema = z.object({
  id: recordId(),
  campaignId: recordId(),
  title: z.string(),
  companyName: z.string(),
  /** The company's own profile (US-1.12 AC-4). */
  company: z.object({
    field: z.string().nullable(),
    description: z.string().nullable(),
    website: z.string().nullable(),
  }),
  quota: recordId(),
  location: z.string().nullable(),
  workMode: z.enum(WORK_MODES).nullable(),
  internshipPeriod: z.string().nullable(),
  allowance: z.string().nullable(),
  description: z.string().nullable(),
  /** The original PDF/DOCX; download it through `GET /api/files/student-jd:{id}/url`. */
  file: z.object({ name: z.string() }).nullable(),
});

export type StudentJdDetail = z.output<typeof StudentJdDetailSchema>;

/** One saved preference; NV1 has rank 1. */
export const PreferenceItemSchema = z.object({
  jdId: recordId(),
  rank: recordId(),
  status: z.enum(APPLICATION_STATES),
});

export type PreferenceItem = z.output<typeof PreferenceItemSchema>;

/** The campaign the shortlist belongs to, with what the preference screen needs. */
export const ShortlistCampaignSchema = z.object({
  id: recordId(),
  name: z.string(),
  status: z.enum(CAMPAIGN_STATES),
  preferenceEnd: z.iso.datetime({ offset: true }).nullable(),
  nNv: recordId(),
  requireFullPreferences: z.boolean(),
  /** GLOBAL_OPTIMIZATION: the order of preferences does not change the allocation (US-5.9 AC-8). */
  allocationAlgorithm: z.enum(ALLOCATION_ALGORITHMS),
  /** In PREFERENCE_SELECTION and before `preference_end` by the server clock (AC-9). */
  editable: z.boolean(),
});

export type ShortlistCampaign = z.output<typeof ShortlistCampaignSchema>;

/** Body of `GET /api/me/shortlist`. */
export const ShortlistResponseSchema = z.object({
  state: z.enum(SHORTLIST_STATES),
  /** The campaign of the student's newest active CV, outside DRAFT and CLOSED; null when none. */
  campaign: ShortlistCampaignSchema.nullable(),
  /**
   * Every JD of the campaign still taking students (US-3.7 AC-1): SUGGESTED best S_cv first, then
   * the others by company and title.
   */
  jds: z.array(StudentJdItemSchema),
  /** By rank. */
  preferences: z.array(PreferenceItemSchema),
});

export type ShortlistResponse = z.output<typeof ShortlistResponseSchema>;

/**
 * Body of `PUT /api/me/preferences` (AC-5): the whole new list, NV1 first. Only the shape is checked
 * here; N_NV, the open JDs and the ranks are checked by the API, each with its own code (AC-6).
 */
export const ReplacePreferencesRequestSchema = z.object({
  campaignId: recordId(),
  preferences: z
    .array(z.object({ jdId: recordId(), rank: recordId() }))
    .max(PREFERENCES_MAX, { error: `Tối đa ${PREFERENCES_MAX} nguyện vọng` }),
});

export type ReplacePreferencesRequest = z.output<typeof ReplacePreferencesRequestSchema>;

/** Body of `200` from `PUT /api/me/preferences`: the list as saved. */
export const PreferenceListSchema = z.object({
  campaignId: recordId(),
  preferences: z.array(PreferenceItemSchema),
});

export type PreferenceList = z.output<typeof PreferenceListSchema>;

/** Codes of `422` from `PUT /api/me/preferences` (AC-6, AC-8, BR-04). */
export const PREFERENCE_REJECTION_CODES = [
  'PREFERENCES_TOO_MANY',
  'PREFERENCE_JD_NOT_OPEN',
  'PREFERENCE_DUPLICATE_JD',
  'PREFERENCE_RANK_NOT_CONTIGUOUS',
  'PREFERENCES_INCOMPLETE',
] as const satisfies readonly ApiErrorCode[];

export type PreferenceRejectionCode = (typeof PREFERENCE_REJECTION_CODES)[number];

/**
 * The message of each code, in Vietnamese, with the limit that was broken: the API sends it in
 * `message` for any client. The web words its own from the code, with the next step to take
 * (apps/web `shared/api/errors.ts`, DESIGN.md §9), as for every other code.
 */
export function preferenceRejectionMessage(
  code: PreferenceRejectionCode,
  limits: { nNv: number; required: number },
): string {
  switch (code) {
    case 'PREFERENCES_TOO_MANY':
      return `Chỉ được chọn tối đa ${limits.nNv} nguyện vọng`;
    case 'PREFERENCE_JD_NOT_OPEN':
      return 'Chỉ chọn được JD đang tuyển của đợt';
    case 'PREFERENCE_DUPLICATE_JD':
      return 'Mỗi JD chỉ chọn được một lần';
    case 'PREFERENCE_RANK_NOT_CONTIGUOUS':
      return 'Thứ tự nguyện vọng phải liên tục từ NV1';
    case 'PREFERENCES_INCOMPLETE':
      return `Đợt này yêu cầu chọn đủ ${limits.required} nguyện vọng`;
  }
}
