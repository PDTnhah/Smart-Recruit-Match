import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import type { Pool } from 'pg';
import { loadEnv } from '../../../common/config/env.js';
import { errorMessage } from '../../../common/errors/index.js';
import { ADVISORY_LOCK_KEYS, withAdvisoryLock } from '../../../common/scheduling/advisory-lock.js';
import { PG_POOL } from '../../../db/tokens.js';
import { SYSTEM_ACTOR } from '../../audit/index.js';
import { CampaignService } from '../../campaign/index.js';
import { MatchRunsRepository } from '../infrastructure/match-runs.repository.js';
import { REQUESTED_MATCHING_PHASES, RunMatchingService } from './run-matching.service.js';

export interface PreferenceScoringSweepReport {
  /** False when another instance held the advisory lock; nothing was done. */
  acquired: boolean;
  /** Campaigns a REQUESTED run was started for, with its run id. */
  started: Map<number, number>;
}

/**
 * Scores the pairs students chose without an S_cv (US-3.7 AC-5, CONTEXT D73): outside the top M of
 * their CV, or failing the hard filter. Every 10 minutes, for each campaign in PREFERENCE_SELECTION
 * or TESTING with such a pair and no run in progress, a REQUESTED matching run sends them to the
 * Matching Agent. Grading publishes S_final once the S_cv is there (`NO_SCV` until then). A pair
 * the LLM refused twice is left to staff and not sent again. A sweep, not a listener on the
 * preference save (LESSONS §34): a run per save would collide with the one running. Under an
 * advisory lock; off when SCHEDULER_ENABLED is false.
 */
@Injectable()
export class PreferenceScoringScheduler {
  private readonly logger = new Logger(PreferenceScoringScheduler.name);
  private readonly enabled = loadEnv().SCHEDULER_ENABLED;

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly campaigns: CampaignService,
    private readonly matching: RunMatchingService,
    private readonly runs: MatchRunsRepository,
  ) {}

  @Cron(CronExpression.EVERY_10_MINUTES, { name: 'preference-scoring', waitForCompletion: true })
  async tick(): Promise<void> {
    if (!this.enabled) return;
    try {
      await this.runOnce();
    } catch (error) {
      this.logger.error(`preference scoring sweep failed: ${errorMessage(error)}`);
    }
  }

  async runOnce(): Promise<PreferenceScoringSweepReport> {
    const run = await withAdvisoryLock(this.pool, ADVISORY_LOCK_KEYS.PREFERENCE_SCORING, () => this.sweep());
    return run.acquired ? { acquired: true, started: run.result } : { acquired: false, started: new Map() };
  }

  private async sweep(): Promise<Map<number, number>> {
    const started = new Map<number, number>();
    for (const phase of REQUESTED_MATCHING_PHASES) {
      for (const campaign of await this.campaigns.listSettingsInPhase(phase)) {
        try {
          if (await this.runs.hasRunning(campaign.id)) continue;
          if (!(await this.matching.hasUnscoredPreferences(campaign.id))) continue;
          const run = await this.matching.start(campaign.id, SYSTEM_ACTOR, { scope: 'REQUESTED' });
          started.set(campaign.id, run.runId);
          this.logger.log(`campaign ${campaign.id}: matching run ${run.runId} scores ${run.pairsSent} chosen pairs`);
        } catch (error) {
          // One broken campaign must not stop the others; a run started meanwhile is a 409.
          this.logger.error(`campaign ${campaign.id}: preference scoring failed: ${errorMessage(error)}`);
        }
      }
    }
    return started;
  }
}
