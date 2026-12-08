import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import type { Pool } from 'pg';
import { loadEnv } from '../../../common/config/env.js';
import { errorMessage } from '../../../common/errors/index.js';
import { ADVISORY_LOCK_KEYS, withAdvisoryLock } from '../../../common/scheduling/advisory-lock.js';
import { PG_POOL } from '../../../db/tokens.js';
import { RegradeService } from './regrade.service.js';

export interface RegradeSweepReport {
  /** False when another instance held the advisory lock; nothing was done. */
  acquired: boolean;
  /** Sessions regraded or held for CENTER on this run. */
  changed: number[];
}

/**
 * The regrade sweep, every 10 minutes (US-4.6 AC-6, CONTEXT D69): a question retired after papers
 * were published with it, by an accepted report, a sample review (US-4.9) or CENTER (US-4.11), is
 * left out of each of them. Accepting a report regrades at once; this catches up what failed there
 * and the other ways a question is retired. Idempotent: a session already without it is not listed.
 * Under an advisory lock; off when SCHEDULER_ENABLED is false (tests call `runOnce()`).
 */
@Injectable()
export class RegradeScheduler {
  private readonly logger = new Logger(RegradeScheduler.name);
  private readonly enabled = loadEnv().SCHEDULER_ENABLED;

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    private readonly regrade: RegradeService,
  ) {}

  @Cron(CronExpression.EVERY_10_MINUTES, { name: 'exam-regrade', waitForCompletion: true })
  async tick(): Promise<void> {
    if (!this.enabled) return;
    try {
      await this.runOnce();
    } catch (error) {
      this.logger.error(`regrade sweep failed: ${errorMessage(error)}`);
    }
  }

  async runOnce(): Promise<RegradeSweepReport> {
    const run = await withAdvisoryLock(this.pool, ADVISORY_LOCK_KEYS.EXAM_REGRADE, () => this.regrade.regradeAll());
    return run.acquired ? { acquired: true, changed: run.result } : { acquired: false, changed: [] };
  }
}
