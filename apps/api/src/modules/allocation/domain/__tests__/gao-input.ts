// Small global-assignment inputs written as score tables (US-5.9), shared by its unit tests.

import { buildCompareAt, buildRankKeyAt } from '../compare.js';
import type { GlobalAssignmentInput, JdId, RankKey, StudentId } from '../types.js';

interface PairScore {
  sFinal: number;
  sTest?: number;
}

/**
 * Preferences in NV order with the scores of each pair (points, not ×100); `demoted` students are
 * BR-16. Student codes follow the order of `scores`, so earlier students win the last tie-break.
 */
export function gaoInput(
  scores: Record<StudentId, Record<JdId, PairScore>>,
  capacity: Record<JdId, number>,
  demoted: StudentId[] = [],
): GlobalAssignmentInput {
  const rankKeys = new Map<JdId, Map<StudentId, RankKey>>(Object.keys(capacity).map((jd) => [jd, new Map()]));
  Object.entries(scores).forEach(([student, pairs], i) => {
    for (const [jd, { sFinal, sTest = 70 }] of Object.entries(pairs)) {
      const keys = rankKeys.get(jd) ?? new Map<StudentId, RankKey>();
      rankKeys.set(jd, keys);
      keys.set(student, {
        demoted: demoted.includes(student),
        sFinal: sFinal * 100,
        sTest: sTest * 100,
        sCv: 6000,
        gpa: 300,
        submittedAt: 0,
        studentCode: `SV${String(i).padStart(3, '0')}`,
      });
    }
  });
  return {
    preferences: new Map(Object.entries(scores).map(([student, pairs]) => [student, Object.keys(pairs)])),
    capacity: new Map(Object.entries(capacity)),
    compareAt: buildCompareAt(rankKeys),
    rankKeyAt: buildRankKeyAt(rankKeys),
  };
}
