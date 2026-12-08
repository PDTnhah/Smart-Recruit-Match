import {
  CampaignDashboardSchema,
  type CampaignReport,
  CampaignReportListSchema,
  CampaignReportSchema,
  FileUrlSchema,
  type ReportFormat,
} from '@srm/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';

export const dashboardKeys = {
  of: (campaignId: number) => ['campaign-dashboard', campaignId] as const,
};

export const reportKeys = {
  of: (campaignId: number) => ['campaign-reports', campaignId] as const,
};

/**
 * The campaign dashboard (US-6.1), loaded when the page opens and on "Làm mới"; no live updates.
 * No `keepPreviousData`: another campaign is another dashboard (LESSONS §45).
 */
export function useCampaignDashboard(campaignId: number | null) {
  return useQuery({
    queryKey: dashboardKeys.of(campaignId ?? 0),
    enabled: campaignId !== null,
    queryFn: async () =>
      CampaignDashboardSchema.parse(
        unwrap(await api.GET('/api/campaigns/{id}/dashboard', { params: { path: { id: campaignId! } } })),
      ),
  });
}

/** Close reports of a CLOSED campaign (US-6.5), newest first. */
export function useCampaignReports(campaignId: number) {
  return useQuery({
    queryKey: reportKeys.of(campaignId),
    queryFn: async () =>
      CampaignReportListSchema.parse(
        unwrap(await api.GET('/api/campaigns/{id}/reports', { params: { path: { id: campaignId } } })),
      ).items,
  });
}

/** Exports a new report file; the list is loaded again so it shows first. */
export function useExportCampaignReport(campaignId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (format: ReportFormat) =>
      CampaignReportSchema.parse(
        unwrap(await api.POST('/api/campaigns/{id}/reports', { params: { path: { id: campaignId } }, body: { format } })),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reportKeys.of(campaignId) }),
  });
}

/** A presigned URL of one report, valid 5 minutes (CONTEXT D28). */
export async function fetchReportUrl(campaignId: number, report: CampaignReport): Promise<string> {
  return FileUrlSchema.parse(
    unwrap(
      await api.GET('/api/campaigns/{id}/reports/{reportId}/url', {
        params: { path: { id: campaignId, reportId: report.reportId } },
      }),
    ),
  ).url;
}
