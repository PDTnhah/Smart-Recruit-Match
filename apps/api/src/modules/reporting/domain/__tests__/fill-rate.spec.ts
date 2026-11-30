import type { DashboardJd } from '../dashboard-jd.js';
import { computeFillRates, placementsByJd } from '../fill-rate.js';
import type { NominationFact } from '../funnel.js';

const jd = (jdId: number, quota: number): DashboardJd => ({
  jdId,
  title: `JD ${jdId}`,
  companyName: 'Công ty A',
  jdStatus: 'RECRUITING',
  quota,
});

describe('computeFillRates (US-6.1)', () => {
  it('GĐ9 fill rate = accepted / quota per JD and in total', () => {
    const fill = computeFillRates([
      { ...jd(1, 3), accepted: 2, inProgress: 1 },
      { ...jd(2, 2), accepted: 0, inProgress: 2 },
    ]);
    expect(fill.rows.map((row) => row.rate)).toEqual([
      { numerator: 2, denominator: 3 },
      { numerator: 0, denominator: 2 },
    ]);
    expect(fill.total).toEqual({ quota: 5, accepted: 2, inProgress: 3, rate: { numerator: 2, denominator: 5 } });
  });

  it('quota 0 yields null rate (AC-6)', () => {
    const fill = computeFillRates([{ ...jd(1, 0), accepted: 0, inProgress: 0 }]);
    expect(fill.rows[0]?.rate).toBeNull();
    expect(fill.total.rate).toBeNull();
    expect(computeFillRates([]).total).toEqual({ quota: 0, accepted: 0, inProgress: 0, rate: null });
  });
});

describe('placementsByJd (US-6.1)', () => {
  it('counts accepted offers and the running nominations (NOMINATED, INTERVIEW, PASSED, RESERVE) of each JD', () => {
    const nominations: NominationFact[] = [
      { id: 1, studentId: 1, jdId: 1, status: 'ACCEPTED' },
      { id: 2, studentId: 2, jdId: 1, status: 'NOMINATED' },
      { id: 3, studentId: 3, jdId: 1, status: 'RESERVE' },
      { id: 4, studentId: 4, jdId: 1, status: 'HR_REJECTED' },
      { id: 5, studentId: 5, jdId: 2, status: 'PASSED' },
      { id: 6, studentId: 6, jdId: 2, status: 'INTERVIEW' },
    ];
    expect(placementsByJd(nominations, new Set([1]))).toEqual(
      new Map([
        [1, { accepted: 1, inProgress: 2 }],
        [2, { accepted: 0, inProgress: 2 }],
      ]),
    );
  });
});
