import { z } from 'zod';
import { CAMPAIGN_STATES } from '../states/campaign.js';
import { JOB_DESCRIPTION_STATES } from '../states/job-description.js';
import { COMPETITION_LEVELS } from './matching.js';

// Campaign dashboard of the center portal (FR-33, US-6.1): the recruitment funnel, the fill rate of
// each JD's quota and the preference / quota heatmap. Every number is counted by code, never by the
// LLM (ARCHITECTURE › Những chỗ cố ý KHÔNG dùng LLM). Rates travel as integer fractions; the web
// formats the percentage.

const id = z.number().int().positive();
const count = z.number().int().min(0);
const instant = z.iso.datetime({ offset: true });

/**
 * The eight stages of the funnel, in order (AC-1). A student counts at every stage they ever
 * reached: a nomination HR rejected still counts at NOMINATED.
 */
export const FUNNEL_STAGES = [
  'CV_SUBMITTED',
  'PROFILE_CONFIRMED',
  'PREFERENCES_CHOSEN',
  'TEST_SUBMITTED',
  'NOMINATED',
  'INTERVIEW_INVITED',
  'INTERVIEW_PASSED',
  'OFFER_ACCEPTED',
] as const;

export type FunnelStage = (typeof FUNNEL_STAGES)[number];

export const FUNNEL_STAGE_LABELS: Readonly<Record<FunnelStage, string>> = {
  CV_SUBMITTED: 'Đã nộp CV',
  PROFILE_CONFIRMED: 'Đã xác nhận hồ sơ',
  PREFERENCES_CHOSEN: 'Đã chọn nguyện vọng',
  TEST_SUBMITTED: 'Đã nộp bài test',
  NOMINATED: 'Đã được đề cử',
  INTERVIEW_INVITED: 'Được mời phỏng vấn',
  INTERVIEW_PASSED: 'Đạt phỏng vấn',
  OFFER_ACCEPTED: 'Đã nhận thực tập',
};

/** `numerator / denominator`, the denominator never 0: a rate that would divide by 0 is null. */
export const DashboardRateSchema = z.object({ numerator: count, denominator: id });

export type DashboardRate = z.output<typeof DashboardRateSchema>;

export const FunnelStepSchema = z.object({
  stage: z.enum(FUNNEL_STAGES),
  students: count,
  /** Students of this stage over those of the stage before; null for the first or after 0. */
  conversion: DashboardRateSchema.nullable(),
});

export type FunnelStep = z.output<typeof FunnelStepSchema>;

/** What the dashboard shows of a JD the center approved. */
const DashboardJdSchema = z.object({
  jdId: id,
  title: z.string(),
  companyName: z.string(),
  jdStatus: z.enum(JOB_DESCRIPTION_STATES),
  quota: count,
});

/**
 * AC-3: places taken (offers accepted), applications still running (nominations NOMINATED,
 * INTERVIEW, PASSED, RESERVE of published rounds) and accepted / quota.
 */
export const FillRateRowSchema = DashboardJdSchema.extend({
  accepted: count,
  inProgress: count,
  rate: DashboardRateSchema.nullable(),
});

export type FillRateRow = z.output<typeof FillRateRowSchema>;

export const FillRateTotalSchema = z.object({
  quota: count,
  accepted: count,
  inProgress: count,
  rate: DashboardRateSchema.nullable(),
});

export type FillRateTotal = z.output<typeof FillRateTotalSchema>;

export const FillRatesSchema = z.object({ rows: z.array(FillRateRowSchema), total: FillRateTotalSchema });

export type FillRates = z.output<typeof FillRatesSchema>;

/**
 * Preferences of rank `rank` for the JD, their count over its quota, and the level US-3.4's
 * thresholds give that ratio, which colours the cell (null without a quota).
 */
export const HeatmapCellSchema = z.object({
  rank: id,
  count,
  ratio: DashboardRateSchema.nullable(),
  level: z.enum(COMPETITION_LEVELS).nullable(),
});

export type HeatmapCell = z.output<typeof HeatmapCellSchema>;

/**
 * AC-4, AC-5: a JD's preferences by rank, then all of them with the competition level of US-3.4
 * (null without a quota). `underSubscribed` when they are fewer than its places.
 */
export const HeatmapRowSchema = DashboardJdSchema.extend({
  cells: z.array(HeatmapCellSchema),
  total: z.object({
    count,
    ratio: DashboardRateSchema.nullable(),
    level: z.enum(COMPETITION_LEVELS).nullable(),
  }),
  underSubscribed: z.boolean(),
});

export type HeatmapRow = z.output<typeof HeatmapRowSchema>;

export const PreferenceHeatmapSchema = z.object({
  /** The rank columns, 1…N_NV of the campaign (more if a stored preference ranks higher). */
  ranks: z.array(id),
  rows: z.array(HeatmapRowSchema),
});

export type PreferenceHeatmap = z.output<typeof PreferenceHeatmapSchema>;

export const UnderSubscribedJdSchema = z.object({
  jdId: id,
  title: z.string(),
  companyName: z.string(),
  nvCount: count,
  quota: id,
});

export type UnderSubscribedJd = z.output<typeof UnderSubscribedJdSchema>;

/**
 * `GET /api/campaigns/{id}/dashboard` (CENTER). JDs come by company name, then JD id; the same
 * data gives the same response but for `generatedAt` (AC-9).
 */
export const CampaignDashboardSchema = z.object({
  campaign: z.object({ id, name: z.string(), status: z.enum(CAMPAIGN_STATES) }),
  funnel: z.array(FunnelStepSchema),
  fillRates: FillRatesSchema,
  preferenceHeatmap: PreferenceHeatmapSchema,
  underSubscribedJds: z.array(UnderSubscribedJdSchema),
  generatedAt: instant,
});

export type CampaignDashboard = z.output<typeof CampaignDashboardSchema>;

// Close report of a campaign (FR-34, UC-08, US-6.5, CONTEXT D71): Excel or PDF files the center
// exports once the campaign is CLOSED, stored in the `reports` bucket and listed from there.

export const REPORT_FORMATS = ['xlsx', 'pdf'] as const;

export type ReportFormat = (typeof REPORT_FORMATS)[number];

/** `POST /api/campaigns/{id}/reports`. */
export const ExportCampaignReportRequestSchema = z.object({ format: z.enum(REPORT_FORMATS) });

export type ExportCampaignReportRequest = z.output<typeof ExportCampaignReportRequestSchema>;

/**
 * A report's file name in its campaign's folder: when (UTC, to the millisecond) and by whom it was
 * exported, e.g. `report-20261202T101530123Z-u7.xlsx`. It is the report's id in the API.
 */
export const CampaignReportIdSchema = z
  .string()
  .regex(/^report-\d{8}T\d{9}Z-u[1-9]\d{0,9}\.(xlsx|pdf)$/, { error: 'Mã báo cáo không hợp lệ' });

export const CampaignReportSchema = z.object({
  reportId: CampaignReportIdSchema,
  format: z.enum(REPORT_FORMATS),
  exportedAt: instant,
  exportedBy: z.object({ userId: id, fullName: z.string().nullable() }),
  sizeBytes: count,
});

export type CampaignReport = z.output<typeof CampaignReportSchema>;

/** `GET /api/campaigns/{id}/reports`: newest first. */
export const CampaignReportListSchema = z.object({ items: z.array(CampaignReportSchema) });

export type CampaignReportList = z.output<typeof CampaignReportListSchema>;
