import { Injectable } from '@nestjs/common';
import type { DbTx } from '../../../db/types.js';
import { AppealsRepository } from '../infrastructure/appeals.repository.js';
import type { ThresholdHolds } from './threshold-holds.js';

/**
 * THRESHOLD_HOLDS of US-4.6 (AC-7, CONTEXT D69): a session whose preference must not turn
 * BELOW_THRESHOLD yet, nor be ranked by an allocation round: it has an appeal still REQUESTED; a
 * question of its paper has an OPEN report, whoever made it; a retired question of its published
 * paper is not left out of the scores yet; or an empty part waits for CENTER.
 */
@Injectable()
export class AppealHolds implements ThresholdHolds {
  constructor(private readonly appeals: AppealsRepository) {}

  heldSessionIds(sessionIds: readonly number[], options: { tx?: DbTx } = {}): Promise<Set<number>> {
    return this.appeals.heldSessionIds(sessionIds, options.tx);
  }
}
