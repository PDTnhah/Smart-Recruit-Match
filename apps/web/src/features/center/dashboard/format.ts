import type { DashboardRate } from '@srm/shared';
import { formatNumber } from '@/lib/format';

/**
 * "67%" from the integer fraction of the API (US-6.1 AC-3); "–" when there is nothing to divide by.
 * Rounding never reads as full or empty when it is not: 299/300 shows ">99%", 1/300 shows "<1%".
 */
export function formatRate(rate: DashboardRate | null): string {
  if (rate === null) return '–';
  const { numerator, denominator } = rate;
  const percent = Math.round((numerator * 100) / denominator);
  if (numerator > 0 && percent === 0) return '<1%';
  if (numerator < denominator && percent === 100) return '>99%';
  return `${formatNumber(percent)}%`;
}

/** The rate as a number for sorting; no rate sorts below 0%. */
export function rateValue(rate: DashboardRate | null): number {
  return rate === null ? -1 : rate.numerator / rate.denominator;
}
