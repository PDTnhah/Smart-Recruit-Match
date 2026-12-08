import { FUNNEL_STAGES } from '@srm/shared';
import { buildFunnel, type FunnelCounts, FunnelOrderError, type NominationFact, nominationStages } from '../funnel.js';

const counts = (values: number[]): FunnelCounts =>
  Object.fromEntries(FUNNEL_STAGES.map((stage, index) => [stage, values[index]])) as FunnelCounts;

describe('buildFunnel (US-6.1)', () => {
  it('GĐ10 funnel lists the eight stages in order with the conversion from the stage before', () => {
    const funnel = buildFunnel(counts([10, 8, 8, 6, 4, 3, 2, 1]));
    expect(funnel.map((step) => step.stage)).toEqual([...FUNNEL_STAGES]);
    expect(funnel[0]).toEqual({ stage: 'CV_SUBMITTED', students: 10, conversion: null });
    expect(funnel[1]?.conversion).toEqual({ numerator: 8, denominator: 10 });
    expect(funnel[7]?.conversion).toEqual({ numerator: 1, denominator: 2 });
  });

  it('a stage after an empty one has no conversion rather than a division by 0 (AC-6)', () => {
    const funnel = buildFunnel(counts([0, 0, 0, 0, 0, 0, 0, 0]));
    expect(funnel.every((step) => step.students === 0 && step.conversion === null)).toBe(true);
  });

  it('funnel rejects a stage larger than the previous one (AC-2)', () => {
    expect(() => buildFunnel(counts([10, 8, 9, 6, 4, 3, 2, 1]))).toThrow(FunnelOrderError);
    expect(() => buildFunnel(counts([10, 8, 9, 6, 4, 3, 2, 1]))).toThrow(/PREFERENCES_CHOSEN counts 9/);
  });

  it('rejects a count that is not a non-negative integer', () => {
    expect(() => buildFunnel(counts([10, -1, 0, 0, 0, 0, 0, 0]))).toThrow(RangeError);
  });
});

describe('nominationStages (US-6.1)', () => {
  const nominations: NominationFact[] = [
    { id: 1, studentId: 100, jdId: 1, status: 'HR_REJECTED' },
    // The same student, nominated again in round 2 after HR rejected them.
    { id: 2, studentId: 100, jdId: 2, status: 'ACCEPTED' },
    { id: 3, studentId: 200, jdId: 1, status: 'INTERVIEW_FAILED' },
    { id: 4, studentId: 300, jdId: 2, status: 'NOMINATED' },
  ];

  it('GĐ8 counts distinct students cumulatively: a rejected nomination still counts as nominated', () => {
    expect(
      nominationStages(nominations, { invited: new Set([2, 3]), passed: new Set([2]), accepted: new Set([2]) }),
    ).toEqual({ NOMINATED: 3, INTERVIEW_INVITED: 2, INTERVIEW_PASSED: 1, OFFER_ACCEPTED: 1 });
  });
});
