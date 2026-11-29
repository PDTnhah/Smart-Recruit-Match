import { Inject, Injectable } from '@nestjs/common';
import type { CampaignDashboard } from '@srm/shared';
import { Clock } from '../../../common/clock/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database, DbTx } from '../../../db/types.js';
import { NominationService } from '../../allocation/index.js';
import { ExamStatsService } from '../../assessment/index.js';
import { CampaignService } from '../../campaign/index.js';
import { JdService } from '../../company/index.js';
import { InterviewStatsService } from '../../interview/index.js';
import { competitionLevel, PreferenceStatsService } from '../../matching/index.js';
import { ReviewStatsService } from '../../review/index.js';
import { CvService } from '../../student/index.js';
import { type DashboardJd, sortDashboardJds } from '../domain/dashboard-jd.js';
import { computeFillRates, placementsByJd } from '../domain/fill-rate.js';
import { buildFunnel, type NominationFact, nominationStages } from '../domain/funnel.js';
import { buildPreferenceHeatmap, type PreferenceCount } from '../domain/preference-heatmap.js';

/** Everything the dashboard counts, read in one snapshot. */
interface DashboardFacts {
  jds: DashboardJd[];
  nominations: NominationFact[];
  invited: Set<number>;
  passed: Set<number>;
  accepted: Set<number>;
  cvs: { submitted: number; confirmed: number };
  preferenceStudents: number;
  preferenceCounts: PreferenceCount[];
  testSubmitted: number;
}

/**
 * The campaign dashboard of the center (FR-33, US-6.1). Counts come from the services the owning
 * modules export (AGENTS › Invariant 13), are read in one REPEATABLE READ snapshot so the funnel's
 * stages agree with each other, and are turned into the response by the pure functions of
 * `reporting/domain/`. No LLM anywhere (ARCHITECTURE › Những chỗ cố ý KHÔNG dùng LLM).
 */
@Injectable()
export class DashboardService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly campaigns: CampaignService,
    private readonly jds: JdService,
    private readonly cvs: CvService,
    private readonly preferences: PreferenceStatsService,
    private readonly exams: ExamStatsService,
    private readonly nominations: NominationService,
    private readonly reviews: ReviewStatsService,
    private readonly interviews: InterviewStatsService,
    private readonly clock: Clock,
  ) {}

  /** AC-1…AC-6, AC-9; a missing campaign answers 404 (AC-7). */
  async dashboard(campaignId: number): Promise<CampaignDashboard> {
    const campaign = await this.campaigns.getSettings(campaignId);
    const facts = await this.db.transaction((tx) => this.read(campaignId, tx), {
      isolationLevel: 'repeatable read',
      accessMode: 'read only',
    });

    const jds = sortDashboardJds(facts.jds);
    const funnel = buildFunnel({
      CV_SUBMITTED: facts.cvs.submitted,
      PROFILE_CONFIRMED: facts.cvs.confirmed,
      PREFERENCES_CHOSEN: facts.preferenceStudents,
      TEST_SUBMITTED: facts.testSubmitted,
      ...nominationStages(facts.nominations, facts),
    });
    const placements = placementsByJd(facts.nominations, facts.accepted);
    const fillRates = computeFillRates(
      jds.map((jd) => ({ ...jd, ...(placements.get(jd.jdId) ?? { accepted: 0, inProgress: 0 }) })),
    );
    const thresholds = campaign.config.competition_thresholds;
    const { heatmap, underSubscribed } = buildPreferenceHeatmap(jds, facts.preferenceCounts, campaign.config.n_nv, (nvCount, quota) =>
      competitionLevel(nvCount, quota, thresholds),
    );

    return {
      campaign: { id: campaign.id, name: campaign.name, status: campaign.status },
      funnel,
      fillRates,
      preferenceHeatmap: heatmap,
      underSubscribedJds: underSubscribed,
      generatedAt: this.clock.now().toISOString(),
    };
  }

  private async read(campaignId: number, tx: DbTx): Promise<DashboardFacts> {
    const options = { tx };
    const jds = await this.jds.listApprovedOfCampaign(campaignId, options);
    const nominations = await this.nominations.listPublishedOfCampaign(campaignId, options);
    const ids = nominations.map((nomination) => nomination.id);
    const invited = await this.reviews.invitedAmong(ids, options);
    const { passed, accepted } = await this.interviews.outcomesAmong(ids, options);
    const cvs = await this.cvs.funnelCounts(campaignId, options);
    const preferences = await this.preferences.ofCampaign(campaignId, options);
    const testSubmitted = await this.exams.submittedStudents(campaignId, options);
    return {
      jds: jds.map((jd) => ({
        jdId: jd.jdId,
        title: jd.title,
        companyName: jd.companyName,
        jdStatus: jd.status,
        quota: jd.quota,
      })),
      nominations,
      invited,
      passed,
      accepted,
      cvs,
      preferenceStudents: preferences.students,
      preferenceCounts: preferences.byJdRank,
      testSubmitted,
    };
  }
}
