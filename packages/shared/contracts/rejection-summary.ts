import { z } from 'zod';

// Summary of the reasons HR gave for rejecting nominations of a closed campaign (US-6.5 AC-8,
// FR-34, PRD › Vòng phản hồi, CONTEXT D71). Code counts the rejections by reason; the LLM only
// writes a paragraph about them, so no schema here has a count (AGENTS › Invariant 1, 2). The AI
// Service reads the reasons and HR's notes through `core.v_ai_hr_rejections`, which carries no
// student identity and replaces the nominated student's name and code in a note with `[SV]`.

/** Longest summary the report prints. */
export const REJECTION_SUMMARY_MAX = 3_000;

const jobId = () => z.uuid().describe('Unique id of this job; the AI Service processes each job_id once (AD-5)');

const summary = () =>
  z
    .string()
    .trim()
    .min(1)
    .max(REJECTION_SUMMARY_MAX)
    .describe('A few sentences in Vietnamese on why HR rejected nominations, by theme and position; no number');

/** Payload on `ai.report.summarize`: the campaign only (AD-5). */
export const RejectionSummarizeJobSchema = z
  .strictObject({
    job_id: jobId(),
    campaign_id: z
      .int()
      .positive()
      .describe('core.campaigns.id of the closed campaign; its rejections are read from core.v_ai_hr_rejections'),
  })
  .meta({
    title: 'RejectionSummarizeJob',
    description: "Job on ai.report.summarize: summarise the reasons HR gave for rejecting a campaign's nominations",
  });

export type RejectionSummarizeJob = z.infer<typeof RejectionSummarizeJobSchema>;

/** What the LLM returns (structured output): prose only, no count. */
export const RejectionSummaryDraftSchema = z
  .strictObject({ summary: summary() })
  .meta({ title: 'RejectionSummaryDraft', description: 'Structured output of the rejection summary agent' });

/** Output of REJECTION_SUMMARIZE, stored by the Core Backend with its model and prompt (Invariant 12). */
export const RejectionSummarizeOutputSchema = z
  .strictObject({
    prompt_version: z.string().min(1).describe('Versioned prompt file, e.g. rejection_summary/v1'),
    model: z.string().min(1).describe('Model id that wrote the summary'),
    campaign_id: z.int().positive().describe('core.campaigns.id of the job'),
    summary: summary(),
  })
  .meta({ title: 'RejectionSummarizeOutput', description: 'Result of REJECTION_SUMMARIZE' });

export type RejectionSummarizeOutput = z.output<typeof RejectionSummarizeOutputSchema>;
