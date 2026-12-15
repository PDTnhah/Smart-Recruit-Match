import fc from 'fast-check';
import { computeCapacity } from '../capacity.js';
import { checkOptimality } from '../check-optimality.js';
import { checkStability } from '../check-stability.js';
import { buildCompareAt, buildRankKeyAt } from '../compare.js';
import { deferredAcceptance } from '../deferred-acceptance.js';
import { globalAssignment } from '../global-assignment.js';
import type { AllocationResult, GlobalAssignmentInput, JdId, RankKey, StudentId } from '../types.js';
import {
  type CampaignNomination,
  type DeclinePolicy,
  nextRoundQueue,
  type NominationState,
  pairKey,
  RUNNING_NOMINATION_STATES,
  seatCounts,
} from '../waiting-queue.js';
import { arbAllocationInput } from './arbitraries.js';

// US-5.5 AC-6 (GĐ10, BR-08, BR-09, BR-12, BR-14, BR-15, BR-16): rounds run one after another on the
// inputs of US-5.1, with random HR decisions, interview results and offer answers in between, the
// way the service builds each round: `nextRoundQueue`, `seatCounts`, `computeCapacity`, the engine.
// A failure prints fast-check's `seed` and `path`; pass them back in the options to replay it.
const RUNS = { numRuns: 300 };
const ROUNDS = 3;

interface Preference {
  studentId: StudentId;
  jdId: JdId;
  status: string;
}

const scenario = fc.record({
  allocation: arbAllocationInput({ maxStudents: 20, maxJds: 6, demotedRate: 0 }),
  quotas: fc.array(fc.integer({ min: 1, max: 3 }), { minLength: 6, maxLength: 6 }),
  k: fc.constantFrom(1, 1.5, 2),
  policy: fc.constantFrom<DeclinePolicy>('DEMOTE', 'EXCLUDE'),
  // Consumed one by one for every outcome drawn: the run is reproducible from fast-check's seed.
  dice: fc.array(fc.integer({ min: 0, max: 99 }), { minLength: 400, maxLength: 400 }),
});

/** Each engine a campaign can choose (US-5.9), with the check the service runs after it. */
const ENGINES = [
  {
    name: 'Deferred Acceptance',
    run: (input: GlobalAssignmentInput): AllocationResult => {
      const result = deferredAcceptance(input);
      expect(checkStability(input, result).ok).toBe(true);
      return result;
    },
  },
  {
    name: 'global assignment',
    run: (input: GlobalAssignmentInput): AllocationResult => {
      const result = globalAssignment(input);
      expect(checkOptimality(input, result, result.duals).ok).toBe(true);
      return result;
    },
  },
];

describe('Supplementary rounds properties (US-5.5)', () => {
  it.each(ENGINES)('GĐ10 property ($name): BR-08, BR-09, BR-12 and quota hold across rounds', ({ run }) => {
    fc.assert(
      fc.property(scenario, ({ allocation, quotas, k, policy, dice }) => {
        const quotaOf = (jdId: JdId) => quotas[Number(jdId.slice(3))] ?? 1;
        let roll = 0;
        const draw = () => dice[roll++ % dice.length]!;

        // After round 1 every preference waits for a round, as US-5.2 publishes it.
        const preferences: Preference[] = [...allocation.input.preferences].flatMap(([studentId, jds]) =>
          jds.map((jdId) => ({ studentId, jdId, status: 'WAITING_NEXT_ROUND' })),
        );
        const preferenceOf = new Map(preferences.map((preference) => [pairKey(preference.studentId, preference.jdId), preference]));
        const nominations: CampaignNomination[] = [];
        const nominatedOnce = new Set<string>();

        const move = (nomination: CampaignNomination, to: NominationState) => {
          nomination.status = to;
          preferenceOf.get(pairKey(nomination.studentId, nomination.jdId))!.status = to;
          if (to !== 'ACCEPTED') return;
          // BR-15: the student's other preferences close.
          for (const preference of preferences) {
            if (preference.studentId === nomination.studentId && preference.status === 'WAITING_NEXT_ROUND') preference.status = 'CLOSED';
          }
        };

        for (let round = 1; round <= ROUNDS; round += 1) {
          const queue = nextRoundQueue(nominations, preferences, policy);
          const seats = seatCounts(nominations);
          const jdIds = [...allocation.rankKeys.keys()];
          const capacity = new Map(
            jdIds.map((jdId) => {
              const count = seats.get(jdId) ?? { accepted: 0, inProcess: 0 };
              return [jdId, computeCapacity({ quota: quotaOf(jdId), ...count, k })];
            }),
          );
          const inputPreferences = new Map<StudentId, JdId[]>();
          const rankKeys = new Map<JdId, Map<StudentId, RankKey>>(jdIds.map((jdId) => [jdId, new Map()]));
          for (const studentId of queue.students) {
            const jds = allocation.input.preferences
              .get(studentId)!
              .filter((jdId) => queue.candidates.some((c) => c.studentId === studentId && c.jdId === jdId));
            inputPreferences.set(studentId, jds);
            for (const jdId of jds) {
              const key = allocation.rankKeys.get(jdId)!.get(studentId)!;
              rankKeys.get(jdId)!.set(studentId, { ...key, demoted: queue.demoted.has(studentId) });
            }
          }
          const input = {
            preferences: inputPreferences,
            capacity,
            compareAt: buildCompareAt(rankKeys),
            rankKeyAt: buildRankKeyAt(rankKeys),
          };
          const result = run(input);

          for (const [jdId, students] of result.held) {
            // BR-09: new nominations of the round within C_j(r).
            expect(students.length).toBeLessThanOrEqual(capacity.get(jdId) ?? 0);
            for (const studentId of students) {
              // BR-12: a pair is nominated once; BR-16 EXCLUDE: never someone left out.
              expect(nominatedOnce.has(pairKey(studentId, jdId))).toBe(false);
              expect(queue.excluded.has(studentId)).toBe(false);
              nominatedOnce.add(pairKey(studentId, jdId));
              const nomination: CampaignNomination = { id: nominations.length + 1, studentId, jdId, status: 'NOMINATED' };
              nominations.push(nomination);
              move(nomination, 'NOMINATED');
            }
          }
          // BR-08: at most one running nomination per student.
          const running = nominations.filter((nomination) => RUNNING_NOMINATION_STATES.has(nomination.status));
          expect(new Set(running.map((nomination) => nomination.studentId)).size).toBe(running.length);

          // HR, interviews and offers between rounds; some stay where they are.
          for (const nomination of nominations) {
            const placed = () =>
              nominations.filter((other) => other.jdId === nomination.jdId && (other.status === 'ACCEPTED' || other.status === 'PASSED')).length;
            const chance = draw();
            if (nomination.status === 'NOMINATED') {
              if (chance < 30) move(nomination, 'HR_REJECTED');
              else if (chance < 80) move(nomination, 'INTERVIEW');
            } else if (nomination.status === 'INTERVIEW') {
              // BR-14: PASSED only while the JD has a place, else RESERVE.
              if (chance < 30) move(nomination, 'INTERVIEW_FAILED');
              else if (chance < 80) move(nomination, placed() < quotaOf(nomination.jdId) ? 'PASSED' : 'RESERVE');
            } else if (nomination.status === 'PASSED') {
              if (chance < 40) move(nomination, 'ACCEPTED');
              else if (chance < 70) move(nomination, 'DECLINED');
            } else if (nomination.status === 'RESERVE') {
              if (chance < 50) move(nomination, 'CLOSED');
              else if (placed() < quotaOf(nomination.jdId)) move(nomination, 'PASSED');
            }
          }
          for (const jdId of jdIds) {
            const accepted = nominations.filter((nomination) => nomination.jdId === jdId && nomination.status === 'ACCEPTED').length;
            expect(accepted).toBeLessThanOrEqual(quotaOf(jdId));
          }
        }
      }),
      RUNS,
    );
  });
});
