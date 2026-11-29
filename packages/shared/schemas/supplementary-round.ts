import { z } from 'zod';
import { CAMPAIGN_STATES } from '../states/campaign.js';
import { ALLOCATION_ROUND_STATES } from '../states/allocation-round.js';
import { NOMINATION_STATES } from '../states/nomination.js';
import { RowVersionSchema } from './common.js';

// Supplementary rounds and closing a campaign (PRD GĐ10, FR-32, US-5.5, CONTEXT D67): the center
// opens round r once HR has answered (or its deadline passed), runs it through the round flow of
// US-5.2, and closes the campaign when nothing is running any more.

const id = z.number().int().positive();
const instant = z.iso.datetime({ offset: true });
const count = z.number().int().min(0);

/**
 * What keeps the center from opening the next supplementary round (AC-1, AC-5): the campaign is
 * not allocating, the newest round is a draft (or none was run), the next round is already open,
 * R_max rounds were run, HR still has nominations to answer before its deadline, nobody waits, or
 * no JD the waiting students ranked has a seat left.
 */
export const SUPPLEMENTARY_BLOCKERS = [
  'CAMPAIGN_PHASE',
  'LATEST_ROUND_NOT_PUBLISHED',
  'ROUND_ALREADY_OPEN',
  'R_MAX_REACHED',
  'REVIEW_PENDING',
  'QUEUE_EMPTY',
  'NO_CAPACITY',
] as const;

export type SupplementaryBlocker = (typeof SUPPLEMENTARY_BLOCKERS)[number];

export const SUPPLEMENTARY_BLOCKER_LABELS: Readonly<Record<SupplementaryBlocker, string>> = {
  CAMPAIGN_PHASE: 'Đợt không ở giai đoạn "Phân bổ & HR duyệt" hoặc "Vòng bổ sung"',
  LATEST_ROUND_NOT_PUBLISHED: 'Vòng phân bổ gần nhất chưa công bố',
  ROUND_ALREADY_OPEN: 'Vòng bổ sung kế tiếp đã mở và chưa chạy',
  R_MAX_REACHED: 'Đã chạy đủ số vòng tối đa (R_max)',
  REVIEW_PENDING: 'HR còn đề cử chưa phản hồi và chưa quá hạn',
  QUEUE_EMPTY: 'Không còn sinh viên trong hàng chờ',
  NO_CAPACITY: 'Không JD nào trong nguyện vọng của hàng chờ còn suất',
};

/**
 * What keeps the center from closing the campaign (AC-7, CONTEXT D67): it is not allocating, no
 * round was published, a round is still a draft, or nominations are still running (BR-08).
 */
export const CAMPAIGN_CLOSE_BLOCKERS = ['CAMPAIGN_PHASE', 'NO_PUBLISHED_ROUND', 'DRAFT_ROUND', 'ACTIVE_NOMINATIONS'] as const;

export type CampaignCloseBlocker = (typeof CAMPAIGN_CLOSE_BLOCKERS)[number];

export const CAMPAIGN_CLOSE_BLOCKER_LABELS: Readonly<Record<CampaignCloseBlocker, string>> = {
  CAMPAIGN_PHASE: 'Đợt không ở giai đoạn "Phân bổ & HR duyệt" hoặc "Vòng bổ sung"',
  NO_PUBLISHED_ROUND: 'Chưa công bố vòng phân bổ nào',
  DRAFT_ROUND: 'Còn vòng phân bổ ở dạng dự thảo',
  ACTIVE_NOMINATIONS: 'Còn hồ sơ đang chờ HR, phỏng vấn, chờ trả lời lời mời hoặc dự bị',
};

// Requests.

/** `POST /api/campaigns/{id}/close`: the campaign's row version as the screen shows it (AD-8). */
export const CloseCampaignRequestSchema = z.strictObject({ rowVersion: RowVersionSchema });

export type CloseCampaignRequest = z.output<typeof CloseCampaignRequestSchema>;

// Responses.

/** A JD with a seat for the next round: C_j(r) and what it is computed from (PRD GĐ10). */
export const SupplementaryJdSchema = z.object({
  jdId: id,
  title: z.string(),
  companyName: z.string(),
  quota: count,
  accepted: count,
  /** NOMINATED, INTERVIEW, PASSED and RESERVE in published rounds (CONTEXT D67). */
  inProcess: count,
  capacity: count,
  /** HR asked for more candidates (GĐ8 step 3): shown only, the engine does not favor it (D67). */
  supplementRequested: z.boolean(),
});

export type SupplementaryJd = z.output<typeof SupplementaryJdSchema>;

/** A nomination still running (BR-08), which keeps the campaign from closing. */
export const RunningNominationSchema = z.object({
  nominationId: id,
  roundNo: z.number().int().min(1),
  studentId: id,
  studentCode: z.string(),
  fullName: z.string(),
  jdId: id,
  jdTitle: z.string(),
  status: z.enum(NOMINATION_STATES),
});

export type RunningNomination = z.output<typeof RunningNominationSchema>;

/** A student who chose preferences and has no accepted offer: "Chưa được phân bổ" once closed. */
export const UnplacedStudentSchema = z.object({ studentId: id, studentCode: z.string(), fullName: z.string() });

export type UnplacedStudent = z.output<typeof UnplacedStudentSchema>;

/** `GET` and `POST /api/campaigns/{id}/supplementary-rounds` (CENTER, AC-1, AC-2). */
export const SupplementaryOverviewSchema = z.object({
  campaignId: id,
  campaignStatus: z.enum(CAMPAIGN_STATES),
  campaignRowVersion: count,
  rMax: z.number().int().min(1),
  /** Rounds run so far, a draft included. */
  roundsRun: count,
  roundsLeft: count,
  latestRound: z.object({ id, roundNo: z.number().int().min(1), status: z.enum(ALLOCATION_ROUND_STATES) }).nullable(),
  /** The round after the newest published one; null while that one is a draft, before round 1, or at R_max. */
  nextRound: z.object({ roundNo: z.number().int().min(2), opened: z.boolean(), openedAt: instant.nullable() }).nullable(),
  /** Who the next round would consider (BR-08, BR-16). */
  queue: z.object({
    students: count,
    /** Policy DEMOTE: ranked after every other student. */
    demoted: count,
    /** Policy EXCLUDE: not considered any more. */
    excluded: count,
  }),
  /** JDs with C_j(r) > 0 for the next round, by title. */
  jds: z.array(SupplementaryJdSchema),
  open: z.object({
    allowed: z.boolean(),
    blockers: z.array(z.enum(SUPPLEMENTARY_BLOCKERS)),
    /** With REVIEW_PENDING: nominations HR has yet to answer, and the last of their deadlines. */
    reviewPending: count,
    reviewDueAt: instant.nullable(),
  }),
  close: z.object({
    allowed: z.boolean(),
    blockers: z.array(z.enum(CAMPAIGN_CLOSE_BLOCKERS)),
    running: z.array(RunningNominationSchema),
    /** By student code. */
    unplaced: z.array(UnplacedStudentSchema),
  }),
});

export type SupplementaryOverview = z.output<typeof SupplementaryOverviewSchema>;

/** `POST /api/campaigns/{id}/close` (AC-7). */
export const CloseCampaignResultSchema = z.object({
  campaignId: id,
  status: z.literal('CLOSED'),
  closedAt: instant,
  /** Preferences still waiting (next round, test) that were closed. */
  closedPreferences: count,
  /** By student code. */
  unplaced: z.array(UnplacedStudentSchema),
});

export type CloseCampaignResult = z.output<typeof CloseCampaignResultSchema>;
