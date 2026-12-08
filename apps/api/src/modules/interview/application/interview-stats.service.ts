import { Injectable } from '@nestjs/common';
import type { DbTx } from '../../../db/types.js';
import { InterviewRepository } from '../infrastructure/interview.repository.js';

/**
 * Interview results and offers as the campaign dashboard counts them (US-6.1), so the reporting
 * module never reads `core.interviews` or `core.offers` itself (AGENTS › Invariant 13).
 */
@Injectable()
export class InterviewStatsService {
  constructor(private readonly repository: InterviewRepository) {}

  /** Which of the nominations passed their interview, and whose offer was accepted. With `tx`, read in it. */
  outcomesAmong(
    nominationIds: readonly number[],
    options: { tx?: DbTx } = {},
  ): Promise<{ passed: Set<number>; accepted: Set<number> }> {
    return this.repository.outcomesAmong(nominationIds, options.tx);
  }
}
