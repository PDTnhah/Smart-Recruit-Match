import { z } from 'zod';
import { EXAM_PARTS } from '../contracts/exam-blueprint.js';
import { APPEAL_STATES } from '../states/appeal.js';
import { QUESTION_REPORT_STATES } from '../states/question-report.js';
import { QUESTION_STATES } from '../states/question.js';
import { optionalText, RowVersionSchema } from './common.js';
import { EXAM_GRADING_REASONS } from './exam-result.js';
import { ManualGradeCriterionSchema, ManualGradeRequestSchema, ManualGradingDetailSchema } from './manual-grading.js';
import { SampleQuestionSchema } from './question-review.js';

// Appeals of an essay's score and reports of a wrong question (US-4.6, FR-24, GĐ6 step 5, CONTEXT
// D69). A student appeals an essay once within `appeal_window_hours` of the results; CENTER grades
// it again by the rubric's criteria (AD-2: code adds them). A student reports a question of their
// own paper once; CENTER rejects the report or retires the question, and every paper with it is
// graded again without it. Nothing here reaches a student with an answer key or a rubric
// (AGENTS › Invariant 8); CENTER's screens show nothing of the student (BR-03).

const id = z.number().int().positive();
const instant = z.iso.datetime({ offset: true });
const points = z.number().min(0);

/** Most characters of the student's reason for an appeal or a report. */
export const APPEAL_REASON_MAX = 1_000;

/** Most characters of CENTER's note on a report. */
export const QUESTION_REPORT_NOTE_MAX = 1_000;

/** Items per page of the appeal queue. */
export const APPEAL_QUEUE_PAGE_MAX = 50;

const requiredText = (label: string, max: number) =>
  z
    .string({ error: `Nhập ${label}` })
    .trim()
    .min(1, { error: `Nhập ${label}` })
    .max(max, { error: `${label[0]!.toUpperCase()}${label.slice(1)} tối đa ${max} ký tự` });

// --- Student: POST /api/exam-answers/{id}/appeal, POST /api/questions/{id}/reports -------------------

/** Body of an appeal (AC-1) and of a report (AC-4): the reason, required. */
export const AppealRequestSchema = z.object({ reason: requiredText('lý do', APPEAL_REASON_MAX) });

export type AppealRequest = z.output<typeof AppealRequestSchema>;

export const QuestionReportRequestSchema = AppealRequestSchema;

export type QuestionReportRequest = z.output<typeof QuestionReportRequestSchema>;

// --- CENTER: GET /api/campaigns/{id}/appeals (AC-2, AC-6, AC-9) ---------------------------------------

/** REQUESTED by default: the appeals still waiting; ALL adds those resolved. */
export const APPEAL_QUEUE_FILTERS = ['REQUESTED', 'ALL'] as const;

export const AppealQueueQuerySchema = z.object({
  status: z.enum(APPEAL_QUEUE_FILTERS).default('REQUESTED'),
  limit: z.coerce.number().int().min(1).max(APPEAL_QUEUE_PAGE_MAX).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type AppealQueueQuery = z.output<typeof AppealQueueQuerySchema>;

/** One appeal of the queue: the session shows as "Bài #<id>", nothing of the student (BR-03). */
export const AppealQueueItemSchema = z.object({
  appealId: id,
  answerId: id,
  sessionId: id,
  jdTitle: z.string(),
  companyName: z.string(),
  questionNo: z.number().int().positive(),
  skill: z.string(),
  maxPoints: z.number().int().positive(),
  status: z.enum(APPEAL_STATES),
  reason: z.string(),
  requestedAt: instant,
  oldScore: points,
  newScore: points.nullable(),
  resolvedAt: instant.nullable(),
});

export type AppealQueueItem = z.output<typeof AppealQueueItemSchema>;

/**
 * A session whose part lost every counted question to retired questions (AC-6, CONTEXT D69): its
 * old scores stand and its preference waits until CENTER scores it by the other part alone.
 */
export const SessionToScoreSchema = z.object({
  sessionId: id,
  /** `exam_sessions.row_version` to send back. */
  rowVersion: RowVersionSchema,
  jdTitle: z.string(),
  companyName: z.string(),
  emptyPart: z.enum(EXAM_PARTS),
  sTest: points,
});

export type SessionToScore = z.output<typeof SessionToScoreSchema>;

export const AppealQueueSchema = z.object({
  items: z.array(AppealQueueItemSchema),
  total: z.number().int().min(0),
  /** Every session of the campaign waiting for CENTER, whatever the page. */
  sessionsToScore: z.array(SessionToScoreSchema),
});

export type AppealQueue = z.output<typeof AppealQueueSchema>;

// --- CENTER: GET /api/exam-answers/{id}/appeal, POST /api/exam-answers/{id}/appeal/resolution -------

/** CENTER's grade of an appeal, read only once RESOLVED. */
export const AppealResolutionSchema = z.object({
  criteria: z.array(ManualGradeCriterionSchema),
  note: z.string().nullable(),
  newScore: points,
  resolvedAt: instant,
});

/**
 * What CENTER needs to grade an appeal: the grading pane of US-4.5 (question, rubric, sample
 * answer, answer, the Grader's passes, a human grade if any), with `rowVersion` that of the appeal
 * and `reasons` empty when the answer never went to a human grader. A whitelist (BR-03).
 */
export const AppealDetailSchema = ManualGradingDetailSchema.extend({
  reasons: z.array(z.enum(EXAM_GRADING_REASONS)),
  appealId: id,
  status: z.enum(APPEAL_STATES),
  appealReason: z.string(),
  requestedAt: instant,
  /** The answer's score when the student appealed. */
  oldScore: points,
  resolution: AppealResolutionSchema.nullable(),
});

export type AppealDetail = z.output<typeof AppealDetailSchema>;

/**
 * Body of the resolution: `rowVersion` of the appeal from when CENTER opened it; the criteria are
 * checked against the rubric by `manualGradeCriteriaSchemaFor`, as for a manual grade. The note is
 * shown to the student with the new score.
 */
export const AppealResolutionRequestSchema = ManualGradeRequestSchema;

export type AppealResolutionRequest = z.output<typeof AppealResolutionRequestSchema>;

export const AppealResolutionResultSchema = z.object({
  detail: AppealDetailSchema,
  /** The session's S_test after the resolution; S_final of its preference when still TEST_GRADED. */
  session: z.object({ sTest: points, sFinal: points.nullable() }),
});

export type AppealResolutionResult = z.output<typeof AppealResolutionResultSchema>;

// --- CENTER: GET /api/campaigns/{id}/question-reports (AC-5, AC-9) -------------------------------------

/** OPEN by default: questions with a report still open; ALL adds those whose reports are closed. */
export const QUESTION_REPORT_FILTERS = ['OPEN', 'ALL'] as const;

export const QuestionReportQueueQuerySchema = z.object({
  status: z.enum(QUESTION_REPORT_FILTERS).default('OPEN'),
});

export type QuestionReportQueueQuery = z.output<typeof QuestionReportQueueQuerySchema>;

/** One report of a question for CENTER: its reason, never its student (BR-03). */
export const QuestionReportEntrySchema = z.object({
  reportId: id,
  /** `question_reports.row_version` to send back with a decision. */
  rowVersion: RowVersionSchema,
  status: z.enum(QUESTION_REPORT_STATES),
  reason: z.string(),
  createdAt: instant,
  resolutionNote: z.string().nullable(),
  resolvedAt: instant.nullable(),
});

export type QuestionReportEntry = z.output<typeof QuestionReportEntrySchema>;

/**
 * A reported question, with its answer as CENTER sees a question of the bank (US-4.11), and its
 * reports, oldest first. `openCount` is how many students report it and wait for a decision.
 */
export const ReportedQuestionSchema = SampleQuestionSchema.omit({ review: true, rowVersion: true }).extend({
  status: z.enum(QUESTION_STATES),
  jdId: id,
  jdTitle: z.string(),
  companyName: z.string(),
  openCount: z.number().int().min(0),
  reports: z.array(QuestionReportEntrySchema).min(1),
});

export type ReportedQuestion = z.output<typeof ReportedQuestionSchema>;

export const QuestionReportQueueSchema = z.object({
  /** Questions with the most open reports first. */
  items: z.array(ReportedQuestionSchema),
});

export type QuestionReportQueue = z.output<typeof QuestionReportQueueSchema>;

// --- CENTER: POST /api/question-reports/{id}/reject | accept (AC-5) ------------------------------------

/** Rejecting needs a note for the student; accepting may have one. */
export const RejectQuestionReportRequestSchema = z.object({
  rowVersion: RowVersionSchema,
  note: requiredText('ghi chú gửi sinh viên', QUESTION_REPORT_NOTE_MAX),
});

export type RejectQuestionReportRequest = z.output<typeof RejectQuestionReportRequestSchema>;

export const AcceptQuestionReportRequestSchema = z.object({
  rowVersion: RowVersionSchema,
  note: optionalText('Ghi chú', QUESTION_REPORT_NOTE_MAX),
});

export type AcceptQuestionReportRequest = z.output<typeof AcceptQuestionReportRequestSchema>;

/**
 * What a decision did. An acceptance retired the question (the bank's version rising by one) unless
 * it was retired already, and closed `closedReports` reports; `regradedSessions` is how many papers
 * were graded again right away, null when that failed and the regrade sweep does it.
 */
export const QuestionReportDecisionSchema = z.object({
  reportId: id,
  status: z.enum(QUESTION_REPORT_STATES),
  questionId: id,
  questionStatus: z.enum(QUESTION_STATES),
  bankVersion: z.number().int().positive(),
  closedReports: z.number().int().min(0),
  regradedSessions: z.number().int().min(0).nullable(),
});

export type QuestionReportDecision = z.output<typeof QuestionReportDecisionSchema>;

/** `POST /api/exam-sessions/{id}/score-remaining-part` (AC-6): with the session's row version. */
export const ScoreRemainingPartRequestSchema = z.object({ rowVersion: RowVersionSchema });

export type ScoreRemainingPartRequest = z.output<typeof ScoreRemainingPartRequestSchema>;

export const ScoreRemainingPartResultSchema = z.object({ sessionId: id, sTest: points, sFinal: points.nullable() });

export type ScoreRemainingPartResult = z.output<typeof ScoreRemainingPartResultSchema>;
