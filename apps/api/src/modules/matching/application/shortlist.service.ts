import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import {
  type CampaignStatus,
  type IneligibleReason,
  isLowCompetitionSuggestion,
  type JdCompetition,
  type JdMatch,
  type PreferenceItem,
  type ShortlistCampaign,
  type ShortlistResponse,
  type ShortlistState,
  type StudentJdCard,
  type StudentJdDetail,
  type StudentJdFit,
  type StudentJdItem,
} from '@srm/shared';
import type { AuthUser } from '../../../common/auth/index.js';
import { EntityNotFoundError } from '../../../common/errors/index.js';
import { FileAccessRegistry, type StoredFile } from '../../../common/storage/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database } from '../../../db/types.js';
import { CampaignService, type CampaignSettings } from '../../campaign/index.js';
import { JdService, type ShortlistJdCard } from '../../company/index.js';
import { type ActiveCv, CvService, studentIdOf } from '../../student/index.js';
import { jdCompetition } from '../domain/competition.js';
import { PREFERENCE_PHASES } from '../domain/preference-list.js';
import { RULES_VERSION } from '../domain/rules-version.js';
import {
  type ScoredPair,
  type ShortlistKeyRow,
  type ShortlistSummary,
  shortlistSummary,
  type ShortlistView,
  shortlistView,
} from '../domain/shortlist-view.js';
import { MatchResultsRepository } from '../infrastructure/match-results.repository.js';
import { MatchRunsRepository } from '../infrastructure/match-runs.repository.js';
import { PreferencesRepository } from '../infrastructure/preferences.repository.js';
import { CompetitionService } from './competition.service.js';

/**
 * A draft is not open yet, a closed or cancelled campaign is over: none has a shortlist to show
 * (CONTEXT D47, D56).
 */
const NO_SHORTLIST: readonly CampaignStatus[] = ['DRAFT', 'CLOSED', 'CANCELLED'];

/** Entity of the 404 for a JD the student may not read (US-3.7 AC-2). */
const JD_ENTITY = 'job_description';

type JdView = ShortlistView<ShortlistJdCard>;

/** One current JD of the campaign before its competition level is known. */
interface ClassifiedJd {
  jd: ShortlistJdCard;
  fit: StudentJdFit;
  ineligibleReasons: IneligibleReason[];
  scored: ScoredPair<ShortlistJdCard> | null;
}

/**
 * The JDs of a campaign as one student sees them (FR-15, NFR-4, US-3.3 AC-1–AC-4, US-3.7, CONTEXT
 * D47, D73): every JD still taking students, each with where it stands for the student and why,
 * read from the stored results only, never from the LLM (AD-2). The shortlist only suggests: the
 * same view decides whom Q6 assigns and whom the reminder reaches. A student reads the published
 * content and the original file of the campaign's JDs here, not through the company module, which
 * does not know students' CVs (AGENTS › Invariant 13).
 */
@Injectable()
export class ShortlistService implements OnModuleInit {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly campaigns: CampaignService,
    private readonly cvs: CvService,
    private readonly jds: JdService,
    private readonly results: MatchResultsRepository,
    private readonly runs: MatchRunsRepository,
    private readonly preferences: PreferencesRepository,
    private readonly competition: CompetitionService,
    private readonly files: FileAccessRegistry,
  ) {}

  onModuleInit(): void {
    this.files.register('student-jd', (user, id) => this.jdFileOf(user, id));
  }

  /**
   * The caller's JDs in the campaign of their newest active CV (US-3.7 AC-1). The student comes
   * from the token (AGENTS › Invariant 7), so nothing of another student can be asked for.
   */
  async forStudent(user: AuthUser): Promise<ShortlistResponse> {
    const studentId = studentIdOf(user);
    const found = await this.currentCampaignOf(studentId);
    if (!found) return emptyResponse('NO_CONFIRMED_CV', null, []);
    const { campaign, cv } = found;
    const preferences = await this.preferences.listOf(campaign.id, studentId);
    const header = this.headerOf(campaign);
    if (cv.status !== 'CONFIRMED') return emptyResponse('NO_CONFIRMED_CV', header, preferences);

    const [view, running] = await Promise.all([this.viewOf(campaign, cv), this.runs.hasRunning(campaign.id)]);
    const ranks = new Map(preferences.map((preference) => [preference.jdId, preference.rank]));
    const classified = classify(view);
    const counts = await this.competition.counts(
      campaign,
      classified.map(({ jd }) => jd.jdId),
    );
    const thresholds = campaign.config.competition_thresholds;
    // US-3.3 AC-4: pairs of this CV still waiting for a result are "still scoring", not missing.
    // A run of the campaign that scores none of them (another student's chosen pairs) is not.
    const scoring = view.pending.length > 0 && (running || !view.judged);
    return {
      state: scoring ? 'SCORING' : 'READY',
      campaign: header,
      jds: classified.map((entry) =>
        itemOf(
          entry,
          ranks.get(entry.jd.jdId) ?? null,
          jdCompetition(counts.get(entry.jd.jdId) ?? 0, entry.jd.quota, thresholds),
        ),
      ),
      preferences,
    };
  }

  /**
   * BR-04 as of CONTEXT D73: the JDs the student may choose in the campaign, every one still taking
   * students; none without an active confirmed CV there.
   */
  async openJdIdsFor(studentId: number, campaign: CampaignSettings): Promise<number[]> {
    const cv = (await this.cvs.activeCvsOf(studentId)).find(
      (active) => active.campaignId === campaign.id && active.status === 'CONFIRMED',
    );
    return cv ? (await this.jds.listShortlistCards(campaign.id)).map((jd) => jd.jdId) : [];
  }

  /**
   * US-3.7 AC-2: a JD of the campaign of the caller's active confirmed CV, as the company published
   * it. Any other JD (another campaign, not approved, filled, closed) answers 404 like a missing
   * one, so a student cannot probe which JDs exist (AGENTS › Invariant 7).
   */
  async jdDetailFor(user: AuthUser, jdId: number): Promise<StudentJdDetail> {
    const published = await this.publishedJdOf(user, jdId);
    const { fileName, ...detail } = published;
    return { ...detail, file: fileName === null ? null : { name: fileName } };
  }

  /**
   * The shortlist of every student with an active confirmed CV in the campaign, by student id (Q6,
   * reminder): the lean rows only, the same buckets and order as the student's own view.
   */
  async summariesByStudent(campaign: CampaignSettings): Promise<Map<number, ShortlistSummary>> {
    const pinnedPrompt = await this.results.pinnedPrompt(this.db, campaign.id);
    const [cvs, jds, rows] = await Promise.all([
      this.cvs.listConfirmedKeys(campaign.id),
      this.jds.listShortlistCards(campaign.id),
      this.results.listShortlistKeys(campaign.id, RULES_VERSION, pinnedPrompt),
    ]);
    const rowsByCv = new Map<number, ShortlistKeyRow[]>();
    for (const row of rows) {
      const own = rowsByCv.get(row.cvId);
      if (own) own.push(row);
      else rowsByCv.set(row.cvId, [row]);
    }
    const byStudent = new Map<number, ShortlistSummary>();
    for (const cv of cvs) {
      byStudent.set(
        cv.studentId,
        shortlistSummary({ cv, jds, rows: rowsByCv.get(cv.cvId) ?? [], pinnedPrompt, thetaCv: campaign.config.theta_cv }),
      );
    }
    return byStudent;
  }

  /**
   * The students with an active confirmed CV in the campaign, if some JD there still takes students
   * (CONTEXT D73: any of them may be chosen); none otherwise. For the preference reminder.
   */
  async studentsWithOpenJds(campaignId: number): Promise<number[]> {
    const [cvs, jds] = await Promise.all([this.cvs.listConfirmedKeys(campaignId), this.jds.listShortlistCards(campaignId)]);
    return jds.length === 0 ? [] : [...new Set(cvs.map((cv) => cv.studentId))];
  }

  /** Whether a matching run of the campaign is still waiting for results (AC-4, Q6). */
  async isScoring(campaignId: number): Promise<boolean> {
    return this.runs.hasRunning(campaignId);
  }

  private async viewOf(campaign: CampaignSettings, cv: ActiveCv): Promise<JdView> {
    const pinnedPrompt = await this.results.pinnedPrompt(this.db, campaign.id);
    const [jds, rows] = await Promise.all([
      this.jds.listShortlistCards(campaign.id),
      this.results.listForShortlist(campaign.id, RULES_VERSION, pinnedPrompt, [cv.cvId]),
    ]);
    return shortlistView({ cv, jds, rows, pinnedPrompt, thetaCv: campaign.config.theta_cv });
  }

  /** The published JD if it belongs to the campaign of the caller's active confirmed CV; else 404. */
  private async publishedJdOf(user: AuthUser, jdId: number) {
    const studentId = studentIdOf(user);
    const [published, cvs] = await Promise.all([this.jds.getPublished(jdId), this.cvs.activeCvsOf(studentId)]);
    const own = published && cvs.some((cv) => cv.campaignId === published.campaignId && cv.status === 'CONFIRMED');
    if (!published || !own) throw new EntityNotFoundError(JD_ENTITY, jdId);
    return published;
  }

  /** `student-jd:{id}` (US-3.7 AC-2): the original file of a JD the caller may read; 404 otherwise. */
  private async jdFileOf(user: AuthUser, jdId: number): Promise<StoredFile> {
    if (user.role !== 'STUDENT') throw new EntityNotFoundError('file', jdId);
    await this.publishedJdOf(user, jdId);
    const file = await this.jds.fileOfPublished(jdId);
    if (!file) throw new EntityNotFoundError('file', jdId);
    return { bucket: file.bucket, key: file.key, fileName: file.fileName };
  }

  /** The campaign of the student's newest active CV that is not a draft, closed or cancelled (CONTEXT D47). */
  private async currentCampaignOf(studentId: number): Promise<{ campaign: CampaignSettings; cv: ActiveCv } | null> {
    for (const cv of await this.cvs.activeCvsOf(studentId)) {
      const campaign = await this.campaigns.getSettings(cv.campaignId);
      if (!NO_SHORTLIST.includes(campaign.status)) return { campaign, cv };
    }
    return null;
  }

  private headerOf(campaign: CampaignSettings): ShortlistCampaign {
    return {
      id: campaign.id,
      name: campaign.name,
      status: campaign.status,
      preferenceEnd: campaign.phaseDeadlines.preference_end ?? null,
      nNv: campaign.config.n_nv,
      requireFullPreferences: campaign.config.require_full_preferences,
      allocationAlgorithm: campaign.config.allocation_algorithm,
      editable: this.campaigns.isPhaseOpen(campaign, PREFERENCE_PHASES),
    };
  }
}

function emptyResponse(
  state: ShortlistState,
  campaign: ShortlistCampaign | null,
  preferences: PreferenceItem[],
): ShortlistResponse {
  return { state, campaign, jds: [], preferences };
}

/**
 * Every current JD with where it stands (US-3.7 AC-1): the shortlist first, best S_cv first, then
 * the others by company and title, ties by JD id, so the order is fixed.
 */
function classify(view: JdView): ClassifiedJd[] {
  const rest: ClassifiedJd[] = [
    ...view.belowThreshold.map((pair) => ({ jd: pair.jd, fit: 'BELOW_THRESHOLD' as const, ineligibleReasons: [], scored: pair })),
    ...view.ineligible.map(({ jd, reasons, scored }) => ({ jd, fit: 'INELIGIBLE' as const, ineligibleReasons: reasons, scored })),
    ...view.notScored.map((jd) => ({ jd, fit: 'NOT_SCORED' as const, ineligibleReasons: [], scored: null })),
    ...view.pending.map((jd) => ({ jd, fit: 'PENDING' as const, ineligibleReasons: [], scored: null })),
  ];
  rest.sort(
    (a, b) =>
      a.jd.companyName.localeCompare(b.jd.companyName, 'vi') ||
      a.jd.title.localeCompare(b.jd.title, 'vi') ||
      a.jd.jdId - b.jd.jdId,
  );
  const suggested = view.shortlist.map((pair) => ({
    jd: pair.jd,
    fit: 'SUGGESTED' as const,
    ineligibleReasons: [],
    scored: pair,
  }));
  return [...suggested, ...rest];
}

function cardOf(jd: ShortlistJdCard): StudentJdCard {
  return {
    id: jd.jdId,
    title: jd.title,
    companyName: jd.companyName,
    positionGroup: jd.positionGroup,
    location: jd.location,
    workMode: jd.workMode,
    quota: jd.quota,
    internshipPeriod: jd.internshipPeriod,
    allowance: jd.allowance,
    hasFile: jd.hasFile,
  };
}

/**
 * AC-1, AC-16, AC-17 of US-3.3: everything the stored result says about a scored pair, as the
 * student sees it.
 */
function matchOf(pair: ScoredPair<ShortlistJdCard>): JdMatch {
  const { criteria, assessment } = pair;
  const project = assessment.project_relevance;
  // A quote the check did not find in the CV is flagged, as is one the check missed (CONTEXT D46).
  const matched = new Map(assessment.evidence_check.map((check) => [check.quote, check.matched]));
  return {
    sCv: pair.scvX100 / 100,
    breakdown: pair.breakdown,
    skills: { must_have: criteria.must_have, nice_to_have: criteria.nice_to_have },
    zones: criteria.zones,
    language: criteria.language,
    education: criteria.education,
    project: {
      score: project.score_0_4,
      reason: project.reason,
      quotes: project.evidence.map((quote) => ({ quote, matched: matched.get(quote) ?? false })),
    },
    gaps: criteria.gaps,
    strengths: assessment.strengths,
    suggestions: assessment.suggestions,
    summary: assessment.summary,
  };
}

/**
 * One JD as the student sees it (US-3.7 AC-1), with its competition level and the "Phù hợp – ít
 * cạnh tranh" label, given to suggested JDs only (US-3.4 AC-4, CONTEXT D48).
 */
function itemOf(entry: ClassifiedJd, preferenceRank: number | null, competition: JdCompetition): StudentJdItem {
  return {
    jd: cardOf(entry.jd),
    fit: entry.fit,
    ineligibleReasons: entry.ineligibleReasons,
    match: entry.scored ? matchOf(entry.scored) : null,
    preferenceRank,
    competition,
    lowCompetitionSuggestion: entry.fit === 'SUGGESTED' && isLowCompetitionSuggestion(competition),
  };
}
