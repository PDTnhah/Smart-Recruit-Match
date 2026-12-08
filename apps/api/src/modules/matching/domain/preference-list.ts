import type { CampaignStatus, PreferenceRejectionCode } from '@srm/shared';

// The rules of a preference list (FR-16, BR-04, US-3.3 AC-6, AC-8, US-3.7 AC-3, CONTEXT D47, D73).
// Pure; the service runs it under the student's lock, against the JDs of the campaign still taking
// students. The shortlist only suggests: Q6 assigns from it.

/** Students choose preferences in this phase only, before `preference_end` (PRD GĐ4, CONTEXT D27). */
export const PREFERENCE_PHASES: readonly CampaignStatus[] = ['PREFERENCE_SELECTION'];

export interface PreferenceEntry {
  jdId: number;
  rank: number;
}

export interface PreferenceRules {
  /** N_NV of the campaign. */
  nNv: number;
  /** Every JD of the campaign the student may choose (APPROVED/RECRUITING, current version). */
  openJdIds: readonly number[];
  /** `require_full_preferences`: min(N_NV, number of open JDs) preferences, not fewer. */
  requireFull: boolean;
}

export type PreferenceCheck =
  | { ok: true }
  | { ok: false; code: PreferenceRejectionCode; jdIds?: number[] };

/** How many preferences a full list holds. */
export function fullPreferenceCount(rules: Pick<PreferenceRules, 'nNv' | 'openJdIds'>): number {
  return Math.min(rules.nNv, rules.openJdIds.length);
}

/**
 * The first rule the list breaks, checked in this order: size, duplicate JD, ranks 1…n, JDs not
 * open in the campaign (named in `jdIds`), then completeness. An empty list is valid unless a full
 * one is required and some JD is open.
 */
export function checkPreferenceList(items: readonly PreferenceEntry[], rules: PreferenceRules): PreferenceCheck {
  if (items.length > rules.nNv) return { ok: false, code: 'PREFERENCES_TOO_MANY' };

  const jdIds = items.map((item) => item.jdId);
  if (new Set(jdIds).size !== jdIds.length) return { ok: false, code: 'PREFERENCE_DUPLICATE_JD' };

  const ranks = items.map((item) => item.rank).sort((a, b) => a - b);
  if (ranks.some((rank, index) => rank !== index + 1)) return { ok: false, code: 'PREFERENCE_RANK_NOT_CONTIGUOUS' };

  const open = new Set(rules.openJdIds);
  const outside = jdIds.filter((jdId) => !open.has(jdId));
  if (outside.length > 0) return { ok: false, code: 'PREFERENCE_JD_NOT_OPEN', jdIds: outside };

  if (rules.requireFull && items.length < fullPreferenceCount(rules)) return { ok: false, code: 'PREFERENCES_INCOMPLETE' };
  return { ok: true };
}

/** Q6 (CONTEXT D47): the first min(N_NV, shortlist size) JDs of the shortlist, NV1 the best S_cv. */
export function autoAssignedPreferences(input: { nNv: number; shortlistJdIds: readonly number[] }): PreferenceEntry[] {
  return input.shortlistJdIds
    .slice(0, Math.min(input.nNv, input.shortlistJdIds.length))
    .map((jdId, index) => ({ jdId, rank: index + 1 }));
}
