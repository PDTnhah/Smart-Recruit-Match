import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { z } from 'zod';
import { Clock } from '../../../common/clock/index.js';
import { BUCKETS, StorageService } from '../../../common/storage/index.js';
import { AI_RESULT_EVENTS, AiGatewayService, type AiResultEvent } from '../../aigateway/index.js';
import { NominationService } from '../../allocation/index.js';
import { CAMPAIGN_PHASE_CHANGED, type CampaignPhaseChangedEvent } from '../../campaign/index.js';
import { summaryRequestDue } from '../domain/rejection-summary.js';
import { ReviewRepository } from '../infrastructure/review.repository.js';

/** The LLM's paragraph on HR's rejections, with what wrote it (AGENTS › Invariant 12). */
export interface RejectionSummary {
  summary: string;
  model: string;
  promptVersion: string;
  /** When the backend stored it, ISO 8601. */
  generatedAt: string;
}

/** What the reports bucket holds for a campaign: the summary, or why there is none (AC-9). */
const StoredOutcomeSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('SUCCEEDED'),
    jobId: z.string(),
    summary: z.string().min(1),
    model: z.string().min(1),
    promptVersion: z.string().min(1),
    generatedAt: z.string(),
  }),
  z.object({
    status: z.literal('FAILED'),
    jobId: z.string(),
    code: z.string(),
    /** The AI Service's `needs_human`: a refusal or bad input, which a retry does not fix. */
    needsHuman: z.boolean(),
    generatedAt: z.string(),
  }),
]);

type StoredOutcome = z.output<typeof StoredOutcomeSchema>;

const StoredRequestSchema = z.object({ jobId: z.string(), requestedAt: z.string() });

/** Object key, in the `reports` bucket, of the campaign's rejection summary (US-6.5 Subtask 6.5.5.2). */
export function rejectionSummaryKey(campaignId: number): string {
  return `campaigns/${campaignId}/rejection-summary.json`;
}

function requestKey(campaignId: number): string {
  return `campaigns/${campaignId}/rejection-summary.request.json`;
}

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * The LLM's summary of why HR rejected nominations of a closed campaign (US-6.5 AC-8, AC-9, PRD ›
 * Vòng phản hồi, CONTEXT D71). Code counts the rejections by reason; the job only writes prose. It
 * lives here, with `hr_reviews`, so the reporting module never reaches the LLM (D68). The job is sent
 * when the campaign closes, and again when a report is exported while no answer is stored and no
 * recent request waits (LESSONS §34). The answer, or the reason there is none, is kept as JSON in
 * the `reports` bucket next to the reports: no table.
 */
@Injectable()
export class RejectionSummaryService {
  private readonly logger = new Logger(RejectionSummaryService.name);

  constructor(
    private readonly storage: StorageService,
    private readonly aiGateway: AiGatewayService,
    private readonly nominations: NominationService,
    private readonly reviews: ReviewRepository,
    private readonly clock: Clock,
  ) {}

  // `async: true`: a failing request never affects closing the campaign (campaign/domain/events.ts).
  @OnEvent(CAMPAIGN_PHASE_CHANGED, { async: true })
  async onPhaseChanged(event: CampaignPhaseChangedEvent): Promise<void> {
    if (event.to === 'CLOSED') await this.requestIfMissing(event.campaignId);
  }

  /** The stored summary; null when none was written yet, the job failed or the LLM refused (AC-9). */
  async latestOf(campaignId: number): Promise<RejectionSummary | null> {
    const outcome = await this.readOutcome(campaignId);
    if (outcome?.status !== 'SUCCEEDED') return null;
    return { summary: outcome.summary, model: outcome.model, promptVersion: outcome.promptVersion, generatedAt: outcome.generatedAt };
  }

  /**
   * Sends the job when `summaryRequestDue` says so and the campaign has a rejection. The `job_id` is
   * stored before the job is published (LESSONS §33). Never throws: the report is exported without
   * the summary (AC-9).
   */
  async requestIfMissing(campaignId: number): Promise<void> {
    try {
      const outcome = await this.readOutcome(campaignId);
      const request = await this.readJson(requestKey(campaignId), StoredRequestSchema);
      const now = this.clock.now();
      if (!summaryRequestDue(outcome, request?.requestedAt ?? null, now)) return;
      const nominationIds = (await this.nominations.listPublishedOfCampaign(campaignId)).map((nomination) => nomination.id);
      if ((await this.reviews.rejectionsAmong(nominationIds)).length === 0) return;

      const jobId = randomUUID();
      await this.writeJson(requestKey(campaignId), { jobId, requestedAt: now.toISOString() });
      try {
        await this.aiGateway.dispatch('REJECTION_SUMMARIZE', { campaign_id: campaignId }, jobId);
      } catch (error) {
        await this.storage.deleteQuietly(BUCKETS.REPORTS, requestKey(campaignId));
        throw error;
      }
      this.logger.log(`campaign ${campaignId}: rejection summary requested (job ${jobId})`);
    } catch (error) {
      this.logger.error(`campaign ${campaignId}: could not request the rejection summary: ${errorMessage(error)}`);
    }
  }

  /**
   * The job's answer (listener convention of aigateway/domain/events.ts). A summary is kept with its
   * model and prompt; a failure is kept as a code, final when the AI Service says it needs a person
   * (a refusal). A stored summary is never replaced; the same job applied twice changes nothing.
   * Throws only when the bucket cannot be written, so the message is retried.
   */
  @OnEvent(AI_RESULT_EVENTS.REJECTION_SUMMARIZE, { suppressErrors: false })
  async apply(result: AiResultEvent<'REJECTION_SUMMARIZE'>): Promise<void> {
    const campaignId = result.job.campaign_id;
    const stored = await this.readOutcome(campaignId);
    if (stored?.status === 'SUCCEEDED' || stored?.jobId === result.job_id) return;
    const generatedAt = this.clock.now().toISOString();
    const output = result.result;
    const outcome: StoredOutcome =
      result.status === 'FAILED' || output === null
        ? {
            status: 'FAILED',
            jobId: result.job_id,
            code: result.error?.code ?? 'AI_JOB_FAILED',
            needsHuman: result.error?.needs_human ?? false,
            generatedAt,
          }
        : {
            status: 'SUCCEEDED',
            jobId: result.job_id,
            summary: output.summary,
            model: output.model,
            promptVersion: output.prompt_version,
            generatedAt,
          };
    await this.writeJson(rejectionSummaryKey(campaignId), outcome);
    this.logger.log(
      `campaign ${campaignId}: rejection summary ${outcome.status === 'SUCCEEDED' ? 'stored' : `failed (${outcome.code})`}`,
    );
  }

  private readOutcome(campaignId: number): Promise<StoredOutcome | null> {
    return this.readJson(rejectionSummaryKey(campaignId), StoredOutcomeSchema);
  }

  /** A JSON object of the bucket; null when missing or not of the expected shape. */
  private async readJson<T>(key: string, schema: z.ZodType<T>): Promise<T | null> {
    const body = await this.storage.get(BUCKETS.REPORTS, key);
    if (!body) return null;
    try {
      return schema.parse(JSON.parse(body.toString('utf8')));
    } catch (error) {
      this.logger.warn(`${BUCKETS.REPORTS}/${key} is not readable: ${errorMessage(error)}`);
      return null;
    }
  }

  private writeJson(key: string, value: object): Promise<void> {
    return this.storage.put(BUCKETS.REPORTS, key, Buffer.from(JSON.stringify(value), 'utf8'), 'application/json');
  }
}
