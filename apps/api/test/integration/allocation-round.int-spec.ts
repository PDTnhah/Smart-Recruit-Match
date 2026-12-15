// US-5.2 (GĐ7, FR-26, FR-27, NFR-4, NFR-8, BR-07…BR-10, BR-17, AGENTS › Invariants 7, 9–11): an
// allocation round is run on the campaign's data, kept as a draft hidden from HR and students,
// adjusted with a reason and published. US-5.5 (GĐ10, FR-32, BR-08, BR-09, BR-12, BR-16): the
// center opens supplementary rounds, runs them on the waiting queue and closes the campaign; HR
// decisions, interviews and offers are written straight to the nominations between rounds. Rounds are seeded straight in the tables
// (test/helpers/allocation.ts); the clock is real.
import {
  ApiErrorSchema,
  AllocationExplanationSchema,
  type AllocationRoundView,
  AllocationRoundViewSchema,
  CloseCampaignResultSchema,
  MyAllocationResultsSchema,
  type NominationStatus,
  SupplementaryOverviewSchema,
} from '@srm/shared';
import { and, eq, inArray, sql } from 'drizzle-orm';
import type { Redis } from 'ioredis';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { allocationRounds, campaigns, matchResults, nominations, notifications, preferences } from '../../src/db/schema/index.js';
import type { AllocationInputSnapshot } from '../../src/modules/allocation/domain/index.js';
import { AllocationResultsService } from '../../src/modules/assessment/index.js';
import { ALLOCATION_ENGINES, type AllocationEngines, AllocationRoundService } from '../../src/modules/allocation/index.js';
import { PreferenceAllocationService } from '../../src/modules/matching/index.js';
import { REDIS } from '../../src/redis/redis.module.js';
import {
  AN,
  BINH,
  CHI,
  DUNG,
  PRD_QUOTAS,
  PRD_STUDENTS,
  type SeedOptions,
  type SeedStudent,
  seedAllocationCampaign,
} from '../helpers/allocation.js';
import { api, type AuthTestApp, createAuthTestApp, type LoggedIn } from '../helpers/auth.js';
import { GRADER_MODEL, GRADER_PROMPT } from '../helpers/grading.js';
import { notificationsOfType } from '../helpers/notifications.js';
import { auditEntries } from '../helpers/state.js';

const HOUR = 60 * 60_000;

/** The package version every round's config_snapshot names (BR-17). */
const SYSTEM_VERSION = (JSON.parse(readFileSync(path.resolve(__dirname, '../../package.json'), 'utf8')) as { version: string })
  .version;

/**
 * A fifth student: NV1 = A below θ_test (39.99 < 40), NV2 = C with the hard filter failed and
 * below θ_test: only θ_test keeps it out (BR-07, CONTEXT D73).
 */
const EM: SeedStudent = {
  prefs: [
    { jd: 0, sFinal: 60, sTest: 39.99 },
    { jd: 2, sFinal: 30, sTest: 30, eligible: false },
  ],
};
const EM_INDEX = 4;

type Response = { body: unknown };
const roundOf = (response: Response): AllocationRoundView => AllocationRoundViewSchema.parse(response.body);
const errorOf = (response: Response) => ApiErrorSchema.parse(response.body);
const detailsOf = <T>(response: Response) => errorOf(response).details as T;

describe('GĐ7 allocation rounds (US-5.2)', () => {
  let t: AuthTestApp;
  let center: LoggedIn;
  let redis: Redis;

  beforeAll(async () => {
    t = await createAuthTestApp();
    center = await t.loginAs('CENTER');
    redis = t.app.get<Redis>(REDIS);
  });

  afterEach(() => jest.restoreAllMocks());

  afterAll(() => t.close());

  const run = (campaignId: number, rowVersion: number | null = null) =>
    center.agent.post(api(`campaigns/${campaignId}/allocation-rounds`)).send({ rowVersion });
  const patch = (roundId: number, rowVersion: number, operations: unknown[]) =>
    center.agent.patch(api(`allocation-rounds/${roundId}/nominations`)).send({ rowVersion, operations });
  const publish = (roundId: number, rowVersion: number) =>
    center.agent.post(api(`allocation-rounds/${roundId}/publish`)).send({ rowVersion });
  const nominationsOf = (campaignId: number) => t.db.select().from(nominations).where(eq(nominations.campaignId, campaignId));
  const roundsOf = (campaignId: number) => t.db.select().from(allocationRounds).where(eq(allocationRounds.campaignId, campaignId));
  const statusOf = async (preferenceId: number) =>
    (await t.db.select({ status: preferences.status }).from(preferences).where(eq(preferences.id, preferenceId)))[0]!.status;
  const holdersOf = (view: AllocationRoundView, jdId: number) =>
    view.jds.find((jd) => jd.jdId === jdId)!.nominations.map((nomination) => nomination.studentId);

  it('GĐ7 run creates DRAFT round hidden from HR and students; BR-17 replayRound reproduces engine output', async () => {
    const seed = await seedAllocationCampaign(t.db, { quotas: PRD_QUOTAS, students: [...PRD_STUDENTS, EM], graderRun: true });
    const view = roundOf(await run(seed.campaignId).expect(201));
    expect(view).toMatchObject({ roundNo: 1, status: 'DRAFT', publishedAt: null });
    const [a, b, c] = seed.jdIds as [number, number, number];
    // PRD › Ví dụ minh họa: A = Bình; B = Chi, An; C = Dũng.
    expect(holdersOf(view, a)).toEqual([seed.studentIds[BINH]]);
    expect(holdersOf(view, b)).toEqual([seed.studentIds[CHI], seed.studentIds[AN]]);
    expect(holdersOf(view, c)).toEqual([seed.studentIds[DUNG]]);
    expect(view.counts).toEqual({ students: 5, nominated: 4, unassigned: 1, excludedPairs: 2 });
    expect(view.warnings).toEqual([]);
    // AC-7: Em, whose every NV BR-07 kept out, is listed with the reasons.
    expect(view.unassigned).toEqual([
      expect.objectContaining({
        studentId: seed.studentIds[EM_INDEX],
        preferences: [
          expect.objectContaining({ jdId: a, reason: 'NOT_ELIGIBLE', exclusionReasons: ['BELOW_THETA_TEST'] }),
          expect.objectContaining({ jdId: c, reason: 'NOT_ELIGIBLE', exclusionReasons: ['BELOW_THETA_TEST'] }),
        ],
      }),
    ]);

    const [round] = await roundsOf(seed.campaignId);
    const snapshot = round!.inputSnapshot as { pairs: Record<string, unknown>[]; excluded: Record<string, unknown>[] };
    // AC-2: Em's pairs are kept out with their reasons. AC-3: provenance, no personal data.
    expect(snapshot.excluded.map((pair) => pair.reasons)).toEqual([['BELOW_THETA_TEST'], ['BELOW_THETA_TEST']]);
    expect(snapshot.pairs).toContainEqual(
      expect.objectContaining({
        matching: { model: 'fixture', promptVersion: 'matching/v1' },
        grading: [{ model: GRADER_MODEL, promptVersion: GRADER_PROMPT }],
      }),
    );
    expect(JSON.stringify(round!.inputSnapshot)).not.toContain('Nguyễn Văn A');
    expect(round!.configSnapshot).toMatchObject({ systemVersion: SYSTEM_VERSION, config: { k: 1, theta_test: 40 } });
    expect(await t.app.get(AllocationRoundService).replayRound(round!.id)).toMatchObject({ matches: true });

    // Not published: HR and students see nothing.
    const hr = await t.loginAs('HR', { companyId: seed.companyId });
    await hr.agent.get(api(`allocation-rounds/${round!.id}`)).expect(403);
    const student = await t.loginAs('STUDENT', { studentId: seed.studentIds[AN] });
    expect(MyAllocationResultsSchema.parse((await student.agent.get(api('me/allocation-results')).expect(200)).body)).toEqual({
      items: [],
    });
  });

  it('GĐ7 preconditions: wrong phase, pending grading, appeal window → 409', async () => {
    const testing = await seedAllocationCampaign(t.db, { quotas: [1], students: [], status: 'TESTING' });
    expect(errorOf(await run(testing.campaignId).expect(409)).code).toBe('CAMPAIGN_PHASE_MISMATCH');

    const pending = await seedAllocationCampaign(t.db, {
      quotas: [1, 1, 1],
      students: [
        { prefs: [{ jd: 0, sFinal: 70, sTest: 60, publishedAt: new Date(Date.now() - HOUR) }] },
        { prefs: [{ jd: 1, sFinal: 0, sTest: null, status: 'PENDING_TEST' }] },
        { prefs: [{ jd: 2, sFinal: 70, sTest: 60 }] },
      ],
    });
    // Rules raised since grading: the third pair has no result under the current ones.
    await t.db
      .delete(matchResults)
      .where(and(eq(matchResults.campaignId, pending.campaignId), eq(matchResults.jdId, pending.jdIds[2]!)));
    const refused = await run(pending.campaignId).expect(409);
    expect(errorOf(refused).code).toBe('ALLOCATION_NOT_READY');
    expect(detailsOf<{ pending: unknown[] }>(refused).pending).toEqual([
      expect.objectContaining({ kind: 'APPEAL_WINDOW_OPEN', preferenceId: pending.preferenceIds[0]![0] }),
      expect.objectContaining({ kind: 'TEST_NOT_FINAL', preferenceId: pending.preferenceIds[1]![0] }),
      expect.objectContaining({ kind: 'MATCH_NOT_CURRENT', preferenceId: pending.preferenceIds[2]![0] }),
    ]);
    expect(await roundsOf(pending.campaignId)).toEqual([]);
    // The lock was released with the failure.
    expect(await redis.get(`lock:allocation:${pending.campaignId}`)).toBeNull();
  });

  it('GĐ7 rerun replaces draft and is audited', async () => {
    const seed = await seedAllocationCampaign(t.db, { quotas: PRD_QUOTAS, students: PRD_STUDENTS });
    const first = roundOf(await run(seed.campaignId).expect(201));
    const removed = (await nominationsOf(seed.campaignId)).find((n) => n.studentId === seed.studentIds[DUNG])!;
    await patch(first.id, first.rowVersion, [{ op: 'remove', nominationId: removed.id, reason: 'Thử điều chỉnh' }]).expect(200);
    // AC-11: a page still showing the first version, or none, cannot wipe the adjustment.
    expect(errorOf(await run(seed.campaignId, first.rowVersion).expect(409)).code).toBe('ROW_VERSION_CONFLICT');
    expect(errorOf(await run(seed.campaignId).expect(409)).code).toBe('ROW_VERSION_CONFLICT');

    const again = roundOf(await run(seed.campaignId, first.rowVersion + 1).expect(201));
    expect(again.id).toBe(first.id);
    expect(again.rowVersion).toBe(first.rowVersion + 2);
    expect(again.adjustments).toEqual([]);
    expect((await nominationsOf(seed.campaignId)).map((n) => n.studentId).sort()).toEqual([...seed.studentIds].sort());
    const actions = (await auditEntries(t.db, 'allocation_round', first.id)).map((entry) => entry.action);
    expect(actions).toEqual(['ALLOCATION_ROUND_RERUN', 'ALLOCATION_ROUND_RUN']);
  });

  it('GĐ7 unstable result is rolled back', async () => {
    const seed = await seedAllocationCampaign(t.db, { quotas: PRD_QUOTAS, students: PRD_STUDENTS });
    // AC-4: a faulty engine through DI: nobody is nominated, so every NV1 is a blocking pair.
    const engine = t.app.get<AllocationEngines>(ALLOCATION_ENGINES).DEFERRED_ACCEPTANCE;
    jest.spyOn(engine, 'allocate').mockImplementationOnce((input) => ({
      held: new Map([...input.capacity.keys()].map((jd) => [jd, []])),
      unassigned: [...input.preferences.keys()],
    }));
    const response = await run(seed.campaignId).expect(500);
    expect(errorOf(response).code).toBe('ALLOCATION_UNSTABLE');
    expect(detailsOf<{ violations: unknown[] }>(response).violations).toContainEqual(
      expect.objectContaining({ type: 'BLOCKING_PAIR' }),
    );
    expect(await roundsOf(seed.campaignId)).toEqual([]);
    expect(await nominationsOf(seed.campaignId)).toEqual([]);
    expect(await redis.get(`lock:allocation:${seed.campaignId}`)).toBeNull();
  });

  it('GĐ7 global assignment (US-5.9): max Σ S_final, replayed by the algorithm of its snapshot; prices only for the center', async () => {
    // Global_Assignment_Optimization_CV_JD.md › 8: Backend = 2, Data = 1; Backend is everyone's NV1.
    const lan = { prefs: [{ jd: 0, sFinal: 90, sTest: 90 }, { jd: 1, sFinal: 85, sTest: 85 }] };
    const minh = { prefs: [{ jd: 0, sFinal: 88, sTest: 88 }, { jd: 1, sFinal: 40, sTest: 40 }] };
    const hoa = { prefs: [{ jd: 0, sFinal: 75, sTest: 75 }, { jd: 1, sFinal: 45, sTest: 45 }] };
    const tuan = { prefs: [{ jd: 0, sFinal: 70, sTest: 70 }, { jd: 1, sFinal: 50, sTest: 50 }] };
    const seed = await seedAllocationCampaign(t.db, {
      quotas: [2, 1],
      students: [lan, minh, hoa, tuan],
      algorithm: 'GLOBAL_OPTIMIZATION',
    });
    const [LAN, MINH, HOA, TUAN] = seed.studentIds as [number, number, number, number];
    const [backend, data] = seed.jdIds as [number, number];

    const view = roundOf(await run(seed.campaignId).expect(201));
    expect(view.algorithm).toBe('GLOBAL_OPTIMIZATION');
    expect(holdersOf(view, backend)).toEqual([MINH, HOA]);
    expect(holdersOf(view, data)).toEqual([LAN]);
    // 248 where Deferred Acceptance gives 228 (Lan, Minh at Backend; Tuấn at Data).
    expect(view.totals).toEqual({ optimal: 248, current: 248 });
    expect(view.warnings).toEqual([]);
    expect(view.unassigned).toEqual([
      expect.objectContaining({
        studentId: TUAN,
        preferences: [
          expect.objectContaining({ jdId: backend, reason: 'GLOBAL_OPTIMUM' }),
          expect.objectContaining({ jdId: data, reason: 'GLOBAL_OPTIMUM' }),
        ],
      }),
    ]);

    const service = t.app.get(AllocationRoundService);
    const [round] = await roundsOf(seed.campaignId);
    expect(round!.configSnapshot).toMatchObject({ config: { allocation_algorithm: 'GLOBAL_OPTIMIZATION' } });
    expect(await service.replayRound(round!.id)).toMatchObject({ matches: true });

    // NFR-4: the center sees what Lan at Backend would cost the campaign.
    const explanation = AllocationExplanationSchema.parse(
      (await center.agent.get(api(`allocation-rounds/${round!.id}/students/${LAN}/explanation`)).expect(200)).body,
    );
    // Lan at Backend is the Deferred Acceptance result: 228 against 248.
    expect(explanation.items).toEqual([expect.objectContaining({ jdId: backend, reason: 'GLOBAL_OPTIMUM', sFinal: 90, loss: 20 })]);
    // AC-7: a manual adjustment shows the total below the optimum, never a blocking pair.
    const hoaNomination = (await nominationsOf(seed.campaignId)).find((n) => n.studentId === HOA)!;
    const adjusted = roundOf(await patch(view.id, view.rowVersion, [{ op: 'remove', nominationId: hoaNomination.id, reason: 'Thử điều chỉnh' }]).expect(200));
    expect(adjusted.totals).toEqual({ optimal: 248, current: 173 });
    expect(adjusted.warnings).toEqual([]);
    await publish(adjusted.id, adjusted.rowVersion).expect(200);
    const student = await t.loginAs('STUDENT', { studentId: LAN });
    const mine = await student.agent.get(api('me/allocation-results')).expect(200);
    expect(MyAllocationResultsSchema.parse(mine.body).items).toEqual([
      expect.objectContaining({
        nomination: expect.objectContaining({ jdId: data }) as unknown,
        // Backend has the seat the adjustment freed: only the adjustment keeps Lan out.
        preferences: [expect.objectContaining({ jdId: backend, reason: 'MANUAL_ADJUSTMENT', sFinal: 90 })],
      }),
    ]);
    expect(JSON.stringify(mine.body)).not.toContain('loss');

    // BR-17: a snapshot written before US-5.9 names no algorithm and replays with Deferred Acceptance,
    // which does not give this round's nominations.
    await t.db
      .update(allocationRounds)
      .set({ configSnapshot: sql`jsonb_set(${allocationRounds.configSnapshot}, '{config}', (${allocationRounds.configSnapshot} -> 'config') - 'allocation_algorithm')` })
      .where(eq(allocationRounds.id, round!.id));
    expect(await service.replayRound(round!.id)).toMatchObject({ matches: false });
  });

  it('GĐ7 global assignment without proof of optimality is rolled back (US-5.9)', async () => {
    const seed = await seedAllocationCampaign(t.db, { quotas: PRD_QUOTAS, students: PRD_STUDENTS, algorithm: 'GLOBAL_OPTIMIZATION' });
    // AC-4: an engine that returns no prices proves nothing.
    const engines = t.app.get<AllocationEngines>(ALLOCATION_ENGINES);
    jest.spyOn(engines.GLOBAL_OPTIMIZATION, 'allocate').mockImplementationOnce((input) => engines.DEFERRED_ACCEPTANCE.allocate(input));
    const response = await run(seed.campaignId).expect(500);
    expect(errorOf(response).code).toBe('ALLOCATION_NOT_OPTIMAL');
    expect(detailsOf<{ violations: unknown[] }>(response).violations).toContainEqual(
      expect.objectContaining({ type: 'UNDERPRICED_PAIR' }),
    );
    expect(await roundsOf(seed.campaignId)).toEqual([]);
    expect(await nominationsOf(seed.campaignId)).toEqual([]);
  });

  it('GĐ7 concurrent runs: one 409, lock released after', async () => {
    const seed = await seedAllocationCampaign(t.db, { quotas: PRD_QUOTAS, students: PRD_STUDENTS });
    // Holds the first run inside its transaction long enough for the second to arrive.
    const results = t.app.get(AllocationResultsService);
    const original = results.listForAllocation.bind(results);
    jest.spyOn(results, 'listForAllocation').mockImplementation(async (...args) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      return original(...args);
    });
    const answers = await Promise.all([run(seed.campaignId), run(seed.campaignId)]);
    expect(answers.map((answer) => answer.status).sort()).toEqual([201, 409]);
    expect(errorOf(answers.find((answer) => answer.status === 409)!).code).toBe('ALLOCATION_IN_PROGRESS');
    expect(await redis.get(`lock:allocation:${seed.campaignId}`)).toBeNull();
  });

  it('BR-08 partial unique index rejects second active nomination at DB level', async () => {
    const seed = await seedAllocationCampaign(t.db, { quotas: PRD_QUOTAS, students: PRD_STUDENTS });
    const round = roundOf(await run(seed.campaignId).expect(201));
    const held = (await nominationsOf(seed.campaignId)).find((n) => n.studentId === seed.studentIds[AN])!;
    const [other] = await t.db
      .insert(allocationRounds)
      .values({ campaignId: seed.campaignId, roundNo: 2, inputSnapshot: {}, configSnapshot: {}, engineResult: {}, ranAt: new Date() })
      .returning();
    const copy = { ...held, roundId: other!.id, rowVersion: 0 } as Partial<typeof held>;
    delete copy.id; // generated always
    await expect(t.db.insert(nominations).values(copy as typeof nominations.$inferInsert)).rejects.toMatchObject({
      cause: { code: '23505', constraint: 'nominations_active_student_key' },
    });

    // Through the API: An already holds B in this round; A is one of An's eligible pairs.
    const refused = await patch(round.id, round.rowVersion, [
      { op: 'add', studentId: seed.studentIds[AN], jdId: seed.jdIds[0], reason: 'Thêm' },
    ]).expect(409);
    expect(errorOf(refused).code).toBe('NOMINATION_STUDENT_ACTIVE');
  });

  it('BR-10 adjustment requires reason and writes audit in same transaction; BR-07/BR-09 violations → 422; AD-8 stale row_version → 409', async () => {
    const seed = await seedAllocationCampaign(t.db, { quotas: PRD_QUOTAS, students: [...PRD_STUDENTS, EM] });
    const round = roundOf(await run(seed.campaignId).expect(201));
    const [a, b, c] = seed.jdIds as [number, number, number];
    const of = async (student: number) => (await nominationsOf(seed.campaignId)).find((n) => n.studentId === seed.studentIds[student])!;
    const dung = await of(DUNG);
    const chi = await of(CHI);

    await patch(round.id, round.rowVersion, [{ op: 'remove', nominationId: dung.id, reason: '  ' }]).expect(400);
    const em = seed.studentIds[EM_INDEX]!;
    const belowTheta = await patch(round.id, round.rowVersion, [{ op: 'add', studentId: em, jdId: a, reason: 'Thêm Em' }]).expect(422);
    expect(errorOf(belowTheta)).toMatchObject({ code: 'NOMINATION_NOT_ELIGIBLE', details: { reasons: ['BELOW_THETA_TEST'] } });
    const full = await patch(round.id, round.rowVersion, [
      { op: 'move', nominationId: (await of(AN)).id, jdId: a, reason: 'Đổi' },
    ]).expect(422);
    expect(errorOf(full).code).toBe('NOMINATION_OVER_CAPACITY');

    // Dũng off C, then Chi from B to C: all or none, in order.
    const adjusted = roundOf(
      await patch(round.id, round.rowVersion, [
        { op: 'remove', nominationId: dung.id, reason: 'Doanh nghiệp báo Dũng đã có nơi khác' },
        { op: 'move', nominationId: chi.id, jdId: c, reason: 'Chi muốn vị trí C' },
      ]).expect(200),
    );
    expect(adjusted.rowVersion).toBe(round.rowVersion + 1);
    expect(adjusted.adjustments).toEqual([
      expect.objectContaining({ op: 'remove', studentId: dung.studentId, fromJdId: c, toJdId: null, actorId: center.user.id }),
      expect.objectContaining({ op: 'move', studentId: chi.studentId, fromJdId: b, toJdId: c }),
    ]);
    // B now lacks a profile; Dũng would have had B and C: unstable pairs, shown, not blocking.
    expect(adjusted.jds.find((jd) => jd.jdId === b)).toMatchObject({ nominated: 1, short: true });
    expect(adjusted.warnings).toEqual(
      expect.arrayContaining([expect.objectContaining({ studentId: dung.studentId, jdId: c, outranksStudentId: chi.studentId })]),
    );
    expect(adjusted.unassigned).toContainEqual(
      expect.objectContaining({
        studentId: dung.studentId,
        preferences: [
          expect.objectContaining({ jdId: b, reason: 'MANUAL_ADJUSTMENT' }),
          expect.objectContaining({ jdId: c, reason: 'MANUAL_ADJUSTMENT' }),
        ],
      }),
    );
    const moved = (await nominationsOf(seed.campaignId)).find((n) => n.id === chi.id)!;
    expect(moved).toMatchObject({ jdId: c, overrideReason: 'Chi muốn vị trí C', rank: 1 });
    expect((await auditEntries(t.db, 'nomination', chi.id))[0]).toMatchObject({
      action: 'NOMINATION_MOVED',
      actorId: center.user.id,
      reason: 'Chi muốn vị trí C',
      before: expect.objectContaining({ jdId: b }) as unknown,
      after: expect.objectContaining({ jdId: c }) as unknown,
    });
    expect((await auditEntries(t.db, 'nomination', dung.id))[0]).toMatchObject({ action: 'NOMINATION_REMOVED' });

    // A second staff member still holding the first version.
    const stale = await patch(round.id, round.rowVersion, [{ op: 'remove', nominationId: chi.id, reason: 'Bỏ' }]).expect(409);
    expect(errorOf(stale).code).toBe('ROW_VERSION_CONFLICT');
    expect(errorOf(await publish(round.id, round.rowVersion).expect(409)).code).toBe('ROW_VERSION_CONFLICT');
  });

  it('GĐ7 publish transitions round and preferences, notifies after commit; NFR-4 explanation; RBAC and IDOR', async () => {
    const seed = await seedAllocationCampaign(t.db, { quotas: PRD_QUOTAS, students: [...PRD_STUDENTS, EM] });
    const hr = await t.loginAs('HR', { companyId: seed.companyId });
    const students = await Promise.all(seed.studentIds.map((studentId) => t.loginAs('STUDENT', { studentId })));
    const an = students[AN]!;
    const round = roundOf(await run(seed.campaignId).expect(201));

    // AC-12: only CENTER.
    await hr.agent.post(api(`allocation-rounds/${round.id}/publish`)).send({ rowVersion: round.rowVersion }).expect(403);
    await an.agent.post(api(`campaigns/${seed.campaignId}/allocation-rounds`)).expect(403);
    await hr.agent.get(api(`allocation-rounds/${round.id}/students/${seed.studentIds[AN]}/explanation`)).expect(403);

    const published = roundOf(await publish(round.id, round.rowVersion).expect(200));
    expect(published).toMatchObject({ status: 'PUBLISHED', publishedAt: expect.any(String) as unknown });
    // Bình holds A (NV1); his C waits for the next round. An holds B (NV2); his A waits.
    expect(await statusOf(seed.preferenceIds[BINH]![0]!)).toBe('NOMINATED');
    expect(await statusOf(seed.preferenceIds[BINH]![1]!)).toBe('WAITING_NEXT_ROUND');
    expect(await statusOf(seed.preferenceIds[AN]![0]!)).toBe('WAITING_NEXT_ROUND');
    expect(await statusOf(seed.preferenceIds[AN]![1]!)).toBe('NOMINATED');
    // BR-07: Em's graded NVs were kept out; no later round can nominate them.
    expect(await statusOf(seed.preferenceIds[EM_INDEX]![0]!)).toBe('BELOW_THRESHOLD');
    expect(await statusOf(seed.preferenceIds[EM_INDEX]![1]!)).toBe('BELOW_THRESHOLD');
    const emNotices = await t.db
      .select({ payload: notifications.payload })
      .from(notifications)
      .where(and(eq(notifications.type, 'NOMINATIONS_PUBLISHED'), eq(notifications.userId, students[EM_INDEX]!.user.id)));
    expect(emNotices.map((notice) => notice.payload)).toEqual([expect.objectContaining({ audience: 'STUDENT', jd: null })]);

    const notices = await t.db
      .select()
      .from(notifications)
      .where(and(eq(notifications.type, 'NOMINATIONS_PUBLISHED'), inArray(notifications.userId, [hr.user.id, an.user.id])));
    expect(notices.every((notice) => notice.channels.join() === 'IN_APP')).toBe(true);
    expect(notices.filter((notice) => notice.userId === an.user.id).map((notice) => notice.payload)).toEqual([
      expect.objectContaining({ audience: 'STUDENT', roundNo: 1, jd: expect.objectContaining({ jdId: seed.jdIds[1] }) as unknown }),
    ]);
    const perJd = notices
      .filter((notice) => notice.userId === hr.user.id)
      .map((notice) => notice.payload as { jd: { jdId: number }; nominationCount: number })
      .map((payload) => [payload.jd.jdId, payload.nominationCount] as const)
      .sort((x, y) => x[0] - y[0]);
    expect(perJd).toEqual([
      [seed.jdIds[0], 1],
      [seed.jdIds[1], 2],
      [seed.jdIds[2], 1],
    ]);

    // Published is final.
    expect(errorOf(await publish(round.id, published.rowVersion).expect(409)).code).toBe('ALLOCATION_ROUND_PUBLISHED');
    await patch(round.id, published.rowVersion, [{ op: 'remove', nominationId: 1, reason: 'Bỏ' }]).expect(409);
    // A page re-running the draft it saw is too late; a new run is round 2, not opened yet (US-5.5).
    expect(errorOf(await run(seed.campaignId, round.rowVersion).expect(409)).code).toBe('ALLOCATION_ROUND_PUBLISHED');
    expect(errorOf(await run(seed.campaignId).expect(409)).code).toBe('SUPPLEMENTARY_ROUND_NOT_OPEN');

    // NFR-4: An asks about A. The center sees Bình's score; An sees only the reason and his own.
    const explanation = AllocationExplanationSchema.parse(
      (await center.agent.get(api(`allocation-rounds/${round.id}/students/${seed.studentIds[AN]}/explanation`)).expect(200)).body,
    );
    expect(explanation.items).toEqual([
      expect.objectContaining({
        jdId: seed.jdIds[0],
        reason: 'FULL_WITH_HIGHER_RANKED',
        sFinal: 88,
        lowestHeld: { studentCode: seed.studentCodes[BINH], sFinal: 92 },
      }),
    ]);
    const mine = await an.agent.get(api('me/allocation-results')).expect(200);
    expect(MyAllocationResultsSchema.parse(mine.body).items).toEqual([
      expect.objectContaining({
        campaignId: seed.campaignId,
        nomination: expect.objectContaining({ jdId: seed.jdIds[1], status: 'NOMINATED' }) as unknown,
        preferences: [expect.objectContaining({ jdId: seed.jdIds[0], reason: 'FULL_WITH_HIGHER_RANKED', sFinal: 88 })],
      }),
    ]);
    // IDOR: no way to name another student; nothing of Bình in An's answer.
    expect(JSON.stringify(mine.body)).not.toContain(seed.studentCodes[BINH]!);
    expect(JSON.stringify(mine.body)).not.toContain('lowestHeld');
    const asked = await an.agent.get(api(`me/allocation-results?studentId=${seed.studentIds[BINH]}`)).expect(200);
    expect(asked.body).toEqual(mine.body);
    await an.agent.get(api(`allocation-rounds/${round.id}/students/${seed.studentIds[BINH]}/explanation`)).expect(403);
  });

  it('GĐ7 publish failure rolls back without notifications', async () => {
    const seed = await seedAllocationCampaign(t.db, { quotas: PRD_QUOTAS, students: PRD_STUDENTS });
    const student = await t.loginAs('STUDENT', { studentId: seed.studentIds[AN] });
    const round = roundOf(await run(seed.campaignId).expect(201));
    jest.spyOn(t.app.get(PreferenceAllocationService), 'markWaitingNextRound').mockRejectedValueOnce(new Error('boom'));
    await publish(round.id, round.rowVersion).expect(500);
    const [row] = await roundsOf(seed.campaignId);
    expect(row).toMatchObject({ status: 'DRAFT', publishedAt: null, rowVersion: round.rowVersion });
    expect(await statusOf(seed.preferenceIds[AN]![1]!)).toBe('TEST_GRADED');
    const notices = await t.db
      .select()
      .from(notifications)
      .where(and(eq(notifications.type, 'NOMINATIONS_PUBLISHED'), eq(notifications.userId, student.user.id)));
    expect(notices).toEqual([]);
  });

  it('NFR-8 full round for 500 students × 50 JDs under 60s', async () => {
    const students: SeedStudent[] = Array.from({ length: 500 }, (_, s) => ({
      prefs: [0, 1, 2].map((p) => {
        const sFinal = 40 + ((s * 37 + p * 11) % 6000) / 100;
        return { jd: (s * 7 + p * 13) % 50, sFinal, sTest: sFinal };
      }),
    }));
    const seed = await seedAllocationCampaign(t.db, { quotas: Array.from({ length: 50 }, (_, j) => 3 + (j % 5)), students, k: 1.5 });
    const started = Date.now();
    const view = roundOf(await run(seed.campaignId).expect(201));
    const elapsed = Date.now() - started;
    console.info(`NFR-8 allocation round, 500 students × 50 JDs × 3 NV: ${elapsed} ms`);
    expect(elapsed).toBeLessThan(60_000);
    const stored = await nominationsOf(seed.campaignId);
    expect(new Set(stored.map((n) => n.studentId)).size).toBe(stored.length); // BR-08
    for (const jd of view.jds) expect(jd.nominated).toBeLessThanOrEqual(jd.capacity); // BR-09
    expect(view.warnings).toEqual([]);
  }, 600_000);

  describe('GĐ10 supplementary rounds and campaign close (US-5.5)', () => {
    const overview = async (campaignId: number) =>
      SupplementaryOverviewSchema.parse((await center.agent.get(api(`campaigns/${campaignId}/supplementary-rounds`)).expect(200)).body);
    const open = (campaignId: number) => center.agent.post(api(`campaigns/${campaignId}/supplementary-rounds`));
    const close = (campaignId: number, rowVersion: number) => center.agent.post(api(`campaigns/${campaignId}/close`)).send({ rowVersion });
    const blockersOf = (response: Response) => detailsOf<{ blockers: string[] }>(response).blockers;
    const campaignOf = async (id: number) => (await t.db.select().from(campaigns).where(eq(campaigns.id, id)))[0]!;
    const snapshotOf = async (campaignId: number, roundNo: number) =>
      (await roundsOf(campaignId)).find((row) => row.roundNo === roundNo)!.inputSnapshot as unknown as AllocationInputSnapshot;

    /** HR, the interview or the student moved the nomination; its preference follows (US-5.3, US-5.4). */
    async function settle(nominationId: number, status: NominationStatus) {
      const [row] = await t.db
        .update(nominations)
        .set({ status, rowVersion: sql`${nominations.rowVersion} + 1` })
        .where(eq(nominations.id, nominationId))
        .returning();
      await t.db
        .update(preferences)
        .set({ status, rowVersion: sql`${preferences.rowVersion} + 1` })
        .where(eq(preferences.id, row!.preferenceId));
    }

    const setConfig = (campaignId: number, values: Record<string, unknown>) =>
      t.db
        .update(campaigns)
        .set({ config: sql`${campaigns.config} || ${JSON.stringify(values)}::jsonb` })
        .where(eq(campaigns.id, campaignId));

    async function publishedRound1(options: SeedOptions) {
      const seed = await seedAllocationCampaign(t.db, options);
      const draft = roundOf(await run(seed.campaignId).expect(201));
      const round = roundOf(await publish(draft.id, draft.rowVersion).expect(200));
      const rows = await t.db.select().from(nominations).where(eq(nominations.roundId, round.id));
      const nominationOf = (student: number) => rows.find((row) => row.studentId === seed.studentIds[student])!;
      return { seed, round, nominationOf };
    }

    it('GĐ10 open supplementary round only once HR answered or its deadline passed; round 2 runs on the waiting queue with C_j(r)', async () => {
      // X = 1, Y = 1, k = 1. Round 1: X = S0, Y = S1 (lost X to S0); S2 (X only) waits.
      const { seed, round, nominationOf } = await publishedRound1({
        quotas: [1, 1],
        students: [
          { prefs: [{ jd: 0, sFinal: 90, sTest: 90 }, { jd: 1, sFinal: 80, sTest: 80 }] },
          { prefs: [{ jd: 0, sFinal: 85, sTest: 85 }, { jd: 1, sFinal: 70, sTest: 70 }] },
          { prefs: [{ jd: 0, sFinal: 60, sTest: 60 }] },
        ],
      });
      const [x, y] = seed.jdIds as [number, number];
      expect([nominationOf(0).jdId, nominationOf(1).jdId]).toEqual([x, y]);
      const accounts = await Promise.all(seed.studentIds.map((studentId) => t.loginAs('STUDENT', { studentId })));

      // HR has not answered, and its nominations fill both JDs (CONTEXT D67).
      const refused = await open(seed.campaignId).expect(409);
      expect(errorOf(refused).code).toBe('SUPPLEMENTARY_ROUND_NOT_READY');
      expect(blockersOf(refused)).toEqual(['REVIEW_PENDING', 'NO_CAPACITY']);
      await settle(nominationOf(0).id, 'INTERVIEW_FAILED');
      expect(blockersOf(await open(seed.campaignId).expect(409))).toEqual(['REVIEW_PENDING']);
      // HR of Y lets its deadline pass: S1 stays NOMINATED and keeps Y's seat.
      await t.db
        .update(allocationRounds)
        .set({ publishedAt: new Date(Date.now() - 30 * 24 * HOUR) })
        .where(eq(allocationRounds.id, round.id));

      const before = await overview(seed.campaignId);
      expect(before).toMatchObject({
        campaignStatus: 'ALLOCATION_REVIEW',
        roundsRun: 1,
        roundsLeft: 2,
        nextRound: { roundNo: 2, opened: false },
        queue: { students: 2, demoted: 0, excluded: 0 },
        open: { allowed: true, blockers: [] },
      });
      expect(before.jds).toEqual([expect.objectContaining({ jdId: x, quota: 1, accepted: 0, inProcess: 0, capacity: 1 })]);

      const opened = SupplementaryOverviewSchema.parse((await open(seed.campaignId).expect(201)).body);
      expect(opened).toMatchObject({ campaignStatus: 'SUPPLEMENTARY', nextRound: { roundNo: 2, opened: true } });
      expect((await campaignOf(seed.campaignId)).status).toBe('SUPPLEMENTARY');
      const actions = (await auditEntries(t.db, 'campaign', seed.campaignId)).map((entry) => entry.action);
      expect(actions.slice(0, 2)).toEqual(['CAMPAIGN_SUPPLEMENTARY_ROUND_OPENED', 'TRANSITION']);
      for (const s of [0, 2]) {
        expect(await notificationsOfType(t.db, 'SUPPLEMENTARY_ROUND_OPENED', accounts[s]!.user.id)).toEqual([
          expect.objectContaining({ channels: ['IN_APP'], payload: expect.objectContaining({ campaignId: seed.campaignId, roundNo: 2 }) as unknown }),
        ]);
      }
      expect(await notificationsOfType(t.db, 'SUPPLEMENTARY_ROUND_OPENED', accounts[1]!.user.id)).toEqual([]);
      expect(blockersOf(await open(seed.campaignId).expect(409))).toEqual(['ROUND_ALREADY_OPEN']);

      // Round 2: S0's pair with X ended (BR-12), Y has no seat; X = S2.
      const second = roundOf(await run(seed.campaignId).expect(201));
      expect(second).toMatchObject({ roundNo: 2, status: 'DRAFT' });
      expect(holdersOf(second, x)).toEqual([seed.studentIds[2]]);
      expect(second.unassigned.map((student) => student.studentId)).toEqual([seed.studentIds[0]]);
      const snapshot = await snapshotOf(seed.campaignId, 2);
      expect(snapshot.roundNo).toBe(2);
      expect(snapshot.capacity).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ jdId: String(x), quota: 1, accepted: 0, inProcess: 0, capacity: 1 }),
          expect.objectContaining({ jdId: String(y), quota: 1, accepted: 0, inProcess: 1, capacity: 0 }),
        ]),
      );
      expect(snapshot.queue).toEqual({
        policy: 'DEMOTE',
        demoted: [],
        excluded: [],
        endedPairs: [{ studentId: String(seed.studentIds[0]), jdId: String(x), nominationId: nominationOf(0).id, status: 'INTERVIEW_FAILED' }],
      });
      expect(new Set(snapshot.pairs.map((pair) => pair.studentId))).toEqual(new Set([String(seed.studentIds[0]), String(seed.studentIds[2])]));

      // BR-12 (AC-4): S0 is not put back at X, by hand or at the database.
      const ended = await patch(second.id, second.rowVersion, [{ op: 'add', studentId: seed.studentIds[0], jdId: x, reason: 'Thêm lại' }]).expect(409);
      expect(errorOf(ended).code).toBe('NOMINATION_PAIR_ENDED');
      await expect(
        t.db.insert(nominations).values({
          roundId: second.id,
          campaignId: seed.campaignId,
          studentId: seed.studentIds[0]!,
          jdId: x,
          preferenceId: nominationOf(0).preferenceId,
          sFinal: 90,
          rank: 2,
          status: 'HR_REJECTED',
        }),
      ).rejects.toMatchObject({ cause: { code: '23505', constraint: 'nominations_campaign_student_jd_key' } });

      expect(roundOf(await publish(second.id, second.rowVersion).expect(200)).status).toBe('PUBLISHED');
      expect(await statusOf(seed.preferenceIds[2]![0]!)).toBe('NOMINATED');
      expect(await statusOf(seed.preferenceIds[0]![1]!)).toBe('WAITING_NEXT_ROUND');
    });

    it.each(['DEMOTE', 'EXCLUDE'] as const)('BR-16 %s: a student who declined an offer ranks last or is left out of round 2', async (policy) => {
      // X, Y, Z = 1. T0: X 90, Z 90; T1: Y 80, Z 70. Round 1: X = T0, Y = T1.
      const { seed, nominationOf } = await publishedRound1({
        quotas: [1, 1, 1],
        students: [
          { prefs: [{ jd: 0, sFinal: 90, sTest: 90 }, { jd: 2, sFinal: 90, sTest: 90 }] },
          { prefs: [{ jd: 1, sFinal: 80, sTest: 80 }, { jd: 2, sFinal: 70, sTest: 70 }] },
        ],
      });
      await setConfig(seed.campaignId, { offer_decline_policy: policy });
      await settle(nominationOf(0).id, 'DECLINED');
      await settle(nominationOf(1).id, 'HR_REJECTED');
      await open(seed.campaignId).expect(201);
      const second = roundOf(await run(seed.campaignId).expect(201));
      expect(holdersOf(second, seed.jdIds[2]!)).toEqual([seed.studentIds[1]]);
      const declined = { studentId: String(seed.studentIds[0]), nominationIds: [nominationOf(0).id] };
      const { queue } = await snapshotOf(seed.campaignId, 2);
      if (policy === 'DEMOTE') {
        expect(queue).toMatchObject({ policy, demoted: [declined], excluded: [] });
        expect(second.unassigned.map((student) => student.studentId)).toEqual([seed.studentIds[0]]);
      } else {
        expect(queue).toMatchObject({ policy, demoted: [], excluded: [declined] });
        expect(second.unassigned).toEqual([]);
      }
    });

    it('GĐ10 R_max reached → 409 R_MAX_REACHED for opening and for running', async () => {
      const { seed, nominationOf } = await publishedRound1({
        quotas: [1, 1],
        students: [{ prefs: [{ jd: 0, sFinal: 90, sTest: 90 }, { jd: 1, sFinal: 80, sTest: 80 }] }],
      });
      await setConfig(seed.campaignId, { r_max: 1 });
      await settle(nominationOf(0).id, 'HR_REJECTED');
      expect(errorOf(await open(seed.campaignId).expect(409)).code).toBe('R_MAX_REACHED');
      expect(errorOf(await run(seed.campaignId).expect(409)).code).toBe('R_MAX_REACHED');
      expect(await overview(seed.campaignId)).toMatchObject({ nextRound: null, roundsLeft: 0, open: { blockers: ['R_MAX_REACHED'] } });
    });

    it('GĐ10 close blocked while nominations run; then locks the campaign and lists unplaced students', async () => {
      // X = 1, Y = 1. S: X 90, Y 80; U: X 70. Round 1: X = S; U waits.
      const { seed, nominationOf } = await publishedRound1({
        quotas: [1, 1],
        students: [
          { prefs: [{ jd: 0, sFinal: 90, sTest: 90 }, { jd: 1, sFinal: 80, sTest: 80 }] },
          { prefs: [{ jd: 0, sFinal: 70, sTest: 70 }] },
        ],
      });
      const version = async () => (await campaignOf(seed.campaignId)).rowVersion;
      const blocked = await close(seed.campaignId, await version()).expect(409);
      expect(errorOf(blocked).code).toBe('CAMPAIGN_CLOSE_BLOCKED');
      expect(detailsOf<Record<string, unknown>>(blocked)).toMatchObject({
        blockers: ['ACTIVE_NOMINATIONS'],
        running: [{ nominationId: nominationOf(0).id, status: 'NOMINATED' }],
      });
      expect((await overview(seed.campaignId)).close).toMatchObject({
        allowed: false,
        blockers: ['ACTIVE_NOMINATIONS'],
        running: [expect.objectContaining({ studentCode: seed.studentCodes[0], status: 'NOMINATED' })],
      });

      // S accepts the offer of X; BR-15 closed S's other preference (US-5.4).
      await settle(nominationOf(0).id, 'ACCEPTED');
      await t.db.update(preferences).set({ status: 'CLOSED' }).where(eq(preferences.id, seed.preferenceIds[0]![1]!));
      expect(errorOf(await close(seed.campaignId, (await version()) + 1).expect(409)).code).toBe('ROW_VERSION_CONFLICT');
      const closed = CloseCampaignResultSchema.parse((await close(seed.campaignId, await version()).expect(200)).body);
      expect(closed).toMatchObject({
        campaignId: seed.campaignId,
        status: 'CLOSED',
        closedPreferences: 1,
        unplaced: [{ studentId: seed.studentIds[1], studentCode: seed.studentCodes[1] }],
      });
      expect((await campaignOf(seed.campaignId)).status).toBe('CLOSED');
      expect(await statusOf(seed.preferenceIds[1]![0]!)).toBe('CLOSED');
      const [last] = await auditEntries(t.db, 'campaign', seed.campaignId);
      expect(last).toMatchObject({ action: 'TRANSITION', reason: 'CAMPAIGN_CLOSED' });

      // Locked: nothing of GĐ7–GĐ10 writes to it any more.
      expect(errorOf(await run(seed.campaignId).expect(409)).code).toBe('CAMPAIGN_PHASE_MISMATCH');
      expect(errorOf(await open(seed.campaignId).expect(409)).code).toBe('CAMPAIGN_PHASE_MISMATCH');
      expect(errorOf(await close(seed.campaignId, await version()).expect(409)).code).toBe('CAMPAIGN_PHASE_MISMATCH');
    });

    it('RBAC: only CENTER opens rounds and closes the campaign; a cancelled campaign → 409', async () => {
      const { seed } = await publishedRound1({ quotas: [1], students: [{ prefs: [{ jd: 0, sFinal: 90, sTest: 90 }] }] });
      const hr = await t.loginAs('HR', { companyId: seed.companyId });
      const student = await t.loginAs('STUDENT', { studentId: seed.studentIds[0] });
      const rowVersion = (await campaignOf(seed.campaignId)).rowVersion;
      for (const user of [hr, student]) {
        await user.agent.get(api(`campaigns/${seed.campaignId}/supplementary-rounds`)).expect(403);
        await user.agent.post(api(`campaigns/${seed.campaignId}/supplementary-rounds`)).expect(403);
        await user.agent.post(api(`campaigns/${seed.campaignId}/close`)).send({ rowVersion }).expect(403);
      }
      await center.agent.post(api(`campaigns/${seed.campaignId}/cancel`)).send({ rowVersion, reason: 'Hủy đợt thử' }).expect(200);
      expect(errorOf(await open(seed.campaignId).expect(409)).code).toBe('CAMPAIGN_PHASE_MISMATCH');
      expect(errorOf(await close(seed.campaignId, rowVersion + 1).expect(409)).code).toBe('CAMPAIGN_PHASE_MISMATCH');
    });
  });
});
