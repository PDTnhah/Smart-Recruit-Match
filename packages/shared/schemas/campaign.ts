import { z } from 'zod';
import { normalizeAudienceValue } from '../contracts/text.js';
import { CAMPAIGN_FINAL_STATES, CAMPAIGN_STATES, type CampaignStatus } from '../states/campaign.js';
import { RowVersionFieldSchema, RowVersionSchema, whenValid } from './common.js';

// Campaign setup (FR-2, PRD GĐ0, CONTEXT D27). The web form and the API validate with these
// schemas. Keys inside `phaseDeadlines` and `config` are snake_case: they are stored as-is in
// campaigns.phase_deadlines / campaigns.config, and later stories refer to them by these names.

/** Phase deadlines in phase order; each must be later than the one before it. */
export const CAMPAIGN_DEADLINE_KEYS = ['intake_end', 'preference_end', 'testing_end'] as const;

export type CampaignDeadlineKey = (typeof CAMPAIGN_DEADLINE_KEYS)[number];

/** The deadline that ends each phase the scheduler advances on its own (CONTEXT D27). */
export const PHASE_END_DEADLINE: Readonly<Partial<Record<CampaignStatus, CampaignDeadlineKey>>> = {
  INTAKE: 'intake_end',
  PREFERENCE_SELECTION: 'preference_end',
  TESTING: 'testing_end',
};

/**
 * The phase a campaign is actually in at `now`: a deadline that has passed counts as the move to
 * the next phase even before the scheduler makes it (CONTEXT D27, D56). The API checks edits of an
 * open campaign against it, and the campaign form offers only what it allows. Each phase of
 * PHASE_END_DEADLINE moves on to the next state in CAMPAIGN_STATES (checked against the API's
 * automatic edges in `phase.spec.ts`).
 */
export function actualCampaignPhase(status: CampaignStatus, deadlines: CampaignDeadlines, now: Date): CampaignStatus {
  let phase = status;
  for (let key = PHASE_END_DEADLINE[phase]; key; key = PHASE_END_DEADLINE[phase]) {
    const deadline = deadlines[key];
    if (deadline === undefined || now.getTime() < Date.parse(deadline)) break;
    phase = CAMPAIGN_STATES[CAMPAIGN_STATES.indexOf(phase) + 1] ?? phase;
  }
  return phase;
}

/** α and β are compared as integers ×100, never as floats (AGENTS › Invariant 9). */
export function toHundredths(value: number): number {
  return Math.round(value * 100);
}

// --- Parameters (PRD GĐ0 table) ---------------------------------------------------------------

const positiveInt = (label: string) =>
  z
    .number({ error: `${label} phải là một số` })
    .int({ error: `${label} phải là số nguyên` })
    .positive({ error: `${label} phải lớn hơn 0` });

const score = (label: string) =>
  z
    .number({ error: `${label} phải là một số` })
    .min(0, { error: `${label} phải từ 0 đến 100` })
    .max(100, { error: `${label} phải từ 0 đến 100` });

/** Most preferences a list may hold, whatever N_NV says (CONTEXT D47). */
export const PREFERENCES_MAX = 20;

/** What happens to a student with no preference at `preference_end` (PRD Q6, CONTEXT D47). */
export const NO_PREFERENCE_POLICIES = ['AUTO_ASSIGN_TOP_SCV', 'NONE'] as const;

export type NoPreferencePolicy = (typeof NO_PREFERENCE_POLICIES)[number];

/**
 * PRD Q4, BR-16 (US-5.4, CONTEXT D66): a student who declined an offer, or let it expire, is ranked
 * after every other student in every remaining round of the campaign (`DEMOTE`), or takes no further
 * part in it (`EXCLUDE`). US-5.4 records the answer; the supplementary rounds of US-5.5 apply it.
 */
export const OFFER_DECLINE_POLICIES = ['DEMOTE', 'EXCLUDE'] as const;

export type OfferDeclinePolicy = (typeof OFFER_DECLINE_POLICIES)[number];

/**
 * The engine of GĐ7 and GĐ10 (US-5.9, CONTEXT D77): the global assignment (largest total S_final,
 * the order of preferences ignored) or Deferred Acceptance (students propose in NV order; stable).
 */
export const ALLOCATION_ALGORITHMS = ['GLOBAL_OPTIMIZATION', 'DEFERRED_ACCEPTANCE'] as const;

export type AllocationAlgorithm = (typeof ALLOCATION_ALGORITHMS)[number];

export const ALLOCATION_ALGORITHM_LABELS: Readonly<Record<AllocationAlgorithm, string>> = {
  GLOBAL_OPTIMIZATION: 'Tối ưu phân công toàn cục',
  DEFERRED_ACCEPTANCE: 'Trì hoãn chấp nhận (Deferred Acceptance)',
};

const weight = (label: string) =>
  z
    .number({ error: `${label} phải là một số` })
    .min(0, { error: `${label} phải từ 0 đến 1` })
    .max(1, { error: `${label} phải từ 0 đến 1` })
    .multipleOf(0.01, { error: `${label} có tối đa hai chữ số thập phân` });

const ratioThreshold = (label: string) =>
  z
    .number({ error: `${label} phải là một số` })
    .positive({ error: `${label} phải lớn hơn 0` })
    .max(100, { error: `${label} tối đa 100` })
    .multipleOf(0.01, { error: `${label} có tối đa hai chữ số thập phân` });

const COMPETITION_THRESHOLDS_MESSAGE = 'Ngưỡng cạnh tranh thấp phải nhỏ hơn ngưỡng cạnh tranh cao';

/**
 * Where the competition level of a JD changes (GĐ4 step 2, US-3.4, CONTEXT D48), as ratios of
 * preferences to quota: LOW below `low_below`, HIGH from `high_from`, MEDIUM in between. Compared
 * as integers ×100 (AGENTS › Invariant 9). One object, so the two bounds are always checked together.
 */
export const CompetitionThresholdsSchema = z
  .object({
    low_below: ratioThreshold('Ngưỡng cạnh tranh thấp'),
    high_from: ratioThreshold('Ngưỡng cạnh tranh cao'),
  })
  .superRefine((thresholds, ctx) => {
    if (toHundredths(thresholds.low_below) >= toHundredths(thresholds.high_from)) {
      ctx.addIssue({ code: 'custom', message: COMPETITION_THRESHOLDS_MESSAGE, path: ['high_from'] });
    }
  }, whenValid(['low_below', 'high_from']));

export type CompetitionThresholds = z.output<typeof CompetitionThresholdsSchema>;

/** Largest sample of a question bank a reviewer is shown (US-4.9). */
export const BANK_REVIEW_SAMPLE_MAX = 50;

// Declared once without defaults: the full schema adds PRD defaults, the patch schema stays partial
// (in Zod 4, `.partial()` would still fill defaults in).
const CONFIG_FIELDS = {
  n_nv: positiveInt('N_NV').max(PREFERENCES_MAX, { error: `N_NV tối đa ${PREFERENCES_MAX}` }),
  theta_cv: score('θ_cv'),
  theta_test: score('θ_test'),
  alpha: weight('α'),
  beta: weight('β'),
  k: z.number({ error: 'k phải là một số' }).min(1, { error: 'k phải từ 1 trở lên' }),
  r_max: positiveInt('R_max'),
  t_test_minutes: positiveInt('T_test'),
  sla_hr_business_days: positiveInt('SLA_HR'),
  t_offer_days: positiveInt('T_offer'),
  // GĐ9 (US-5.4, CONTEXT D66): calendar days a RESERVE waits for a free place from HR's result on,
  // and what a declined or expired offer means for the next rounds (Q4).
  reserve_ttl_days: positiveInt('Thời hạn dự bị').max(60, { error: 'Thời hạn dự bị tối đa 60 ngày' }),
  offer_decline_policy: z.enum(OFFER_DECLINE_POLICIES, { error: 'Chọn cách xử lý SV từ chối lời mời' }),
  // The engine of every round of the campaign (US-5.9, CONTEXT D77).
  allocation_algorithm: z.enum(ALLOCATION_ALGORITHMS, { error: 'Chọn thuật toán phân bổ' }),
  // How long before a deadline students who still have work get a reminder (US-1.7, CONTEXT D31).
  reminder_hours_before: positiveInt('Thời gian nhắc trước hạn').max(168, {
    error: 'Thời gian nhắc trước hạn tối đa 168 giờ (7 ngày)',
  }),
  // Weights wᵢ of the five S_cv criteria (PRD › S_cv, US-3.1, CONTEXT D41). Flat keys, so the
  // patch merge and the DRAFT lock of US-1.4 treat them like any other parameter.
  scv_weight_must_have: weight('Trọng số kỹ năng bắt buộc'),
  scv_weight_nice_to_have: weight('Trọng số kỹ năng bổ trợ'),
  scv_weight_project: weight('Trọng số dự án'),
  scv_weight_education: weight('Trọng số học vấn'),
  scv_weight_language: weight('Trọng số ngoại ngữ'),
  // How many JDs of each CV, the best skill_fit first, the Matching Agent scores (US-3.2, CONTEXT D46).
  match_top_m: positiveInt('Số JD AI chấm cho mỗi CV').max(50, { error: 'Số JD AI chấm cho mỗi CV tối đa 50' }),
  // Q6 and GĐ4 step 3 (US-3.3, CONTEXT D47): auto-assign at the deadline, and whether a student must
  // pick min(N_NV, shortlist size) preferences.
  no_preference_policy: z.enum(NO_PREFERENCE_POLICIES, { error: 'Chọn cách xử lý SV không chọn nguyện vọng' }),
  require_full_preferences: z.boolean({ error: 'Chọn có bắt buộc chọn đủ N_NV hay không' }),
  // Competition level of GĐ4 step 2 (US-3.4, CONTEXT D48).
  competition_thresholds: CompetitionThresholdsSchema,
  // How long after the results of a test a student may appeal; a preference below θ_test turns
  // BELOW_THRESHOLD only once it has passed (US-4.4 AC-14, US-4.6, CONTEXT D53).
  appeal_window_hours: positiveInt('Thời hạn phúc khảo').max(168, {
    error: 'Thời hạn phúc khảo tối đa 168 giờ (7 ngày)',
  }),
  // How many questions of a JD's bank HR or CENTER review as a sample (FR-19, US-4.9).
  bank_review_sample_size: positiveInt('Số câu của mẫu duyệt đề').max(BANK_REVIEW_SAMPLE_MAX, {
    error: `Số câu của mẫu duyệt đề tối đa ${BANK_REVIEW_SAMPLE_MAX}`,
  }),
};

/**
 * PRD GĐ0 defaults. Q3 (k) is still open; this is the PRD proposal. Q1 (N_NV) and Q6
 * (`no_preference_policy`) are settled as proposed (CONTEXT D47). `reminder_hours_before` is not in
 * the PRD table: added by US-1.7 (CONTEXT D31). The `scv_weight_*` defaults are the PRD › S_cv
 * table (US-3.1, CONTEXT D41). `match_top_m` is not in the PRD table: added by US-3.2 (CONTEXT
 * D46); nor is `require_full_preferences`: added by US-3.3 (CONTEXT D47); nor is
 * `competition_thresholds`: added by US-3.4 (CONTEXT D48); nor is `appeal_window_hours`: added by
 * US-4.4 (CONTEXT D53); nor is `bank_review_sample_size`: added by US-4.9; nor is `reserve_ttl_days`:
 * added by US-5.4 (CONTEXT D66). Q4 (`offer_decline_policy`) is settled as proposed (CONTEXT D66).
 * `allocation_algorithm` is added by US-5.9 (CONTEXT D77); campaigns created before it keep
 * `DEFERRED_ACCEPTANCE` (migration 0056).
 */
export const DEFAULT_CAMPAIGN_CONFIG = {
  n_nv: 3,
  theta_cv: 50,
  theta_test: 40,
  alpha: 0.4,
  beta: 0.6,
  k: 1.5,
  r_max: 3,
  t_test_minutes: 45,
  sla_hr_business_days: 5,
  t_offer_days: 3,
  reserve_ttl_days: 7,
  offer_decline_policy: 'DEMOTE',
  allocation_algorithm: 'GLOBAL_OPTIMIZATION',
  reminder_hours_before: 24,
  scv_weight_must_have: 0.4,
  scv_weight_nice_to_have: 0.15,
  scv_weight_project: 0.2,
  scv_weight_education: 0.15,
  scv_weight_language: 0.1,
  match_top_m: 10,
  no_preference_policy: 'AUTO_ASSIGN_TOP_SCV',
  require_full_preferences: false,
  competition_thresholds: { low_below: 1, high_from: 3 },
  appeal_window_hours: 48,
  bank_review_sample_size: 10,
} as const;

/** The S_cv criteria in PRD table order; the sum error is reported on the last one. */
export const SCV_WEIGHT_KEYS = [
  'scv_weight_must_have',
  'scv_weight_nice_to_have',
  'scv_weight_project',
  'scv_weight_education',
  'scv_weight_language',
] as const;

export type ScvWeightKey = (typeof SCV_WEIGHT_KEYS)[number];

const WEIGHTS_MESSAGE = 'α + β phải bằng 1';

const SCV_WEIGHTS_MESSAGE = 'Tổng 5 trọng số S_cv phải bằng 1';

function checkWeights(
  config: { alpha?: number | undefined; beta?: number | undefined },
  ctx: z.RefinementCtx,
): void {
  if (config.alpha === undefined || config.beta === undefined) return;
  if (toHundredths(config.alpha) + toHundredths(config.beta) !== 100) {
    ctx.addIssue({ code: 'custom', message: WEIGHTS_MESSAGE, path: ['beta'] });
  }
}

/** Checked only when all five weights are present: a patch may change some of them. */
function checkScvWeights(config: Partial<Record<ScvWeightKey, number | undefined>>, ctx: z.RefinementCtx): void {
  let sum = 0;
  for (const key of SCV_WEIGHT_KEYS) {
    const value = config[key];
    if (value === undefined) return;
    sum += toHundredths(value);
  }
  if (sum !== 100) ctx.addIssue({ code: 'custom', message: SCV_WEIGHTS_MESSAGE, path: ['scv_weight_language'] });
}

/** campaigns.config parameters; omitted keys take the PRD defaults. */
export const CampaignConfigSchema = z
  .object({
    n_nv: CONFIG_FIELDS.n_nv.default(DEFAULT_CAMPAIGN_CONFIG.n_nv),
    theta_cv: CONFIG_FIELDS.theta_cv.default(DEFAULT_CAMPAIGN_CONFIG.theta_cv),
    theta_test: CONFIG_FIELDS.theta_test.default(DEFAULT_CAMPAIGN_CONFIG.theta_test),
    alpha: CONFIG_FIELDS.alpha.default(DEFAULT_CAMPAIGN_CONFIG.alpha),
    beta: CONFIG_FIELDS.beta.default(DEFAULT_CAMPAIGN_CONFIG.beta),
    k: CONFIG_FIELDS.k.default(DEFAULT_CAMPAIGN_CONFIG.k),
    r_max: CONFIG_FIELDS.r_max.default(DEFAULT_CAMPAIGN_CONFIG.r_max),
    t_test_minutes: CONFIG_FIELDS.t_test_minutes.default(DEFAULT_CAMPAIGN_CONFIG.t_test_minutes),
    sla_hr_business_days: CONFIG_FIELDS.sla_hr_business_days.default(
      DEFAULT_CAMPAIGN_CONFIG.sla_hr_business_days,
    ),
    t_offer_days: CONFIG_FIELDS.t_offer_days.default(DEFAULT_CAMPAIGN_CONFIG.t_offer_days),
    reserve_ttl_days: CONFIG_FIELDS.reserve_ttl_days.default(DEFAULT_CAMPAIGN_CONFIG.reserve_ttl_days),
    offer_decline_policy: CONFIG_FIELDS.offer_decline_policy.default(DEFAULT_CAMPAIGN_CONFIG.offer_decline_policy),
    allocation_algorithm: CONFIG_FIELDS.allocation_algorithm.default(DEFAULT_CAMPAIGN_CONFIG.allocation_algorithm),
    reminder_hours_before: CONFIG_FIELDS.reminder_hours_before.default(
      DEFAULT_CAMPAIGN_CONFIG.reminder_hours_before,
    ),
    scv_weight_must_have: CONFIG_FIELDS.scv_weight_must_have.default(DEFAULT_CAMPAIGN_CONFIG.scv_weight_must_have),
    scv_weight_nice_to_have: CONFIG_FIELDS.scv_weight_nice_to_have.default(
      DEFAULT_CAMPAIGN_CONFIG.scv_weight_nice_to_have,
    ),
    scv_weight_project: CONFIG_FIELDS.scv_weight_project.default(DEFAULT_CAMPAIGN_CONFIG.scv_weight_project),
    scv_weight_education: CONFIG_FIELDS.scv_weight_education.default(DEFAULT_CAMPAIGN_CONFIG.scv_weight_education),
    scv_weight_language: CONFIG_FIELDS.scv_weight_language.default(DEFAULT_CAMPAIGN_CONFIG.scv_weight_language),
    match_top_m: CONFIG_FIELDS.match_top_m.default(DEFAULT_CAMPAIGN_CONFIG.match_top_m),
    no_preference_policy: CONFIG_FIELDS.no_preference_policy.default(DEFAULT_CAMPAIGN_CONFIG.no_preference_policy),
    require_full_preferences: CONFIG_FIELDS.require_full_preferences.default(
      DEFAULT_CAMPAIGN_CONFIG.require_full_preferences,
    ),
    competition_thresholds: CONFIG_FIELDS.competition_thresholds.default(() => ({
      ...DEFAULT_CAMPAIGN_CONFIG.competition_thresholds,
    })),
    appeal_window_hours: CONFIG_FIELDS.appeal_window_hours.default(DEFAULT_CAMPAIGN_CONFIG.appeal_window_hours),
    bank_review_sample_size: CONFIG_FIELDS.bank_review_sample_size.default(
      DEFAULT_CAMPAIGN_CONFIG.bank_review_sample_size,
    ),
  })
  .superRefine(checkWeights, whenValid(['alpha', 'beta']))
  .superRefine(checkScvWeights, whenValid(SCV_WEIGHT_KEYS));

export type CampaignConfig = z.output<typeof CampaignConfigSchema>;

/** The five S_cv weights of a campaign, in the shape `computeScv` takes. */
export type ScvWeights = Readonly<Record<ScvWeightKey, number>>;

export function scvWeightsOf(config: CampaignConfig): ScvWeights {
  return Object.fromEntries(SCV_WEIGHT_KEYS.map((key) => [key, config[key]])) as ScvWeights;
}

/**
 * Changed parameters only. The API merges them into the stored config and parses the result with
 * CampaignConfigSchema, so α + β and the S_cv weights are always checked on the merged values.
 */
export const CampaignConfigPatchSchema = z
  .object(CONFIG_FIELDS)
  .partial()
  .superRefine(checkWeights, whenValid(['alpha', 'beta']))
  .superRefine(checkScvWeights, whenValid(SCV_WEIGHT_KEYS));

export type CampaignConfigPatch = z.output<typeof CampaignConfigPatchSchema>;

/**
 * The first phase that uses each parameter (US-1.10 › Tham số theo pha, CONTEXT D56). Once the
 * campaign has reached that phase the parameter is locked, so every student of a campaign is scored
 * and ranked with the same values (AGENTS › Invariant 9). `INTAKE`: locked when the campaign opens.
 * `null`: not used for any score or order, editable until the campaign is closed or cancelled.
 */
export const CAMPAIGN_CONFIG_USED_FROM = {
  // The default length of an exam blueprint, taken when the question bank of a JD is created.
  t_test_minutes: 'INTAKE',
  // Used by the first matching run, which the center may start during intake (US-3.2 AC-13).
  match_top_m: 'INTAKE',
  // S_cv scored during intake is computed again when a weight changes (US-1.10 AC-2).
  scv_weight_must_have: 'PREFERENCE_SELECTION',
  scv_weight_nice_to_have: 'PREFERENCE_SELECTION',
  scv_weight_project: 'PREFERENCE_SELECTION',
  scv_weight_education: 'PREFERENCE_SELECTION',
  scv_weight_language: 'PREFERENCE_SELECTION',
  theta_cv: 'PREFERENCE_SELECTION',
  n_nv: 'PREFERENCE_SELECTION',
  require_full_preferences: 'PREFERENCE_SELECTION',
  no_preference_policy: 'PREFERENCE_SELECTION',
  competition_thresholds: 'PREFERENCE_SELECTION',
  theta_test: 'TESTING',
  alpha: 'TESTING',
  beta: 'TESTING',
  appeal_window_hours: 'TESTING',
  k: 'ALLOCATION_REVIEW',
  r_max: 'ALLOCATION_REVIEW',
  sla_hr_business_days: 'ALLOCATION_REVIEW',
  t_offer_days: 'ALLOCATION_REVIEW',
  // Every reserve and every declined offer of a campaign is handled with the same values (US-5.4).
  reserve_ttl_days: 'ALLOCATION_REVIEW',
  offer_decline_policy: 'ALLOCATION_REVIEW',
  // Students see at preference selection whether the order of their preferences counts (US-5.9).
  allocation_algorithm: 'PREFERENCE_SELECTION',
  reminder_hours_before: null,
  // Only how many questions a reviewer is shown: no score depends on it.
  bank_review_sample_size: null,
} as const satisfies Record<keyof CampaignConfig, CampaignStatus | null>;

/** Whether the campaign has reached `phase`, in the order of CAMPAIGN_STATES (CANCELLED is last). */
function hasReached(status: CampaignStatus, phase: CampaignStatus): boolean {
  return CAMPAIGN_STATES.indexOf(status) >= CAMPAIGN_STATES.indexOf(phase);
}

/** Whether a final state: closed or cancelled. */
export function isCampaignFinal(status: CampaignStatus): boolean {
  return (CAMPAIGN_FINAL_STATES as readonly CampaignStatus[]).includes(status);
}

/**
 * Whether `key` can no longer change in a campaign whose actual phase is `phase` (US-1.10 AC-1).
 * The actual phase counts a passed deadline as the next phase, like `assertPhase`; the API works
 * it out, the form passes the status it shows.
 */
export function isConfigKeyLocked(key: keyof CampaignConfig, phase: CampaignStatus): boolean {
  if (isCampaignFinal(phase)) return true;
  const usedFrom = CAMPAIGN_CONFIG_USED_FROM[key];
  return usedFrom !== null && hasReached(phase, usedFrom);
}

// --- Target (khóa, ngành) ---------------------------------------------------------------------

const valueList = (empty: string, duplicate: string) =>
  z
    .array(
      z
        .string()
        .trim()
        .min(1, { error: 'Giá trị không được để trống' })
        .max(100, { error: 'Giá trị tối đa 100 ký tự' }),
    )
    .min(1, { error: empty })
    .max(50, { error: 'Tối đa 50 giá trị' })
    .refine((values) => new Set(values.map(normalizeAudienceValue)).size === values.length, {
      error: duplicate,
    });

/** Who the campaign is for (CONTEXT D27): stored in campaigns.config.target. */
export const CampaignTargetSchema = z.object({
  cohorts: valueList('Nhập ít nhất một khóa', 'Có khóa bị trùng'),
  majors: valueList('Nhập ít nhất một ngành', 'Có ngành bị trùng'),
});

export type CampaignTarget = z.output<typeof CampaignTargetSchema>;

// Cohorts and majors match ignoring case, extra spaces and the Unicode form of the accents.
export { normalizeAudienceValue };

// --- Phase deadlines --------------------------------------------------------------------------

const deadline = z.iso.datetime({ offset: true, error: 'Thời điểm không hợp lệ' });

function checkIncreasing(deadlines: Partial<Record<CampaignDeadlineKey, string | null>>, ctx: z.RefinementCtx) {
  let previous: { key: CampaignDeadlineKey; at: number } | undefined;
  for (const key of CAMPAIGN_DEADLINE_KEYS) {
    const value = deadlines[key];
    if (value == null) continue;
    const at = Date.parse(value);
    if (previous && at <= previous.at) {
      ctx.addIssue({ code: 'custom', message: 'Mốc này phải sau mốc của giai đoạn trước', path: [key] });
    }
    previous = { key, at };
  }
}

/**
 * Deadlines in a request. A key left out is not set (create) or unchanged (update); `null` clears
 * it while the campaign is a draft. Deadlines that are given must increase in phase order.
 */
export const PhaseDeadlinesInputSchema = z
  .object({
    intake_end: deadline.nullable().optional(),
    preference_end: deadline.nullable().optional(),
    testing_end: deadline.nullable().optional(),
  })
  .superRefine(checkIncreasing, whenValid(CAMPAIGN_DEADLINE_KEYS));

export type PhaseDeadlinesInput = z.output<typeof PhaseDeadlinesInputSchema>;

/** Deadlines as stored and returned. The API also parses merged deadlines with it before saving. */
export const PhaseDeadlinesSchema = z
  .object({
    intake_end: deadline.optional(),
    preference_end: deadline.optional(),
    testing_end: deadline.optional(),
  })
  .superRefine(checkIncreasing, whenValid(CAMPAIGN_DEADLINE_KEYS));

/** ISO 8601 instants; a draft may still miss some. */
export type CampaignDeadlines = z.output<typeof PhaseDeadlinesSchema>;

// --- Requests and responses -------------------------------------------------------------------

const CampaignNameSchema = z
  .string()
  .trim()
  .min(1, { error: 'Vui lòng nhập tên đợt' })
  .max(200, { error: 'Tên đợt tối đa 200 ký tự' });

/** Body of `POST /api/campaigns`. Parameters left out take the PRD defaults (AC-1). */
export const CreateCampaignRequestSchema = z.object({
  name: CampaignNameSchema,
  target: CampaignTargetSchema,
  phaseDeadlines: PhaseDeadlinesInputSchema.prefault({}),
  config: CampaignConfigSchema.prefault({}),
});

export type CreateCampaignRequest = z.output<typeof CreateCampaignRequestSchema>;

/**
 * Body of `PATCH /api/campaigns/{id}`: only the sections and keys that change. After DRAFT a change
 * needs a `reason`, and only what the phase still allows may change (US-1.10, CONTEXT D56).
 */
export const UpdateCampaignRequestSchema = z.object({
  rowVersion: RowVersionSchema,
  name: CampaignNameSchema.optional(),
  target: CampaignTargetSchema.optional(),
  phaseDeadlines: PhaseDeadlinesInputSchema.optional(),
  config: CampaignConfigPatchSchema.optional(),
  reason: z.string().trim().max(500, { error: 'Lý do tối đa 500 ký tự' }).optional(),
});

export type UpdateCampaignRequest = z.output<typeof UpdateCampaignRequestSchema>;

/**
 * A deadline still ahead may move earlier, but not closer than this to now (US-1.10 AC-4): students
 * and HR are told, and need time to act on it.
 */
export const DEADLINE_MIN_NOTICE_HOURS = 24;

/**
 * The earliest a deadline still ahead may move to (US-1.10 AC-4): any time after the current one,
 * or earlier but at least DEADLINE_MIN_NOTICE_HOURS from `now`.
 */
export function earliestDeadlineMove(current: string, now: Date): Date {
  return new Date(Math.min(Date.parse(current), now.getTime() + DEADLINE_MIN_NOTICE_HOURS * 3_600_000));
}

/** Message the API and the form show when an open campaign is edited without a reason. */
export const CAMPAIGN_EDIT_REASON_REQUIRED = 'Nhập lý do sửa đợt';

/** Message the API returns when a deadline moves earlier than DEADLINE_MIN_NOTICE_HOURS from now. */
export const DEADLINE_TOO_SOON = `Mốc dời sớm phải cách hiện tại ít nhất ${DEADLINE_MIN_NOTICE_HOURS} giờ`;

/** Message the API returns when a deadline of an open campaign is cleared. */
export const DEADLINE_REQUIRED = 'Đợt đã mở phải có đủ các mốc';

/** The form used once the campaign has left DRAFT: the reason becomes required. */
export const UpdateRunningCampaignRequestSchema = UpdateCampaignRequestSchema.extend({
  reason: z
    .string()
    .trim()
    .min(1, { error: CAMPAIGN_EDIT_REASON_REQUIRED })
    .max(500, { error: 'Lý do tối đa 500 ký tự' }),
});

/** Body of `POST /api/campaigns/{id}/open`. */
export const OpenCampaignRequestSchema = z.object({ rowVersion: RowVersionSchema });

export type OpenCampaignRequest = z.output<typeof OpenCampaignRequestSchema>;

/** Message the API and the dialog show when a campaign is cancelled without a reason. */
export const CAMPAIGN_CANCEL_REASON_REQUIRED = 'Nhập lý do hủy đợt';

/**
 * Body of `POST /api/campaigns/{id}/cancel` (US-1.10 AC-6): students and HR of the campaign are
 * told the reason.
 */
export const CancelCampaignRequestSchema = z.object({
  rowVersion: RowVersionSchema,
  reason: z
    .string()
    .trim()
    .min(1, { error: CAMPAIGN_CANCEL_REASON_REQUIRED })
    .max(500, { error: 'Lý do tối đa 500 ký tự' }),
});

export type CancelCampaignRequest = z.output<typeof CancelCampaignRequestSchema>;

/** Query of `DELETE /api/campaigns/{id}` (US-1.10 AC-9): a DELETE has no body. */
export const DeleteCampaignQuerySchema = z.object({ rowVersion: RowVersionFieldSchema });

export type DeleteCampaignQuery = z.output<typeof DeleteCampaignQuerySchema>;

export const CampaignSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  status: z.enum(CAMPAIGN_STATES),
  target: CampaignTargetSchema,
  phaseDeadlines: PhaseDeadlinesSchema,
  config: CampaignConfigSchema,
  rowVersion: z.number().int(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type Campaign = z.output<typeof CampaignSchema>;

export const CampaignListSchema = z.object({ items: z.array(CampaignSchema) });

export type CampaignList = z.output<typeof CampaignListSchema>;
