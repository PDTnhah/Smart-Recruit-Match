import { scoreSession, type SessionScoringInput, scoresToPublish } from '../regrade.js';
import type { ScoredQuestion } from '../scoring.js';

// US-4.6 AC-6 (CONTEXT D69, AGENTS › Invariant 9): a retired question leaves both the numerator and
// the denominator of its part; a part that weighs something and has no question left waits for
// CENTER, who may score the paper by the other part alone.

const mcq = (questionId: number, skill = 'SQL'): ScoredQuestion => ({ questionId, type: 'MCQ', skill, maxPoints: 1 });
const essay = (questionId: number, maxPoints: number): ScoredQuestion => ({ questionId, type: 'ESSAY', skill: 'SQL', maxPoints });

/** 10 MCQ (ids 1–10, 9 and 10 on Git) and two essays: 11 worth 10 points, 12 worth 5. */
const PAPER: ScoredQuestion[] = [
  ...Array.from({ length: 8 }, (_, i) => mcq(i + 1)),
  mcq(9, 'Git'),
  mcq(10, 'Git'),
  essay(11, 10),
  essay(12, 5),
];

/** MCQ 1–7 right; essay 11 scored 6 / 10, essay 12 scored 3.5 / 5. S_test 60·0.7 + 40·0.65 = 68. */
const SCORES = new Map<number, number>([
  ...Array.from({ length: 10 }, (_, i): [number, number] => [i + 1, i < 7 ? 100 : 0]),
  [11, 600],
  [12, 350],
]);

const input = (retired: number[], extra: Partial<SessionScoringInput> = {}): SessionScoringInput => ({
  paper: PAPER,
  retiredIds: new Set(retired),
  weights: { A: 60, B: 40 },
  scores: SCORES,
  resolvedEmptyPart: null,
  ...extra,
});

describe('GĐ6 regrade without retired questions (US-4.6 AC-6)', () => {
  it('GĐ6 nothing retired on the paper: the scores of US-4.4', () => {
    expect(scoreSession(input([99]))).toMatchObject({
      kind: 'SCORED',
      excludedIds: [],
      scoreAX100: 7000,
      scoreBX100: 6500,
      sTestX100: 6800,
      uncountedPart: null,
    });
  });

  it('GĐ6 removed question excluded from part numerator and denominator', () => {
    // A wrong MCQ out: 7 of 9 right, 60·7/9 + 26 = 72.67.
    expect(scoreSession(input([8]))).toMatchObject({ excludedIds: [8], scoreAX100: 7778, sTestX100: 7267 });
    // A right MCQ out: 6 of 9, 40 + 26 = 66.
    expect(scoreSession(input([1]))).toMatchObject({ scoreAX100: 6667, sTestX100: 6600 });
    // An essay out: part B is essay 12 alone, 0.7; 42 + 28 = 70.
    expect(scoreSession(input([11]))).toMatchObject({ excludedIds: [11], scoreBX100: 7000, sTestX100: 7000 });
    // The skill map follows: Git (9, 10, both wrong) out, SQL scores what is left.
    const withoutGit = scoreSession(input([9, 10]));
    expect(withoutGit.kind === 'SCORED' && withoutGit.skillScores.map((entry) => entry.skill)).toEqual(['SQL']);
  });

  it('GĐ6 empty part flagged, not scored, until CENTER scores the other part alone', () => {
    expect(scoreSession(input([11, 12]))).toEqual({ kind: 'EMPTY_PART', part: 'B', excludedIds: [11, 12] });
    expect(scoreSession(input([11, 12], { resolvedEmptyPart: 'B' }))).toEqual({
      kind: 'SCORED',
      excludedIds: [11, 12],
      scoreAX100: 7000,
      scoreBX100: 0,
      sTestX100: 7000,
      skillScores: [
        { skill: 'Git', scoreX100: 0 },
        { skill: 'SQL', scoreX100: 8750 },
      ],
      uncountedPart: 'B',
    });
  });

  it('GĐ6 an empty part of weight 0 drops out', () => {
    expect(scoreSession(input([11, 12], { weights: { A: 100, B: 0 } }))).toMatchObject({
      kind: 'SCORED',
      sTestX100: 7000,
      uncountedPart: 'B',
    });
  });

  it('GĐ6 nothing left on the paper, even after CENTER scored one part: the scores stand, nothing waits', () => {
    // Was EMPTY_PART for the other part, which CENTER could never clear: the session stayed held.
    const everything = PAPER.map((question) => question.questionId);
    expect(scoreSession(input(everything, { resolvedEmptyPart: 'B' }))).toEqual({ kind: 'NOTHING_LEFT', excludedIds: everything });
    expect(scoreSession(input(everything))).toMatchObject({ kind: 'NOTHING_LEFT' });
    const { paper, retiredIds, weights, scores } = input(everything);
    expect(scoresToPublish({ paper, retiredIds, weights, scores })).toMatchObject({ sTestX100: 6800, excludedIds: [], emptyPart: null });
  });
});
