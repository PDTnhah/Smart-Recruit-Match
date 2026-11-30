import type { CompetitionLevel } from '@srm/shared';
import { type DashboardJd, sortDashboardJds } from '../dashboard-jd.js';
import { buildPreferenceHeatmap, type CompetitionClassifier } from '../preference-heatmap.js';

const jd = (jdId: number, quota: number, companyName = 'Công ty A'): DashboardJd => ({
  jdId,
  title: `JD ${jdId}`,
  companyName,
  jdStatus: 'RECRUITING',
  quota,
});

const calls: [number, number][] = [];
const classify: CompetitionClassifier = (nvCount, quota): CompetitionLevel => {
  calls.push([nvCount, quota]);
  return nvCount < quota ? 'LOW' : 'HIGH';
};

beforeEach(() => {
  calls.length = 0;
});

describe('buildPreferenceHeatmap (US-6.1)', () => {
  it('GĐ4 heatmap counts preferences by rank over quota with N_NV columns', () => {
    const { heatmap } = buildPreferenceHeatmap(
      [jd(1, 2), jd(2, 1)],
      [
        { jdId: 1, rank: 1, count: 3 },
        { jdId: 1, rank: 4, count: 1 },
        { jdId: 2, rank: 2, count: 1 },
      ],
      4,
      classify,
    );
    expect(heatmap.ranks).toEqual([1, 2, 3, 4]);
    expect(heatmap.rows[0]?.cells).toEqual([
      { rank: 1, count: 3, ratio: { numerator: 3, denominator: 2 }, level: 'HIGH' },
      { rank: 2, count: 0, ratio: { numerator: 0, denominator: 2 }, level: 'LOW' },
      { rank: 3, count: 0, ratio: { numerator: 0, denominator: 2 }, level: 'LOW' },
      { rank: 4, count: 1, ratio: { numerator: 1, denominator: 2 }, level: 'LOW' },
    ]);
    expect(heatmap.rows[0]?.total).toEqual({ count: 4, ratio: { numerator: 4, denominator: 2 }, level: 'HIGH' });
    // The levels are US-3.4's function, given each count and the JD's quota.
    expect(calls).toContainEqual([4, 2]);
    expect(calls).toContainEqual([1, 1]);
  });

  it('adds a column for a stored preference ranked above N_NV, so none is hidden', () => {
    const { heatmap } = buildPreferenceHeatmap([jd(1, 1)], [{ jdId: 1, rank: 3, count: 1 }], 2, classify);
    expect(heatmap.ranks).toEqual([1, 2, 3]);
    expect(heatmap.rows[0]?.total.count).toBe(1);
  });

  it('GĐ4 JD with preferences / quota < 1 is flagged under_subscribed', () => {
    const { heatmap, underSubscribed } = buildPreferenceHeatmap(
      [jd(1, 3), jd(2, 1)],
      [
        { jdId: 1, rank: 1, count: 2 },
        { jdId: 2, rank: 1, count: 1 },
      ],
      3,
      classify,
    );
    expect(heatmap.rows.map((row) => row.underSubscribed)).toEqual([true, false]);
    expect(underSubscribed).toEqual([{ jdId: 1, title: 'JD 1', companyName: 'Công ty A', nvCount: 2, quota: 3 }]);
  });

  it('a JD without quota has no ratio and no level, and is not flagged (AC-6)', () => {
    const { heatmap, underSubscribed } = buildPreferenceHeatmap([jd(1, 0)], [], 3, classify);
    expect(heatmap.rows[0]?.cells.every((cell) => cell.count === 0 && cell.ratio === null && cell.level === null)).toBe(true);
    expect(heatmap.rows[0]?.total).toEqual({ count: 0, ratio: null, level: null });
    expect(underSubscribed).toEqual([]);
    expect(calls).toEqual([]);
  });
});

describe('sortDashboardJds (US-6.1)', () => {
  it('orders JDs by company name, then JD id (AC-9)', () => {
    const sorted = sortDashboardJds([jd(3, 1, 'Beta'), jd(2, 1, 'Alpha'), jd(1, 1, 'Beta')]);
    expect(sorted.map((item) => item.jdId)).toEqual([2, 1, 3]);
  });
});
