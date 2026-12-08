import { z } from 'zod';
import { OFFER_RESPONSES } from '../states/offer.js';
import { CAMPAIGN_DEADLINE_KEYS, type CampaignDeadlineKey } from './campaign.js';
import { INTERVIEW_MODES } from './interview.js';

// Notifications (FR-8, US-1.7, CONTEXT D31). The API validates `type` + `payload` with these
// schemas before writing a row, and the web renders each type from the same shapes, so both sides
// agree on what a notification carries (AGENTS › Invariant 14). Later stories add a type here, a
// renderer in the web and, for email, a template in the notification module.

/** Where a notification is delivered: the in-app list (with SSE) and/or email through the outbox. */
export const NOTIFICATION_CHANNELS = ['IN_APP', 'EMAIL'] as const;

export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export const NOTIFICATION_TYPES = [
  'CAMPAIGN_OPENED',
  'HR_INVITED',
  'DEADLINE_REMINDER',
  // JD analysis and requirement versions (US-2.3, CONTEXT D35).
  'JD_REQUIREMENTS_READY',
  'JD_ANALYSIS_FAILED',
  'JD_REQUIREMENTS_VERSIONED',
  // CV analysis (US-2.4, CONTEXT D37).
  'CV_PROFILE_READY',
  'CV_ANALYSIS_FAILED',
  'CV_NEEDS_ATTENTION',
  // Preferences given by the system at the deadline (US-3.3, PRD Q6, CONTEXT D47).
  'PREFERENCES_AUTO_ASSIGNED',
  // JDs with fewer preferences than places once preference selection ended (US-3.4, CONTEXT D48).
  'JD_LOW_PREFERENCES',
  // A preference closed because its test was not taken by `testing_end` (US-4.3, BR-06, CONTEXT D51).
  'EXAM_NOT_TAKEN',
  // The results of a graded test are out (US-4.4 AC-11, CONTEXT D53).
  'EXAM_RESULT_PUBLISHED',
  // A campaign that has left DRAFT moved deadlines, or was cancelled (US-1.10, CONTEXT D56).
  'CAMPAIGN_DEADLINES_CHANGED',
  'CAMPAIGN_CANCELLED',
  // An allocation round was published (US-5.2, GĐ7 step 4, CONTEXT D64): in the app only.
  'NOMINATIONS_PUBLISHED',
  // HR review of nominations (US-5.3, CONTEXT D65): in the app only.
  'HR_REVIEW_DUE_SOON',
  'HR_REVIEW_OVERDUE',
  'SUPPLEMENT_REQUESTED',
  // Interviews and internship offers (US-5.4, GĐ9, CONTEXT D66): in the app only.
  'INTERVIEW_SCHEDULED',
  'INTERVIEW_RESCHEDULED',
  'INTERVIEW_RESCHEDULE_REQUESTED',
  'INTERVIEW_RESULT',
  'RESERVE_CLOSED',
  'OFFER_ANSWERED',
  // A supplementary round was opened (US-5.5, GĐ10, CONTEXT D67): in the app only.
  'SUPPLEMENTARY_ROUND_OPENED',
  // Appeals, question reports and papers graded again (US-4.6, GĐ6, CONTEXT D69): in the app only.
  'APPEAL_RESOLVED',
  'QUESTION_REPORT_RESOLVED',
  'EXAM_REGRADED',
  // Student account activation and password reset (US-1.13, US-1.14, CONTEXT D74): email only. The
  // row holds no link: the worker asks iam for the current one when sending, as for HR_INVITED.
  'STUDENT_INVITED',
  'PASSWORD_RESET',
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/**
 * Types shown in the app only (PRD › Thông báo, CONTEXT D35, D37): the recipient is usually on the
 * page already, and an email seconds later would repeat it. `notify` refuses the EMAIL channel for
 * them. CV_ANALYSIS_FAILED is emailed too: the student may have left, and must upload again before
 * the deadline.
 */
export const IN_APP_ONLY_NOTIFICATION_TYPES = [
  'JD_REQUIREMENTS_READY',
  'JD_ANALYSIS_FAILED',
  'JD_REQUIREMENTS_VERSIONED',
  'CV_PROFILE_READY',
  'CV_NEEDS_ATTENTION',
  'NOMINATIONS_PUBLISHED',
  'HR_REVIEW_DUE_SOON',
  'HR_REVIEW_OVERDUE',
  'SUPPLEMENT_REQUESTED',
  'INTERVIEW_SCHEDULED',
  'INTERVIEW_RESCHEDULED',
  'INTERVIEW_RESCHEDULE_REQUESTED',
  'INTERVIEW_RESULT',
  'RESERVE_CLOSED',
  'OFFER_ANSWERED',
  'SUPPLEMENTARY_ROUND_OPENED',
  'APPEAL_RESOLVED',
  'QUESTION_REPORT_RESOLVED',
  'EXAM_REGRADED',
] as const satisfies readonly NotificationType[];

/** Types that may be sent by email, each with a template in the notification module. */
export type EmailNotificationType = Exclude<NotificationType, (typeof IN_APP_ONLY_NOTIFICATION_TYPES)[number]>;

export function isEmailNotificationType(type: NotificationType): type is EmailNotificationType {
  return !(IN_APP_ONLY_NOTIFICATION_TYPES as readonly NotificationType[]).includes(type);
}

const id = z.number().int().positive();
const instant = z.iso.datetime({ offset: true });

/** A campaign left DRAFT; its target students may now submit CVs (PRD › Thông báo). */
export const CampaignOpenedPayloadSchema = z.object({
  campaignId: id,
  campaignName: z.string().min(1),
  intakeEnd: instant,
});

/**
 * An HR account was invited (US-1.5). Email only. The invitation token is never stored here: the
 * email worker asks iam for a link to the account's current invitation when it sends, so only the
 * newest invitation is ever emailed and no live token rests in the database (CONTEXT D31).
 */
export const HrInvitedPayloadSchema = z.object({
  companyId: id,
});

/** A student account was created or its activation link re-sent (US-1.14); no link stored. */
export const StudentInvitedPayloadSchema = z.object({});

/** A password reset was requested (US-1.13); no link stored. */
export const PasswordResetPayloadSchema = z.object({});

/** A campaign deadline is near and the recipient still has something to do before it. */
export const DeadlineReminderPayloadSchema = z.object({
  campaignId: id,
  campaignName: z.string().min(1),
  deadlineKey: z.enum(CAMPAIGN_DEADLINE_KEYS),
  deadline: instant,
});

/** The AI proposed normalised requirements for a JD; HR of its company reviews and confirms them. */
export const JdRequirementsReadyPayloadSchema = z.object({
  jdId: id,
  jdTitle: z.string().min(1),
});

/** The AI could not analyse a JD; HR of its company enters the requirements by hand. */
export const JdAnalysisFailedPayloadSchema = z.object({
  jdId: id,
  jdTitle: z.string().min(1),
});

/** An approved JD got a new requirements version (BR-18); sent to center staff. */
export const JdRequirementsVersionedPayloadSchema = z.object({
  jdId: id,
  jdTitle: z.string().min(1),
  companyName: z.string().min(1),
  version: id,
});

/** The CV Parser read a student's CV; the student reviews and confirms the profile (US-2.6). */
export const CvProfileReadyPayloadSchema = z.object({
  cvId: id,
  campaignId: id,
  campaignName: z.string().min(1),
});

/** The CV Parser could not read a student's CV; the student uploads it again. */
export const CvAnalysisFailedPayloadSchema = CvProfileReadyPayloadSchema;

/** Why center staff look at a CV: its analysis failed, or its file hid text from the reader. */
export const CV_ATTENTION_REASONS = ['ANALYSIS_FAILED', 'HIDDEN_TEXT'] as const;

export type CvAttentionReason = (typeof CV_ATTENTION_REASONS)[number];

/** A CV needs center staff (US-2.4 AC-11); the page "CV cần xử lý" lists them all. */
export const CvNeedsAttentionPayloadSchema = z.object({
  cvId: id,
  campaignId: id,
  campaignName: z.string().min(1),
  reason: z.enum(CV_ATTENTION_REASONS),
});

/**
 * The student chose no preference by `preference_end`, so the system gave them the first `count`
 * JDs of their shortlist (Q6, US-3.3 AC-10). In the app and by email: the student may not be back
 * before the tests start.
 */
export const PreferencesAutoAssignedPayloadSchema = z.object({
  campaignId: id,
  campaignName: z.string().min(1),
  count: id,
});

/**
 * Preference selection ended and Q6 is done: the JDs of the campaign with fewer preferences than
 * places (PRD › Cơ chế hỗ trợ JD ít hồ sơ, US-3.4 AC-5), counted from the database. Sent to center
 * staff in the app and by email, so they can contact the companies.
 */
export const JdLowPreferencesPayloadSchema = z.object({
  campaignId: id,
  campaignName: z.string().min(1),
  jds: z
    .array(
      z.object({
        jdId: id,
        title: z.string().min(1),
        companyName: z.string().min(1),
        nvCount: z.number().int().min(0),
        quota: id,
      }),
    )
    .min(1),
});

/**
 * The student did not take the test of a preference by `testing_end`, so the preference is closed
 * (BR-06, US-4.3 AC-10). One notice per preference, in the app and by email.
 */
export const ExamNotTakenPayloadSchema = z.object({
  campaignId: id,
  campaignName: z.string().min(1),
  preferenceId: id,
  rank: id,
  jdTitle: z.string().min(1),
  companyName: z.string().min(1),
});

/**
 * The test of a preference is graded and its results are out (US-4.4 AC-11). One notice per
 * session, in the app and by email; the scores are shown on the result page, not in the notice.
 */
export const ExamResultPublishedPayloadSchema = z.object({
  campaignId: id,
  campaignName: z.string().min(1),
  sessionId: id,
  preferenceId: id,
  rank: id,
  jdTitle: z.string().min(1),
  companyName: z.string().min(1),
});

/**
 * Who a campaign notice is written for (US-1.10): students and HR take part in a campaign through
 * different pages, so the link and the wording depend on it.
 */
export const CAMPAIGN_NOTICE_AUDIENCES = ['STUDENT', 'HR'] as const;

export type CampaignNoticeAudience = (typeof CAMPAIGN_NOTICE_AUDIENCES)[number];

/**
 * How a campaign notice names each deadline: what it closes for the reader. The notice in the app
 * and its email use the same names (US-1.10 AC-5).
 */
export const CAMPAIGN_NOTICE_DEADLINE_NAMES: Readonly<
  Record<CampaignNoticeAudience, Readonly<Record<CampaignDeadlineKey, string>>>
> = {
  STUDENT: { intake_end: 'Hạn nộp CV', preference_end: 'Hạn chọn nguyện vọng', testing_end: 'Hạn làm bài test' },
  HR: {
    intake_end: 'Hạn gửi JD',
    preference_end: 'Hạn sinh viên chọn nguyện vọng',
    testing_end: 'Hạn sinh viên làm bài test',
  },
};

const reason = z.string().trim().min(1).max(500);

/**
 * Deadlines of an open campaign moved, later or earlier (US-1.10 AC-5, CONTEXT D56). One notice per
 * edit, to the target students and the HR of companies with a JD in the campaign, in the app and by
 * email, with the reason the center gave.
 */
export const CampaignDeadlinesChangedPayloadSchema = z.object({
  campaignId: id,
  campaignName: z.string().min(1),
  audience: z.enum(CAMPAIGN_NOTICE_AUDIENCES),
  deadlines: z
    .array(z.object({ key: z.enum(CAMPAIGN_DEADLINE_KEYS), before: instant, after: instant }))
    .min(1),
  reason,
});

/**
 * A campaign was cancelled (US-1.10 AC-8): it is hidden from students and HR, its data is kept. Sent
 * to the same people as a deadline change, in the app and by email.
 */
export const CampaignCancelledPayloadSchema = z.object({
  campaignId: id,
  campaignName: z.string().min(1),
  audience: z.enum(CAMPAIGN_NOTICE_AUDIENCES),
  reason,
});

/**
 * An allocation round was published (US-5.2 AC-10, CONTEXT D64), in the app only. A student hears
 * where they are nominated, or that they wait for the next round (`jd` null); HR hears how many
 * students were put forward to one JD of their company.
 */
export const NominationsPublishedPayloadSchema = z.discriminatedUnion('audience', [
  z.object({
    audience: z.literal('STUDENT'),
    campaignId: id,
    campaignName: z.string().min(1),
    roundNo: z.number().int().min(1),
    jd: z.object({ jdId: id, title: z.string().min(1), companyName: z.string().min(1) }).nullable(),
  }),
  z.object({
    audience: z.literal('HR'),
    campaignId: id,
    campaignName: z.string().min(1),
    roundNo: z.number().int().min(1),
    jd: z.object({ jdId: id, title: z.string().min(1) }),
    nominationCount: z.number().int().min(0),
  }),
]);

const ReviewJdSchema = z.object({ jdId: id, title: z.string().min(1), companyName: z.string().min(1) });

/**
 * HR's answer on a JD's nominations is due in 2 working days (US-5.3 AC-10, GĐ8 step 4, CONTEXT
 * D65), in the app only; `dueAt` is part of the dedupe key, so an extension is reminded again.
 */
export const HrReviewDueSoonPayloadSchema = z.object({
  campaignId: id,
  campaignName: z.string().min(1),
  roundNo: z.number().int().min(1),
  jd: ReviewJdSchema,
  dueAt: instant,
  pendingCount: z.number().int().min(1),
});

/** HR's deadline passed with nominations still undecided (AC-10): HR and the center hear it once. */
export const HrReviewOverduePayloadSchema = z.object({
  audience: z.enum(['HR', 'CENTER']),
  campaignId: id,
  campaignName: z.string().min(1),
  roundId: id,
  roundNo: z.number().int().min(1),
  jd: ReviewJdSchema,
  dueAt: instant,
  pendingCount: z.number().int().min(1),
});

/** HR asked for more candidates for a JD (AC-9, GĐ8 step 3): the center hears it with HR's note. */
export const SupplementRequestedPayloadSchema = z.object({
  campaignId: id,
  campaignName: z.string().min(1),
  jd: ReviewJdSchema,
  invitedCount: z.number().int().min(0),
  quota: z.number().int().min(0),
  note: z.string().min(1),
});

const InterviewJdSchema = ReviewJdSchema;
const InterviewStudentSchema = z.object({ studentCode: z.string().min(1), fullName: z.string().min(1) });

/**
 * HR scheduled an interview, or moved it (US-5.4 AC-1, AC-2): the student and HR of the company, in
 * the app only (CONTEXT D66). One schema for both types; `audience` picks the page the bell opens.
 */
export const InterviewScheduledPayloadSchema = z.object({
  audience: z.enum(['STUDENT', 'HR']),
  interviewId: id,
  nominationId: id,
  jd: InterviewJdSchema,
  student: InterviewStudentSchema,
  scheduledAt: instant,
  mode: z.enum(INTERVIEW_MODES),
  location: z.string().min(1),
});

/** The student asked once for another time (AC-2): HR of the company hears it with the reason. */
export const InterviewRescheduleRequestedPayloadSchema = z.object({
  interviewId: id,
  nominationId: id,
  jd: InterviewJdSchema,
  student: InterviewStudentSchema,
  scheduledAt: instant,
  note: z.string().min(1),
});

/**
 * Where the student's nomination went after the interview (AC-3, AC-5) or a free place (AC-7:
 * `promoted`, from the reserve list): an offer comes with PASSED, its deadline set by the server.
 */
export const InterviewResultPayloadSchema = z.object({
  nominationId: id,
  jd: InterviewJdSchema,
  status: z.enum(['PASSED', 'RESERVE', 'INTERVIEW_FAILED']),
  promoted: z.boolean(),
  offer: z.object({ offerId: id, expiresAt: instant }).nullable(),
});

/** A reserve ended without a place (AC-9): its time ran out, or the JD accepted its quota. */
export const ReserveClosedPayloadSchema = z.object({
  nominationId: id,
  jd: InterviewJdSchema,
  reason: z.enum(['RESERVE_EXPIRED', 'JD_FILLED']),
});

/**
 * The student accepted, declined or let an offer expire (AC-6, AC-7): HR of the company and the
 * center, with who took the freed place from the reserve list and whether the JD is now full.
 */
export const OfferAnsweredPayloadSchema = z.object({
  audience: z.enum(['HR', 'CENTER']),
  campaignId: id,
  offerId: id,
  nominationId: id,
  jd: InterviewJdSchema,
  student: InterviewStudentSchema,
  response: z.enum(OFFER_RESPONSES),
  promoted: InterviewStudentSchema.nullable(),
  jdFilled: z.boolean(),
});

/** GĐ10 (US-5.5 AC-1): a student in the waiting queue is considered again in round `roundNo`. */
export const SupplementaryRoundOpenedPayloadSchema = z.object({
  campaignId: id,
  campaignName: z.string().min(1),
  roundNo: z.number().int().min(2),
});

/** The exam whose result a notice of US-4.6 is about: the student opens `/sv/exams/{sessionId}/result`. */
const ExamNoticeSchema = z.object({
  campaignId: id,
  sessionId: id,
  jdTitle: z.string().min(1),
  companyName: z.string(),
});

/** GĐ6 (US-4.6 AC-3): CENTER graded an appealed essay again; its old and new points. */
export const AppealResolvedPayloadSchema = ExamNoticeSchema.extend({
  questionNo: z.number().int().positive(),
  maxPoints: z.number().int().positive(),
  oldScore: z.number().min(0),
  newScore: z.number().min(0),
});

/** GĐ6 (US-4.6 AC-5): CENTER decided on a report; ACCEPTED retired the question. */
export const QuestionReportResolvedPayloadSchema = ExamNoticeSchema.extend({
  questionNo: z.number().int().positive(),
  accepted: z.boolean(),
});

/** GĐ6 (US-4.6 AC-6): the paper was graded again after a question was retired; S_test before and after. */
export const ExamRegradedPayloadSchema = ExamNoticeSchema.extend({
  oldSTest: z.number().min(0).max(100),
  newSTest: z.number().min(0).max(100),
});

/** `type` and the `payload` that goes with it. */
export const NotificationContentSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('CAMPAIGN_OPENED'), payload: CampaignOpenedPayloadSchema }),
  z.object({ type: z.literal('HR_INVITED'), payload: HrInvitedPayloadSchema }),
  z.object({ type: z.literal('STUDENT_INVITED'), payload: StudentInvitedPayloadSchema }),
  z.object({ type: z.literal('PASSWORD_RESET'), payload: PasswordResetPayloadSchema }),
  z.object({ type: z.literal('DEADLINE_REMINDER'), payload: DeadlineReminderPayloadSchema }),
  z.object({ type: z.literal('JD_REQUIREMENTS_READY'), payload: JdRequirementsReadyPayloadSchema }),
  z.object({ type: z.literal('JD_ANALYSIS_FAILED'), payload: JdAnalysisFailedPayloadSchema }),
  z.object({ type: z.literal('JD_REQUIREMENTS_VERSIONED'), payload: JdRequirementsVersionedPayloadSchema }),
  z.object({ type: z.literal('CV_PROFILE_READY'), payload: CvProfileReadyPayloadSchema }),
  z.object({ type: z.literal('CV_ANALYSIS_FAILED'), payload: CvAnalysisFailedPayloadSchema }),
  z.object({ type: z.literal('CV_NEEDS_ATTENTION'), payload: CvNeedsAttentionPayloadSchema }),
  z.object({ type: z.literal('PREFERENCES_AUTO_ASSIGNED'), payload: PreferencesAutoAssignedPayloadSchema }),
  z.object({ type: z.literal('JD_LOW_PREFERENCES'), payload: JdLowPreferencesPayloadSchema }),
  z.object({ type: z.literal('EXAM_NOT_TAKEN'), payload: ExamNotTakenPayloadSchema }),
  z.object({ type: z.literal('EXAM_RESULT_PUBLISHED'), payload: ExamResultPublishedPayloadSchema }),
  z.object({ type: z.literal('CAMPAIGN_DEADLINES_CHANGED'), payload: CampaignDeadlinesChangedPayloadSchema }),
  z.object({ type: z.literal('CAMPAIGN_CANCELLED'), payload: CampaignCancelledPayloadSchema }),
  z.object({ type: z.literal('NOMINATIONS_PUBLISHED'), payload: NominationsPublishedPayloadSchema }),
  z.object({ type: z.literal('HR_REVIEW_DUE_SOON'), payload: HrReviewDueSoonPayloadSchema }),
  z.object({ type: z.literal('HR_REVIEW_OVERDUE'), payload: HrReviewOverduePayloadSchema }),
  z.object({ type: z.literal('SUPPLEMENT_REQUESTED'), payload: SupplementRequestedPayloadSchema }),
  z.object({ type: z.literal('INTERVIEW_SCHEDULED'), payload: InterviewScheduledPayloadSchema }),
  z.object({ type: z.literal('INTERVIEW_RESCHEDULED'), payload: InterviewScheduledPayloadSchema }),
  z.object({ type: z.literal('INTERVIEW_RESCHEDULE_REQUESTED'), payload: InterviewRescheduleRequestedPayloadSchema }),
  z.object({ type: z.literal('INTERVIEW_RESULT'), payload: InterviewResultPayloadSchema }),
  z.object({ type: z.literal('RESERVE_CLOSED'), payload: ReserveClosedPayloadSchema }),
  z.object({ type: z.literal('OFFER_ANSWERED'), payload: OfferAnsweredPayloadSchema }),
  z.object({ type: z.literal('SUPPLEMENTARY_ROUND_OPENED'), payload: SupplementaryRoundOpenedPayloadSchema }),
  z.object({ type: z.literal('APPEAL_RESOLVED'), payload: AppealResolvedPayloadSchema }),
  z.object({ type: z.literal('QUESTION_REPORT_RESOLVED'), payload: QuestionReportResolvedPayloadSchema }),
  z.object({ type: z.literal('EXAM_REGRADED'), payload: ExamRegradedPayloadSchema }),
]);

export type NotificationContent = z.output<typeof NotificationContentSchema>;

const distinct = <T>(values: readonly T[]) => new Set(values).size === values.length;

/** Who receives it and how; `dedupeKey` makes a repeated call for the same recipient a no-op. */
export const NotificationDeliverySchema = z.object({
  userIds: z.array(id).min(1).refine(distinct, { error: 'userIds contains duplicates' }),
  channels: z
    .array(z.enum(NOTIFICATION_CHANNELS))
    .min(1)
    .refine(distinct, { error: 'channels contains duplicates' }),
  dedupeKey: z.string().min(1).max(200).optional(),
});

/** Argument of `NotificationService.notify` (in-process, not an HTTP body). */
export const NotifyInputSchema = z
  .intersection(NotificationContentSchema, NotificationDeliverySchema)
  .refine((input) => isEmailNotificationType(input.type) || !input.channels.includes('EMAIL'), {
    error: 'this notification type is shown in the app only',
    path: ['channels'],
  });

export type NotifyInput = z.input<typeof NotifyInputSchema>;

/** One entry of the caller's in-app list, also the data of the `notification` SSE event. */
export const NotificationSchema = z.intersection(
  NotificationContentSchema,
  z.object({
    id: z.number().int(),
    readAt: instant.nullable(),
    createdAt: instant,
  }),
);

export type Notification = z.output<typeof NotificationSchema>;

/** `GET /api/notifications`: newest first; `before` is the smallest id of the previous page. */
export const NotificationListQuerySchema = z.object({
  before: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type NotificationListQuery = z.output<typeof NotificationListQuerySchema>;

export const NotificationListSchema = z.object({
  items: z.array(NotificationSchema),
  /** Unread in-app notifications of the caller, across all pages. */
  unreadCount: z.number().int().min(0),
  /** Pass as `before` to read the next page; null on the last page. */
  nextBefore: z.number().int().nullable(),
});

export type NotificationList = z.output<typeof NotificationListSchema>;

/** Body of `POST /api/notifications/read-all`. */
export const MarkAllReadResultSchema = z.object({ updated: z.number().int().min(0) });

export type MarkAllReadResult = z.output<typeof MarkAllReadResultSchema>;

/**
 * Event names on `GET /api/events/stream` (AD-13). `ready` opens every connection, so a client
 * reloads its lists after reconnecting; `ping` keeps proxies from closing an idle stream. Later
 * stories add their names here.
 */
export const SERVER_EVENTS = {
  READY: 'ready',
  PING: 'ping',
  NOTIFICATION: 'notification',
  /** The analysis of a JD settled (US-2.3); data is `JdAnalysisEvent`, sent to HR of its company. */
  JD_ANALYSIS: 'jd.analysis',
  /** The analysis of a CV settled (US-2.4); data is `CvAnalysisEvent`, sent to its student. */
  CV_ANALYSIS: 'cv.analysis',
  /**
   * Preferences of some JDs changed (US-3.4); data is `CompetitionUpdatedEvent`, sent to the
   * students with an active CV in the campaign.
   */
  COMPETITION_UPDATED: 'competition.updated',
} as const;

export type ServerEventName = (typeof SERVER_EVENTS)[keyof typeof SERVER_EVENTS];

/** Data of the `jd.analysis` event: the client refetches the JD. */
export const JdAnalysisEventSchema = z.object({
  jdId: id,
  analysisStatus: z.enum(['SUCCEEDED', 'FAILED']),
});

export type JdAnalysisEvent = z.output<typeof JdAnalysisEventSchema>;

/** Data of the `cv.analysis` event: the client refetches the student's CVs. */
export const CvAnalysisEventSchema = z.object({
  cvId: id,
  status: z.enum(['PENDING_CONFIRMATION', 'ANALYSIS_FAILED']),
});

export type CvAnalysisEvent = z.output<typeof CvAnalysisEventSchema>;
