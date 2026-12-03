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

/** "48 KB", "1,2 MB": the size of a report file (US-6.5). */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${formatNumber(Math.max(1, Math.round(bytes / 1024)))} KB`;
  return `${formatNumber(bytes / (1024 * 1024), 1)} MB`;
}

/** The rate as a number for sorting; no rate sorts below 0%. */
export function rateValue(rate: DashboardRate | null): number {
  return rate === null ? -1 : rate.numerator / rate.denominator;
}
