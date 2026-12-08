// US-4.6 AC-1–AC-6 (FR-24, CONTEXT D69) follow: appeals, reports of wrong questions, the regrade.
// US-4.5 AC-1–AC-5, AC-7 (FR-23, BR-03, BR-13, AD-2, AD-8, CONTEXT D53, D54, LESSONS §12, §22, §34):
// the queue of essays the Grader handed over, the anonymous grading pane, the grade per rubric
// criterion added by code with its audit entry, the optimistic lock, and the publication through
// `finalizeIfReady` once the last answer of a session is graded. Its clock is in March 2002, away
// from every other file's campaigns (test/helpers/fake-clock.ts); it never calls a sweep's runOnce().
import type { TestingModuleBuilder } from '@nestjs/testing';
import {
  ApiErrorSchema,
  AppealDetailSchema,
  AppealQueueSchema,
  AppealResolutionResultSchema,
  ExamAppealSchema,
  ExamPaperSchema,
  ExamResultSchema,
  type GradingResult,
  ManualGradeResultSchema,
  MyQuestionReportSchema,
  QuestionReportDecisionSchema,
  QuestionReportQueueSchema,
  ScoreRemainingPartResultSchema,
} from '@srm/shared';
import { eq, inArray } from 'drizzle-orm';
import { Clock } from '../../src/common/clock/index.js';
import { RowVersionConflictError } from '../../src/common/errors/index.js';
import { essayGradingRuns, preferences, questionBanks, questions, students } from '../../src/db/schema/index.js';
import { AiGatewayService } from '../../src/modules/aigateway/index.js';
import { AppealHolds } from '../../src/modules/assessment/application/appeal-holds.js';
import { EssayResultsHandler, GradingService, RegradeService } from '../../src/modules/assessment/index.js';
import { ManualGradingRepository } from '../../src/modules/assessment/infrastructure/manual-grading.repository.js';
import { PreferenceGradingService } from '../../src/modules/matching/index.js';
import { api, type AuthTestApp, createAuthTestApp, type LoggedIn } from '../helpers/auth.js';
import type { ExamFixture } from '../helpers/exam.js';
import { minutesAfter, sessionRow } from '../helpers/exam.js';
import { FakeClock } from '../helpers/fake-clock.js';
import {
  addStudentForJd,
  answersOf,
  createGradingFixture,
  essayResult,
  gradeItem,
  type GradingFixtureOptions,
  jobOfSession,
  type TakenExam,
  takeExam,
} from '../helpers/grading.js';
import { notificationsOfType } from '../helpers/notifications.js';
import { essay, mcq, verdict } from '../helpers/question-bank.js';
import { auditEntries } from '../helpers/state.js';

const START = '2002-03-04T08:00:00.000Z';

/** One pass over an essay of the test bank (criteria worth 4 and 6 points). */
type Pass = [number, number] | { points: [number, number]; extra: Partial<GradingResult> };

/** 10 and 2 of 10 points: more than 15% apart, so RUNS_DIVERGE. */
const DIVERGE: [Pass, Pass] = [
  [4, 6],
  [1, 1],
];
/** 7 of 10 twice: the Grader's score stands. */
const AGREE: [Pass, Pass] = [
  [3, 4],
  [3, 4],
];
const LOW: [Pass, Pass] = [[3, 4], { points: [3, 4], extra: { confidence: 'LOW' } }];
const FLAG: [Pass, Pass] = [[3, 4], { points: [3, 4], extra: { flags: ['INSTRUCTION_IN_ANSWER'] } }];
/** 9 of 10 twice: with the MCQ wrong, S_test 36 is within 5 points of θ_test 40. */
const NEAR: [Pass, Pass] = [
  [4, 5],
  [4, 5],
];

/** Every key of a JSON value, at any depth. */
function keysOf(value: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((item) => keysOf(item, keys));
  else if (value !== null && typeof value === 'object') {
    for (const [key, inner] of Object.entries(value)) {
      keys.add(key);
      keysOf(inner, keys);
    }
  }
  return keys;
}

function issuePaths(body: unknown): string[] {
  const details = ApiErrorSchema.parse(body).details as { issues: { path: string }[] };
  return details.issues.map((issue) => issue.path);
}

// BR-03: what the grader may see. Nothing of the student.
const QUEUE_KEYS = [
  'items',
  'totalSessions',
  'totalAnswers',
  'sessionId',
  'jdTitle',
  'companyName',
  'submittedAt',
  'answers',
  'answerId',
  'questionNo',
  'skill',
  'maxPoints',
  'reasons',
];
const DETAIL_KEYS = [
  'answerId',
  'sessionId',
  'rowVersion',
  'jdTitle',
  'companyName',
  'questionNo',
  'skill',
  'stem',
  'rubric',
  'criterion',
  'maxPoints',
  'sampleAnswer',
  'answerText',
  'reasons',
  'aiPasses',
  'passNo',
  'points',
  'confidence',
  'flags',
  'criteria',
  'index',
  'reason',
  'failureCode',
  'manualGrade',
  'note',
  'finalScore',
  'gradedAt',
];

describe('GĐ6 manual grading (US-4.5)', () => {
  const clock = new FakeClock(START);
  let t: AuthTestApp;
  let handler: EssayResultsHandler;
  let center: LoggedIn;

  beforeAll(async () => {
    t = await createAuthTestApp({ configure: (b: TestingModuleBuilder) => b.overrideProvider(Clock).useValue(clock) });
    handler = t.app.get(EssayResultsHandler);
    center = await t.loginAs('CENTER');
  });

  beforeEach(() => clock.set(START));

  afterAll(() => t.close());

  const fixture = (options: Partial<GradingFixtureOptions> = {}) => createGradingFixture(t, { now: clock.now(), ...options });
  /** A campaign whose test window ends a day after the clock, and the moment just past it. */
  const window = () => {
    const testingEnd = minutesAfter(clock.now(), 24 * 60);
    return { testingEnd, after: new Date(Date.parse(testingEnd) + 60_000) };
  };
  const preferenceRow = async (id: number) => {
    const [row] = await t.db.select().from(preferences).where(eq(preferences.id, id));
    return row!;
  };

  /**
   * CENTER sends the campaign's closed sessions to the Grader, and both passes of every essay come
   * back in one message: each essay is scored or handed over to a human grader.
   */
  const handOver = async (campaignId: number, sessions: { taken: TakenExam; passes: [[Pass, Pass], [Pass, Pass]] }[]) => {
    await center.agent.post(api(`campaigns/${campaignId}/essay-grading`)).send().expect(200);
    const job = await jobOfSession(t, sessions[0]!.taken.sessionId);
    const items = sessions.flatMap(({ taken, passes }) =>
      taken.essayIds.flatMap((questionId, essay) =>
        passes[essay]!.map((pass, i) => {
          const passNo = (i + 1) as 1 | 2;
          return Array.isArray(pass)
            ? gradeItem(taken.sessionId, questionId, passNo, pass)
            : gradeItem(taken.sessionId, questionId, passNo, pass.points, pass.extra);
        }),
      ),
    );
    await handler.apply(essayResult(job, { items }));
  };

  /** `exam_answers.id` of the session's two essays, in paper order. */
  const essayAnswerIds = async (taken: TakenExam): Promise<[number, number]> => {
    const answers = await answersOf(t, taken.sessionId);
    return [answers.get(taken.essayIds[0])!.id, answers.get(taken.essayIds[1])!.id];
  };
  /** `exam_answers.row_version` of the session's two essays: every write of the Grader took one (AD-8). */
  const essayVersions = async (taken: TakenExam): Promise<[number, number]> => {
    const answers = await answersOf(t, taken.sessionId);
    return [answers.get(taken.essayIds[0])!.rowVersion, answers.get(taken.essayIds[1])!.rowVersion];
  };
  const questionNo = async (taken: TakenExam, questionId: number) =>
    (await sessionRow(t.db, taken.sessionId)).questionIds.indexOf(questionId) + 1;
  const grade = (answerId: number, rowVersion: number, points: [number, number], as: LoggedIn = center) =>
    as.agent.put(api(`exam-answers/${answerId}/manual-grade`)).send({
      rowVersion,
      criteria: points.map((p, index) => ({ index, points: p })),
    });

  it('GĐ6 CENTER sees needs_human queue with reasons; HR/STUDENT 403', async () => {
    const { testingEnd } = window();
    const first = await fixture({ testingEnd });
    const { campaignId } = first;
    const second = await fixture({ campaignId });
    const settled = await fixture({ campaignId });
    const a = await takeExam(t, first, { mcq: 'RIGHT', essays: ['Bài 1', 'Bài 2'] });
    const b = await takeExam(t, second, { mcq: 'RIGHT', essays: ['Bài 3', 'Bài 4'] });
    const c = await takeExam(t, settled, { mcq: 'RIGHT', essays: ['Bài 5', 'Bài 6'] });
    await handOver(campaignId, [
      { taken: a, passes: [DIVERGE, FLAG] },
      { taken: b, passes: [AGREE, LOW] },
      { taken: c, passes: [AGREE, AGREE] },
    ]);
    const [a0, a1] = await essayAnswerIds(a);
    const [, b1] = await essayAnswerIds(b);
    const entry = async (taken: TakenExam, answers: { answerId: number; questionId: number; reasons: string[] }[]) => ({
      sessionId: taken.sessionId,
      jdTitle: 'Backend Intern',
      companyName: expect.any(String) as unknown,
      submittedAt: (await sessionRow(t.db, taken.sessionId)).submittedAt!.toISOString(),
      answers: await Promise.all(
        answers.map(async ({ answerId, questionId, reasons }) => ({
          answerId,
          questionNo: await questionNo(taken, questionId),
          skill: 'SQL',
          maxPoints: 10,
          reasons,
        })),
      ),
    });
    const sessionA = await entry(a, [
      { answerId: a0, questionId: a.essayIds[0], reasons: ['RUNS_DIVERGE'] },
      { answerId: a1, questionId: a.essayIds[1], reasons: ['FLAGGED'] },
    ]);
    const sessionB = await entry(b, [{ answerId: b1, questionId: b.essayIds[1], reasons: ['LOW_CONFIDENCE'] }]);
    const queue = (query = '') => center.agent.get(api(`campaigns/${campaignId}/grading-queue${query}`));

    // Grouped by session, oldest first; the session the Grader settled is not there.
    expect((await queue().expect(200)).body).toEqual({ items: [sessionA, sessionB], totalSessions: 2, totalAnswers: 3 });
    // Filtered by reason; paged by session.
    expect((await queue('?reason=LOW_CONFIDENCE').expect(200)).body).toEqual({
      items: [sessionB],
      totalSessions: 1,
      totalAnswers: 1,
    });
    expect((await queue('?limit=1').expect(200)).body).toEqual({ items: [sessionA], totalSessions: 2, totalAnswers: 3 });
    expect((await queue('?limit=1&offset=1').expect(200)).body).toEqual({ items: [sessionB], totalSessions: 2, totalAnswers: 3 });
    expect(issuePaths((await queue('?reason=OTHER').expect(400)).body)).toEqual(['reason']);

    // A campaign that does not exist; roles other than CENTER.
    expect(ApiErrorSchema.parse((await center.agent.get(api('campaigns/999999999/grading-queue')).expect(404)).body).code).toBe(
      'ENTITY_NOT_FOUND',
    );
    const hr = await t.loginAs('HR');
    const admin = await t.loginAs('ADMIN');
    for (const agent of [hr.agent, admin.agent, first.student.agent]) {
      await agent.get(api(`campaigns/${campaignId}/grading-queue`)).expect(403);
      await agent.get(api(`exam-answers/${a0}/manual-grading`)).expect(403);
      await agent
        .put(api(`exam-answers/${a0}/manual-grade`))
        .send({ rowVersion: 0, criteria: [{ index: 0, points: 1 }, { index: 1, points: 1 }] })
        .expect(403);
    }
    // Without a session at all.
    await t.http().get(api(`campaigns/${campaignId}/grading-queue`)).expect(401);
    await t.http().get(api(`exam-answers/${a0}/manual-grading`)).expect(401);
    await t.http().put(api(`exam-answers/${a0}/manual-grade`)).send({}).expect(401);
    expect((await answersOf(t, a.sessionId)).get(a.essayIds[0])).toMatchObject({ finalScore: null, manualGrading: null, gradedBy: null });
  });

  it('BR-03 queue and detail responses contain no identity or profile fields', async () => {
    const exam: ExamFixture = await fixture({ testingEnd: window().testingEnd });
    const taken = await takeExam(t, exam, { mcq: 'RIGHT', essays: ['Bài làm cần chấm', 'Bài làm ổn'] });
    await handOver(exam.campaignId, [{ taken, passes: [DIVERGE, AGREE] }]);
    const [essayId, settledId] = await essayAnswerIds(taken);
    const [version] = await essayVersions(taken);
    expect(version).toBeGreaterThan(0);
    const mcqId = (await answersOf(t, taken.sessionId)).get(taken.mcqId)!.id;

    const queue = await center.agent.get(api(`campaigns/${exam.campaignId}/grading-queue`)).expect(200);
    const detail = await center.agent.get(api(`exam-answers/${essayId}/manual-grading`)).expect(200);
    expect([...keysOf(queue.body)].filter((key) => !QUEUE_KEYS.includes(key))).toEqual([]);
    expect([...keysOf(detail.body)].filter((key) => !DETAIL_KEYS.includes(key))).toEqual([]);
    const [student] = await t.db.select().from(students).where(eq(students.id, exam.studentId));
    for (const body of [queue.body, detail.body]) {
      const text = JSON.stringify(body);
      expect(text).not.toContain(student!.studentCode);
      expect(text).not.toContain(student!.fullName);
      expect(text).not.toContain(exam.student.user.email);
    }

    // AC-2: what the grader needs, both passes of the Grader included (CONTEXT D54).
    expect(detail.body).toEqual({
      answerId: essayId,
      sessionId: taken.sessionId,
      rowVersion: version,
      jdTitle: 'Backend Intern',
      companyName: expect.any(String) as unknown,
      questionNo: await questionNo(taken, taken.essayIds[0]),
      skill: 'SQL',
      stem: expect.any(String) as unknown,
      rubric: [
        { criterion: 'Nêu đúng khái niệm', maxPoints: 4 },
        { criterion: 'Có ví dụ', maxPoints: 6 },
      ],
      maxPoints: 10,
      sampleAnswer: expect.stringMatching(/\S/) as unknown,
      answerText: 'Bài làm cần chấm',
      reasons: ['RUNS_DIVERGE'],
      aiPasses: [
        {
          passNo: 1,
          points: 10,
          confidence: 'HIGH',
          flags: [],
          criteria: [
            { index: 0, points: 4, reason: 'Tiêu chí 1: 4 điểm.' },
            { index: 1, points: 6, reason: 'Tiêu chí 2: 6 điểm.' },
          ],
          failureCode: null,
        },
        {
          passNo: 2,
          points: 2,
          confidence: 'HIGH',
          flags: [],
          criteria: [
            { index: 0, points: 1, reason: 'Tiêu chí 1: 1 điểm.' },
            { index: 1, points: 1, reason: 'Tiêu chí 2: 1 điểm.' },
          ],
          failureCode: null,
        },
      ],
      manualGrade: null,
    });

    // Not part of manual grading: a multiple-choice answer, an essay the Grader settled, no answer.
    for (const id of [mcqId, settledId, 999_999_999]) {
      await center.agent.get(api(`exam-answers/${id}/manual-grading`)).expect(404);
      await grade(id, 0, [1, 1]).expect(404);
    }
    expect((await answersOf(t, taken.sessionId)).get(taken.essayIds[1])).toMatchObject({ finalScore: 7, manualGrading: null });
  });

  it('GĐ6 manual criterion scores summed by code with audit; 400 out of range or missing criterion', async () => {
    const exam = await fixture({ testingEnd: window().testingEnd });
    const taken = await takeExam(t, exam, { mcq: 'RIGHT', essays: ['Bài làm lệch điểm', 'Bài làm ổn'] });
    await handOver(exam.campaignId, [{ taken, passes: [DIVERGE, AGREE] }]);
    const [answerId] = await essayAnswerIds(taken);
    const [version] = await essayVersions(taken);
    const put = (body: object) => center.agent.put(api(`exam-answers/${answerId}/manual-grade`)).send(body);

    // Against the rubric (4 and 6 points): every error at once, at the criterion.
    let res = await grade(answerId, version, [5, 7]).expect(400);
    expect(issuePaths(res.body)).toEqual(['criteria.0.points', 'criteria.1.points']);
    res = await put({ rowVersion: version, criteria: [{ index: 0, points: 3 }] }).expect(400);
    expect(issuePaths(res.body)).toEqual(['criteria']);
    res = await put({ rowVersion: version, criteria: [0, 1, 2].map((index) => ({ index, points: 1 })) }).expect(400);
    expect(issuePaths(res.body)).toEqual(['criteria']);
    res = await put({ rowVersion: version, criteria: [{ index: 1, points: 1 }, { index: 0, points: 1 }] }).expect(400);
    expect(issuePaths(res.body)).toEqual(['criteria.0.index', 'criteria.1.index']);
    // Whole points only, checked with the body's shape; there is no total to send.
    res = await put({ rowVersion: version, criteria: [{ index: 0, points: 1.5 }, { index: 1, points: 1 }] }).expect(400);
    expect(issuePaths(res.body)).toEqual(['criteria.0.points']);
    expect((await answersOf(t, taken.sessionId)).get(taken.essayIds[0])).toMatchObject({
      finalScore: null,
      manualGrading: null,
      rowVersion: version,
    });

    clock.advance({ minutes: 5 });
    // A total, a grader or a time sent along are dropped: code adds the points (AD-2).
    res = await put({
      rowVersion: version,
      criteria: [{ index: 0, points: 3 }, { index: 1, points: 5 }],
      note: '  Thiếu ví dụ  ',
      finalScore: 10,
      gradedBy: exam.student.user.id,
      gradedAt: '2000-01-01T00:00:00.000Z',
    }).expect(200);
    const result = ManualGradeResultSchema.parse(res.body);
    const criteria = [
      { index: 0, points: 3 },
      { index: 1, points: 5 },
    ];
    // Before testing_end nothing is published (CONTEXT D53); the grading sweep does it after.
    expect(result.session).toEqual({ remainingAnswers: 0, publication: 'AFTER_TESTING_END' });
    expect(result.detail).toMatchObject({
      answerId,
      rowVersion: version + 1,
      reasons: ['RUNS_DIVERGE'],
      manualGrade: { criteria, note: 'Thiếu ví dụ', finalScore: 8, gradedAt: clock.now().toISOString() },
    });
    expect((await answersOf(t, taken.sessionId)).get(taken.essayIds[0])).toMatchObject({
      finalScore: 8,
      manualGrading: { criteria, note: 'Thiếu ví dụ' },
      gradedBy: center.user.id,
      gradedAt: clock.now(),
      rowVersion: version + 1,
      needsHuman: true,
      needsHumanReasons: ['RUNS_DIVERGE'],
    });
    const entries = await auditEntries(t.db, 'exam_answer', answerId);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      action: 'EXAM_ANSWER_GRADED_MANUALLY',
      actorKind: 'USER',
      actorId: center.user.id,
      before: { finalScore: null, rowVersion: version },
      after: { sessionId: taken.sessionId, questionId: taken.essayIds[0], finalScore: 8, criteria, note: 'Thiếu ví dụ', rowVersion: version + 1 },
    });
    expect(await sessionRow(t.db, taken.sessionId)).toMatchObject({ resultsPublishedAt: null, sTest: null });
    expect(await preferenceRow(exam.preferenceId)).toMatchObject({ status: 'PENDING_TEST', sFinal: null });
  });

  it('GĐ6 concurrent manual grade 409 on stale row_version; 409 when already final', async () => {
    const exam = await fixture({ testingEnd: window().testingEnd });
    const taken = await takeExam(t, exam, { mcq: 'RIGHT', essays: ['Bài một', 'Bài hai'] });
    await handOver(exam.campaignId, [{ taken, passes: [DIVERGE, DIVERGE] }]);
    const [first, second] = await essayAnswerIds(taken);
    const [firstVersion, secondVersion] = await essayVersions(taken);
    const other = await t.loginAs('CENTER');

    // Two graders save the same answer at once: the second waits for the row lock, then finds a
    // final score.
    const graders = [center, other];
    const points: [number, number][] = [
      [4, 6],
      [1, 1],
    ];
    const responses = await Promise.all(graders.map((grader, i) => grade(first, firstVersion, points[i]!, grader)));
    expect(responses.map((res) => res.status).sort()).toEqual([200, 409]);
    const winner = responses.findIndex((res) => res.status === 200);
    expect(ApiErrorSchema.parse(responses[1 - winner]!.body).code).toBe('EXAM_ANSWER_ALREADY_GRADED');
    expect(ManualGradeResultSchema.parse(responses[winner]!.body).session).toEqual({
      remainingAnswers: 1,
      publication: 'WAITING_OTHER_ANSWERS',
    });
    expect((await answersOf(t, taken.sessionId)).get(taken.essayIds[0])).toMatchObject({
      finalScore: winner === 0 ? 10 : 2,
      gradedBy: graders[winner]!.user.id,
      rowVersion: firstVersion + 1,
    });
    expect(await auditEntries(t.db, 'exam_answer', first)).toHaveLength(1);

    // Graded already, even with the current row version: a change goes through an appeal (US-4.6).
    let res = await grade(first, firstVersion + 1, [0, 0]).expect(409);
    expect(ApiErrorSchema.parse(res.body).code).toBe('EXAM_ANSWER_ALREADY_GRADED');
    // A row version the answer never had.
    res = await grade(second, secondVersion + 3, [2, 2]).expect(409);
    expect(ApiErrorSchema.parse(res.body)).toMatchObject({
      code: 'ROW_VERSION_CONFLICT',
      details: { entity: 'exam_answer', id: second, expectedRowVersion: secondVersion + 3, actualRowVersion: secondVersion },
    });
    expect((await answersOf(t, taken.sessionId)).get(taken.essayIds[1])).toMatchObject({ finalScore: null, rowVersion: secondVersion });

    // The graded answer still opens, with its grade, read only.
    const detail = await center.agent.get(api(`exam-answers/${first}/manual-grading`)).expect(200);
    expect(detail.body).toMatchObject({ rowVersion: firstVersion + 1, manualGrade: { finalScore: winner === 0 ? 10 : 2, note: null } });
  });

  it('GĐ6 last pending answer triggers S_test, S_final and transition to graded', async () => {
    const { testingEnd, after } = window();
    const exam = await fixture({ testingEnd });
    const taken = await takeExam(t, exam, { mcq: 'RIGHT', essays: ['Bài một', 'Bài hai'] });
    await handOver(exam.campaignId, [{ taken, passes: [DIVERGE, DIVERGE] }]);
    const [first, second] = await essayAnswerIds(taken);
    const [firstVersion, secondVersion] = await essayVersions(taken);

    // Another answer of the session still waits: S_test is not computed.
    let res = await grade(first, firstVersion, [4, 6]).expect(200);
    expect(ManualGradeResultSchema.parse(res.body).session).toEqual({ remainingAnswers: 1, publication: 'WAITING_OTHER_ANSWERS' });
    expect(await sessionRow(t.db, taken.sessionId)).toMatchObject({ sTest: null, resultsPublishedAt: null });

    // Past testing_end, the last answer publishes: part B (10 + 5) / 2 × 10 = 75, S_test 0.6 × 100 +
    // 0.4 × 75 = 90, S_final 0.4 × 70 + 0.6 × 90 = 82.
    clock.set(after);
    res = await grade(second, secondVersion, [2, 3]).expect(200);
    expect(ManualGradeResultSchema.parse(res.body).session).toEqual({ remainingAnswers: 0, publication: 'PUBLISHED' });
    expect(await sessionRow(t.db, taken.sessionId)).toMatchObject({
      scoreA: 100,
      scoreB: 75,
      sTest: 90,
      resultsPublishedAt: clock.now(),
    });
    expect(await preferenceRow(exam.preferenceId)).toMatchObject({ status: 'TEST_GRADED', sCv: 70, sFinal: 82 });
    const [transition] = await auditEntries(t.db, 'application', exam.preferenceId);
    expect(transition).toMatchObject({ action: 'TRANSITION', reason: 'TEST_GRADED', actorKind: 'SYSTEM' });
    expect(await notificationsOfType(t.db, 'EXAM_RESULT_PUBLISHED', exam.student.user.id)).toHaveLength(1);

    // The student's page stays as in US-4.4: staff-graded essays show their score, no criteria.
    const page = await exam.student.agent.get(api(`exam-sessions/${taken.sessionId}/result`)).expect(200);
    expect((page.body as { scores: { essays: unknown[] } }).scores.essays).toEqual([
      expect.objectContaining({ questionId: taken.essayIds[0], points: 10, maxPoints: 10, criteria: [] }),
      expect.objectContaining({ questionId: taken.essayIds[1], points: 5, maxPoints: 10, criteria: [] }),
    ]);
  });

  it('GĐ6 NEAR_THRESHOLD answers graded by hand are not handed over again; a failed publication keeps the grade', async () => {
    const { testingEnd, after } = window();
    const exam = await fixture({ testingEnd });
    const taken = await takeExam(t, exam, { mcq: 'WRONG', essays: ['Bài sát ngưỡng một', 'Bài sát ngưỡng hai'] });
    await handOver(exam.campaignId, [{ taken, passes: [NEAR, NEAR] }]);
    const answers = await answersOf(t, taken.sessionId);
    expect(taken.essayIds.map((id) => answers.get(id)!.needsHumanReasons)).toEqual([['NEAR_THRESHOLD'], ['NEAR_THRESHOLD']]);
    const [first, second] = await essayAnswerIds(taken);
    const [firstVersion, secondVersion] = await essayVersions(taken);

    // A failure after the commit, here counting what is left: the grade stays, the API answers 200.
    const counting = jest.spyOn(t.app.get(ManualGradingRepository), 'countWaiting').mockRejectedValueOnce(new Error('pool down'));
    let res;
    try {
      res = await grade(first, firstVersion, [4, 6]).expect(200);
    } finally {
      counting.mockRestore();
    }
    expect(ManualGradeResultSchema.parse(res.body)).toMatchObject({
      detail: { rowVersion: firstVersion + 1, manualGrade: { finalScore: 10 } },
      session: { remainingAnswers: 0, publication: 'NEXT_SWEEP' },
    });
    expect((await answersOf(t, taken.sessionId)).get(taken.essayIds[0])).toMatchObject({ finalScore: 10 });

    // Publishing loses a race: the grade stays, the response says the sweep tries again.
    clock.set(after);
    const racing = jest
      .spyOn(t.app.get(PreferenceGradingService), 'markTestGraded')
      .mockRejectedValueOnce(new RowVersionConflictError('application', exam.preferenceId, 0, 1));
    try {
      res = await grade(second, secondVersion, [4, 6]).expect(200);
    } finally {
      racing.mockRestore();
    }
    expect(ManualGradeResultSchema.parse(res.body).session).toEqual({ remainingAnswers: 0, publication: 'NEXT_SWEEP' });
    expect((await answersOf(t, taken.sessionId)).get(taken.essayIds[1])).toMatchObject({ finalScore: 10, rowVersion: secondVersion + 1 });
    expect(await sessionRow(t.db, taken.sessionId)).toMatchObject({ resultsPublishedAt: null });

    // What the sweep calls: S_test 0.4 × 100 = 40 is still within 5 points of θ_test, yet the
    // graded answers stay graded and the results are published.
    expect(await t.app.get(GradingService).finalizeIfReady(taken.sessionId)).toMatchObject({ kind: 'PUBLISHED', sTestX100: 4000 });
    const graded = await answersOf(t, taken.sessionId);
    expect(taken.essayIds.map((id) => graded.get(id))).toEqual([
      expect.objectContaining({ finalScore: 10, needsHuman: true, needsHumanReasons: ['NEAR_THRESHOLD'] }),
      expect.objectContaining({ finalScore: 10, needsHuman: true, needsHumanReasons: ['NEAR_THRESHOLD'] }),
    ]);
    expect(await preferenceRow(exam.preferenceId)).toMatchObject({ status: 'TEST_GRADED', sFinal: 52 });
  });

  it('BR-13 manual grading publishes no AI job', async () => {
    const { testingEnd, after } = window();
    const exam = await fixture({ testingEnd });
    const taken = await takeExam(t, exam, { mcq: 'RIGHT', essays: ['Bài cần người chấm', 'Bài ổn'] });
    await handOver(exam.campaignId, [{ taken, passes: [DIVERGE, AGREE] }]);
    const [answerId] = await essayAnswerIds(taken);
    const [version] = await essayVersions(taken);
    const runsOfCampaign = () => t.db.select().from(essayGradingRuns).where(eq(essayGradingRuns.campaignId, exam.campaignId));
    const runs = await runsOfCampaign();
    clock.set(after);

    const dispatch = jest.spyOn(t.app.get(AiGatewayService), 'dispatch');
    try {
      await center.agent.get(api(`campaigns/${exam.campaignId}/grading-queue`)).expect(200);
      await center.agent.get(api(`exam-answers/${answerId}/manual-grading`)).expect(200);
      const res = await grade(answerId, version, [3, 3]).expect(200);
      expect(ManualGradeResultSchema.parse(res.body).session.publication).toBe('PUBLISHED');
      expect(dispatch).not.toHaveBeenCalled();
    } finally {
      dispatch.mockRestore();
    }
    expect(await runsOfCampaign()).toEqual(runs);
  });

  // --- US-4.6: appeals and reports of wrong questions (FR-24, CONTEXT D69) ------------------------------

  describe('US-4.6 appeals and question reports', () => {
    const HOUR = 60 * 60_000;
    const codeOf = (response: { body: unknown }) => ApiErrorSchema.parse(response.body).code;
    const appeal = (answerId: number, as: LoggedIn, reason = 'Tiêu chí 2 chấm thiếu ý.') =>
      as.agent.post(api(`exam-answers/${answerId}/appeal`)).send({ reason });
    const report = (questionId: number, as: LoggedIn, reason = 'Hai phương án cùng đúng.') =>
      as.agent.post(api(`questions/${questionId}/reports`)).send({ reason });
    const resultOf = async (exam: ExamFixture, sessionId: number) =>
      ExamResultSchema.parse((await exam.student.agent.get(api(`exam-sessions/${sessionId}/result`)).expect(200)).body);
    /** 2 of 10 twice: the Grader agrees on a low score. */
    const LOW_AGREE: [Pass, Pass] = [
      [1, 1],
      [1, 1],
    ];
    /** A bank of exactly one MCQ and two essays: every paper of it holds the same three questions. */
    const sameQuestions = () => [mcq('Java', 'EASY', verdict()), essay('SQL', verdict()), essay('SQL', verdict())];
    // BR-03: what CENTER sees of an appeal; nothing of the student.
    const APPEAL_KEYS = [
      ...DETAIL_KEYS,
      'items',
      'total',
      'sessionsToScore',
      'appealId',
      'status',
      'appealReason',
      'requestedAt',
      'oldScore',
      'newScore',
      'resolution',
      'resolvedAt',
      'emptyPart',
      'sTest',
      'sFinal',
      'detail',
      'session',
    ];

    /** A published session: the MCQ right or wrong, two essays graded by the Grader, past testing_end. */
    const published = async (
      exam: ExamFixture,
      taken: TakenExam,
      after: Date,
      passes: [[Pass, Pass], [Pass, Pass]] = [AGREE, AGREE],
    ) => {
      await handOver(exam.campaignId, [{ taken, passes }]);
      clock.set(after);
      expect(await t.app.get(GradingService).finalizeIfReady(taken.sessionId)).toMatchObject({ kind: 'PUBLISHED' });
      return (await sessionRow(t.db, taken.sessionId)).resultsPublishedAt!;
    };

    it('GĐ6 appeal essay within 48h; 400 for MC; 409 after window or duplicate; IDOR 404; role 403', async () => {
      const { testingEnd, after } = window();
      const exam = await fixture({ testingEnd });
      const taken = await takeExam(t, exam, { mcq: 'RIGHT', essays: ['Bài 1', 'Bài 2'] });
      const [first, second] = await essayAnswerIds(taken);
      // No result yet: nothing to appeal.
      expect(codeOf(await appeal(first, exam.student).expect(409))).toBe('APPEAL_WINDOW_CLOSED');
      const publishedAt = await published(exam, taken, after);

      const mcqAnswer = (await answersOf(t, taken.sessionId)).get(taken.mcqId)!.id;
      expect(codeOf(await appeal(mcqAnswer, exam.student).expect(400))).toBe('APPEAL_NOT_ESSAY');
      await appeal(first, await t.loginAs('STUDENT')).expect(404);
      await appeal(first, center).expect(403);
      await appeal(first, await t.loginAs('HR')).expect(403);
      await appeal(first, exam.student, '  ').expect(400);

      // 47:59 after the results: open; 48:01: closed (FakeClock, appeal_window_hours 48).
      clock.set(new Date(publishedAt.getTime() + 48 * HOUR - 60_000));
      const created = ExamAppealSchema.parse((await appeal(first, exam.student).expect(201)).body);
      expect(created).toMatchObject({ status: 'REQUESTED', oldScore: 7, newScore: null, note: null });
      expect(codeOf(await appeal(first, exam.student).expect(409))).toBe('APPEAL_ALREADY_REQUESTED');
      clock.set(new Date(publishedAt.getTime() + 48 * HOUR + 60_000));
      expect(codeOf(await appeal(second, exam.student).expect(409))).toBe('APPEAL_WINDOW_CLOSED');

      expect(await auditEntries(t.db, 'exam_appeal', created.appealId)).toEqual([
        expect.objectContaining({ action: 'APPEAL_REQUESTED', actorKind: 'USER', actorId: exam.student.user.id }),
      ]);
      const essay = (await resultOf(exam, taken.sessionId)).scores!.essays.find((entry) => entry.answerId === first);
      expect(essay?.appeal).toMatchObject({ appealId: created.appealId, status: 'REQUESTED' });
    });

    it('GĐ6 CENTER resolves appeal by criteria with audit old/new; no identity fields; 409 stale row_version; recomputes S_test, S_final and notifies student', async () => {
      const { testingEnd, after } = window();
      const exam = await fixture({ testingEnd });
      const taken = await takeExam(t, exam, { mcq: 'RIGHT', essays: ['Bài 1', 'Bài 2'] });
      const [first] = await essayAnswerIds(taken);
      await published(exam, taken, after);
      const { appealId } = ExamAppealSchema.parse((await appeal(first, exam.student).expect(201)).body);

      const queue = AppealQueueSchema.parse(
        (await center.agent.get(api(`campaigns/${exam.campaignId}/appeals`)).expect(200)).body,
      );
      expect(queue).toEqual({
        items: [
          expect.objectContaining({
            appealId,
            answerId: first,
            sessionId: taken.sessionId,
            questionNo: await questionNo(taken, taken.essayIds[0]),
            maxPoints: 10,
            status: 'REQUESTED',
            oldScore: 7,
            newScore: null,
          }),
        ],
        total: 1,
        sessionsToScore: [],
      });
      await (await t.loginAs('HR')).agent.get(api(`campaigns/${exam.campaignId}/appeals`)).expect(403);
      const detailBody = (await center.agent.get(api(`exam-answers/${first}/appeal`)).expect(200)).body as unknown;
      const detail = AppealDetailSchema.parse(detailBody);
      expect(detail).toMatchObject({ appealId, status: 'REQUESTED', oldScore: 7, resolution: null, reasons: [] });
      const [student] = await t.db.select().from(students).where(eq(students.id, exam.studentId));
      for (const body of [queue, detailBody]) {
        expect([...keysOf(body)].filter((key) => !APPEAL_KEYS.includes(key))).toEqual([]);
        expect(JSON.stringify(body)).not.toContain(student!.fullName);
      }

      const resolve = (rowVersion: number) =>
        center.agent.post(api(`exam-answers/${first}/appeal/resolution`)).send({
          rowVersion,
          criteria: [
            { index: 0, points: 4 },
            { index: 1, points: 6 },
          ],
          note: 'Đã xem lại tiêu chí 2.',
        });
      expect(codeOf(await resolve(detail.rowVersion + 1).expect(409))).toBe('ROW_VERSION_CONFLICT');
      const resolved = AppealResolutionResultSchema.parse((await resolve(detail.rowVersion).expect(200)).body);
      // Essay 10 of 10 and 7 of 10: B = 85, S_test = 60 + 0.4 × 85 = 94; S_final = 0.4 × 70 + 0.6 × 94.
      expect(resolved.session).toEqual({ sTest: 94, sFinal: 84.4 });
      expect(resolved.detail).toMatchObject({ status: 'RESOLVED', resolution: { newScore: 10, note: 'Đã xem lại tiêu chí 2.' } });
      expect(codeOf(await resolve(resolved.detail.rowVersion).expect(409))).toBe('APPEAL_ALREADY_RESOLVED');

      expect((await answersOf(t, taken.sessionId)).get(taken.essayIds[0])!.finalScore).toBe(10);
      expect(await sessionRow(t.db, taken.sessionId)).toMatchObject({ sTest: 94, scoreB: 85 });
      expect(await preferenceRow(exam.preferenceId)).toMatchObject({ status: 'TEST_GRADED', sFinal: 84.4 });
      const [regraded] = (await auditEntries(t.db, 'exam_answer', first)).filter(
        (entry) => entry.action === 'EXAM_ANSWER_REGRADED_ON_APPEAL',
      );
      expect(regraded).toMatchObject({ before: { finalScore: 7 }, after: { appealId, finalScore: 10 } });
      expect((await auditEntries(t.db, 'exam_session', taken.sessionId)).find((entry) => entry.action === 'EXAM_REGRADED')).toMatchObject({
        action: 'EXAM_REGRADED',
        reason: 'APPEAL_RESOLVED',
        before: { sTest: 88 },
        after: { sTest: 94, sFinal: 84.4 },
      });
      const [notice] = await notificationsOfType(t.db, 'APPEAL_RESOLVED', exam.student.user.id);
      expect(notice).toMatchObject({ channels: ['IN_APP'], payload: { sessionId: taken.sessionId, oldScore: 7, newScore: 10, maxPoints: 10 } });

      const essay = (await resultOf(exam, taken.sessionId)).scores!.essays.find((entry) => entry.answerId === first);
      expect(essay).toMatchObject({ points: 10, criteria: [], appeal: { status: 'RESOLVED', newScore: 10, note: 'Đã xem lại tiêu chí 2.' } });
    });

    it('GĐ6 student reports own question once; 404 for foreign question; no answer key in response', async () => {
      const exam = await fixture();
      const taken = await takeExam(t, exam, { mcq: 'RIGHT', essays: ['Bài 1', null] }, { submit: false });
      const other = await fixture();
      const foreign = await takeExam(t, other, { mcq: null, essays: [null, null] }, { submit: false });

      // While taking the test.
      const body = (await report(taken.mcqId, exam.student).expect(201)).body as unknown;
      expect(MyQuestionReportSchema.parse(body)).toMatchObject({ questionId: taken.mcqId, status: 'OPEN', resolutionNote: null });
      expect([...keysOf(body)].filter((key) => /answer|correct|rubric|explanation|sample/i.test(key))).toEqual([]);
      expect(codeOf(await report(taken.mcqId, exam.student).expect(409))).toBe('QUESTION_ALREADY_REPORTED');
      await report(foreign.mcqId, exam.student).expect(404);
      await report(taken.mcqId, await t.loginAs('STUDENT')).expect(404);
      await report(taken.mcqId, center).expect(403);
      await report(taken.essayIds[0], exam.student, '').expect(400);

      const paper = ExamPaperSchema.parse((await exam.student.agent.get(api(`exam-sessions/${taken.sessionId}`)).expect(200)).body);
      expect(paper.reportedQuestionIds).toEqual([taken.mcqId]);
    });

    it('GĐ6 reject closes report; accept retires question, bumps bank version, closes open reports; regrade all affected sessions idempotent with notifications', async () => {
      const { testingEnd, after } = window();
      const firstExam = await fixture({ testingEnd, drafts: sameQuestions() });
      const secondExam = await addStudentForJd(t, firstExam);
      const a = await takeExam(t, firstExam, { mcq: 'RIGHT', essays: ['Bài 1', 'Bài 2'] });
      const b = await takeExam(t, secondExam, { mcq: 'WRONG', essays: ['Bài 3', 'Bài 4'] });
      const [low] = a.essayIds;
      // Both papers hold the same questions, maybe in another order.
      expect(new Set(b.essayIds)).toEqual(new Set(a.essayIds));
      const lowOf = (taken: TakenExam): [[Pass, Pass], [Pass, Pass]] =>
        taken.essayIds.indexOf(low) === 0 ? [LOW_AGREE, AGREE] : [AGREE, LOW_AGREE];
      await handOver(firstExam.campaignId, [
        { taken: a, passes: lowOf(a) },
        { taken: b, passes: lowOf(b) },
      ]);
      clock.set(after);
      for (const taken of [a, b]) {
        expect(await t.app.get(GradingService).finalizeIfReady(taken.sessionId)).toMatchObject({ kind: 'PUBLISHED' });
      }
      // Essays 2 and 7 of 10: B = 45; S_test 60 + 18 = 78 with the MCQ right, 18 without.
      expect((await sessionRow(t.db, a.sessionId)).sTest).toBe(78);
      expect((await sessionRow(t.db, b.sessionId)).sTest).toBe(18);

      const r1 = MyQuestionReportSchema.parse((await report(a.mcqId, firstExam.student).expect(201)).body);
      const r3 = MyQuestionReportSchema.parse((await report(low, secondExam.student).expect(201)).body);
      await report(low, firstExam.student).expect(201);
      const queue = QuestionReportQueueSchema.parse(
        (await center.agent.get(api(`campaigns/${firstExam.campaignId}/question-reports`)).expect(200)).body,
      );
      expect(queue.items.map((item) => [item.id, item.openCount])).toEqual([
        [low, 2],
        [a.mcqId, 1],
      ]);
      expect(queue.items[1]).toMatchObject({ type: 'MCQ', correctOption: 1 });
      expect(JSON.stringify(queue)).not.toMatch(/studentId|fullName|studentCode/);
      const rowVersionOf = (reportId: number) =>
        queue.items.flatMap((item) => item.reports).find((entry) => entry.reportId === reportId)!.rowVersion;

      // Rejected with a note for the student.
      const reject = (note: string) =>
        center.agent.post(api(`question-reports/${r1.reportId}/reject`)).send({ rowVersion: rowVersionOf(r1.reportId), note });
      await reject('').expect(400);
      expect(QuestionReportDecisionSchema.parse((await reject('Đáp án B là đáp án duy nhất đúng.').expect(200)).body)).toMatchObject({
        status: 'REJECTED',
        questionStatus: 'VALIDATED',
        closedReports: 1,
      });
      expect(codeOf(await reject('Lần hai').expect(409))).toBe('QUESTION_REPORT_ALREADY_RESOLVED');
      const [rejectedNotice] = await notificationsOfType(t.db, 'QUESTION_REPORT_RESOLVED', firstExam.student.user.id);
      expect(rejectedNotice).toMatchObject({ payload: { sessionId: a.sessionId, accepted: false } });

      // Accepted: the question is retired, both open reports close, both papers are graded again.
      const [bankBefore] = await t.db.select().from(questionBanks).where(eq(questionBanks.id, firstExam.bankId!));
      const accepted = QuestionReportDecisionSchema.parse(
        (await center.agent.post(api(`question-reports/${r3.reportId}/accept`)).send({ rowVersion: rowVersionOf(r3.reportId) }).expect(200))
          .body,
      );
      expect(accepted).toEqual({
        reportId: r3.reportId,
        status: 'ACCEPTED',
        questionId: low,
        questionStatus: 'RETIRED',
        bankVersion: bankBefore!.version + 1,
        closedReports: 2,
        regradedSessions: 2,
      });
      expect(
        (await auditEntries(t.db, 'question_bank', firstExam.bankId!)).filter((entry) => entry.action === 'QUESTION_BANK_VERSIONED'),
      ).toHaveLength(1);
      // B is the other essay alone, 7 of 10: S_test 60 + 28 = 88 and 28; S_final 0.4 × 70 + 0.6 × S_test.
      expect(await sessionRow(t.db, a.sessionId)).toMatchObject({ sTest: 88, scoreB: 70, excludedQuestionIds: [low] });
      expect(await sessionRow(t.db, b.sessionId)).toMatchObject({ sTest: 28, excludedQuestionIds: [low] });
      expect(await preferenceRow(firstExam.preferenceId)).toMatchObject({ sFinal: 80.8 });
      expect(await preferenceRow(secondExam.preferenceId)).toMatchObject({ sFinal: 44.8 });

      // Run again: nothing changes, nobody is told twice.
      expect(await t.app.get(RegradeService).regradeQuestion(low)).toBe(0);
      expect(await t.app.get(RegradeService).regradeSession(a.sessionId)).toBe('UNCHANGED');
      for (const [exam, oldSTest, newSTest] of [
        [firstExam, 78, 88],
        [secondExam, 18, 28],
      ] as const) {
        const notices = await notificationsOfType(t.db, 'EXAM_REGRADED', exam.student.user.id);
        expect(notices.map((notice) => notice.payload)).toEqual([expect.objectContaining({ oldSTest, newSTest })]);
        const decided = await notificationsOfType(t.db, 'QUESTION_REPORT_RESOLVED', exam.student.user.id);
        expect(decided.map((notice) => (notice.payload as { accepted: boolean }).accepted)).toContain(true);
      }
      const result = await resultOf(firstExam, a.sessionId);
      expect(result.scores).toMatchObject({ sTest: 88, uncountedPart: null, awaitingReview: false });
      expect(result.scores!.questions.find((question) => question.questionId === low)).toMatchObject({
        counted: false,
        report: { status: 'ACCEPTED' },
      });
    });

    it('GĐ6 empty part flagged for CENTER, held, then scored by the other part alone', async () => {
      const { testingEnd, after } = window();
      const exam = await fixture({ testingEnd });
      const taken = await takeExam(t, exam, { mcq: 'RIGHT', essays: ['Bài 1', 'Bài 2'] });
      await published(exam, taken, after);
      const filed = MyQuestionReportSchema.parse((await report(taken.mcqId, exam.student).expect(201)).body);
      const holds = t.app.get(AppealHolds);
      // An open report holds the session back (AC-7).
      expect(await holds.heldSessionIds([taken.sessionId])).toEqual(new Set([taken.sessionId]));
      const [row] = (
        QuestionReportQueueSchema.parse((await center.agent.get(api(`campaigns/${exam.campaignId}/question-reports`)).expect(200)).body)
      ).items;
      await center.agent
        .post(api(`question-reports/${filed.reportId}/accept`))
        .send({ rowVersion: row!.reports[0]!.rowVersion })
        .expect(200);

      // Part A held its only question: the scores stand, the session waits for CENTER.
      expect(await sessionRow(t.db, taken.sessionId)).toMatchObject({ sTest: 88, emptyPart: 'A', emptyPartResolvedAt: null });
      expect(await holds.heldSessionIds([taken.sessionId])).toEqual(new Set([taken.sessionId]));
      expect(await t.app.get(RegradeService).regradeSession(taken.sessionId)).toBe('UNCHANGED');
      const queue = AppealQueueSchema.parse((await center.agent.get(api(`campaigns/${exam.campaignId}/appeals`)).expect(200)).body);
      expect(queue.sessionsToScore).toEqual([expect.objectContaining({ sessionId: taken.sessionId, emptyPart: 'A', sTest: 88 })]);
      expect((await resultOf(exam, taken.sessionId)).scores).toMatchObject({ awaitingReview: true, uncountedPart: null });

      const score = (rowVersion: number) =>
        center.agent.post(api(`exam-sessions/${taken.sessionId}/score-remaining-part`)).send({ rowVersion });
      const { rowVersion } = queue.sessionsToScore[0]!;
      expect(codeOf(await score(rowVersion + 1).expect(409))).toBe('ROW_VERSION_CONFLICT');
      // Part B alone: 7 and 7 of 10, S_test 70; S_final 0.4 × 70 + 0.6 × 70.
      expect(ScoreRemainingPartResultSchema.parse((await score(rowVersion).expect(200)).body)).toEqual({
        sessionId: taken.sessionId,
        sTest: 70,
        sFinal: 70,
      });
      const current = await sessionRow(t.db, taken.sessionId);
      expect(codeOf(await score(current.rowVersion).expect(409))).toBe('EXAM_NOTHING_TO_SCORE');
      expect(await holds.heldSessionIds([taken.sessionId])).toEqual(new Set());
      expect((await resultOf(exam, taken.sessionId)).scores).toMatchObject({ sTest: 70, partA: 0, uncountedPart: 'A', awaitingReview: false });

      // Then part B loses its questions too: nothing is left to count, so the scores stand and
      // nothing holds the session (it used to wait on part B for good, CENTER unable to clear it).
      await t.db.update(questions).set({ status: 'RETIRED' }).where(inArray(questions.id, taken.essayIds));
      expect(await t.app.get(RegradeService).regradeAll()).toEqual([]);
      expect(await holds.heldSessionIds([taken.sessionId])).toEqual(new Set());
      expect(await sessionRow(t.db, taken.sessionId)).toMatchObject({ sTest: 70, emptyPart: 'A' });
    });
  });
});
