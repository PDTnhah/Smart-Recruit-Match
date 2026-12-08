import type { ReportFormat } from '@srm/shared';

// Where a close report is stored in the `reports` bucket (US-6.5 Subtask 6.5.3.2, CONTEXT D71): no
// table, so the file name carries when and by whom it was exported. Pure (AGENTS › Invariant 13).

const ID_PATTERN = /^report-(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(\d{3})Z-u([1-9]\d{0,9})\.(xlsx|pdf)$/;

/** Prefix of every report of the campaign. */
export function reportPrefix(campaignId: number): string {
  return `campaigns/${campaignId}/report-`;
}

/** e.g. `report-20261202T101530123Z-u7.xlsx`. */
export function reportIdOf(exportedAt: Date, userId: number, format: ReportFormat): string {
  const stamp = exportedAt.toISOString().replace(/[-:]/g, '').replace('.', '');
  return `report-${stamp}-u${userId}.${format}`;
}

export function reportKey(campaignId: number, reportId: string): string {
  return `campaigns/${campaignId}/${reportId}`;
}

/** What a report id says; null for a name that is not a report's. */
export function parseReportId(reportId: string): { exportedAt: Date; userId: number; format: ReportFormat } | null {
  const match = ID_PATTERN.exec(reportId);
  if (!match) return null;
  const [, year, month, day, hour, minute, second, ms, userId, format] = match;
  const exportedAt = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}.${ms}Z`);
  if (Number.isNaN(exportedAt.getTime())) return null;
  return { exportedAt, userId: Number(userId), format: format as ReportFormat };
}
