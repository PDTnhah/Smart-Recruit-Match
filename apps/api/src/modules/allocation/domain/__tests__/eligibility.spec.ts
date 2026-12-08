import { type CandidatePair, filterEligible } from '../eligibility.js';
import { InvalidAllocationInputError } from '../errors.js';

// US-5.2 AC-2 (BR-07 as of CONTEXT D73): θ_cv = 50, θ_test = 40, as integers ×100.
const THRESHOLDS = { thetaCv: 5000, thetaTest: 4000 };
const pair = (overrides: Partial<CandidatePair>): CandidatePair => ({
  studentId: '1',
  jdId: '10',
  preferenceRank: 1,
  hardFilter: { eligible: true, codes: [] },
  sCv: 6000,
  sTest: 5000,
  sFinal: 5400,
  ...overrides,
});

describe('filterEligible (US-5.2 AC-2, US-3.7 AC-6)', () => {
  it('BR-07 excludes only below θ_test (boundary) and a test not taken', () => {
    const { eligible, excluded } = filterEligible(
      [
        pair({ jdId: 'ok' }),
        pair({ jdId: 'at-theta', sTest: 4000 }),
        pair({ jdId: 'just-below', sTest: 3999 }),
        pair({ jdId: 'no-test', sTest: null, sFinal: null }),
      ],
      THRESHOLDS,
    );
    expect(eligible.map((p) => p.jdId)).toEqual(['ok', 'at-theta']);
    expect(excluded.map((p) => [p.jdId, p.reasons])).toEqual([
      ['just-below', ['BELOW_THETA_TEST']],
      ['no-test', ['TEST_NOT_TAKEN']],
    ]);
  });

  it('BR-07 (CONTEXT D73): a failed hard filter or an S_cv below θ_cv no longer keeps a chosen pair out', () => {
    const { eligible, excluded } = filterEligible(
      [
        pair({ jdId: 'hard', hardFilter: { eligible: false, codes: ['GPA_BELOW_MIN'] }, sCv: 3000, sFinal: 4200 }),
        pair({ jdId: 'cv', sCv: 4999 }),
      ],
      THRESHOLDS,
    );
    expect(eligible.map((p) => p.jdId)).toEqual(['hard', 'cv']);
    expect(excluded).toEqual([]);
  });

  it('a graded pair without S_cv is refused', () => {
    const { excluded } = filterEligible([pair({ jdId: 'not-taken', sCv: null, sTest: null, sFinal: null })], THRESHOLDS);
    expect(excluded.map((p) => [p.jdId, p.reasons])).toEqual([['not-taken', ['TEST_NOT_TAKEN']]]);
    expect(() => filterEligible([pair({ sCv: null })], THRESHOLDS)).toThrow(InvalidAllocationInputError);
  });
});
