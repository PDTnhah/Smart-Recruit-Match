import {
  type CampaignNomination,
  closeBlockers,
  nextRoundQueue,
  seatCounts,
  type SupplementaryState,
  supplementaryBlockers,
} from '../waiting-queue.js';

// US-5.5 (GĐ10, BR-08, BR-12, BR-15, BR-16, CONTEXT D66, D67): who the next round considers, the
// seats each JD has left, and what keeps the center from opening a round or closing the campaign.

const waiting = (studentId: string, jdId: string) => ({ studentId, jdId, status: 'WAITING_NEXT_ROUND' });
const nomination = (id: number, studentId: string, jdId: string, status: CampaignNomination['status']): CampaignNomination => ({
  id,
  studentId,
  jdId,
  status,
});

describe('nextRoundQueue (GĐ10)', () => {
  it('BR-08, BR-15 GĐ10 queue: only students with no running nomination and no accepted offer, at waiting preferences', () => {
    const queue = nextRoundQueue(
      [nomination(1, 'running', 'a', 'INTERVIEW'), nomination(2, 'placed', 'a', 'ACCEPTED'), nomination(3, 'rejected', 'a', 'HR_REJECTED')],
      [
        waiting('running', 'b'),
        waiting('placed', 'b'),
        waiting('rejected', 'b'),
        { studentId: 'rejected', jdId: 'a', status: 'HR_REJECTED' },
        { studentId: 'fresh', jdId: 'a', status: 'BELOW_THRESHOLD' },
        waiting('fresh', 'b'),
      ],
      'DEMOTE',
    );
    expect(queue.students).toEqual(['fresh', 'rejected']);
    expect(queue.candidates).toEqual([waiting('rejected', 'b'), waiting('fresh', 'b')]);
    expect(queue.endedPairs).toEqual([{ studentId: 'rejected', jdId: 'a', nominationId: 3, status: 'HR_REJECTED' }]);
    expect(queue.demoted.size).toBe(0);
  });

  it('BR-12 a pair nominated before is never a candidate again', () => {
    const queue = nextRoundQueue([nomination(1, 's', 'a', 'CLOSED')], [waiting('s', 'a'), waiting('s', 'b')], 'DEMOTE');
    expect(queue.candidates).toEqual([waiting('s', 'b')]);
  });

  it('BR-16 DEMOTE: a student who declined stays in the queue, flagged with the declined nominations', () => {
    const queue = nextRoundQueue(
      [nomination(7, 's', 'a', 'DECLINED'), nomination(4, 's', 'c', 'HR_REJECTED')],
      [waiting('s', 'b')],
      'DEMOTE',
    );
    expect(queue.students).toEqual(['s']);
    expect([...queue.demoted]).toEqual([['s', [7]]]);
    expect(queue.excluded.size).toBe(0);
  });

  it('BR-16 EXCLUDE: a student who declined is left out of every later round', () => {
    const queue = nextRoundQueue([nomination(7, 's', 'a', 'DECLINED')], [waiting('s', 'b'), waiting('t', 'b')], 'EXCLUDE');
    expect(queue.students).toEqual(['t']);
    expect([...queue.excluded]).toEqual([['s', [7]]]);
    expect(queue.demoted.size).toBe(0);
  });
});

describe('seatCounts (GĐ10 C_j(r))', () => {
  it('GĐ10 in process counts NOMINATED, INTERVIEW, PASSED, RESERVE (CONTEXT D67); ended ones count for nothing', () => {
    const counts = seatCounts([
      nomination(1, 's1', 'a', 'NOMINATED'),
      nomination(2, 's2', 'a', 'INTERVIEW'),
      nomination(3, 's3', 'a', 'PASSED'),
      nomination(4, 's4', 'a', 'RESERVE'),
      nomination(5, 's5', 'a', 'ACCEPTED'),
      nomination(6, 's6', 'a', 'DECLINED'),
      nomination(7, 's7', 'b', 'HR_REJECTED'),
    ]);
    expect([...counts]).toEqual([['a', { accepted: 1, inProcess: 4 }]]);
  });
});

describe('supplementaryBlockers (GĐ10 AC-1, AC-5)', () => {
  const ready: SupplementaryState = {
    phaseAllowed: true,
    latestRound: { roundNo: 1, published: true },
    nextOpened: false,
    rMax: 3,
    reviewPending: 0,
    queueSize: 2,
    candidateJdIds: ['j1'],
    capacity: [{ jdId: 'j1', capacity: 1 }],
  };

  it('GĐ10 nothing blocks a round once HR answered, students wait and a JD has a seat', () => {
    expect(supplementaryBlockers(ready)).toEqual([]);
  });

  it('GĐ10 a draft or no round at all: LATEST_ROUND_NOT_PUBLISHED alone', () => {
    expect(supplementaryBlockers({ ...ready, latestRound: { roundNo: 2, published: false }, queueSize: 0 })).toEqual([
      'LATEST_ROUND_NOT_PUBLISHED',
    ]);
    expect(supplementaryBlockers({ ...ready, phaseAllowed: false, latestRound: null })).toEqual([
      'CAMPAIGN_PHASE',
      'LATEST_ROUND_NOT_PUBLISHED',
    ]);
  });

  it('GĐ10 R_max reached outranks an open round; review, queue and seats each add their code', () => {
    expect(supplementaryBlockers({ ...ready, latestRound: { roundNo: 3, published: true }, nextOpened: true })).toEqual(['R_MAX_REACHED']);
    expect(supplementaryBlockers({ ...ready, nextOpened: true, reviewPending: 1, queueSize: 0, candidateJdIds: [] })).toEqual([
      'ROUND_ALREADY_OPEN',
      'REVIEW_PENDING',
      'QUEUE_EMPTY',
    ]);
  });

  it('GĐ10 NO_CAPACITY when the only seats left are on JDs nobody in the queue ranked', () => {
    const capacity = [
      { jdId: 'j1', capacity: 0 },
      { jdId: 'j2', capacity: 3 },
    ];
    expect(supplementaryBlockers({ ...ready, capacity })).toEqual(['NO_CAPACITY']);
    expect(supplementaryBlockers({ ...ready, candidateJdIds: ['j1', 'j2'], capacity })).toEqual([]);
  });
});

describe('closeBlockers (GĐ10 AC-7)', () => {
  it('GĐ10 close needs a published round, no draft and no running nomination', () => {
    expect(closeBlockers({ phaseAllowed: true, publishedRounds: 1, draftRound: false, runningNominations: 0 })).toEqual([]);
    expect(closeBlockers({ phaseAllowed: false, publishedRounds: 0, draftRound: true, runningNominations: 2 })).toEqual([
      'CAMPAIGN_PHASE',
      'NO_PUBLISHED_ROUND',
      'DRAFT_ROUND',
      'ACTIVE_NOMINATIONS',
    ]);
  });
});
