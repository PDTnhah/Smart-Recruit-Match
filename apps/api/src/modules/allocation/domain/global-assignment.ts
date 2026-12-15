// Global assignment (US-5.9, CONTEXT D77): the nominations of a round with the largest total S_final,
// whatever the order of each student's preferences. Pure TypeScript, no framework, DB, clock or
// randomness (AGENTS › Invariant 9).
//
//   max Σ w_ij · x_ij   s.t.  Σ_j x_ij ≤ 1 (each student),  Σ_i x_ij ≤ C_j (each JD),
//   over the pairs of `preferences`, with w_ij = (S_final, S_test) compared lexicographically.
//
// This is the assignment problem with each JD split into C_j seats (the Hungarian algorithm), solved
// on the sparse graph: students are rows; a JD is one column with C_j seats; each student also has a
// private "no nomination" column of weight 0, so leaving a student out is a choice like any other.
// Students are added one at a time; each addition runs Dijkstra on reduced costs from the new
// student to the nearest free column and flips the path (successive shortest paths, as in
// Jonker–Volgenant). Row and column potentials keep reduced costs non-negative; at the end they are
// the dual prices that `checkOptimality` verifies without trusting this code.

import { compareCodeUnits, strictCompareAt } from './compare.js';
import type {
  AssignmentDuals,
  GlobalAssignmentInput,
  GlobalAssignmentResult,
  JdId,
  Price,
  StudentId,
} from './types.js';
import { validateAllocationInput } from './validate-input.js';

/**
 * Nominations of one round: at most one JD per student, at most C_j students per JD, the largest
 * total weight. Students who are not demoted are assigned first on the full capacity; demoted
 * students take the seats left (BR-16). The result depends only on the input's content, not on Map
 * insertion order. Throws `InvalidAllocationInputError` for a bad input and `NonStrictComparatorError`
 * when `compareAt` ties two different students (each JD's list is in rank order, as with Deferred
 * Acceptance).
 */
export function globalAssignment(input: GlobalAssignmentInput): GlobalAssignmentResult {
  validateAllocationInput(input);
  const compareAt = strictCompareAt(input.compareAt);
  const jds = [...input.capacity.keys()].sort(compareCodeUnits);
  const jdIndex = new Map(jds.map((jd, j) => [jd, j]));
  const preferencesOf = (student: StudentId) => input.preferences.get(student) ?? [];
  const demoted = new Set(
    [...input.preferences.keys()].filter((student) => preferencesOf(student).some((jd) => input.rankKeyAt(jd, student).demoted)),
  );
  const isDemoted = (student: StudentId) => demoted.has(student);

  /** The pairs a student can hold, in JD order: a JD with no seat cannot hold anyone. */
  const edgesOf = (student: StudentId): Edge[] =>
    preferencesOf(student)
      .filter((jd) => (input.capacity.get(jd) ?? 0) > 0)
      .map((jd) => ({ col: jdIndex.get(jd) as number, ...weightOf(input, jd, student) }))
      .sort((a, b) => a.col - b.col);

  // Students are added best edge first (then by StudentId): the strongest take their seats early, so
  // later additions rarely push them out and the augmenting paths stay short. Any order gives an
  // optimum; this one is fixed by the content alone.
  const edges = new Map([...input.preferences.keys()].map((student) => [student, edgesOf(student)]));
  const best = new Map(
    [...edges].map(([student, list]) => [student, list.reduce<Price>((top, edge) => (comparePrice(edge, top) > 0 ? edge : top), NONE)]),
  );
  const bestOf = (student: StudentId) => best.get(student) as Price;
  const students = [...input.preferences.keys()].sort((a, b) => comparePrice(bestOf(b), bestOf(a)) || compareCodeUnits(a, b));
  const regularStudents = students.filter((student) => !isDemoted(student));
  const demotedStudents = students.filter(isDemoted);

  const seats = jds.map((jd) => input.capacity.get(jd) ?? 0);
  const first = solvePhase(regularStudents.map((student) => edges.get(student) as Edge[]), seats);
  const left = seats.map((count, j) => count - (first.members[j]?.length ?? 0));
  const second = solvePhase(demotedStudents.map((student) => edges.get(student) as Edge[]), left);

  const held = new Map<JdId, StudentId[]>();
  const duals: AssignmentDuals = { students: new Map(), jds: new Map(), demotedJds: new Map() };
  const objective: Price = { sFinal: 0, sTest: 0 };
  const phases = [
    { phase: first, rows: regularStudents, prices: duals.jds },
    { phase: second, rows: demotedStudents, prices: duals.demotedJds },
  ];
  jds.forEach((jd, j) => {
    const list: StudentId[] = [];
    for (const { phase, rows, prices } of phases) {
      prices.set(jd, phase.jdPrice(j));
      for (const row of phase.members[j] ?? []) list.push(rows[row] as StudentId);
    }
    for (const student of list) {
      const weight = weightOf(input, jd, student);
      objective.sFinal += weight.sFinal;
      objective.sTest += weight.sTest;
    }
    held.set(jd, list.sort((a, b) => compareAt(jd, a, b)));
  });
  for (const { phase, rows } of phases) rows.forEach((student, row) => duals.students.set(student, phase.studentPrice(row)));

  const holding = new Set([...held.values()].flat());
  const unassigned = [...input.preferences.keys()].filter((student) => !holding.has(student)).sort(compareCodeUnits);
  return { held, unassigned, objective, duals };
}

/** The weight of a pair: its S_final, then its S_test, both ×100. */
/**
 * NFR-4: by how much (S_final ×100) the total falls when `student` must hold `jd` (US-5.9 AC-6): the
 * optimum minus the best total with that pair forced in, found by solving again without the student
 * and with one seat fewer at the JD. Exact, where the dual prices only bound it from below. A student
 * who is not demoted is measured on phase 1, the students who are not demoted alone: forcing them
 * elsewhere may free a seat for a demoted student and raise the total, which BR-16 does not count.
 * Null when the pair is not in the student's preferences or the JD has no seat. For a demoted student
 * the forced seat must be one phase 1 leaves (the caller checks that); a tie phase 1 broke otherwise
 * could make the difference negative, so it is never below 0.
 */
export function forcedPairLoss(input: GlobalAssignmentInput, student: StudentId, jd: JdId): number | null {
  const capacity = input.capacity.get(jd) ?? 0;
  if (capacity === 0 || !(input.preferences.get(student) ?? []).includes(jd)) return null;
  const isDemoted = (id: StudentId) => (input.preferences.get(id) ?? []).some((pref) => input.rankKeyAt(pref, id).demoted);
  const pool = isDemoted(student) ? input.preferences : new Map([...input.preferences].filter(([id]) => !isDemoted(id)));
  const optimum = globalAssignment({ ...input, preferences: pool }).objective.sFinal;
  const without = new Map(pool);
  without.delete(student);
  const rest = globalAssignment({ ...input, preferences: without, capacity: new Map(input.capacity).set(jd, capacity - 1) });
  return Math.max(0, optimum - rest.objective.sFinal - weightOf(input, jd, student).sFinal);
}

export function weightOf(input: GlobalAssignmentInput, jd: JdId, student: StudentId): Price {
  const key = input.rankKeyAt(jd, student);
  return { sFinal: key.sFinal, sTest: key.sTest };
}

/** Lexicographic order of two prices: negative when `a` is smaller. */
export function comparePrice(a: Price, b: Price): number {
  return a.sFinal - b.sFinal || a.sTest - b.sTest;
}

const NONE: Price = { sFinal: Number.NEGATIVE_INFINITY, sTest: Number.NEGATIVE_INFINITY };

interface Edge {
  col: number;
  sFinal: number;
  sTest: number;
}

interface PhaseResult {
  /** By JD index, the rows it holds. */
  members: number[][];
  /** u_i of the maximisation dual: ≥ 0, 0 for a row that holds nothing. */
  studentPrice: (row: number) => Price;
  /** p_j of the maximisation dual: ≥ 0, 0 for a JD with a free seat. */
  jdPrice: (col: number) => Price;
}

// Read once: inside Jest's vm context every global lookup in the hot loop is slow.
const INFINITY = Number.POSITIVE_INFINITY;
const UNASSIGNED = -1;
const NOT_ADDED = -2;

/**
 * One phase: rows (students, each a list of edges) on `seats` per JD column. Minimises the cost
 * c = −w; potentials u (rows) and v (JD columns) keep every reduced cost c − u − v non-negative and
 * every held pair at 0. A free column never has its potential changed, so a JD with a free seat and
 * every "no nomination" column keep v = 0; the maximisation duals are then −u and −v.
 */
function solvePhase(rows: readonly Edge[][], seats: readonly number[]): PhaseResult {
  const jdCount = seats.length;
  const columns = jdCount + rows.length; // JD columns, then the "no nomination" column of each row
  const uF = new Float64Array(rows.length);
  const uT = new Float64Array(rows.length);
  const vF = new Float64Array(jdCount);
  const vT = new Float64Array(jdCount);
  const members: number[][] = seats.map(() => []);
  const matchCol = new Int32Array(rows.length).fill(NOT_ADDED);

  // Dijkstra state, reset after each addition through the touched lists.
  const distF = new Float64Array(columns).fill(INFINITY);
  const distT = new Float64Array(columns).fill(INFINITY);
  const prevRow = new Int32Array(columns);
  const finalized = new Uint8Array(columns);
  const rowDF = new Float64Array(rows.length);
  const rowDT = new Float64Array(rows.length);
  const heap = new PriceHeap();

  for (let added = 0; added < rows.length; added += 1) {
    const touched: number[] = [];
    const reached: number[] = [];
    const done: number[] = [];

    const relax = (col: number, row: number, f: number, t: number) => {
      if (finalized[col]) return;
      const df = distF[col] as number;
      if (f < df || (f === df && t < (distT[col] as number))) {
        if (df === INFINITY) touched.push(col);
        distF[col] = f;
        distT[col] = t;
        prevRow[col] = row;
        // A free column at the same distance pops before a full JD: it ends the search on a path just
        // as short, instead of spreading over every pair whose reduced cost is 0.
        const free = col >= jdCount || (members[col] as number[]).length < (seats[col] as number);
        heap.push(f, t, free ? 0 : 1, col);
      }
    };
    /** Row `row` is reached at distance (f, t): relax its edges and its "no nomination" column. */
    const reach = (row: number, f: number, t: number) => {
      reached.push(row);
      rowDF[row] = f;
      rowDT[row] = t;
      const at = matchCol[row] as number;
      for (const edge of rows[row] as Edge[]) {
        if (edge.col === at) continue;
        relax(edge.col, row, f - edge.sFinal - (uF[row] as number) - (vF[edge.col] as number), t - edge.sTest - (uT[row] as number) - (vT[edge.col] as number));
      }
      // Its own column is free unless the row already sits there; its potential stays 0.
      if (at !== UNASSIGNED) relax(jdCount + row, row, f - (uF[row] as number), t - (uT[row] as number));
    };

    reach(added, 0, 0);
    let target = -1;
    for (let col = heap.pop(); col !== -1; col = heap.pop()) {
      const f = heap.topF;
      const t = heap.topT;
      if (finalized[col] || f !== distF[col] || t !== distT[col]) continue; // stale entry
      if (col >= jdCount || (members[col] as number[]).length < (seats[col] as number)) {
        target = col;
        break;
      }
      finalized[col] = 1;
      done.push(col);
      for (const row of members[col] as number[]) reach(row, f, t); // a held pair costs 0
    }
    // The new row's own column is always free, so a target always exists.
    const targetF = distF[target] as number;
    const targetT = distT[target] as number;

    for (const col of done) {
      vF[col] = (vF[col] as number) + (distF[col] as number) - targetF;
      vT[col] = (vT[col] as number) + (distT[col] as number) - targetT;
    }
    for (const row of reached) {
      uF[row] = (uF[row] as number) + targetF - (rowDF[row] as number);
      uT[row] = (uT[row] as number) + targetT - (rowDT[row] as number);
    }

    // Flip the path, from the free column back to the new row.
    let col = target;
    for (;;) {
      const row = prevRow[col] as number;
      const from = matchCol[row] as number;
      if (col < jdCount) (members[col] as number[]).push(row);
      matchCol[row] = col < jdCount ? col : UNASSIGNED;
      if (from >= 0) {
        const list = members[from] as number[];
        list.splice(list.indexOf(row), 1);
      }
      if (row === added) break;
      col = from;
    }

    heap.clear();
    for (const touchedCol of touched) {
      distF[touchedCol] = INFINITY;
      distT[touchedCol] = INFINITY;
      finalized[touchedCol] = 0;
    }
  }

  return {
    members,
    studentPrice: (row) => ({ sFinal: zero(-(uF[row] as number)), sTest: zero(-(uT[row] as number)) }),
    jdPrice: (col) => ({ sFinal: zero(-(vF[col] as number)), sTest: zero(-(vT[col] as number)) }),
  };
}

/** −0 as 0, so prices compare and serialise cleanly. */
const zero = (value: number) => value + 0;

/**
 * Binary min-heap of (f, t, rank, col), ordered by f, then t, then rank, then col. Entries live in
 * parallel arrays and `pop` returns the column, the popped key staying in `topF` / `topT`: the
 * search pushes millions of entries, so nothing is allocated per entry.
 */
class PriceHeap {
  topF = 0;
  topT = 0;
  private f: number[] = [];
  private t: number[] = [];
  private rank: number[] = [];
  private col: number[] = [];
  private size = 0;

  push(f: number, t: number, rank: number, col: number): void {
    let i = this.size;
    this.size += 1;
    // Sift up: move parents down until the new entry fits, then write it once.
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.before(f, t, rank, col, parent)) break;
      this.move(parent, i);
      i = parent;
    }
    this.write(i, f, t, rank, col);
  }

  /** The column of the smallest entry, or -1 when empty. */
  pop(): number {
    if (this.size === 0) return -1;
    this.topF = this.f[0] as number;
    this.topT = this.t[0] as number;
    const top = this.col[0] as number;
    this.size -= 1;
    const last = this.size;
    if (last > 0) {
      const f = this.f[last] as number;
      const t = this.t[last] as number;
      const rank = this.rank[last] as number;
      const col = this.col[last] as number;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        if (left >= last) break;
        const right = left + 1;
        const child = right < last && this.less(right, left) ? right : left;
        if (!this.after(f, t, rank, col, child)) break;
        this.move(child, i);
        i = child;
      }
      this.write(i, f, t, rank, col);
    }
    return top;
  }

  clear(): void {
    this.size = 0;
  }

  /** Whether (f, t, rank, col) comes before the entry at `i`. */
  private before(f: number, t: number, rank: number, col: number, i: number): boolean {
    const fi = this.f[i] as number;
    if (f !== fi) return f < fi;
    const ti = this.t[i] as number;
    if (t !== ti) return t < ti;
    const ri = this.rank[i] as number;
    if (rank !== ri) return rank < ri;
    return col < (this.col[i] as number);
  }

  /** Whether (f, t, rank, col) comes after the entry at `i`. */
  private after(f: number, t: number, rank: number, col: number, i: number): boolean {
    const fi = this.f[i] as number;
    if (f !== fi) return f > fi;
    const ti = this.t[i] as number;
    if (t !== ti) return t > ti;
    const ri = this.rank[i] as number;
    if (rank !== ri) return rank > ri;
    return col > (this.col[i] as number);
  }

  private less(a: number, b: number): boolean {
    return this.before(this.f[a] as number, this.t[a] as number, this.rank[a] as number, this.col[a] as number, b);
  }

  private move(from: number, to: number): void {
    this.write(to, this.f[from] as number, this.t[from] as number, this.rank[from] as number, this.col[from] as number);
  }

  private write(i: number, f: number, t: number, rank: number, col: number): void {
    this.f[i] = f;
    this.t[i] = t;
    this.rank[i] = rank;
    this.col[i] = col;
  }
}
