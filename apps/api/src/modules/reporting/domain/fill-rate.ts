import { type FillRates, NOMINATION_ACTIVE_STATES, type NominationStatus } from '@srm/shared';
import type { DashboardJd } from './dashboard-jd.js';
import type { NominationFact } from './funnel.js';
import { rateOf } from './rate.js';

// Fill rate of each JD's quota (FR-33, US-6.1 AC-3, AC-6). Pure: no NestJS, no Drizzle.

const ACTIVE: ReadonlySet<NominationStatus> = new Set(NOMINATION_ACTIVE_STATES);

export interface JdPlacements {
  /** Offers accepted for the JD. */
  accepted: number;
  /** Nominations still running (BR-08): NOMINATED, INTERVIEW, PASSED, RESERVE. */
  inProgress: number;
}

/** Placements of each JD from its published nominations and the ones whose offer was accepted. */
export function placementsByJd(
  nominations: readonly NominationFact[],
  acceptedIds: ReadonlySet<number>,
): Map<number, JdPlacements> {
  const byJd = new Map<number, JdPlacements>();
  for (const nomination of nominations) {
    const placements = byJd.get(nomination.jdId) ?? { accepted: 0, inProgress: 0 };
    if (acceptedIds.has(nomination.id)) placements.accepted += 1;
    if (ACTIVE.has(nomination.status)) placements.inProgress += 1;
    byJd.set(nomination.jdId, placements);
  }
  return byJd;
}

/**
 * AC-3: a row per JD, in the order given, with accepted / quota, and the total Σ accepted / Σ quota.
 * A quota of 0 has no rate (AC-6).
 */
export function computeFillRates(jds: readonly (DashboardJd & JdPlacements)[]): FillRates {
  const total = { quota: 0, accepted: 0, inProgress: 0 };
  const rows = jds.map((jd) => {
    total.quota += jd.quota;
    total.accepted += jd.accepted;
    total.inProgress += jd.inProgress;
    return { ...jd, rate: rateOf(jd.accepted, jd.quota) };
  });
  return { rows, total: { ...total, rate: rateOf(total.accepted, total.quota) } };
}
