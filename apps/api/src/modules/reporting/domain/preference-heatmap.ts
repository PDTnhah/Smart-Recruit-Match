import type { CompetitionLevel, PreferenceHeatmap, UnderSubscribedJd } from '@srm/shared';
import type { DashboardJd } from './dashboard-jd.js';
import { rateOf } from './rate.js';

// Preference / quota heatmap of the campaign dashboard (FR-33, US-6.1 AC-4, AC-5; PRD › Cơ chế hỗ
// trợ JD ít hồ sơ, item 4). Pure: no NestJS, no Drizzle; the competition level is US-3.4's
// function, passed in, so the two screens never disagree.

/** Preferences of rank `rank` for the JD. */
export interface PreferenceCount {
  jdId: number;
  rank: number;
  count: number;
}

/** `competitionLevel` of US-3.4 with the campaign's thresholds; called only with a quota ≥ 1. */
export type CompetitionClassifier = (nvCount: number, quota: number) => CompetitionLevel;

export interface HeatmapResult {
  heatmap: PreferenceHeatmap;
  underSubscribed: UnderSubscribedJd[];
}

/**
 * AC-4: a row per JD in the order given, a column per rank 1…N_NV (more when a stored preference
 * ranks higher, so no preference is hidden), and the total with its competition level; each cell
 * has the level of its own count, which colours it. AC-5: a JD with fewer preferences than places
 * is flagged and listed.
 */
export function buildPreferenceHeatmap(
  jds: readonly DashboardJd[],
  counts: readonly PreferenceCount[],
  nNv: number,
  classify: CompetitionClassifier,
): HeatmapResult {
  if (!Number.isInteger(nNv) || nNv < 1) throw new RangeError(`N_NV must be a positive integer, got ${nNv}`);
  const byJd = new Map<number, Map<number, number>>();
  let highestRank = nNv;
  for (const { jdId, rank, count } of counts) {
    if (!Number.isInteger(rank) || rank < 1) throw new RangeError(`preference rank must be a positive integer, got ${rank}`);
    const ranks = byJd.get(jdId) ?? new Map<number, number>();
    ranks.set(rank, (ranks.get(rank) ?? 0) + count);
    byJd.set(jdId, ranks);
    highestRank = Math.max(highestRank, rank);
  }
  const ranks = Array.from({ length: highestRank }, (_, index) => index + 1);

  const underSubscribed: UnderSubscribedJd[] = [];
  const rows = jds.map((jd) => {
    const ofJd = byJd.get(jd.jdId);
    const hasQuota = jd.quota > 0;
    const cells = ranks.map((rank) => {
      const count = ofJd?.get(rank) ?? 0;
      return { rank, count, ratio: rateOf(count, jd.quota), level: hasQuota ? classify(count, jd.quota) : null };
    });
    const total = cells.reduce((sum, cell) => sum + cell.count, 0);
    const flagged = hasQuota && total < jd.quota;
    if (flagged) {
      underSubscribed.push({ jdId: jd.jdId, title: jd.title, companyName: jd.companyName, nvCount: total, quota: jd.quota });
    }
    return {
      ...jd,
      cells,
      total: { count: total, ratio: rateOf(total, jd.quota), level: hasQuota ? classify(total, jd.quota) : null },
      underSubscribed: flagged,
    };
  });
  return { heatmap: { ranks, rows }, underSubscribed };
}
