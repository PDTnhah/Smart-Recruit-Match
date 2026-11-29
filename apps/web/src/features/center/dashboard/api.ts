import { CampaignDashboardSchema } from '@srm/shared';
import { useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';

export const dashboardKeys = {
  of: (campaignId: number) => ['campaign-dashboard', campaignId] as const,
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
