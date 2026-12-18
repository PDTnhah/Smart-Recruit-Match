import { CAMPAIGN_STATES } from '../../states/campaign.js';
import {
  actualCampaignPhase,
  CAMPAIGN_CONFIG_USED_FROM,
  CampaignConfigPatchSchema,
  CampaignConfigSchema,
  CampaignTargetSchema,
  CreateCampaignRequestSchema,
  DEFAULT_CAMPAIGN_CONFIG,
  DeleteCampaignQuerySchema,
  earliestDeadlineMove,
  isConfigKeyLocked,
  normalizeAudienceValue,
  PHASE_END_DEADLINE,
  PhaseDeadlinesInputSchema,
  PREFERENCES_MAX,
  SCV_WEIGHT_KEYS,
  scvWeightsOf,
  toHundredths,
  UpdateRunningCampaignRequestSchema,
} from '../campaign.js';

const target = { cohorts: ['K66'], majors: ['CNTT'] };

interface Issue {
  path: PropertyKey[];
  message: string;
}

function issues(result: { success: boolean; error?: { issues: Issue[] } }): string[] {
  return result.error?.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`) ?? [];
}

describe('GĐ0: campaign config schema', () => {
  it('GĐ0: omitted parameters take the PRD defaults', () => {
    expect(CampaignConfigSchema.parse({})).toEqual({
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
      // US-5.4 (CONTEXT D66).
      reserve_ttl_days: 7,
      offer_decline_policy: 'DEMOTE',
      // US-5.9 (CONTEXT D77).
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
    });
    expect(CampaignConfigSchema.parse({})).toEqual(DEFAULT_CAMPAIGN_CONFIG);
  });

  it('GĐ4 Q6 policy and require_full_preferences take their defaults on an older config (US-3.3 AC-19)', () => {
    const older = { n_nv: 4, theta_cv: 60 };
    expect(CampaignConfigSchema.parse(older)).toMatchObject({
      n_nv: 4,
      no_preference_policy: 'AUTO_ASSIGN_TOP_SCV',
      require_full_preferences: false,
    });
    const parsed = CampaignConfigSchema.parse({ no_preference_policy: 'NONE', require_full_preferences: true });
    expect(parsed).toMatchObject({ no_preference_policy: 'NONE', require_full_preferences: true });
    expect(CampaignConfigSchema.safeParse({ no_preference_policy: 'RANDOM' }).success).toBe(false);
    expect(CampaignConfigSchema.safeParse({ require_full_preferences: 'yes' }).success).toBe(false);
    expect(CampaignConfigPatchSchema.parse({ require_full_preferences: true })).toEqual({ require_full_preferences: true });
  });

  it('GĐ4 N_NV is at most PREFERENCES_MAX, the size of a preference list (CONTEXT D47)', () => {
    const nNv = (value: number) => CampaignConfigSchema.safeParse({ n_nv: value }).success;
    expect([nNv(1), nNv(PREFERENCES_MAX)]).toEqual([true, true]);
    expect(nNv(PREFERENCES_MAX + 1)).toBe(false);
  });

  it('GĐ3 match_top_m is an integer from 1 to 50 (US-3.2 AC-6)', () => {
    const topM = (value: number) => CampaignConfigSchema.safeParse({ match_top_m: value }).success;
    expect([topM(1), topM(50)]).toEqual([true, true]);
    expect([topM(0), topM(51), topM(2.5)]).toEqual([false, false, false]);
  });

  it('GĐ6 appeal_window_hours defaults to 48 and accepts whole hours from 1 to 168 (US-4.4 AC-14)', () => {
    const hours = (value: number) => CampaignConfigSchema.safeParse({ appeal_window_hours: value }).success;
    expect(CampaignConfigSchema.parse({ n_nv: 4 }).appeal_window_hours).toBe(48);
    expect([hours(1), hours(168)]).toEqual([true, true]);
    expect([hours(0), hours(169), hours(1.5)]).toEqual([false, false, false]);
  });

  it('GĐ0: create request fills config and deadlines when they are left out', () => {
    const parsed = CreateCampaignRequestSchema.parse({ name: ' Đợt HK1 ', target });
    expect(parsed).toEqual({ name: 'Đợt HK1', target, phaseDeadlines: {}, config: DEFAULT_CAMPAIGN_CONFIG });
    expect(CreateCampaignRequestSchema.parse({ name: 'Đợt', target, config: { n_nv: 5 } }).config).toEqual({
      ...DEFAULT_CAMPAIGN_CONFIG,
      n_nv: 5,
    });
  });

  it('GĐ0: rejects alpha + beta != 1', () => {
    expect(issues(CampaignConfigSchema.safeParse({ alpha: 0.5, beta: 0.6 }))).toEqual(['beta: α + β phải bằng 1']);
    expect(issues(CampaignConfigSchema.safeParse({ alpha: 0.5 }))).toEqual(['beta: α + β phải bằng 1']);
  });

  it('GĐ0: reports alpha + beta together with errors of other fields', () => {
    expect(issues(CampaignConfigSchema.safeParse({ alpha: 0.5, beta: 0.6, k: 0 }))).toEqual([
      'k: k phải từ 1 trở lên',
      'beta: α + β phải bằng 1',
    ]);
  });

  it('GĐ0: compares alpha + beta as integers ×100, not floats', () => {
    // 0.1 + 0.2 !== 0.3 and 0.7 + 0.3 is fine only after rounding to hundredths.
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(CampaignConfigSchema.safeParse({ alpha: 0.3, beta: 0.7 }).success).toBe(true);
    expect(CampaignConfigSchema.safeParse({ alpha: 0.07, beta: 0.93 }).success).toBe(true);
    expect(CampaignConfigSchema.safeParse({ alpha: 1, beta: 0 }).success).toBe(true);
    expect(toHundredths(0.29 + 0.01)).toBe(30);
  });

  it('GĐ0: rejects alpha or beta outside 0..1 or with more than two decimals', () => {
    expect(issues(CampaignConfigSchema.safeParse({ alpha: -0.1, beta: 1.1 }))).toEqual([
      'alpha: α phải từ 0 đến 1',
      'beta: β phải từ 0 đến 1',
    ]);
    expect(issues(CampaignConfigSchema.safeParse({ alpha: 0.333, beta: 0.667 }))).toEqual([
      'alpha: α có tối đa hai chữ số thập phân',
      'beta: β có tối đa hai chữ số thập phân',
    ]);
  });

  it('GĐ0: rejects thresholds outside 0..100', () => {
    expect(issues(CampaignConfigSchema.safeParse({ theta_cv: -1, theta_test: 100.5 }))).toEqual([
      'theta_cv: θ_cv phải từ 0 đến 100',
      'theta_test: θ_test phải từ 0 đến 100',
    ]);
    expect(CampaignConfigSchema.safeParse({ theta_cv: 0, theta_test: 100 }).success).toBe(true);
  });

  it('GĐ0: N_NV and R_max must be positive integers', () => {
    expect(issues(CampaignConfigSchema.safeParse({ n_nv: 0, r_max: 2.5 }))).toEqual([
      'n_nv: N_NV phải lớn hơn 0',
      'r_max: R_max phải là số nguyên',
    ]);
  });

  it('GĐ0: rejects k < 1 and T_test <= 0', () => {
    expect(issues(CampaignConfigSchema.safeParse({ k: 0.9, t_test_minutes: 0 }))).toEqual([
      'k: k phải từ 1 trở lên',
      't_test_minutes: T_test phải lớn hơn 0',
    ]);
    expect(CampaignConfigSchema.safeParse({ k: 1 }).success).toBe(true);
  });

  it('rejects a parameter that is not a number (empty form field)', () => {
    expect(issues(CampaignConfigSchema.safeParse({ n_nv: Number.NaN }))).toEqual(['n_nv: N_NV phải là một số']);
  });

  it('patch schema has no defaults and checks the weights only when both are given', () => {
    expect(CampaignConfigPatchSchema.parse({})).toEqual({});
    expect(CampaignConfigPatchSchema.parse({ alpha: 0.5 })).toEqual({ alpha: 0.5 });
    expect(issues(CampaignConfigPatchSchema.safeParse({ alpha: 0.5, beta: 0.6 }))).toEqual([
      'beta: α + β phải bằng 1',
    ]);
  });
});

describe('GĐ4: competition thresholds in the campaign config (US-3.4 AC-9, CONTEXT D48)', () => {
  const thresholds = (low_below: unknown, high_from: unknown) =>
    CampaignConfigSchema.safeParse({ competition_thresholds: { low_below, high_from } });

  it('GĐ4 an older config gets the default thresholds, each parse its own copy', () => {
    const first = CampaignConfigSchema.parse({ n_nv: 3 });
    expect(first.competition_thresholds).toEqual({ low_below: 1, high_from: 3 });
    first.competition_thresholds.low_below = 2;
    expect(CampaignConfigSchema.parse({}).competition_thresholds).toEqual({ low_below: 1, high_from: 3 });
  });

  it('GĐ4 thresholds are positive, at most 100, with two decimals, low below high', () => {
    expect(thresholds(0.5, 2.25).success).toBe(true);
    expect(thresholds(0.01, 100).success).toBe(true);
    expect(issues(thresholds(0, 3))).toEqual(['competition_thresholds.low_below: Ngưỡng cạnh tranh thấp phải lớn hơn 0']);
    expect(issues(thresholds(1, 101))).toEqual(['competition_thresholds.high_from: Ngưỡng cạnh tranh cao tối đa 100']);
    expect(issues(thresholds(1.005, 3))).toEqual([
      'competition_thresholds.low_below: Ngưỡng cạnh tranh thấp có tối đa hai chữ số thập phân',
    ]);
    expect(issues(thresholds(3, 3))).toEqual([
      'competition_thresholds.high_from: Ngưỡng cạnh tranh thấp phải nhỏ hơn ngưỡng cạnh tranh cao',
    ]);
    expect(issues(thresholds(2.5, 1))).toEqual([
      'competition_thresholds.high_from: Ngưỡng cạnh tranh thấp phải nhỏ hơn ngưỡng cạnh tranh cao',
    ]);
    // The order is checked only once both values are valid.
    expect(issues(thresholds('x', 1))).toEqual(['competition_thresholds.low_below: Ngưỡng cạnh tranh thấp phải là một số']);
  });

  it('GĐ4 a patch replaces both thresholds together', () => {
    const both = { competition_thresholds: { low_below: 0.8, high_from: 2 } };
    expect(CampaignConfigPatchSchema.parse(both)).toEqual(both);
    expect(CampaignConfigPatchSchema.safeParse({ competition_thresholds: { low_below: 0.8 } }).success).toBe(false);
  });
});

describe('GĐ0: S_cv weights in the campaign config (US-3.1, CONTEXT D41)', () => {
  const weights = (values: number[]) => Object.fromEntries(SCV_WEIGHT_KEYS.map((key, i) => [key, values[i]]));

  it('GĐ0 S_cv weights default and sum error shows with other errors', () => {
    // A campaign stored before these keys existed is parsed with the PRD › S_cv defaults.
    const legacy = CampaignConfigSchema.parse({ n_nv: 3, alpha: 0.4, beta: 0.6 });
    expect(scvWeightsOf(legacy)).toEqual({
      scv_weight_must_have: 0.4,
      scv_weight_nice_to_have: 0.15,
      scv_weight_project: 0.2,
      scv_weight_education: 0.15,
      scv_weight_language: 0.1,
    });
    expect(issues(CampaignConfigSchema.safeParse({ ...weights([0.5, 0.15, 0.2, 0.15, 0.1]), k: 0 }))).toEqual([
      'k: k phải từ 1 trở lên',
      'scv_weight_language: Tổng 5 trọng số S_cv phải bằng 1',
    ]);
    // Both sums are wrong: each reports on its own last field.
    expect(issues(CampaignConfigSchema.safeParse({ alpha: 0.5, scv_weight_project: 0.3 }))).toEqual([
      'beta: α + β phải bằng 1',
      'scv_weight_language: Tổng 5 trọng số S_cv phải bằng 1',
    ]);
  });

  it('GĐ0 S_cv weights must sum to 1 and be non-negative', () => {
    expect(CampaignConfigSchema.safeParse(weights([0.3, 0.1, 0.3, 0.2, 0.1])).success).toBe(true);
    expect(CampaignConfigSchema.safeParse(weights([1, 0, 0, 0, 0])).success).toBe(true);
    // Compared ×100: 0.1 + 0.2 + 0.7 is 1 although the float sum is not.
    expect(CampaignConfigSchema.safeParse(weights([0.1, 0.2, 0.7, 0, 0])).success).toBe(true);
    expect(issues(CampaignConfigSchema.safeParse(weights([0.4, 0.15, 0.2, 0.15, 0.11])))).toEqual([
      'scv_weight_language: Tổng 5 trọng số S_cv phải bằng 1',
    ]);
    expect(issues(CampaignConfigSchema.safeParse(weights([0.6, -0.1, 0.2, 0.2, 0.1])))).toEqual([
      'scv_weight_nice_to_have: Trọng số kỹ năng bổ trợ phải từ 0 đến 1',
    ]);
    expect(issues(CampaignConfigSchema.safeParse(weights([0.405, 0.145, 0.2, 0.15, 0.1])))).toEqual([
      'scv_weight_must_have: Trọng số kỹ năng bắt buộc có tối đa hai chữ số thập phân',
      'scv_weight_nice_to_have: Trọng số kỹ năng bổ trợ có tối đa hai chữ số thập phân',
    ]);
  });

  it('GĐ0 S_cv weight patch is checked only when all five are given', () => {
    expect(CampaignConfigPatchSchema.parse({ scv_weight_project: 0.3 })).toEqual({ scv_weight_project: 0.3 });
    expect(issues(CampaignConfigPatchSchema.safeParse(weights([0.4, 0.15, 0.3, 0.15, 0.1])))).toEqual([
      'scv_weight_language: Tổng 5 trọng số S_cv phải bằng 1',
    ]);
  });
});

describe('GĐ0: campaign target schema', () => {
  it('requires at least one cohort and one major', () => {
    expect(issues(CampaignTargetSchema.safeParse({ cohorts: [], majors: [] }))).toEqual([
      'cohorts: Nhập ít nhất một khóa',
      'majors: Nhập ít nhất một ngành',
    ]);
  });

  it('trims values and rejects duplicates that differ only in case', () => {
    expect(CampaignTargetSchema.parse({ cohorts: [' K66 '], majors: ['CNTT'] })).toEqual(target);
    expect(issues(CampaignTargetSchema.safeParse({ cohorts: ['K66'], majors: ['CNTT', 'cntt'] }))).toEqual([
      'majors: Có ngành bị trùng',
    ]);
  });

  it('GĐ0 audience values match however the accents were typed (NFC) and with extra spaces', () => {
    const decomposed = 'Công nghệ thông tin'.normalize('NFD');
    expect(normalizeAudienceValue(decomposed)).toBe(normalizeAudienceValue(' CÔNG  nghệ thông tin'));
    expect(issues(CampaignTargetSchema.safeParse({ cohorts: ['K66'], majors: ['Công nghệ thông tin', decomposed] }))).toEqual([
      'majors: Có ngành bị trùng',
    ]);
  });
});

describe('GĐ0: phase deadlines schema', () => {
  const intake = '2026-11-01T10:00:00.000Z';
  const preference = '2026-11-08T10:00:00+07:00';
  const testing = '2026-11-15T10:00:00.000Z';

  it('accepts increasing deadlines with or without an offset', () => {
    const deadlines = { intake_end: intake, preference_end: preference, testing_end: testing };
    expect(PhaseDeadlinesInputSchema.parse(deadlines)).toEqual(deadlines);
  });

  it('GĐ0: rejects non-increasing deadlines', () => {
    expect(
      issues(PhaseDeadlinesInputSchema.safeParse({ intake_end: testing, preference_end: preference, testing_end: intake })),
    ).toEqual([
      'preference_end: Mốc này phải sau mốc của giai đoạn trước',
      'testing_end: Mốc này phải sau mốc của giai đoạn trước',
    ]);
    expect(issues(PhaseDeadlinesInputSchema.safeParse({ intake_end: intake, preference_end: intake }))).toEqual([
      'preference_end: Mốc này phải sau mốc của giai đoạn trước',
    ]);
  });

  it('compares only the deadlines that are set, so a draft may miss some', () => {
    expect(PhaseDeadlinesInputSchema.safeParse({ intake_end: intake, testing_end: testing }).success).toBe(true);
    expect(PhaseDeadlinesInputSchema.safeParse({ intake_end: null, preference_end: preference }).success).toBe(true);
    expect(issues(PhaseDeadlinesInputSchema.safeParse({ intake_end: testing, testing_end: intake }))).toEqual([
      'testing_end: Mốc này phải sau mốc của giai đoạn trước',
    ]);
  });

  it('rejects a date without a time or an offset', () => {
    expect(issues(PhaseDeadlinesInputSchema.safeParse({ intake_end: '2026-11-01' }))).toEqual([
      'intake_end: Thời điểm không hợp lệ',
    ]);
  });

  it('names the deadline that ends each automatically advanced phase', () => {
    expect(PHASE_END_DEADLINE).toEqual({
      INTAKE: 'intake_end',
      PREFERENCE_SELECTION: 'preference_end',
      TESTING: 'testing_end',
    });
  });
});

describe('FR-41: edit form schema of an open campaign', () => {
  it('requires a reason', () => {
    expect(issues(UpdateRunningCampaignRequestSchema.safeParse({ rowVersion: 1, reason: '  ' }))).toEqual([
      'reason: Nhập lý do sửa đợt',
    ]);
    expect(UpdateRunningCampaignRequestSchema.safeParse({ rowVersion: 1, reason: 'Gia hạn nộp CV' }).success).toBe(true);
  });
});

describe('FR-41: parameters lock by the phase that uses them (GĐ0)', () => {
  it('names every parameter of the config, and only those', () => {
    expect(Object.keys(CAMPAIGN_CONFIG_USED_FROM).sort()).toEqual(Object.keys(DEFAULT_CAMPAIGN_CONFIG).sort());
  });

  it('GĐ0: a draft edits everything; opening locks T_test and the top M of matching', () => {
    for (const key of Object.keys(DEFAULT_CAMPAIGN_CONFIG) as (keyof typeof DEFAULT_CAMPAIGN_CONFIG)[]) {
      expect(isConfigKeyLocked(key, 'DRAFT')).toBe(false);
    }
    expect(isConfigKeyLocked('t_test_minutes', 'INTAKE')).toBe(true);
    expect(isConfigKeyLocked('match_top_m', 'INTAKE')).toBe(true);
  });

  it('GĐ0: each parameter stays editable until its phase starts', () => {
    const lockedIn = (key: keyof typeof CAMPAIGN_CONFIG_USED_FROM) =>
      CAMPAIGN_STATES.filter((phase) => isConfigKeyLocked(key, phase));
    expect(lockedIn('scv_weight_project')).toEqual(CAMPAIGN_STATES.slice(2));
    expect(lockedIn('theta_cv')).toEqual(CAMPAIGN_STATES.slice(2));
    expect(lockedIn('theta_test')).toEqual(CAMPAIGN_STATES.slice(3));
    expect(lockedIn('k')).toEqual(CAMPAIGN_STATES.slice(4));
    // US-5.9: students are told at preference selection whether their order counts.
    expect(lockedIn('allocation_algorithm')).toEqual(CAMPAIGN_STATES.slice(2));
    // Not used for scores or order: locked only once the campaign is over.
    expect(lockedIn('reminder_hours_before')).toEqual(['CLOSED', 'CANCELLED']);
  });
});

describe('GĐ0: actual phase of a campaign (CONTEXT D27, D56)', () => {
  const deadlines = {
    intake_end: '2026-11-01T10:00:00.000Z',
    preference_end: '2026-11-08T10:00:00.000Z',
    testing_end: '2026-11-15T10:00:00.000Z',
  };

  it('FR-41: a passed deadline counts as the next phase before the scheduler moves the campaign', () => {
    expect(actualCampaignPhase('INTAKE', deadlines, new Date('2026-10-20T00:00:00.000Z'))).toBe('INTAKE');
    // The deadline itself already belongs to the next phase.
    expect(actualCampaignPhase('INTAKE', deadlines, new Date(deadlines.intake_end))).toBe('PREFERENCE_SELECTION');
    // Several deadlines passed while the scheduler was down.
    expect(actualCampaignPhase('INTAKE', deadlines, new Date('2026-11-20T00:00:00.000Z'))).toBe('ALLOCATION_REVIEW');
  });

  it('phases without a deadline of their own, or with it unset, stay as they are', () => {
    const later = new Date('2027-01-01T00:00:00.000Z');
    expect(actualCampaignPhase('DRAFT', deadlines, later)).toBe('DRAFT');
    expect(actualCampaignPhase('SUPPLEMENTARY', deadlines, later)).toBe('SUPPLEMENTARY');
    expect(actualCampaignPhase('CANCELLED', deadlines, later)).toBe('CANCELLED');
    expect(actualCampaignPhase('TESTING', {}, later)).toBe('TESTING');
  });
});

describe('FR-41: earliest move of a deadline still ahead (US-1.10 AC-4)', () => {
  const now = new Date('2026-11-01T00:00:00.000Z');

  it('a deadline more than 24 hours ahead moves no earlier than 24 hours from now', () => {
    expect(earliestDeadlineMove('2026-11-10T00:00:00.000Z', now).toISOString()).toBe('2026-11-02T00:00:00.000Z');
  });

  it('a deadline within 24 hours may still move later, never earlier', () => {
    expect(earliestDeadlineMove('2026-11-01T06:00:00.000Z', now).toISOString()).toBe('2026-11-01T06:00:00.000Z');
  });
});

describe('FR-41: query of deleting a campaign (US-1.10 AC-9)', () => {
  it('reads the row version from the query string', () => {
    expect(DeleteCampaignQuerySchema.parse({ rowVersion: '3' })).toEqual({ rowVersion: 3 });
  });

  it('an empty or blank rowVersion fails instead of matching a new campaign at version 0', () => {
    for (const rowVersion of ['', ' ', '-1', '1.5', 'abc']) {
      expect(DeleteCampaignQuerySchema.safeParse({ rowVersion }).success).toBe(false);
    }
    expect(DeleteCampaignQuerySchema.safeParse({}).success).toBe(false);
  });
});
