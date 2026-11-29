/** The campaign dashboard is the home of the center portal (router.tsx); the campaign is in `?campaign=`. */
export const DASHBOARD_PATH = '/admin';

export const dashboardPath = (campaignId: number) => `${DASHBOARD_PATH}?campaign=${campaignId}`;
