import type { DashboardRate } from '@srm/shared';

/** `numerator / denominator` as integers; null rather than a division by 0 (AC-6). */
export function rateOf(numerator: number, denominator: number): DashboardRate | null {
  return denominator > 0 ? { numerator, denominator } : null;
}
