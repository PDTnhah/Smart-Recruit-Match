import { Inject, Injectable, Logger } from '@nestjs/common';
import type { CampaignReport, CampaignReportList, FileUrl, ReportFormat } from '@srm/shared';
import type { AuthUser } from '../../../common/auth/index.js';
import { Clock } from '../../../common/clock/index.js';
import { EntityNotFoundError } from '../../../common/errors/index.js';
import { BUCKETS, StorageService } from '../../../common/storage/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database, DbTx } from '../../../db/types.js';
import { AllocationViewService, NominationService } from '../../allocation/index.js';
import { CampaignService, type CampaignSettings } from '../../campaign/index.js';
import { JdService } from '../../company/index.js';
import { UserDirectory } from '../../iam/index.js';
import { InterviewStatsService } from '../../interview/index.js';
import { PreferenceStatsService } from '../../matching/index.js';
import { RejectionSummaryService, ReviewStatsService } from '../../review/index.js';
import { StudentService } from '../../student/index.js';
import { buildCloseReport, type CloseReportFacts } from '../domain/close-report.js';
import { formatDateTime } from '../domain/report-format.js';
import { parseReportId, reportIdOf, reportKey, reportPrefix } from '../domain/report-key.js';
import { buildExcelReport } from '../infrastructure/excel-report.builder.js';
import { buildPdfReport } from '../infrastructure/pdf-report.builder.js';

const CONTENT_TYPES: Readonly<Record<ReportFormat, string>> = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pdf: 'application/pdf',
};

/** The campaign phases a report can be exported in (AC-6, CONTEXT D71: not CANCELLED). */
const EXPORTABLE = ['CLOSED'] as const;

type StoredFacts = Omit<CloseReportFacts, 'campaign' | 'exportedAt' | 'exportedBy' | 'rejectionSummary'>;

/**
 * The close report of a campaign (FR-34, UC-08, US-6.5): built from the counts the owning modules
 * export (AGENTS › Invariant 13), read in one REPEATABLE READ snapshot like the dashboard (AC-4), and
 * stored in the `reports` bucket, which is also the list of reports (no table, CONTEXT D71). The LLM
 * summary is only read here; the review module owns the job (D68: no LLM in reporting).
 */
@Injectable()
export class CloseReportService {
  private readonly logger = new Logger(CloseReportService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly clock: Clock,
    private readonly storage: StorageService,
    private readonly campaigns: CampaignService,
    private readonly jds: JdService,
    private readonly preferences: PreferenceStatsService,
    private readonly nominations: NominationService,
    private readonly rounds: AllocationViewService,
    private readonly reviews: ReviewStatsService,
    private readonly interviews: InterviewStatsService,
    private readonly students: StudentService,
    private readonly summaries: RejectionSummaryService,
    private readonly users: UserDirectory,
  ) {}

  /**
   * AC-1, AC-6: 404 for an unknown campaign and 409 CAMPAIGN_PHASE_MISMATCH unless it is CLOSED,
   * before anything is built or stored. A missing rejection summary is asked for again unless it
   * failed for good (`RejectionSummaryService.requestIfMissing`); it may come for a later export,
   * and this report says there is none (AC-9).
   */
  async export(campaignId: number, format: ReportFormat, user: AuthUser): Promise<CampaignReport> {
    const campaign = await this.campaigns.assertPhase(campaignId, EXPORTABLE);
    await this.summaries.requestIfMissing(campaignId);
    const rejectionSummary = await this.summaries.latestOf(campaignId);
    const exportedAt = this.clock.now();
    const [contact] = await this.users.findContacts([user.userId]);
    const stored = await this.db.transaction((tx) => this.read(campaignId, tx), {
      isolationLevel: 'repeatable read',
      accessMode: 'read only',
    });
    const report = buildCloseReport({
      ...stored,
      campaign: this.campaignFacts(campaign),
      exportedAt,
      exportedBy: contact?.fullName ?? contact?.email ?? `Người dùng #${user.userId}`,
      rejectionSummary,
    });
    const body = format === 'xlsx' ? await buildExcelReport(report) : await buildPdfReport(report);
    const reportId = reportIdOf(exportedAt, user.userId, format);
    await this.storage.put(BUCKETS.REPORTS, reportKey(campaignId, reportId), body, CONTENT_TYPES[format]);
    this.logger.log(`campaign ${campaignId}: ${format} report ${reportId} exported (${body.length} bytes)`);
    return {
      reportId,
      format,
      exportedAt: exportedAt.toISOString(),
      exportedBy: { userId: user.userId, fullName: contact?.fullName ?? null },
      sizeBytes: body.length,
    };
  }

  /** AC-1: the reports of the campaign, newest first; 404 for an unknown campaign. */
  async list(campaignId: number): Promise<CampaignReportList> {
    await this.campaigns.getSettings(campaignId);
    const reports = (await this.storage.list(BUCKETS.REPORTS, reportPrefix(campaignId))).flatMap((object) => {
      const reportId = object.key.slice(object.key.lastIndexOf('/') + 1);
      const parsed = parseReportId(reportId);
      return parsed ? [{ reportId, sizeBytes: object.sizeBytes, ...parsed }] : [];
    });
    const names = new Map(
      (await this.users.findContacts([...new Set(reports.map((report) => report.userId))])).map((contact) => [contact.id, contact.fullName]),
    );
    return {
      items: reports
        .sort((a, b) => b.exportedAt.getTime() - a.exportedAt.getTime() || (a.reportId < b.reportId ? -1 : 1))
        .map((report) => ({
          reportId: report.reportId,
          format: report.format,
          exportedAt: report.exportedAt.toISOString(),
          exportedBy: { userId: report.userId, fullName: names.get(report.userId) ?? null },
          sizeBytes: report.sizeBytes,
        })),
    };
  }

  /** AC-1: a URL valid for 5 minutes (FILE_URL_TTL_SECONDS); 404 when the campaign has no such report. */
  async url(campaignId: number, reportId: string): Promise<FileUrl> {
    const campaign = await this.campaigns.getSettings(campaignId);
    const parsed = parseReportId(reportId);
    const key = reportKey(campaignId, reportId);
    const exists = parsed && (await this.storage.list(BUCKETS.REPORTS, key)).some((object) => object.key === key);
    if (!parsed || !exists) throw new EntityNotFoundError('campaign_report', campaignId);
    const fileName = `Báo cáo đóng đợt - ${campaign.name} - ${formatDateTime(parsed.exportedAt).replace(/[/:]/g, '-')}.${parsed.format}`;
    const signed = await this.storage.presignGet(BUCKETS.REPORTS, key, { fileName });
    return { url: signed.url, expiresAt: signed.expiresAt.toISOString() };
  }

  private campaignFacts(campaign: CampaignSettings): CloseReportFacts['campaign'] {
    return { name: campaign.name, status: campaign.status, phaseDeadlines: campaign.phaseDeadlines, config: campaign.config };
  }

  private async read(campaignId: number, tx: DbTx): Promise<StoredFacts> {
    const options = { tx };
    const phaseHistory = await this.campaigns.phaseHistory(campaignId, options);
    const jds = await this.jds.listApprovedOfCampaign(campaignId, options);
    const preferences = await this.preferences.ranksOfCampaign(campaignId, options);
    const nominations = await this.nominations.listPublishedOfCampaign(campaignId, options);
    const ids = nominations.map((nomination) => nomination.id);
    const invited = await this.reviews.invitedAmong(ids, options);
    const { passed, accepted } = await this.interviews.outcomesAmong(ids, options);
    const rejections = await this.reviews.rejectionsAmong(ids, options);
    const studentIds = [...preferences.map((p) => p.studentId), ...nominations.map((n) => n.studentId)];
    const students = await this.students.reportRecords(studentIds, options);
    const rounds = await this.rounds.publishedRoundFacts(campaignId, options);
    return {
      phaseHistory,
      jds: jds.map((jd) => ({ jdId: jd.jdId, title: jd.title, companyName: jd.companyName, jdStatus: jd.status, quota: jd.quota })),
      preferences,
      nominations,
      outcomes: { invited, passed, accepted },
      rejections,
      students,
      rounds,
    };
  }
}
