import { REJECTION_SUMMARY_RETRY_MS, summaryRequestDue } from '../rejection-summary.js';

// US-6.5 AC-9 (LESSONS §34): when an export asks for the rejection summary again.

const now = new Date('2026-12-02T10:00:00.000Z');
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
const old = ago(REJECTION_SUMMARY_RETRY_MS);
const recent = ago(REJECTION_SUMMARY_RETRY_MS - 1);

describe('rejection summary request (US-6.5)', () => {
  it('GĐ10 nothing stored and no request: send', () => {
    expect(summaryRequestDue(null, null, now)).toBe(true);
  });

  it('GĐ10 a request on its way: wait, then take it as lost', () => {
    expect(summaryRequestDue(null, recent, now)).toBe(false);
    expect(summaryRequestDue(null, old, now)).toBe(true);
  });

  it('AC-9 a stored summary or a refusal is final', () => {
    expect(summaryRequestDue({ status: 'SUCCEEDED' }, old, now)).toBe(false);
    expect(summaryRequestDue({ status: 'FAILED', needsHuman: true, generatedAt: old }, old, now)).toBe(false);
  });

  it('AC-9 a failure a retry may fix is tried again an hour later', () => {
    expect(summaryRequestDue({ status: 'FAILED', needsHuman: false, generatedAt: recent }, old, now)).toBe(false);
    expect(summaryRequestDue({ status: 'FAILED', needsHuman: false, generatedAt: old }, old, now)).toBe(true);
  });
});
