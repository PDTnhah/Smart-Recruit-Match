import { type HrCampaign, HrCampaignListSchema } from '@srm/shared';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { api, unwrap } from '@/shared/api/client';

// The campaign of the HR overview screens (US-5.8 AC-3, AC-7, CONTEXT D76): kept in `?campaign=`
// so a reload, a shared link or a notification opens the same one (LESSONS §46).

export const CAMPAIGN_PARAM = 'campaign';

/** AC-3: the campaigns with a JD of the company, newest first. */
export function useHrCampaigns() {
  return useQuery({
    queryKey: ['hr-campaigns'],
    queryFn: async () => HrCampaignListSchema.parse(unwrap(await api.GET('/api/hr/campaigns'))),
  });
}

const positiveInt = (value: string | null): number | null => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

/** AC-7: the newest campaign with a published round, else the newest one. */
export function defaultHrCampaign(campaigns: readonly HrCampaign[]): HrCampaign | null {
  return campaigns.find((campaign) => campaign.hasPublishedRound) ?? campaigns[0] ?? null;
}

/**
 * The campaign named in `?campaign=` when the company has a JD in it, else the default (AC-7).
 * Choosing another one drops the other filters of the screen: they name JDs of the old campaign.
 */
export function useSelectedHrCampaign() {
  const [params, setParams] = useSearchParams();
  const campaigns = useHrCampaigns();
  const items = campaigns.data?.items ?? [];
  const requested = positiveInt(params.get(CAMPAIGN_PARAM));
  const campaign = items.find((item) => item.id === requested) ?? defaultHrCampaign(items);
  const select = (id: number) => setParams({ [CAMPAIGN_PARAM]: String(id) }, { replace: true });
  return { campaigns, campaign, select };
}
