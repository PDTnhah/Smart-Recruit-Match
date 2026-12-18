// US-3.3 AC-1–AC-4, AC-16, AC-17, US-3.7 AC-1–AC-3 (FR-15, FR-16, NFR-4, BR-04, BR-11, GĐ3,
// CONTEXT D47, D73): a student reads every JD of their campaign, the suggested ones first with the
// whole explanation of each S_cv, the others with where they stand and why; any of them can be
// chosen; the published content and original file of a JD of their campaign, never of another.
// Results are written directly; the matching run is US-3.2's test.
import {
  fileId,
  FileUrlSchema,
  type MatchCodeCriteria,
  type Role,
  ShortlistResponseSchema,
  StudentJdDetailSchema,
  type StoredMatchAssessment,
} from '@srm/shared';
import { eq } from 'drizzle-orm';
import { jobDescriptions, matchRuns } from '../../src/db/schema/index.js';
import { RULES_VERSION } from '../../src/modules/matching/domain/rules-version.js';
import { api, type AuthTestApp, createAuthTestApp, type LoggedIn } from '../helpers/auth.js';
import { createPreference } from '../helpers/factories.js';
import { createJdInState } from '../helpers/jd.js';
import {
  createApprovedJds,
  createConfirmedCv,
  createPreferenceCampaign,
  type CvRef,
  rejectPair,
  scorePair,
  waitingPair,
} from '../helpers/shortlist.js';

const CRITERIA: MatchCodeCriteria = {
  must_have: [
    {
      skill: 'TypeScript',
      level_required: 'INTERMEDIATE',
      verdict: 'MET',
      evidence: 'TypeScript',
      match_kind: 'EXACT',
      tier: 3,
      via: null,
      sources: [{ section: 'PROJECT', index: 0, text: 'TypeScript' }],
    },
    {
      skill: 'Docker',
      level_required: 'BASIC',
      verdict: 'NOT_MET',
      evidence: null,
      match_kind: 'NONE',
      tier: 0,
      via: null,
      sources: [],
    },
  ],
  nice_to_have: [
    {
      skill: 'MySQL',
      level_required: 'BASIC',
      verdict: 'PARTIAL',
      evidence: 'PostgreSQL',
      match_kind: 'FAMILY',
      tier: 1,
      via: 'PostgreSQL',
      sources: [{ section: 'SKILLS_LIST', index: 1, text: 'PostgreSQL' }],
    },
  ],
  education: { major_match: 'EXACT', major_unrecognized: false },
  language: { verdict: 'MET', evidence: 'IELTS 6.5', required: 'Tiếng Anh (B1)', held: 'IELTS 6.5 (B2)' },
  zones: [
    { zone: 'BACKEND', demandWeightX100: 400, coverageX100: 7500 },
    { zone: 'DEVOPS_CLOUD', demandWeightX100: 100, coverageX100: 0 },
  ],
  gaps: [
    { skill: 'Docker', group: 'must_have', levelRequired: 'BASIC', verdict: 'NOT_MET' },
    { skill: 'MySQL', group: 'nice_to_have', levelRequired: 'BASIC', verdict: 'PARTIAL' },
  ],
};

const ASSESSMENT: StoredMatchAssessment = {
  project_relevance: {
    score_0_4: 3,
    reason: 'Dự án quản lý thư viện dùng NestJS.',
    evidence: ['Xây dựng API quản lý thư viện bằng NestJS', 'Triển khai Kubernetes cho 1 triệu người dùng'],
  },
  strengths: ['Có dự án backend thực tế'],
  suggestions: ['Học thêm Docker'],
  summary: 'Phù hợp với vị trí backend.',
  // The second quote is not in the CV: shown with a warning (CONTEXT D46).
  evidence_check: [
    { quote: 'Xây dựng API quản lý thư viện bằng NestJS', score: 97, matched: true },
    { quote: 'Triển khai Kubernetes cho 1 triệu người dùng', score: 41, matched: false },
  ],
};

const BREAKDOWN = [
  { criterion: 'must_have', applicable: true, scoreX100: 5000, weightBp: 4000, effectiveWeightBp: 4000, contributionX100: 2000 },
  { criterion: 'nice_to_have', applicable: true, scoreX100: 5000, weightBp: 1500, effectiveWeightBp: 1500, contributionX100: 750 },
  { criterion: 'project', applicable: true, scoreX100: 7500, weightBp: 2000, effectiveWeightBp: 2000, contributionX100: 1500 },
  { criterion: 'education', applicable: true, scoreX100: 10000, weightBp: 1500, effectiveWeightBp: 1500, contributionX100: 1500 },
  { criterion: 'language', applicable: true, scoreX100: 10000, weightBp: 1000, effectiveWeightBp: 1000, contributionX100: 1000 },
] as const;

describe('GĐ3 JDs of a student and their shortlist (US-3.3, US-3.7)', () => {
  let t: AuthTestApp;

  beforeAll(async () => {
    t = await createAuthTestApp();
  });

  afterAll(async () => {
    await t.close();
  });

  const shortlistOf = async (student: LoggedIn) =>
    ShortlistResponseSchema.parse((await student.agent.get(api('me/shortlist')).expect(200)).body);

  async function studentWithCv(campaignId: number, version = 1): Promise<{ student: LoggedIn; cv: CvRef }> {
    const student = await t.loginAs('STUDENT');
    const studentId = student.user.studentId!;
    const cv = await createConfirmedCv(t.db, studentId, campaignId, { version });
    return { student, cv: { id: cv.id, version: cv.version, studentId, campaignId } };
  }

  const fitsOf = (body: Awaited<ReturnType<typeof shortlistOf>>) => new Map(body.jds.map((item) => [item.jd.id, item.fit]));

  it('GĐ3 US-3.7 AC-1: suggested JDs first by S_cv with breakdown and evidence, then every other JD with its standing', async () => {
    const campaign = await createPreferenceCampaign(t.db);
    const [best, second, below, skipped, waiting, versioned] = await createApprovedJds(t.db, campaign.id, 6);
    await createJdInState(t.db, { companyId: best!.companyId, campaignId: campaign.id, status: 'PENDING_APPROVAL' });
    const { student, cv } = await studentWithCv(campaign.id, 2);

    await scorePair(t.db, cv, best!, 81.5, { criteria: CRITERIA, assessment: ASSESSMENT, scvBreakdown: [...BREAKDOWN] });
    await scorePair(t.db, cv, second!, 50); // exactly θ_cv
    await scorePair(t.db, cv, below!, 49.99);
    await waitingPair(t.db, cv, skipped!, { skipped: true });
    await waitingPair(t.db, cv, waiting!);
    // BR-18: the JD moved to version 2 after it was scored; the old score no longer counts.
    await scorePair(t.db, cv, versioned!, 95);
    await t.db.update(jobDescriptions).set({ version: 2 }).where(eq(jobDescriptions.id, versioned!.id));
    // An older CV version scored high stays out too.
    const old = await createConfirmedCv(t.db, cv.studentId, campaign.id, { version: 1, active: false });
    await scorePair(t.db, { ...cv, id: old.id, version: 1 }, below!, 99);
    // NV1 saved earlier.
    await createPreference(t.db, { campaignId: campaign.id, studentId: cv.studentId, jdId: second!.id, rank: 1 });

    const body = await shortlistOf(student);
    expect(body.state).toBe('READY');
    expect(body.campaign).toEqual({
      id: campaign.id,
      name: campaign.name,
      status: 'PREFERENCE_SELECTION',
      preferenceEnd: campaign.phaseDeadlines.preference_end,
      nNv: 3,
      requireFullPreferences: false,
      allocationAlgorithm: 'GLOBAL_OPTIMIZATION',
      editable: true,
    });
    expect(body.jds.slice(0, 2).map((item) => [item.jd.id, item.fit, item.match?.sCv, item.preferenceRank])).toEqual([
      [best!.id, 'SUGGESTED', 81.5, null],
      [second!.id, 'SUGGESTED', 50, 1],
    ]);
    expect(body.jds[0]).toEqual({
      jd: expect.objectContaining({
        id: best!.id,
        title: best!.title,
        positionGroup: null,
        location: 'Hà Nội',
        workMode: 'ONSITE',
        quota: 2,
        hasFile: false,
      }) as unknown,
      fit: 'SUGGESTED',
      ineligibleReasons: [],
      match: {
        sCv: 81.5,
        breakdown: BREAKDOWN,
        skills: { must_have: CRITERIA.must_have, nice_to_have: CRITERIA.nice_to_have },
        zones: CRITERIA.zones,
        language: CRITERIA.language,
        education: CRITERIA.education,
        project: {
          score: 3,
          reason: 'Dự án quản lý thư viện dùng NestJS.',
          quotes: [
            { quote: 'Xây dựng API quản lý thư viện bằng NestJS', matched: true },
            { quote: 'Triển khai Kubernetes cho 1 triệu người dùng', matched: false },
          ],
        },
        gaps: CRITERIA.gaps,
        strengths: ['Có dự án backend thực tế'],
        suggestions: ['Học thêm Docker'],
        summary: 'Phù hợp với vị trí backend.',
      },
      preferenceRank: null,
      // US-3.4 AC-4: nobody chose it, quota 2: LOW, so "Phù hợp – ít cạnh tranh".
      competition: { nvCount: 0, quota: 2, level: 'LOW' },
      lowCompetitionSuggestion: true,
    });
    expect(body.jds[1]).toMatchObject({ competition: { nvCount: 1, quota: 2, level: 'LOW' }, lowCompetitionSuggestion: true });
    // Every other JD still taking students is there, the JD awaiting approval is not.
    expect(body.jds).toHaveLength(6);
    expect(Object.fromEntries([below, skipped, waiting, versioned].map((jd) => [jd!.id, fitsOf(body).get(jd!.id)]))).toEqual({
      [below!.id]: 'BELOW_THRESHOLD',
      [skipped!.id]: 'NOT_SCORED',
      [waiting!.id]: 'PENDING',
      [versioned!.id]: 'PENDING',
    });
    // Below θ_cv keeps its explanation, never the "ít cạnh tranh" label of a suggestion.
    expect(body.jds.find((item) => item.jd.id === below!.id)).toMatchObject({
      match: { sCv: 49.99 },
      lowCompetitionSuggestion: false,
    });
    expect(body.preferences).toEqual([{ jdId: second!.id, rank: 1, status: 'PENDING_TEST' }]);
  });

  it('BR-04 US-3.7 AC-3: an ineligible JD is listed with its reasons and can be chosen; a JD of another campaign cannot', async () => {
    const campaign = await createPreferenceCampaign(t.db);
    const [fits, gpa, language] = await createApprovedJds(t.db, campaign.id, 3);
    const { student, cv } = await studentWithCv(campaign.id);
    await scorePair(t.db, cv, fits!, 70);
    await rejectPair(t.db, cv, gpa!, [{ code: 'GPA_BELOW_MIN', required: 3, actual: 2.5 }]);
    await rejectPair(t.db, cv, language!, [
      { code: 'LANGUAGE_NOT_MET', required: 'Tiếng Anh (B2)', actual: ['TOEIC 450 (A2)'] },
      { code: 'YEAR_MISSING', required: 3, actual: null },
    ]);

    const body = await shortlistOf(student);
    expect(body.jds[0]).toMatchObject({ jd: { id: fits!.id }, fit: 'SUGGESTED' });
    const ineligible = body.jds.filter((item) => item.fit === 'INELIGIBLE');
    expect(ineligible.map((item) => [item.jd.id, item.ineligibleReasons, item.match])).toEqual(
      expect.arrayContaining([
        [gpa!.id, [{ code: 'GPA_BELOW_MIN', required: 3, actual: 2.5 }], null],
        [
          language!.id,
          [
            { code: 'LANGUAGE_NOT_MET', required: 'Tiếng Anh (B2)', actual: ['TOEIC 450 (A2)'] },
            { code: 'YEAR_MISSING', required: 3, actual: null },
          ],
          null,
        ],
      ]),
    );

    // Selectable, the system only warns (BR-04, CONTEXT D73).
    const saved = await student.agent
      .put(api('me/preferences'))
      .send({ campaignId: campaign.id, preferences: [{ jdId: gpa!.id, rank: 1 }, { jdId: fits!.id, rank: 2 }] })
      .expect(200);
    expect(saved.body).toMatchObject({ preferences: [{ jdId: gpa!.id, rank: 1 }, { jdId: fits!.id, rank: 2 }] });

    // A JD of another campaign is not open in this one.
    const other = await createPreferenceCampaign(t.db);
    const [foreign] = await createApprovedJds(t.db, other.id, 1);
    const res = await student.agent
      .put(api('me/preferences'))
      .send({ campaignId: campaign.id, preferences: [{ jdId: foreign!.id, rank: 1 }] })
      .expect(422);
    expect(res.body).toMatchObject({ code: 'PREFERENCE_JD_NOT_OPEN', details: { jdIds: [foreign!.id] } });
  });

  it('BR-11 shortlist: no other student data, non-STUDENT 403', async () => {
    const campaign = await createPreferenceCampaign(t.db);
    const [shared, onlyB] = await createApprovedJds(t.db, campaign.id, 2);
    const a = await studentWithCv(campaign.id);
    const b = await studentWithCv(campaign.id);
    await scorePair(t.db, a.cv, shared!, 61.25);
    await scorePair(t.db, b.cv, shared!, 93.75);
    await scorePair(t.db, b.cv, onlyB!, 88.5);
    await createPreference(t.db, { campaignId: campaign.id, studentId: b.cv.studentId, jdId: onlyB!.id, rank: 1 });

    const body = await shortlistOf(a.student);
    expect(body.jds.map((item) => [item.jd.id, item.fit, item.match?.sCv ?? null])).toEqual([
      [shared!.id, 'SUGGESTED', 61.25],
      // Every JD of the campaign is listed (US-3.7), without B's score: A has no result for it.
      [onlyB!.id, 'PENDING', null],
    ]);
    expect(body.preferences).toEqual([]);
    const raw = JSON.stringify(body);
    for (const foreignScore of ['93.75', '88.5']) expect(raw).not.toContain(foreignScore);

    for (const role of ['HR', 'CENTER', 'ADMIN'] satisfies Role[]) {
      const { agent } = await t.loginAs(role);
      await agent.get(api('me/shortlist')).expect(403);
      await agent
        .put(api('me/preferences'))
        .send({ campaignId: campaign.id, preferences: [] })
        .expect(403);
    }
    await t.http().get(api('me/shortlist')).expect(401);
  });

  it('GĐ3 shortlist: scoring in progress vs empty shortlist vs no confirmed CV', async () => {
    const campaign = await createPreferenceCampaign(t.db);
    const [jd] = await createApprovedJds(t.db, campaign.id, 1);

    // No CV at all: no campaign either.
    const nobody = await t.loginAs('STUDENT');
    expect(await shortlistOf(nobody)).toMatchObject({ state: 'NO_CONFIRMED_CV', campaign: null, jds: [] });

    // A CV still to confirm: the campaign is known, the shortlist is not.
    const unconfirmed = await t.loginAs('STUDENT');
    await createConfirmedCv(t.db, unconfirmed.user.studentId!, campaign.id, { status: 'PENDING_CONFIRMATION' });
    expect(await shortlistOf(unconfirmed)).toMatchObject({ state: 'NO_CONFIRMED_CV', campaign: { id: campaign.id } });

    // Confirmed, no result yet: still scoring.
    const fresh = await studentWithCv(campaign.id);
    expect(await shortlistOf(fresh.student)).toMatchObject({ state: 'SCORING', jds: [{ fit: 'PENDING' }] });

    // Scored, nothing reaches θ_cv: an empty shortlist, not "scoring".
    const weak = await studentWithCv(campaign.id);
    await scorePair(t.db, weak.cv, jd!, 30);
    expect(await shortlistOf(weak.student)).toMatchObject({ state: 'READY', jds: [{ fit: 'BELOW_THRESHOLD' }] });

    // A pair of this CV waiting while a run of the campaign is in progress: scoring.
    const [second] = await createApprovedJds(t.db, campaign.id, 1);
    await waitingPair(t.db, weak.cv, second!);
    await t.db.insert(matchRuns).values({
      campaignId: campaign.id,
      status: 'RUNNING',
      actorKind: 'SYSTEM',
      rulesVersion: RULES_VERSION,
      pairsTotal: 1,
      pairsIneligible: 0,
      pairsSkipped: 0,
      pairsCached: 1,
      pairsSent: 0,
    });
    expect(await shortlistOf(weak.student)).toMatchObject({ state: 'SCORING' });
    // A run that scores none of this CV's pairs (US-3.7: another student's chosen pairs) is not "scoring" for it.
    const done = await studentWithCv(campaign.id);
    await scorePair(t.db, done.cv, jd!, 70);
    await scorePair(t.db, done.cv, second!, 70);
    expect(await shortlistOf(done.student)).toMatchObject({ state: 'READY' });
  });

  it('GĐ3 shortlist: the campaign of the newest active CV, outside DRAFT and CLOSED; read-only after the deadline', async () => {
    const current = await createPreferenceCampaign(t.db);
    const [jd] = await createApprovedJds(t.db, current.id, 1);
    const { student, cv } = await studentWithCv(current.id);
    await scorePair(t.db, cv, jd!, 75);
    // A newer active CV in a closed campaign is not the one shown.
    const closed = await createPreferenceCampaign(t.db, { status: 'CLOSED' });
    await createConfirmedCv(t.db, cv.studentId, closed.id);

    const body = await shortlistOf(student);
    expect(body).toMatchObject({ state: 'READY', campaign: { id: current.id, editable: true } });

    // Testing has started: the list is shown, read-only (AC-9).
    const testing = await createPreferenceCampaign(t.db, { status: 'TESTING' });
    const late = await studentWithCv(testing.id);
    expect(await shortlistOf(late.student)).toMatchObject({ campaign: { id: testing.id, editable: false } });
  });
  it('US-3.7 AC-2 BR-11: a student reads a JD of their campaign and its original file; another campaign or role gets nothing', async () => {
    const campaign = await createPreferenceCampaign(t.db);
    const [jd, bare] = await createApprovedJds(t.db, campaign.id, 2);
    await t.db
      .update(jobDescriptions)
      .set({ rawText: 'Phát triển API.\nLàm việc với nhóm.', fileKey: `jd/${jd!.id}/original.pdf`, fileName: 'JD gốc.pdf' })
      .where(eq(jobDescriptions.id, jd!.id));
    const pending = await createJdInState(t.db, { companyId: jd!.companyId, campaignId: campaign.id, status: 'PENDING_APPROVAL' });
    const { student } = await studentWithCv(campaign.id);

    const detail = StudentJdDetailSchema.parse((await student.agent.get(api(`me/jds/${jd!.id}`)).expect(200)).body);
    expect(detail).toMatchObject({
      id: jd!.id,
      campaignId: campaign.id,
      title: jd!.title,
      description: 'Phát triển API.\nLàm việc với nhóm.',
      file: { name: 'JD gốc.pdf' },
    });
    expect(JSON.stringify(detail)).not.toContain('requirements');
    expect((await shortlistOf(student)).jds.find((item) => item.jd.id === jd!.id)?.jd.hasFile).toBe(true);
    FileUrlSchema.parse((await student.agent.get(api(`files/${fileId('student-jd', jd!.id)}/url`)).expect(200)).body);

    // No file, not approved yet: nothing to read.
    await student.agent.get(api(`files/${fileId('student-jd', bare!.id)}/url`)).expect(404);
    await student.agent.get(api(`me/jds/${pending.id}`)).expect(404);

    // A student of another campaign: 404 as for a missing JD (Invariant 7).
    const other = await createPreferenceCampaign(t.db);
    const outsider = await studentWithCv(other.id);
    await outsider.student.agent.get(api(`me/jds/${jd!.id}`)).expect(404);
    await outsider.student.agent.get(api(`files/${fileId('student-jd', jd!.id)}/url`)).expect(404);

    // Staff use their own routes.
    const center = await t.loginAs('CENTER');
    await center.agent.get(api(`me/jds/${jd!.id}`)).expect(403);
    await center.agent.get(api(`files/${fileId('student-jd', jd!.id)}/url`)).expect(404);
  });
});
