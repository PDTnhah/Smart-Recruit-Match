import { Injectable } from '@nestjs/common';
import type { HrRejectReason } from '@srm/shared';
import type { DbTx } from '../../../db/types.js';
import { ReviewRepository } from '../infrastructure/review.repository.js';

/**
 * HR's decisions as the campaign dashboard and the close report count them (US-6.1, US-6.5), so the
 * reporting module never reads `core.hr_reviews` itself (AGENTS › Invariant 13).
 */
@Injectable()
export class ReviewStatsService {
  constructor(private readonly repository: ReviewRepository) {}

  /** Which of the nominations HR invited to an interview; a decision is final (BR-12). With `tx`, read in it. */
  invitedAmong(nominationIds: readonly number[], options: { tx?: DbTx } = {}): Promise<Set<number>> {
    return this.repository.invitedAmong(nominationIds, options.tx);
  }

  /**
   * HR's rejections among the nominations, with the catalogue reason, by nomination id; code counts
   * them by reason for the close report (US-6.5 AC-2, AC-8). With `tx`, read in it.
   */
  rejectionsAmong(
    nominationIds: readonly number[],
    options: { tx?: DbTx } = {},
  ): Promise<{ nominationId: number; reasonCode: HrRejectReason }[]> {
    return this.repository.rejectionsAmong(nominationIds, options.tx);
  }
}
