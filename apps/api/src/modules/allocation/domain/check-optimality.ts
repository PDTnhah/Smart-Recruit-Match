// Checks a global assignment after every run (US-5.9 AC-4, CONTEXT D77; AGENTS › Invariant 9), the
// way `checkStability` checks Deferred Acceptance. It does not trust the solver: it reads the
// nominations and the dual prices the solver returned and checks the LP optimality conditions.
//
// For max Σ w_ij x_ij with Σ_j x_ij ≤ 1 and Σ_i x_ij ≤ C_j, nominations are optimal when prices
// u_i (students) and p_j (JDs) exist with: u, p ≥ 0; u_i + p_j ≥ w_ij for every pair; equality on
// every held pair; u_i = 0 for a student who holds nothing; p_j = 0 for a JD with a free seat. The
// constraint matrix is totally unimodular, so this proves no other assignment has a larger total.
// Each phase is checked on its own: students who are not demoted on C_j, demoted students on the
// seats phase 1 left (BR-16).

import { assertCapacity } from './capacity.js';
import { compareCodeUnits } from './compare.js';
import { comparePrice, weightOf } from './global-assignment.js';
import type { AssignmentDuals, GlobalAssignmentInput, JdId, Price, StudentId } from './types.js';

export type OptimalityViolation =
  | { type: 'OVER_CAPACITY'; jd: JdId; held: number; capacity: number }
  | { type: 'NOT_IN_PREFERENCES'; student: StudentId; jd: JdId }
  | { type: 'DUPLICATE_ASSIGNMENT'; student: StudentId; jds: JdId[] }
  /** A price below zero; `jd` null for a student's price, `student` null for a JD's. */
  | { type: 'NEGATIVE_PRICE'; student: StudentId | null; jd: JdId | null }
  /** u_i + p_j < w_ij: the prices do not show that holding this pair cannot raise the total. */
  | { type: 'UNDERPRICED_PAIR'; student: StudentId; jd: JdId }
  /** u_i + p_j > w_ij on a held pair. */
  | { type: 'SLACK_ON_HELD'; student: StudentId; jd: JdId }
  /** u_i > 0 for a student who holds nothing. */
  | { type: 'PRICED_UNASSIGNED'; student: StudentId }
  /** p_j > 0 while the JD has a free seat in that phase. */
  | { type: 'PRICED_FREE_SEAT'; jd: JdId; demoted: boolean };

export interface OptimalityReport {
  ok: boolean;
  /** Feasibility by JD in JdId order, then prices by student in StudentId order, then by JD. */
  violations: OptimalityViolation[];
}

const ZERO: Price = { sFinal: 0, sTest: 0 };
const add = (a: Price, b: Price): Price => ({ sFinal: a.sFinal + b.sFinal, sTest: a.sTest + b.sTest });

/** Throws `InvalidAllocationInputError` for a capacity that is not a non-negative integer. */
export function checkOptimality(
  input: GlobalAssignmentInput,
  result: { held: ReadonlyMap<JdId, readonly StudentId[]> },
  duals: AssignmentDuals,
): OptimalityReport {
  assertCapacity(input.capacity);
  const preferencesOf = (student: StudentId) => input.preferences.get(student) ?? [];
  const isDemoted = (student: StudentId) => preferencesOf(student).some((jd) => input.rankKeyAt(jd, student).demoted);
  const violations: OptimalityViolation[] = [];

  // Feasibility, as checkStability reports it.
  const assigned = new Map<StudentId, JdId[]>();
  const heldIn = new Map<JdId, { regular: number; demoted: number }>();
  for (const jd of [...result.held.keys()].sort(compareCodeUnits)) {
    const list = result.held.get(jd) ?? [];
    const capacity = input.capacity.get(jd) ?? 0;
    if (list.length > capacity) violations.push({ type: 'OVER_CAPACITY', jd, held: list.length, capacity });
    const count = { regular: 0, demoted: 0 };
    for (const student of list) {
      assigned.set(student, [...(assigned.get(student) ?? []), jd]);
      if (preferencesOf(student).includes(jd) && isDemoted(student)) count.demoted += 1;
      else count.regular += 1;
    }
    heldIn.set(jd, count);
  }
  /** Seats of a JD in a phase: C_j for phase 1, what phase 1 left for phase 2. */
  const seatsOf = (jd: JdId, demoted: boolean) => {
    const capacity = input.capacity.get(jd) ?? 0;
    return demoted ? Math.max(0, capacity - (heldIn.get(jd)?.regular ?? 0)) : capacity;
  };
  const priceOf = (jd: JdId, demoted: boolean) => (demoted ? duals.demotedJds : duals.jds).get(jd) ?? ZERO;

  const students = [...new Set([...input.preferences.keys(), ...assigned.keys()])].sort(compareCodeUnits);
  for (const student of students) {
    const jds = assigned.get(student) ?? [];
    if (jds.length > 1) violations.push({ type: 'DUPLICATE_ASSIGNMENT', student, jds });
    for (const jd of jds) {
      if (!preferencesOf(student).includes(jd)) violations.push({ type: 'NOT_IN_PREFERENCES', student, jd });
    }
  }

  for (const student of students) {
    const demoted = isDemoted(student);
    const u = duals.students.get(student) ?? ZERO;
    if (comparePrice(u, ZERO) < 0) violations.push({ type: 'NEGATIVE_PRICE', student, jd: null });
    const holds = assigned.get(student) ?? [];
    if (holds.length === 0 && comparePrice(u, ZERO) > 0) violations.push({ type: 'PRICED_UNASSIGNED', student });
    for (const jd of preferencesOf(student)) {
      if (seatsOf(jd, demoted) === 0) continue; // no seat to price: the pair cannot be held
      const order = comparePrice(add(u, priceOf(jd, demoted)), weightOf(input, jd, student));
      if (order < 0) violations.push({ type: 'UNDERPRICED_PAIR', student, jd });
      else if (order > 0 && holds.includes(jd)) violations.push({ type: 'SLACK_ON_HELD', student, jd });
    }
  }

  for (const jd of [...input.capacity.keys()].sort(compareCodeUnits)) {
    for (const demoted of [false, true]) {
      const seats = seatsOf(jd, demoted);
      if (seats === 0) continue;
      const price = priceOf(jd, demoted);
      if (comparePrice(price, ZERO) < 0) violations.push({ type: 'NEGATIVE_PRICE', student: null, jd });
      const count = heldIn.get(jd) ?? { regular: 0, demoted: 0 };
      if ((demoted ? count.demoted : count.regular) < seats && comparePrice(price, ZERO) > 0) {
        violations.push({ type: 'PRICED_FREE_SEAT', jd, demoted });
      }
    }
  }

  return { ok: violations.length === 0, violations };
}
