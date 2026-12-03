// US-6.5 (FR-34, UC-08, GĐ10): the close report of a campaign. The test runs the PRD example
// campaign (test/helpers/allocation.ts) and publishes it through the API. HR invites Bình, who
// passes and accepts; HR rejects An, Chi and Dũng. The center then closes the campaign through the
// API. The LLM summary is answered by calling the result listener with fixture results, so no AI
// Service runs (AC-10). Each test reads only its own campaign (LESSONS §22).
import { randomUUID } from 'node:crypto';
import {
  ApiErrorSchema,
  type CampaignDashboard,
  CampaignDashboardSchema,
  type CampaignReport,
  CampaignReportListSchema,
  CampaignReportSchema,
  FileUrlSchema,
  type ReportFormat,
  StaffInterviewViewSchema,
} from '@srm/shared';
import { eq } from 'drizzle-orm';
import { type CellValue, Workbook, type Worksheet } from 'exceljs';
import { BUCKETS, StorageService } from '../../src/common/storage/index.js';
import { campaigns, nominations, offers } from '../../src/db/schema/index.js';
import { AiGatewayService } from '../../src/modules/aigateway/index.js';
import { EXCEL_SHEETS } from '../../src/modules/reporting/infrastructure/excel-report.builder.js';
import { NO_SUMMARY_TEXT, PLACED_LABEL, UNPLACED_LABEL } from '../../src/modules/reporting/domain/close-report.js';
import { RejectionSummaryService } from '../../src/modules/review/index.js';
import { AN, BINH, CHI, DUNG, PRD_QUOTAS, PRD_STUDENTS, seedAllocationCampaign } from '../helpers/allocation.js';
import { api, type AuthTestApp, createAuthTestApp, type LoggedIn } from '../helpers/auth.js';
import { createCampaign, createCompany, createStudent } from '../helpers/factories.js';
import { waitFor } from '../helpers/notifications.js';
import { pdfText } from '../helpers/pdf.js';

const DAY = 86_400_000;
/** Every Vietnamese vowel with each tone mark, đ, and the capitals (AC-5). */
const VIETNAMESE_SAMPLE = 'Đợt hè: ăắằẳẵặ âấầẩẫậ êếềểễệ ôốồổỗộ ơớờởỡợ ưứừửữự íìỉĩị ýỳỷỹỵ ĂÂÊÔƠƯĐ';
const SUMMARY_MODEL = 'gemini-3.8-flash';
const SUMMARY_PROMPT = 'rejection_summary/v1';

describe('Campaign close report (US-6.5)', () => {
  let t: AuthTestApp;
  let center: LoggedIn;
  let storage: StorageService;
  let summaries: RejectionSummaryService;
  let dispatch: jest.SpiedFunction<AiGatewayService['dispatch']>;

  beforeAll(async () => {
    t = await createAuthTestApp();
    center = await t.loginAs('CENTER');
    storage = t.app.get(StorageService);
    summaries = t.app.get(RejectionSummaryService);
    dispatch = jest.spyOn(t.app.get(AiGatewayService), 'dispatch');
  });

  afterAll(async () => {
    dispatch.mockRestore();
    await t.close();
  });

  const exportReport = (campaignId: number, format: ReportFormat) =>
    center.agent.post(api(`campaigns/${campaignId}/reports`)).send({ format });

  async function exported(campaignId: number, format: ReportFormat): Promise<{ report: CampaignReport; file: Buffer }> {
    const report = CampaignReportSchema.parse((await exportReport(campaignId, format).expect(201)).body);
    const file = await storage.get(BUCKETS.REPORTS, `campaigns/${campaignId}/${report.reportId}`);
    return { report, file: file! };
  }

  /** The REJECTION_SUMMARIZE jobs sent for the campaign, as dispatch was called. */
  const summaryJobs = (campaignId: number) =>
    dispatch.mock.calls.filter(([type, input]) => type === 'REJECTION_SUMMARIZE' && (input as { campaign_id: number }).campaign_id === campaignId);

  /** The PRD example, published, decided by HR and closed: Bình placed at JD A, three rejections. */
  async function closedCampaign() {
    const seed = await seedAllocationCampaign(t.db, { quotas: PRD_QUOTAS, students: PRD_STUDENTS });
    const ran = await center.agent.post(api(`campaigns/${seed.campaignId}/allocation-rounds`)).send({ rowVersion: null }).expect(201);
    const { id: roundId, rowVersion } = ran.body as { id: number; rowVersion: number };
    await center.agent.post(api(`allocation-rounds/${roundId}/publish`)).send({ rowVersion }).expect(200);
    const rows = await t.db.select().from(nominations).where(eq(nominations.roundId, roundId));
    const nominationOf = (student: number) => rows.find((row) => row.studentId === seed.studentIds[student])!;

    const hr = await t.loginAs('HR', { companyId: seed.companyId });
    const binh = nominationOf(BINH);
    await hr.agent.post(api(`nominations/${binh.id}/decision`)).send({ decision: 'INVITE', rowVersion: binh.rowVersion }).expect(200);
    const scheduled = await hr.agent
      .post(api('interviews'))
      .send({ nominationId: binh.id, scheduledAt: new Date(Date.now() + DAY).toISOString(), mode: 'ONLINE', location: 'https://meet.example.com/abc' })
      .expect(201);
    const interview = StaffInterviewViewSchema.parse(scheduled.body);
    await hr.agent
      .put(api(`interviews/${interview.interviewId}/result`))
      .send({ result: 'PASSED', note: 'Nhận xét', rowVersion: interview.rowVersion })
      .expect(200);
    const [offer] = await t.db.select().from(offers).where(eq(offers.nominationId, binh.id));
    const student = await t.loginAs('STUDENT', { studentId: seed.studentIds[BINH] });
    await student.agent.post(api(`offers/${offer!.id}/accept`)).send({ rowVersion: offer!.rowVersion }).expect(200);

    const reasons = { [AN]: 'MISSING_SKILLS', [CHI]: 'MISSING_SKILLS', [DUNG]: 'TEST_BELOW_EXPECTATION' } as const;
    for (const studentIndex of [AN, CHI, DUNG] as const) {
      const nomination = nominationOf(studentIndex);
      await hr.agent
        .post(api(`nominations/${nomination.id}/decision`))
        .send({ decision: 'REJECT', reasonCode: reasons[studentIndex], note: 'Chưa phù hợp vị trí', rowVersion: nomination.rowVersion })
        .expect(200);
    }

    const [campaign] = await t.db.select().from(campaigns).where(eq(campaigns.id, seed.campaignId));
    await center.agent.post(api(`campaigns/${seed.campaignId}/close`)).send({ rowVersion: campaign!.rowVersion }).expect(200);
    return { seed, nominationOf };
  }

  async function workbookOf(file: Buffer): Promise<Workbook> {
    const workbook = new Workbook();
    // exceljs types its Buffer as an ArrayBuffer; it reads a Node Buffer.
    await workbook.xlsx.load(file as unknown as ArrayBuffer);
    return workbook;
  }

  /** The values of a sheet, row by row (rich text and formulas do not occur in the report). */
  const valuesOf = (sheet: Worksheet): CellValue[][] => {
    const rows: CellValue[][] = [];
    sheet.eachRow((row) => rows.push((row.values as CellValue[]).slice(1)));
    return rows;
  };

  const rowOf = (sheet: Worksheet, label: string) => valuesOf(sheet).find((row) => row[0] === label);

  async function dashboard(campaignId: number): Promise<CampaignDashboard> {
    return CampaignDashboardSchema.parse((await center.agent.get(api(`campaigns/${campaignId}/dashboard`)).expect(200)).body);
  }

  it('GĐ10 export stores file in reports bucket and lists it; xlsx has the five sheets; fill rates equal the dashboard; two exports have identical values (AC-1, AC-2, AC-4, AC-7)', async () => {
    const { seed } = await closedCampaign();
    const first = await exported(seed.campaignId, 'xlsx');
    const second = await exported(seed.campaignId, 'xlsx');
    expect(first.report).toMatchObject({ format: 'xlsx', exportedBy: { userId: center.user.id, fullName: center.user.fullName } });
    expect(first.report.sizeBytes).toBe(first.file.length);

    // AC-1: listed newest first; a URL valid for 5 minutes downloads the stored file.
    const list = CampaignReportListSchema.parse((await center.agent.get(api(`campaigns/${seed.campaignId}/reports`)).expect(200)).body);
    expect(list.items).toEqual([second.report, first.report]);
    const response = await center.agent.get(api(`campaigns/${seed.campaignId}/reports/${first.report.reportId}/url`)).expect(200);
    expect(response.headers['cache-control']).toBe('no-store');
    const { url } = FileUrlSchema.parse(response.body);
    expect(new URL(url).searchParams.get('X-Amz-Expires')).toBe('300');
    const download = await fetch(url);
    expect(download.status).toBe(200);
    expect(Buffer.from(await download.arrayBuffer()).equals(first.file)).toBe(true);

    // AC-2: the five sheets, in order.
    const workbook = await workbookOf(first.file);
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(Object.values(EXCEL_SHEETS));
    const sheet = (name: string) => workbook.getWorksheet(name)!;
    expect(rowOf(sheet(EXCEL_SHEETS.OVERVIEW), 'Số vòng')?.[1]).toBe(1);
    expect(rowOf(sheet(EXCEL_SHEETS.OVERVIEW), 'Trạng thái')?.[1]).toBe('Đã đóng');
    // PRD example: Bình placed at JD A, his NV1; the other three rejected by HR.
    const students = valuesOf(sheet(EXCEL_SHEETS.STUDENTS)).slice(1);
    expect(students.map((row) => row[3]).filter((result) => result === PLACED_LABEL)).toHaveLength(1);
    expect(students.map((row) => row[3]).filter((result) => result === UNPLACED_LABEL)).toHaveLength(3);
    expect(students.find((row) => row[3] === PLACED_LABEL)?.[5]).toBe(1);
    const rejections = sheet(EXCEL_SHEETS.REJECTIONS);
    expect(rowOf(rejections, 'Thiếu kỹ năng')?.slice(1, 3)).toEqual(['MISSING_SKILLS', 2]);
    expect(rowOf(rejections, 'Kết quả test chưa đạt kỳ vọng')?.[2]).toBe(1);
    expect(rowOf(rejections, 'Tổng')?.[2]).toBe(3);
    expect(valuesOf(rejections).some((row) => row[0] === NO_SUMMARY_TEXT)).toBe(true);

    // AC-4: the same counts as the dashboard, overall and by JD.
    const board = await dashboard(seed.campaignId);
    expect(rowOf(sheet(EXCEL_SHEETS.METRICS), 'Tỷ lệ lấp đầy chỉ tiêu')?.slice(1, 4)).toEqual([
      0.25,
      board.fillRates.total.rate!.numerator,
      board.fillRates.total.rate!.denominator,
    ]);
    expect(board.fillRates.total.rate).toEqual({ numerator: 1, denominator: 4 });
    expect(valuesOf(sheet(EXCEL_SHEETS.JDS)).slice(1).map((row) => [row[2], row[7]])).toEqual(
      board.fillRates.rows.map((row) => [row.quota, row.accepted]),
    );

    // AC-7: the data did not change, so neither did any value.
    const again = await workbookOf(second.file);
    for (const name of [EXCEL_SHEETS.METRICS, EXCEL_SHEETS.JDS, EXCEL_SHEETS.STUDENTS]) {
      expect(valuesOf(again.getWorksheet(name)!)).toEqual(valuesOf(sheet(name)));
    }
  });

  it('GĐ10 pdf renders Vietnamese diacritics sample; export works when summary is missing or refused (AC-5, AC-8, AC-9)', async () => {
    const { seed } = await closedCampaign();
    await t.db.update(campaigns).set({ name: VIETNAMESE_SAMPLE }).where(eq(campaigns.id, seed.campaignId));
    // Closing the campaign sent the job (Subtask 6.5.5.2), with only its id and the campaign's.
    const [, input, sentJobId] = await waitFor(() => Promise.resolve(summaryJobs(seed.campaignId)[0]));
    const jobId = sentJobId!;
    expect(input).toEqual({ campaign_id: seed.campaignId });

    // Not answered yet: the counts are there, the summary is not, and no second job is sent.
    const pending = pdfText((await exported(seed.campaignId, 'pdf')).file);
    expect(pending.text).toContain(VIETNAMESE_SAMPLE);
    for (const heading of ['Báo cáo đóng đợt thực tập', 'Tổng quan', 'Chỉ số', 'Theo JD', 'Lý do từ chối', 'Tỷ lệ lấp đầy chỉ tiêu']) {
      expect(pending.text).toContain(heading);
    }
    // The list of students is in the Excel file only.
    expect(pending.text).not.toContain('Theo sinh viên');
    expect(pending.text).toContain(NO_SUMMARY_TEXT);
    expect(pending.missingGlyphs).toBe(0);
    expect(pending.fonts.length).toBeGreaterThan(0);
    expect(pending.fonts.every((font) => /\+Roboto-(Regular|Medium|Italic|MediumItalic)$/.test(font))).toBe(true);

    // The LLM refused: still no summary, and exports stop asking for one.
    await summaries.apply({
      job_id: jobId,
      type: 'REJECTION_SUMMARIZE',
      status: 'FAILED',
      job: { job_id: jobId, campaign_id: seed.campaignId },
      result: null,
      error: { code: 'LLM_REFUSED', message: 'refused', needs_human: true },
    });
    expect(pdfText((await exported(seed.campaignId, 'pdf')).file).text).toContain(NO_SUMMARY_TEXT);
    expect(summaryJobs(seed.campaignId)).toHaveLength(1);

    // A summary: printed with the model and prompt that wrote it (AC-8).
    const retried = randomUUID();
    await summaries.apply({
      job_id: retried,
      type: 'REJECTION_SUMMARIZE',
      status: 'SUCCEEDED',
      job: { job_id: retried, campaign_id: seed.campaignId },
      result: { prompt_version: SUMMARY_PROMPT, model: SUMMARY_MODEL, campaign_id: seed.campaignId, summary: 'Phần lớn hồ sơ thiếu kỹ năng chính.' },
      error: null,
    });
    const summarised = pdfText((await exported(seed.campaignId, 'pdf')).file).text;
    expect(summarised).toContain('Phần lớn hồ sơ thiếu kỹ năng chính.');
    expect(summarised).toContain(`model ${SUMMARY_MODEL}, prompt ${SUMMARY_PROMPT}`);
    expect(summarised).not.toContain(NO_SUMMARY_TEXT);
  });

  it('GĐ10 export rejected with 409 before campaign is closed; NFR-1 export returns 403 for HR, STUDENT, ADMIN, 401 without token, 404 for unknown campaign or report (AC-6)', async () => {
    for (const status of ['SUPPLEMENTARY', 'CANCELLED'] as const) {
      const campaign = await createCampaign(t.db, { status });
      const refused = await exportReport(campaign.id, 'xlsx').expect(409);
      expect(ApiErrorSchema.parse(refused.body).code).toBe('CAMPAIGN_PHASE_MISMATCH');
      expect(await storage.list(BUCKETS.REPORTS, `campaigns/${campaign.id}/`)).toEqual([]);
    }

    const closed = await createCampaign(t.db, { status: 'CLOSED' });
    const reportId = 'report-20261202T101530123Z-u1.xlsx';
    const base = api(`campaigns/${closed.id}/reports`);
    const company = await createCompany(t.db);
    const student = await createStudent(t.db);
    for (const user of [
      await t.loginAs('HR', { companyId: company.id }),
      await t.loginAs('STUDENT', { studentId: student.id }),
      await t.loginAs('ADMIN'),
    ]) {
      await user.agent.post(base).send({ format: 'xlsx' }).expect(403);
      await user.agent.get(base).expect(403);
      await user.agent.get(`${base}/${reportId}/url`).expect(403);
    }
    await t.http().post(base).send({ format: 'xlsx' }).expect(401);

    const missing = await exportReport(999_999_999, 'pdf').expect(404);
    expect(ApiErrorSchema.parse(missing.body).code).toBe('ENTITY_NOT_FOUND');
    expect(CampaignReportListSchema.parse((await center.agent.get(base).expect(200)).body).items).toEqual([]);
    await center.agent.get(`${base}/${reportId}/url`).expect(404);
    await center.agent.get(`${base}/rejection-summary.json/url`).expect(400);
    await center.agent.post(base).send({ format: 'docx' }).expect(400);
    // A campaign without nominations has nothing for the LLM: no job.
    await exported(closed.id, 'xlsx');
    expect(summaryJobs(closed.id)).toEqual([]);
  });
});
