import { checkOptimality } from '../check-optimality.js';
import { deferredAcceptance } from '../deferred-acceptance.js';
import { InvalidAllocationInputError } from '../errors.js';
import { forcedPairLoss, globalAssignment } from '../global-assignment.js';
import { gaoInput } from './gao-input.js';
import { prdExample } from './prd-example.js';

/** Global_Assignment_Optimization_CV_JD.md › 8: Backend takes 2, Data takes 1; Backend is everyone's NV1. */
const seatsExample = () =>
  gaoInput(
    {
      Lan: { Backend: { sFinal: 90 }, Data: { sFinal: 85 } },
      Minh: { Backend: { sFinal: 88 }, Data: { sFinal: 40 } },
      Hoa: { Backend: { sFinal: 75 }, Data: { sFinal: 45 } },
      Tuấn: { Backend: { sFinal: 70 }, Data: { sFinal: 50 } },
    },
    { Backend: 2, Data: 1 },
  );

describe('GĐ7 global assignment (US-5.9)', () => {
  it('seats example: Minh, Hoa at Backend, Lan at Data (total 248) where DA gives 228', () => {
    const input = seatsExample();
    const result = globalAssignment(input);

    expect([...result.held]).toEqual([
      ['Backend', ['Minh', 'Hoa']],
      ['Data', ['Lan']],
    ]);
    expect(result.unassigned).toEqual(['Tuấn']);
    expect(result.objective.sFinal).toBe(24_800);
    expect(checkOptimality(input, result, result.duals)).toEqual({ ok: true, violations: [] });

    // Deferred Acceptance keeps Lan at her NV1: stable, but a smaller total.
    expect([...deferredAcceptance(input).held]).toEqual([
      ['Backend', ['Lan', 'Minh']],
      ['Data', ['Tuấn']],
    ]);
  });

  it('PRD example: the optimum here is also the stable result (A–Bình; B–Chi, An; C–Dũng)', () => {
    const result = globalAssignment(prdExample());

    expect([...result.held]).toEqual([
      ['A', ['Bình']],
      ['B', ['Chi', 'An']],
      ['C', ['Dũng']],
    ]);
    expect(result.objective.sFinal).toBe(33_900);
  });

  it('ignores the order of preferences: the same pairs listed in any order give the same nominations', () => {
    const input = seatsExample();
    const reversed = { ...input, preferences: new Map([...input.preferences].map(([student, jds]) => [student, [...jds].reverse()])) };
    expect([...globalAssignment(reversed).held]).toEqual([...globalAssignment(input).held]);
  });

  it('equal total S_final: the larger total S_test wins (PRD tie-break)', () => {
    const input = gaoInput(
      {
        s1: { A: { sFinal: 80, sTest: 60 }, B: { sFinal: 80, sTest: 90 } },
        s2: { A: { sFinal: 80, sTest: 90 }, B: { sFinal: 80, sTest: 60 } },
      },
      { A: 1, B: 1 },
    );
    const result = globalAssignment(input);
    expect([...result.held]).toEqual([
      ['A', ['s2']],
      ['B', ['s1']],
    ]);
    expect(result.objective).toEqual({ sFinal: 16_000, sTest: 18_000 });
    expect(checkOptimality(input, result, result.duals).ok).toBe(true);
  });

  it('BR-16: a demoted student only takes a seat left after everyone else, whatever the scores', () => {
    const input = gaoInput(
      {
        low: { X: { sFinal: 50 } },
        high: { X: { sFinal: 95 }, Y: { sFinal: 60 } },
        other: { Y: { sFinal: 55 } },
      },
      { X: 1, Y: 2 },
      ['high'],
    );
    const result = globalAssignment(input);
    expect([...result.held]).toEqual([
      ['X', ['low']],
      ['Y', ['other', 'high']],
    ]);
    expect(checkOptimality(input, result, result.duals)).toEqual({ ok: true, violations: [] });
  });

  it('BR-09: capacity 0 and a JD missing from capacity hold nobody; empty input gives an empty result', () => {
    const input = gaoInput({ s1: { A: { sFinal: 90 } }, s2: { B: { sFinal: 90 } } }, { A: 0 });
    const result = globalAssignment(input);
    expect([...result.held]).toEqual([['A', []]]);
    expect(result.unassigned).toEqual(['s1', 's2']);
    expect(checkOptimality(input, result, result.duals).ok).toBe(true);

    expect(globalAssignment(gaoInput({}, {}))).toEqual({
      held: new Map(),
      unassigned: [],
      objective: { sFinal: 0, sTest: 0 },
      duals: { students: new Map(), jds: new Map(), demotedJds: new Map() },
    });
  });

  it('rejects a bad input before any work (missing rank key, bad capacity)', () => {
    const input = seatsExample();
    const missing = { ...input, preferences: new Map([...input.preferences, ['Ghost', ['Data']]]) };
    expect(() => globalAssignment(missing)).toThrow(InvalidAllocationInputError);
    expect(() => globalAssignment({ ...input, capacity: new Map([['Backend', 1.5]]) })).toThrow(InvalidAllocationInputError);
  });

  it('NFR-4 forcedPairLoss: exact loss of a forced pair; BR-16 counts phase 1 only', () => {
    // Lan at Backend is the Deferred Acceptance result: 228 against 248.
    expect(forcedPairLoss(seatsExample(), 'Lan', 'Backend')).toBe(2_000);
    expect(forcedPairLoss(seatsExample(), 'Lan', 'Other')).toBeNull();

    // X forced to J frees J' for the demoted D (90): the total rises, but X's phase 1 loses 40.
    const input = gaoInput(
      { X: { "J'": { sFinal: 50 }, J: { sFinal: 10 } }, D: { "J'": { sFinal: 90 } } },
      { "J'": 1, J: 1 },
      ['D'],
    );
    expect([...globalAssignment(input).held]).toEqual([
      ['J', []],
      ["J'", ['X']],
    ]);
    expect(forcedPairLoss(input, 'X', 'J')).toBe(4_000);
  });
});
