/** Audit actions written by the assessment module (US-4.1, US-4.2, CONTEXT D49, D50). */
export const ASSESSMENT_AUDIT_ACTIONS = {
  /** A JD got its question bank with the default blueprint; after is `{ jdId, jdVersion, blueprint }`. */
  QUESTION_BANK_CREATED: 'QUESTION_BANK_CREATED',
  /** CENTER changed the blueprint; before and after are `{ blueprint }`. */
  EXAM_BLUEPRINT_UPDATED: 'EXAM_BLUEPRINT_UPDATED',
  /** A generation job was started for the bank; after is `{ runId, jobId }`. */
  QUESTION_GENERATION_STARTED: 'QUESTION_GENERATION_STARTED',
  /** CENTER sent the unchecked questions to the Validator (US-4.10 AC-2); after is `{ runId, jobId, draftCount }`. */
  QUESTION_VALIDATION_STARTED: 'QUESTION_VALIDATION_STARTED',
  /**
   * A question of the locked bank was retired (US-4.2 AC-7); before is `{ version }`, after is
   * `{ version, questionId }`. Locking itself is the bank's TRANSITION entry.
   */
  QUESTION_BANK_VERSIONED: 'QUESTION_BANK_VERSIONED',
  /**
   * HR or CENTER gave a verdict on a question of the review sample (US-4.9 AC-3); entity the
   * question, after is `{ reviewId, bankId, bankVersion, verdict, reason }`. An ERROR's retirement
   * is the question's own TRANSITION entry.
   */
  QUESTION_REVIEWED: 'QUESTION_REVIEWED',
  /**
   * CENTER or HR added questions by hand to the bank (US-4.13 AC-1, AC-5), from the form or a
   * file: one entry per save; after is `{ origin, fileName, count, questionIds }`.
   */
  QUESTIONS_ADDED_MANUALLY: 'QUESTIONS_ADDED_MANUALLY',
  /**
   * A student started the test of a preference (US-4.3 AC-1); after is `{ preferenceId, bankId,
   * bankVersion, seed, deadlineAt }`. Closing the session is its TRANSITION entry.
   */
  EXAM_SESSION_STARTED: 'EXAM_SESSION_STARTED',
  /**
   * Closed sessions of a campaign were sent to the Grader (US-4.4 AC-2); entity the run, after is
   * `{ campaignId, jobId, sessionCount }`.
   */
  ESSAY_GRADING_DISPATCHED: 'ESSAY_GRADING_DISPATCHED',
  /**
   * The results of a session were computed and published (US-4.4 AC-11); after is `{ scoreA,
   * scoreB, sTest, preferenceId, sFinal }`. The preference's move is its own TRANSITION entry.
   */
  EXAM_RESULTS_PUBLISHED: 'EXAM_RESULTS_PUBLISHED',
  /**
   * CENTER graded an essay the Grader handed over (US-4.5 AC-3, CONTEXT D54); entity the answer,
   * before is `{ finalScore: null, rowVersion }`, after is `{ sessionId, questionId, finalScore,
   * criteria, note, rowVersion }`.
   */
  EXAM_ANSWER_GRADED_MANUALLY: 'EXAM_ANSWER_GRADED_MANUALLY',
  /**
   * A student appealed an essay (US-4.6 AC-1); entity the appeal, after is `{ answerId, sessionId,
   * questionId, oldScore, reason }`. Its resolution is the appeal's TRANSITION entry.
   */
  APPEAL_REQUESTED: 'APPEAL_REQUESTED',
  /**
   * CENTER graded an appealed essay again (US-4.6 AC-2); entity the answer, before is `{ finalScore,
   * rowVersion }`, after is `{ appealId, finalScore, criteria, note, rowVersion }`.
   */
  EXAM_ANSWER_REGRADED_ON_APPEAL: 'EXAM_ANSWER_REGRADED_ON_APPEAL',
  /** A student reported a question (US-4.6 AC-4); entity the report, after is `{ questionId, sessionId, reason }`. */
  QUESTION_REPORTED: 'QUESTION_REPORTED',
  /**
   * The published scores of a session were computed again (US-4.6 AC-3, AC-6): after an appeal, a
   * retired question, or CENTER scoring one part alone; entity the session, before and after are
   * `{ scoreA, scoreB, sTest, excludedQuestionIds, uncountedPart, sFinal }`, `reason` the cause.
   */
  EXAM_REGRADED: 'EXAM_REGRADED',
  /**
   * Retired questions left a part of the paper that weighs something without a question (US-4.6
   * AC-6); entity the session, after is `{ emptyPart, retiredQuestionIds }`. The scores stand.
   */
  EXAM_REGRADE_HELD: 'EXAM_REGRADE_HELD',
} as const;

/** Audit entity of an appeal, its `entity_id` the appeal id; also `appealMachine.name`. */
export const APPEAL_ENTITY = 'exam_appeal';

/** Audit entity of a question report, its `entity_id` the report id; also `questionReportMachine.name`. */
export const QUESTION_REPORT_ENTITY = 'question_report';

/** Audit entity of a question bank, its `entity_id` the bank id; also `questionBankMachine.name`. */
export const QUESTION_BANK_ENTITY = 'question_bank';

/** Audit entity of an exam session, its `entity_id` the session id; also `examSessionMachine.name`. */
export const EXAM_SESSION_ENTITY = 'exam_session';

/** Audit entity of an essay grading run (US-4.4), its `entity_id` the run id. */
export const ESSAY_GRADING_RUN_ENTITY = 'essay_grading_run';

/** Audit entity of an exam answer (US-4.5), its `entity_id` `exam_answers.id`. */
export const EXAM_ANSWER_ENTITY = 'exam_answer';
