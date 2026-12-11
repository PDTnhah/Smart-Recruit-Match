/** Routes of the JD screens in the HR portal (router.tsx). */
export const HR_JDS_PATH = '/hr/job-descriptions';

export const hrJdPath = (id: number) => `${HR_JDS_PATH}/${id}`;

/** The "Đề cử" tab of a JD (US-5.3), optionally with one nomination open. */
export const hrJdNominationsPath = (id: number, nominationId?: number) =>
  `${hrJdPath(id)}?tab=nominations${nominationId === undefined ? '' : `&nomination=${nominationId}`}`;

/** The "Phỏng vấn" tab of a JD (US-5.4): interviews, results and offers. */
export const hrJdInterviewsPath = (id: number) => `${hrJdPath(id)}?tab=interviews`;

/** "Ứng viên được đề cử" of the HR portal (US-5.8): every JD of the company in one campaign. */
export const HR_NOMINATIONS_PATH = '/hr/nominations';

/** "Phỏng vấn" of the HR portal (US-5.8). */
export const HR_INTERVIEWS_PATH = '/hr/interviews';

const overviewPath = (path: string, campaignId: number, jdId?: number) =>
  `${path}?campaign=${campaignId}${jdId === undefined ? '' : `&jd=${jdId}`}`;

/** The nominations of a campaign, optionally filtered to one JD. */
export const hrNominationsPath = (campaignId: number, jdId?: number) => overviewPath(HR_NOMINATIONS_PATH, campaignId, jdId);

/** The interviews of a campaign, optionally filtered to one JD. */
export const hrInterviewsPath = (campaignId: number, jdId?: number) => overviewPath(HR_INTERVIEWS_PATH, campaignId, jdId);
