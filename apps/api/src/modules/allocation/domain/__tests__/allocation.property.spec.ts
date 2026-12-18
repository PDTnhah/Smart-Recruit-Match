import fc from 'fast-check';
import { checkOptimality } from '../check-optimality.js';
import { checkStability } from '../check-stability.js';
import { buildRankKeyAt } from '../compare.js';
import { deferredAcceptance } from '../deferred-acceptance.js';
import { comparePrice, globalAssignment, weightOf } from '../global-assignment.js';
import type { AllocationResult, GlobalAssignmentInput, JdId, Price, StudentId } from '../types.js';
import { type AllocationScenario, arbAllocationInput } from './arbitraries.js';

// US-5.1 AC-2…AC-4, AGENTS › Testing: the three properties of the engine on random inputs. A failure
// prints fast-check's `seed` and `path`; pass them back as `{ seed, path }` in the options to replay it.
const RUNS = { numRuns: 1000 };

const snapshot = ({ held, unassigned }: AllocationResult) => ({ held: [...held], unassigned });

describe('Allocation Engine properties (US-5.1)', () => {
  it('GĐ7 property: result is always stable (no blocking pair)', () => {
    fc.assert(
      fc.property(arbAllocationInput(), ({ input }) => {
        expect(checkStability(input, deferredAcceptance(input))).toEqual({ ok: true, violations: [] });
      }),
      RUNS,
    );
  });

  it('BR-09 property: no JD exceeds capacity; each student holds at most one JD from own preferences', () => {
    fc.assert(
      fc.property(arbAllocationInput(), ({ input }) => {
        const { held, unassigned } = deferredAcceptance(input);
        const holders: string[] = [];
        for (const [jd, students] of held) {
          expect(students.length).toBeLessThanOrEqual(input.capacity.get(jd) ?? 0);
          for (const student of students) expect(input.preferences.get(student)).toContain(jd);
          holders.push(...students);
        }
        expect(new Set(holders).size).toBe(holders.length);
        // every student is either nominated or waiting, never both
        expect([...holders, ...unassigned].sort()).toEqual([...input.preferences.keys()].sort());
      }),
      RUNS,
    );
  });

  it('GĐ7 property: deterministic under repeated runs and insertion-order permutation', () => {
    const scenario = arbAllocationInput().chain((generated) => {
      const students = [...generated.input.preferences.keys()];
      const jds = [...generated.input.capacity.keys()];
      return fc.record({
        generated: fc.constant(generated),
        students: fc.shuffledSubarray(students, { minLength: students.length, maxLength: students.length }),
        jds: fc.shuffledSubarray(jds, { minLength: jds.length, maxLength: jds.length }),
      });
    });
    fc.assert(
      fc.property(scenario, ({ generated: { input }, students, jds }) => {
        const first = snapshot(deferredAcceptance(input));
        const permuted = {
          ...input,
          preferences: new Map(students.map((student) => [student, input.preferences.get(student) ?? []])),
          capacity: new Map(jds.map((jd) => [jd, input.capacity.get(jd) ?? 0])),
        };
        expect(snapshot(deferredAcceptance(input))).toEqual(first);
        expect(snapshot(deferredAcceptance(permuted))).toEqual(first);
        // each list is in rank order at its JD
        for (const [jd, list] of first.held) {
          for (let i = 1; i < list.length; i += 1) {
            expect(input.compareAt(jd, list[i - 1] as string, list[i] as string)).toBeLessThan(0);
          }
        }
      }),
      RUNS,
    );
  });
});

const gaoInputOf = ({ input, rankKeys }: AllocationScenario): GlobalAssignmentInput => ({ ...input, rankKeyAt: buildRankKeyAt(rankKeys) });

/** The best total over every assignment, by enumeration: for tiny inputs only. */
function bruteForceOptimum(input: GlobalAssignmentInput): Price {
  const students = [...input.preferences.keys()];
  const left = new Map(input.capacity);
  let best: Price = { sFinal: 0, sTest: 0 };
  const visit = (i: number, total: Price) => {
    if (i === students.length) {
      if (comparePrice(total, best) > 0) best = total;
      return;
    }
    const student = students[i] as StudentId;
    visit(i + 1, total); // no nomination
    for (const jd of input.preferences.get(student) ?? []) {
      const seats = left.get(jd) ?? 0;
      if (seats === 0) continue;
      left.set(jd, seats - 1);
      const weight = weightOf(input, jd, student);
      visit(i + 1, { sFinal: total.sFinal + weight.sFinal, sTest: total.sTest + weight.sTest });
      left.set(jd, seats);
    }
  };
  visit(0, best);
  return best;
}

describe('Global assignment properties (US-5.9)', () => {
  it('GĐ7 property: BR-09 feasible and proven optimal by its dual prices (checkOptimality)', () => {
    fc.assert(
      fc.property(arbAllocationInput(), (scenario) => {
        const input = gaoInputOf(scenario);
        const result = globalAssignment(input);
        expect(checkOptimality(input, result, result.duals)).toEqual({ ok: true, violations: [] });
        const holders = [...result.held.values()].flat();
        expect([...holders, ...result.unassigned].sort()).toEqual([...input.preferences.keys()].sort());
      }),
      RUNS,
    );
  });

  it('GĐ7 property: the total equals the best of every assignment (enumeration, no demoted student)', () => {
    fc.assert(
      fc.property(arbAllocationInput({ maxStudents: 6, maxJds: 4, maxCapacity: 2, demotedRate: 0 }), (scenario) => {
        const input = gaoInputOf(scenario);
        expect(globalAssignment(input).objective).toEqual(bruteForceOptimum(input));
      }),
      { numRuns: 300 },
    );
  });

  it('GĐ7 property: deterministic under insertion-order permutation; lists in rank order', () => {
    const scenario = arbAllocationInput().chain((generated) => {
      const students = [...generated.input.preferences.keys()];
      const jds = [...generated.input.capacity.keys()];
      return fc.record({
        generated: fc.constant(generated),
        students: fc.shuffledSubarray(students, { minLength: students.length, maxLength: students.length }),
        jds: fc.shuffledSubarray(jds, { minLength: jds.length, maxLength: jds.length }),
      });
    });
    fc.assert(
      fc.property(scenario, ({ generated, students, jds }) => {
        const input = gaoInputOf(generated);
        const first = globalAssignment(input);
        const permuted = {
          ...input,
          preferences: new Map(students.map((student) => [student, input.preferences.get(student) ?? []])),
          capacity: new Map(jds.map((jd) => [jd, input.capacity.get(jd) ?? 0])),
        };
        expect(globalAssignment(permuted)).toEqual(first);
        for (const [jd, list] of first.held) {
          for (let i = 1; i < list.length; i += 1) {
            expect(input.compareAt(jd, list[i - 1] as string, list[i] as string)).toBeLessThan(0);
          }
        }
      }),
      RUNS,
    );
  });

  it('GĐ7 property: checkOptimality refuses the result with any held student taken out', () => {
    fc.assert(
      fc.property(arbAllocationInput(), fc.nat(), (scenario, pick) => {
        const input = gaoInputOf(scenario);
        const result = globalAssignment(input);
        const pairs = [...result.held].flatMap(([jd, list]) => list.map((student) => [jd, student] as [JdId, StudentId]));
        fc.pre(pairs.length > 0);
        const [jd, student] = pairs[pick % pairs.length] as [JdId, StudentId];
        const held = new Map(result.held);
        held.set(jd, (held.get(jd) ?? []).filter((other) => other !== student));
        expect(checkOptimality(input, { held }, result.duals).ok).toBe(false);
      }),
      RUNS,
    );
  });
});
