import { checkOptimality } from '../check-optimality.js';
import { InvalidAllocationInputError } from '../errors.js';
import { globalAssignment } from '../global-assignment.js';
import type { AssignmentDuals, JdId, Price, StudentId } from '../types.js';
import { gaoInput } from './gao-input.js';

const held = (lists: Record<JdId, StudentId[]>) => new Map(Object.entries(lists));
const price = (sFinal: number, sTest = 0): Price => ({ sFinal, sTest });

/** Backend takes 2, Data takes 1 (Global_Assignment_Optimization_CV_JD.md › 8); the optimum is 248. */
const input = gaoInput(
  {
    Lan: { Backend: { sFinal: 90 }, Data: { sFinal: 85 } },
    Minh: { Backend: { sFinal: 88 }, Data: { sFinal: 40 } },
    Hoa: { Backend: { sFinal: 75 }, Data: { sFinal: 45 } },
    Tuấn: { Backend: { sFinal: 70 }, Data: { sFinal: 50 } },
  },
  { Backend: 2, Data: 1 },
);
const optimum = globalAssignment(input);

/** The solver's prices with some of them replaced. */
function dualsWith(change: { students?: Record<StudentId, Price>; jds?: Record<JdId, Price> }): AssignmentDuals {
  return {
    students: new Map([...optimum.duals.students, ...Object.entries(change.students ?? {})]),
    jds: new Map([...optimum.duals.jds, ...Object.entries(change.jds ?? {})]),
    demotedJds: optimum.duals.demotedJds,
  };
}

describe('GĐ7 checkOptimality (US-5.9 AC-4)', () => {
  it('accepts the solver result with its prices', () => {
    expect(checkOptimality(input, optimum, optimum.duals)).toEqual({ ok: true, violations: [] });
  });

  it('refuses the stable result (228) with the optimum prices: they do not fit its held pairs', () => {
    const report = checkOptimality(input, { held: held({ Backend: ['Lan', 'Minh'], Data: ['Tuấn'] }) }, optimum.duals);
    expect(report.violations).toEqual([
      { type: 'PRICED_UNASSIGNED', student: 'Hoa' },
      { type: 'SLACK_ON_HELD', student: 'Lan', jd: 'Backend' },
    ]);
  });

  it('reports infeasible nominations as checkStability does (BR-09)', () => {
    const report = checkOptimality(
      input,
      { held: held({ Backend: ['Minh', 'Hoa', 'Tuấn'], Data: ['Lan', 'Minh'], Other: ['Ghost'] }) },
      optimum.duals,
    );
    expect(report.violations.slice(0, 4)).toEqual([
      { type: 'OVER_CAPACITY', jd: 'Backend', held: 3, capacity: 2 },
      { type: 'OVER_CAPACITY', jd: 'Data', held: 2, capacity: 1 },
      { type: 'OVER_CAPACITY', jd: 'Other', held: 1, capacity: 0 },
      { type: 'NOT_IN_PREFERENCES', student: 'Ghost', jd: 'Other' },
    ]);
    expect(report.violations).toContainEqual({ type: 'DUPLICATE_ASSIGNMENT', student: 'Minh', jds: ['Backend', 'Data'] });
  });

  it('reports each broken dual condition', () => {
    const negative = checkOptimality(input, optimum, dualsWith({ students: { Tuấn: price(-1) } }));
    expect(negative.violations).toContainEqual({ type: 'NEGATIVE_PRICE', student: 'Tuấn', jd: null });

    const pricedUnassigned = checkOptimality(input, optimum, dualsWith({ students: { Tuấn: price(0, 1) } }));
    expect(pricedUnassigned.violations).toEqual([{ type: 'PRICED_UNASSIGNED', student: 'Tuấn' }]);

    const lan = optimum.duals.students.get('Lan') as Price;
    const slack = checkOptimality(input, optimum, dualsWith({ students: { Lan: price(lan.sFinal + 100, lan.sTest) } }));
    expect(slack.violations).toEqual([{ type: 'SLACK_ON_HELD', student: 'Lan', jd: 'Data' }]);
  });

  it('a JD with a free seat must have price 0; a negative JD price is reported', () => {
    const roomy = gaoInput({ s1: { A: { sFinal: 80 } } }, { A: 2 });
    const result = globalAssignment(roomy);
    expect(checkOptimality(roomy, result, result.duals).ok).toBe(true);

    const priced = { ...result.duals, jds: new Map([['A', price(10)]]) };
    expect(checkOptimality(roomy, result, priced).violations).toContainEqual({ type: 'PRICED_FREE_SEAT', jd: 'A', demoted: false });

    const negative = { ...result.duals, jds: new Map([['A', price(-10)]]) };
    expect(checkOptimality(roomy, result, negative).violations).toContainEqual({ type: 'NEGATIVE_PRICE', student: null, jd: 'A' });
  });

  it('BR-16: demoted students are checked on the seats phase 1 left, with their own JD prices', () => {
    const mixed = gaoInput({ regular: { X: { sFinal: 50 } }, late: { X: { sFinal: 95 } } }, { X: 1 }, ['late']);
    const result = globalAssignment(mixed);
    expect([...result.held]).toEqual([['X', ['regular']]]);
    // `late` would raise the total at X, but X has no seat left for phase 2.
    expect(checkOptimality(mixed, result, result.duals).ok).toBe(true);
    // Holding `late` instead breaks phase 1: `regular` is left out of a seat it should hold.
    expect(checkOptimality(mixed, { held: held({ X: ['late'] }) }, result.duals).ok).toBe(false);
  });

  it('throws for a capacity that is not a non-negative integer', () => {
    expect(() => checkOptimality({ ...input, capacity: new Map([['Backend', -1]]) }, optimum, optimum.duals)).toThrow(
      InvalidAllocationInputError,
    );
  });
});
