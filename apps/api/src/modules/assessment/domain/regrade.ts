import { EXAM_PART_OF_TYPE, EXAM_PARTS, type ExamPart, type StoredSkillScore } from '@srm/shared';
import {
  computeParts,
  computeSinglePart,
  computeSkillScores,
  computeSTest,
  type FinalScoresX100,
  type PartWeights,
  type ScoredQuestion,
} from './scoring.js';

// Scores of a paper without its retired questions (US-4.6 AC-6, CONTEXT D69). Pure. A retired
// question leaves both the numerator and the denominator of its part: the part's other questions
// share its weight. A part that weighs something and has no question left cannot be scored by
// code: the scores stand as they were until CENTER chooses to score the paper by the other part
// alone (`resolvedEmptyPart`). A part that weighs 0 and has no question left simply drops out.
// A paper with no question left at all cannot be scored either, and there is nothing for CENTER to
// choose: its scores stand as they are, and nothing holds the session.

export interface SessionScoringInput {
  /** The paper as drawn, parts A and B. */
  paper: readonly ScoredQuestion[];
  /** Questions of the bank retired by now; those of the paper are left out. */
  retiredIds: ReadonlySet<number>;
  weights: PartWeights;
  scores: FinalScoresX100;
  /** The empty part CENTER chose to leave out (`exam_sessions.empty_part` once resolved). */
  resolvedEmptyPart: ExamPart | null;
}

export type SessionScoring =
  | {
      kind: 'SCORED';
      /** Questions of the paper the scores leave out, in paper order. */
      excludedIds: number[];
      scoreAX100: number;
      scoreBX100: number;
      sTestX100: number;
      skillScores: StoredSkillScore[];
      /** The part S_test leaves out (scored 0), null when both count. */
      uncountedPart: ExamPart | null;
    }
  | {
      /** `part` weighs something and has no question left, and CENTER has not decided on it. */
      kind: 'EMPTY_PART';
      part: ExamPart;
      excludedIds: number[];
    }
  | {
      /** Every question of the paper is retired: the scores stand as they are. */
      kind: 'NOTHING_LEFT';
      excludedIds: number[];
    };

/** The scores of the paper without its retired questions. */
export function scoreSession(input: SessionScoringInput): SessionScoring {
  const { paper, retiredIds, weights, scores, resolvedEmptyPart } = input;
  const excludedIds = paper.filter((question) => retiredIds.has(question.questionId)).map((question) => question.questionId);
  const counted = paper.filter((question) => !retiredIds.has(question.questionId));
  const emptyParts = EXAM_PARTS.filter((part) => !counted.some((question) => EXAM_PART_OF_TYPE[question.type] === part));

  if (emptyParts.length === 0) {
    return {
      kind: 'SCORED',
      excludedIds,
      ...computeParts(counted, scores),
      sTestX100: computeSTest(counted, weights, scores),
      skillScores: computeSkillScores(counted, weights, scores),
      uncountedPart: null,
    };
  }
  if (counted.length === 0) return { kind: 'NOTHING_LEFT', excludedIds };
  const blocking = emptyParts.find((part) => weights[part] > 0 && part !== resolvedEmptyPart);
  if (blocking !== undefined) return { kind: 'EMPTY_PART', part: blocking, excludedIds };
  const uncountedPart = emptyParts[0]!;
  const single = computeSinglePart(counted, scores);
  return {
    kind: 'SCORED',
    excludedIds,
    scoreAX100: uncountedPart === 'A' ? 0 : single.scoreX100,
    scoreBX100: uncountedPart === 'B' ? 0 : single.scoreX100,
    sTestX100: single.scoreX100,
    skillScores: single.skillScores,
    uncountedPart,
  };
}

/** The scores published with a session's results (US-4.4 AC-8, US-4.6 AC-6). */
export interface PublishedScores {
  scoreAX100: number;
  scoreBX100: number;
  sTestX100: number;
  skillScores: StoredSkillScore[];
  /** The questions the scores leave out (`exam_sessions.excluded_question_ids`). */
  excludedIds: number[];
  /** The part waiting for CENTER (`exam_sessions.empty_part`), null when none. */
  emptyPart: ExamPart | null;
}

/**
 * The scores to publish (CONTEXT D69): those of {@link scoreSession} before any CENTER decision;
 * while a part waits for CENTER, or when no question is left, those of the whole paper with its
 * retired questions. Grading decides on NEAR_THRESHOLD from the same S_test (US-4.4 AC-6).
 */
export function scoresToPublish(input: Omit<SessionScoringInput, 'resolvedEmptyPart'>): PublishedScores {
  const scoring = scoreSession({ ...input, resolvedEmptyPart: null });
  if (scoring.kind === 'SCORED') {
    const { scoreAX100, scoreBX100, sTestX100, skillScores, excludedIds } = scoring;
    return { scoreAX100, scoreBX100, sTestX100, skillScores, excludedIds, emptyPart: null };
  }
  const { paper, weights, scores } = input;
  return {
    ...computeParts(paper, scores),
    sTestX100: computeSTest(paper, weights, scores),
    skillScores: computeSkillScores(paper, weights, scores),
    excludedIds: [],
    emptyPart: scoring.kind === 'EMPTY_PART' ? scoring.part : null,
  };
}
