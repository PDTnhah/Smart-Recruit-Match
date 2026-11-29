import type { JobDescriptionStatus } from '@srm/shared';

// What the dashboard reads of a JD the center approved (US-6.1). Pure: no NestJS, no Drizzle
// (AGENTS › Invariant 13).

export interface DashboardJd {
  jdId: number;
  title: string;
  companyName: string;
  jdStatus: JobDescriptionStatus;
  quota: number;
}

/** AC-9: JDs by company name, then JD id, so two calls on the same data list them alike. */
export function sortDashboardJds<T extends Pick<DashboardJd, 'jdId' | 'companyName'>>(jds: readonly T[]): T[] {
  return [...jds].sort((a, b) => a.companyName.localeCompare(b.companyName, 'vi') || a.jdId - b.jdId);
}
