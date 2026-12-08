import { APPEAL_STATES, appealMachine } from '../appeal.js';
import { QUESTION_REPORT_STATES, questionReportMachine } from '../question-report.js';
import { mismatchedPairs } from './pairs.js';

describe('GĐ6 appeal and question report lifecycles (US-4.6)', () => {
  it('FR-24 an appeal is resolved once', () => {
    expect(APPEAL_STATES).toEqual(['REQUESTED', 'RESOLVED']);
    expect(appealMachine.initial).toBe('REQUESTED');
    expect(mismatchedPairs(appealMachine, [['REQUESTED', 'RESOLVED']])).toEqual([]);
  });

  it('FR-24 a report is rejected or accepted once', () => {
    expect(QUESTION_REPORT_STATES).toEqual(['OPEN', 'REJECTED', 'ACCEPTED']);
    expect(questionReportMachine.initial).toBe('OPEN');
    expect(
      mismatchedPairs(questionReportMachine, [
        ['OPEN', 'REJECTED'],
        ['OPEN', 'ACCEPTED'],
      ]),
    ).toEqual([]);
  });
});
