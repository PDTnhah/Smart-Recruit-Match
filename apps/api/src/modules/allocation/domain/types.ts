// Data of the allocation engine (US-5.1, ARCHITECTURE › Allocation Engine). Plain values only: the
// engine knows no DB row, campaign or clock, so its result depends on its input alone
// (AGENTS › Invariant 9).

export type StudentId = string;
export type JdId = string;

export interface AllocationInput {
  /**
   * Valid preferences of each student, NV1 first. The caller has already applied BR-07 (hard
   * conditions, θ_cv, θ_test) and removed pairs that ended (BR-12).
   */
  preferences: ReadonlyMap<StudentId, readonly JdId[]>;
  /** C_j of the round (`computeCapacity`). A JD missing here has capacity 0. */
  capacity: ReadonlyMap<JdId, number>;
  /**
   * Negative when `a` ranks above `b` at `jd`. Returns 0 for `(jd, a, a)` and never for two
   * different students. May throw for a pair it cannot rank: the engine asks `(jd, a, a)` for every
   * preference before running, so `buildCompareAt` rejects a missing rank key up front.
   */
  compareAt: (jd: JdId, a: StudentId, b: StudentId) => number;
}

/** Nominations of one round. */
export interface AllocationResult {
  /** Every JD of `capacity`, in JdId order; each list best-ranked first. */
  held: Map<JdId, StudentId[]>;
  /** Students who hold no JD after trying every preference (the waiting list), in StudentId order. */
  unassigned: StudentId[];
}

/** What a JD ranks a student by. Scores are integers ×100 (`toCentiScore`). */
export interface RankKey {
  /** BR-16: a demoted student ranks after every student who is not. */
  demoted: boolean;
  sFinal: number;
  sTest: number;
  sCv: number;
  /** 4-point GPA ×100; null when the CV has none, which ranks after any GPA (CONTEXT D63). */
  gpa: number | null;
  /** Epoch ms of the test submitted for this JD, passed in by the caller. */
  submittedAt: number;
  /** Unique per student; the last tie-break, smaller first in code-unit order (CONTEXT D63). */
  studentCode: string;
}

/**
 * Input of the global assignment (US-5.9, CONTEXT D77): the same as Deferred Acceptance, plus the
 * scores of each pair, which the objective adds up. `buildRankKeyAt` gives it from the rank keys.
 */
export interface GlobalAssignmentInput extends AllocationInput {
  /** The key of a pair of `preferences`; may throw for any other pair, as `buildRankKeyAt` does. */
  rankKeyAt: (jd: JdId, student: StudentId) => RankKey;
}

/**
 * A score pair compared lexicographically: S_final ×100 first, then S_test ×100 (the first
 * tie-break of PRD › Điểm tổng hợp). The weight of a pair, a dual price and the objective are all
 * of this kind, so ties on S_final are settled by S_test without any scaling that could overflow.
 */
export interface Price {
  sFinal: number;
  sTest: number;
}

/**
 * Dual prices of a global assignment, the certificate `checkOptimality` reads. Students who are not
 * demoted are assigned first, on the full capacity (phase 1); demoted students then take the seats
 * left (phase 2, BR-16), so each phase has its own JD prices.
 */
export interface AssignmentDuals {
  /** u_i of every student of `preferences`, in the phase of the student. */
  students: Map<StudentId, Price>;
  /** p_j of phase 1, for every JD of `capacity`. */
  jds: Map<JdId, Price>;
  /** p_j of phase 2, for every JD of `capacity`. */
  demotedJds: Map<JdId, Price>;
}

export interface GlobalAssignmentResult extends AllocationResult {
  /** Σ of the weights of the held pairs. */
  objective: Price;
  duals: AssignmentDuals;
}
