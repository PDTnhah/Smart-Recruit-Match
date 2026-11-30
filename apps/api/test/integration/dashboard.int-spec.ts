// US-6.1 (FR-33, GĐ4, GĐ8, GĐ9, NFR-1): the campaign dashboard of the center. A campaign of the
// PRD example (test/helpers/allocation.ts) is run and published through the API, then HR invites,
// rejects, interviews and a student accepts an offer, all through the API; a few students who
// stopped earlier are written straight to the tables. Each test reads only its own campaign
// (LESSONS §22).
import { ApiErrorSchema, type CampaignDashboard, CampaignDashboardSchema, FUNNEL_STAGES, StaffInterviewViewSchema } from '@srm/shared';
import { eq } from 'drizzle-orm';
import { jobDescriptions, nominations, offers } from '../../src/db/schema/index.js';
import { AN, BINH, CHI, DUNG, PRD_QUOTAS, PRD_STUDENTS, seedAllocationCampaign } from '../helpers/allocation.js';
import { api, type AuthTestApp, createAuthTestApp, type LoggedIn } from '../helpers/auth.js';
import {
  createCampaign,
  createCompany,
  createCv,
  createJobDescription,
  createPreference,
  createStudent,
  TEST_CAMPAIGN_TARGET,
  uniqueValue,
} from '../helpers/factories.js';

const DAY = 86_400_000;

describe('Campaign dashboard (US-6.1)', () => {
  let t: AuthTestApp;
  let center: LoggedIn;

  beforeAll(async () => {
    t = await createAuthTestApp();
    center = await t.loginAs('CENTER');
  });

  afterAll(() => t.close());

  async function dashboard(campaignId: number): Promise<CampaignDashboard> {
    const response = await center.agent.get(api(`campaigns/${campaignId}/dashboard`)).expect(200);
    return CampaignDashboardSchema.parse(response.body);
  }

  const studentsAt = (board: CampaignDashboard) => Object.fromEntries(board.funnel.map((step) => [step.stage, step.students]));

  /** Students who stopped before preferences, and a JD of another company only one of them chose. */
  async function addEarlyStudents(campaignId: number) {
    const pending = await createStudent(t.db);
    await createCv(t.db, { studentId: pending.id, campaignId, status: 'PENDING_CONFIRMATION' });
    const confirmed = await createStudent(t.db);
    await createCv(t.db, { studentId: confirmed.id, campaignId, status: 'CONFIRMED' });
    // Confirmed once, then uploaded a new version still being analysed: still "đã xác nhận".
    const reuploaded = await createStudent(t.db);
    await createCv(t.db, { studentId: reuploaded.id, campaignId, status: 'CONFIRMED', version: 1, active: false });
    await createCv(t.db, { studentId: reuploaded.id, campaignId, status: 'PENDING_ANALYSIS', version: 2 });
    // A JD of a company whose name sorts first, chosen by one student who never took its test.
    const acme = await createCompany(t.db, { name: uniqueValue('acme') });
    const fewPreferences = await createJobDescription(t.db, { campaignId, companyId: acme.id, quota: 3, status: 'RECRUITING', title: 'Data Intern' });
    const chooser = await createStudent(t.db);
    await createCv(t.db, { studentId: chooser.id, campaignId, status: 'CONFIRMED' });
    await createPreference(t.db, { campaignId, studentId: chooser.id, jdId: fewPreferences.id, rank: 1, status: 'CLOSED' });
    // Not approved yet: no row on the dashboard.
    await createJobDescription(t.db, { campaignId, companyId: acme.id, status: 'DRAFT' });
    return { jdId: fewPreferences.id, companyName: acme.name };
  }

  it('GĐ10 funnel counts distinct students cumulatively across 8 stages; fill rates and heatmap per approved JD (AC-1, AC-3, AC-4, AC-5)', async () => {
    const seed = await seedAllocationCampaign(t.db, { quotas: PRD_QUOTAS, students: PRD_STUDENTS });
    const [jdA, jdB, jdC] = seed.jdIds as [number, number, number];
    const ran = await center.agent.post(api(`campaigns/${seed.campaignId}/allocation-rounds`)).send({ rowVersion: null }).expect(201);
    const { id: roundId, rowVersion } = ran.body as { id: number; rowVersion: number };

    // A draft's nominations are not counted: running the draft again replaces them.
    expect(studentsAt(await dashboard(seed.campaignId)).NOMINATED).toBe(0);
    await center.agent.post(api(`allocation-rounds/${roundId}/publish`)).send({ rowVersion }).expect(200);
    const { jdId: jdD, companyName: acmeName } = await addEarlyStudents(seed.campaignId);

    // PRD example: Bình → A, An → B, Chi → B, Dũng → C.
    const rows = await t.db.select().from(nominations).where(eq(nominations.roundId, roundId));
    const nominationOf = (student: number) => rows.find((row) => row.studentId === seed.studentIds[student])!;
    expect([BINH, AN, CHI, DUNG].map((student) => nominationOf(student).jdId)).toEqual([jdA, jdB, jdB, jdC]);

    const hr = await t.loginAs('HR', { companyId: seed.companyId });
    for (const student of [BINH, AN, CHI]) {
      const nomination = nominationOf(student);
      await hr.agent.post(api(`nominations/${nomination.id}/decision`)).send({ decision: 'INVITE', rowVersion: nomination.rowVersion }).expect(200);
    }
    const dung = nominationOf(DUNG);
    await hr.agent
      .post(api(`nominations/${dung.id}/decision`))
      .send({ decision: 'REJECT', reasonCode: 'MISSING_SKILLS', note: 'Thiếu kỹ năng chính', rowVersion: dung.rowVersion })
      .expect(200);
    const results = { [BINH]: 'PASSED', [AN]: 'PASSED', [CHI]: 'PASSED' } as const;
    for (const student of [BINH, AN, CHI] as const) {
      // No place left on JD B when Chi passes (quota lowered for this step only): HR's PASSED is
      // stored as RESERVE (BR-14), and Chi still counts as passed the interview.
      if (student === CHI) await t.db.update(jobDescriptions).set({ quota: 1 }).where(eq(jobDescriptions.id, jdB));
      const scheduled = await hr.agent
        .post(api('interviews'))
        .send({
          nominationId: nominationOf(student).id,
          scheduledAt: new Date(Date.now() + DAY).toISOString(),
          mode: 'ONLINE',
          location: 'https://meet.example.com/abc',
        })
        .expect(201);
      const interview = StaffInterviewViewSchema.parse(scheduled.body);
      await hr.agent
        .put(api(`interviews/${interview.interviewId}/result`))
        .send({ result: results[student], note: 'Nhận xét', rowVersion: interview.rowVersion })
        .expect(200);
    }
    const [chi] = await t.db.select({ status: nominations.status }).from(nominations).where(eq(nominations.id, nominationOf(CHI).id));
    expect(chi?.status).toBe('RESERVE');
    await t.db.update(jobDescriptions).set({ quota: 2 }).where(eq(jobDescriptions.id, jdB));
    const [offer] = await t.db.select().from(offers).where(eq(offers.nominationId, nominationOf(BINH).id));
    const binh = await t.loginAs('STUDENT', { studentId: seed.studentIds[BINH] });
    await binh.agent.post(api(`offers/${offer!.id}/accept`)).send({ rowVersion: offer!.rowVersion }).expect(200);

    const board = await dashboard(seed.campaignId);
    expect(board.campaign).toMatchObject({ id: seed.campaignId, status: 'ALLOCATION_REVIEW' });
    expect(board.funnel.map((step) => step.stage)).toEqual([...FUNNEL_STAGES]);
    // 4 students of the PRD example, 1 who chose a preference without a test, 3 who stopped earlier.
    expect(board.funnel.map((step) => step.students)).toEqual([8, 7, 5, 4, 4, 3, 3, 1]);
    expect(board.funnel[1]?.conversion).toEqual({ numerator: 7, denominator: 8 });
    expect(board.funnel[0]?.conversion).toBeNull();

    // AC-9: by company name (acme-… before company-…), then JD id; the draft JD is left out.
    expect(board.fillRates.rows.map((row) => row.jdId)).toEqual([jdD, jdA, jdB, jdC]);
    expect(board.fillRates.rows.map(({ jdId, quota, accepted, inProgress, rate, jdStatus }) => ({ jdId, quota, accepted, inProgress, rate, jdStatus }))).toEqual([
      { jdId: jdD, quota: 3, accepted: 0, inProgress: 0, rate: { numerator: 0, denominator: 3 }, jdStatus: 'RECRUITING' },
      // Bình accepted: JD A is full.
      { jdId: jdA, quota: 1, accepted: 1, inProgress: 0, rate: { numerator: 1, denominator: 1 }, jdStatus: 'FILLED' },
      // An passed and has an offer to answer; Chi is on the reserve list.
      { jdId: jdB, quota: 2, accepted: 0, inProgress: 2, rate: { numerator: 0, denominator: 2 }, jdStatus: 'APPROVED' },
      { jdId: jdC, quota: 1, accepted: 0, inProgress: 0, rate: { numerator: 0, denominator: 1 }, jdStatus: 'APPROVED' },
    ]);
    expect(board.fillRates.total).toEqual({ quota: 7, accepted: 1, inProgress: 2, rate: { numerator: 1, denominator: 7 } });

    // N_NV = 3 (PRD default). Thresholds 1 and 3: LOW below 1×quota, HIGH from 3×quota (US-3.4).
    expect(board.preferenceHeatmap.ranks).toEqual([1, 2, 3]);
    const heat = board.preferenceHeatmap.rows.map((row) => ({
      jdId: row.jdId,
      counts: row.cells.map((cell) => cell.count),
      total: row.total.count,
      level: row.total.level,
      underSubscribed: row.underSubscribed,
    }));
    expect(heat).toEqual([
      { jdId: jdD, counts: [1, 0, 0], total: 1, level: 'LOW', underSubscribed: true },
      { jdId: jdA, counts: [3, 0, 0], total: 3, level: 'HIGH', underSubscribed: false },
      { jdId: jdB, counts: [1, 2, 0], total: 3, level: 'MEDIUM', underSubscribed: false },
      { jdId: jdC, counts: [0, 2, 1], total: 3, level: 'HIGH', underSubscribed: false },
    ]);
    expect(board.preferenceHeatmap.rows[2]?.cells[1]?.ratio).toEqual({ numerator: 2, denominator: 2 });
    expect(board.underSubscribedJds).toEqual([{ jdId: jdD, title: 'Data Intern', companyName: acmeName, nvCount: 1, quota: 3 }]);

    // AC-9: the same data gives the same response but for generatedAt.
    const again = await dashboard(seed.campaignId);
    expect(JSON.stringify({ ...again, generatedAt: null })).toBe(JSON.stringify({ ...board, generatedAt: null }));
  });

  it('empty campaign returns zero funnel and empty tables (AC-6)', async () => {
    const campaign = await createCampaign(t.db, { status: 'INTAKE', config: { target: TEST_CAMPAIGN_TARGET, n_nv: 2 } });
    const board = await dashboard(campaign.id);
    expect(board.funnel.map((step) => [step.students, step.conversion])).toEqual(FUNNEL_STAGES.map(() => [0, null]));
    expect(board.fillRates).toEqual({ rows: [], total: { quota: 0, accepted: 0, inProgress: 0, rate: null } });
    expect(board.preferenceHeatmap).toEqual({ ranks: [1, 2], rows: [] });
    expect(board.underSubscribedJds).toEqual([]);
  });

  it('NFR-1 dashboard returns 403 for HR, STUDENT, ADMIN; 401 without token; 404 for unknown campaign (AC-7)', async () => {
    const campaign = await createCampaign(t.db, { status: 'INTAKE' });
    const path = api(`campaigns/${campaign.id}/dashboard`);
    const company = await createCompany(t.db);
    const student = await createStudent(t.db);
    for (const user of [
      await t.loginAs('HR', { companyId: company.id }),
      await t.loginAs('STUDENT', { studentId: student.id }),
      await t.loginAs('ADMIN'),
    ]) {
      await user.agent.get(path).expect(403);
    }
    await t.http().get(path).expect(401);
    const missing = await center.agent.get(api('campaigns/999999999/dashboard')).expect(404);
    expect(ApiErrorSchema.parse(missing.body).code).toBe('ENTITY_NOT_FOUND');
  });
});
