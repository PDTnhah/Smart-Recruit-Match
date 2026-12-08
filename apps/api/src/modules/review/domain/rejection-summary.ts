// When the summary of HR's rejections is asked for again (US-6.5 AC-9, LESSONS §34, CONTEXT D71).
// The job is sent when the campaign closes. If no summary is stored when a report is exported, the
// export sends it again, unless a retry cannot help or one is already on its way. Pure.

/**
 * A request with no answer after this long is taken as lost. A failure that a retry may fix (the
 * provider was down) is worth one more try after this long as well.
 */
export const REJECTION_SUMMARY_RETRY_MS = 60 * 60_000;

/** What is stored for the campaign, as far as asking again goes. */
export type SummaryOutcomeState =
  | { status: 'SUCCEEDED' }
  /** `needsHuman`: the AI Service's flag for a refusal or bad input, which a retry does not fix. */
  | { status: 'FAILED'; needsHuman: boolean; generatedAt: string };

/**
 * Whether to send the job. Not when a summary is stored or a failure needs a person. Not while a
 * request or a retryable failure is younger than REJECTION_SUMMARY_RETRY_MS. Times are ISO 8601.
 */
export function summaryRequestDue(outcome: SummaryOutcomeState | null, requestedAt: string | null, now: Date): boolean {
  if (outcome?.status === 'SUCCEEDED') return false;
  if (outcome?.status === 'FAILED' && outcome.needsHuman) return false;
  const recent = (at: string | null | undefined) => at != null && now.getTime() - Date.parse(at) < REJECTION_SUMMARY_RETRY_MS;
  return !recent(requestedAt) && !recent(outcome?.generatedAt);
}
