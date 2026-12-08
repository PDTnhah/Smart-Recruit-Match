import { Injectable } from '@nestjs/common';
import type { DbTx } from '../../../db/types.js';
import { PreferencesRepository } from '../infrastructure/preferences.repository.js';

/** What the campaign dashboard counts of preferences (US-6.1 AC-1, AC-4). */
export interface PreferenceStats {
  /** Students with at least one preference. */
  students: number;
  /** Preferences per JD and rank, by JD id then rank; a pair nobody chose is missing. */
  byJdRank: { jdId: number; rank: number; count: number }[];
}

/**
 * Preference counts for the reporting module (US-6.1), so it never reads `core.preferences` itself
 * (AGENTS › Invariant 13). Every rank counts, as in US-3.4's competition level.
 */
@Injectable()
export class PreferenceStatsService {
  constructor(private readonly repository: PreferencesRepository) {}

  /** With `tx`, read in it. */
  async ofCampaign(campaignId: number, options: { tx?: DbTx } = {}): Promise<PreferenceStats> {
    const students = await this.repository.countStudentsWithAny(campaignId, options.tx);
    const byJdRank = await this.repository.countByJdRank(campaignId, options.tx);
    return { students, byJdRank };
  }

  /**
   * Each student's preferences as (JD, rank), by student then rank: which NV a student's place was
   * (US-6.5 AC-2, AC-3). With `tx`, read in it.
   */
  ranksOfCampaign(campaignId: number, options: { tx?: DbTx } = {}): Promise<{ studentId: number; jdId: number; rank: number }[]> {
    return this.repository.ranksOfCampaign(campaignId, options.tx);
  }
}
