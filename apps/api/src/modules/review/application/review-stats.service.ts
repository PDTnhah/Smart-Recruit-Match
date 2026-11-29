import { Injectable } from '@nestjs/common';
import type { DbTx } from '../../../db/types.js';
import { ReviewRepository } from '../infrastructure/review.repository.js';

/**
 * HR's decisions as the campaign dashboard counts them (US-6.1), so the reporting module never
 * reads `core.hr_reviews` itself (AGENTS › Invariant 13).
 */
@Injectable()
export class ReviewStatsService {
  constructor(private readonly repository: ReviewRepository) {}

  /** Which of the nominations HR invited to an interview; a decision is final (BR-12). With `tx`, read in it. */
  invitedAmong(nominationIds: readonly number[], options: { tx?: DbTx } = {}): Promise<Set<number>> {
    return this.repository.invitedAmong(nominationIds, options.tx);
  }
}
