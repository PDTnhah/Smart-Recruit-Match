import { DEFAULT_CAMPAIGN_CONFIG } from '@srm/shared';
import {
  buildCloseReport,
  type CloseReportFacts,
  NO_DATA_TEXT,
  phaseTimes,
  PLACED_LABEL,
  populationStdDev,
  UNPLACED_LABEL,
} from '../close-report.js';

// US-6.5 AC-2, AC-3 (FR-34, PRD › Chỉ số đánh giá hệ thống, CONTEXT D71): what the close report
// computes from a campaign's facts. Three JDs: A (quota 2), B (quota 1), C (quota 0); five students.

const at = (day: number) => new Date(Date.UTC(2026, 10, day));

function facts(overrides: Partial<CloseReportFacts> = {}): CloseReportFacts {
  return {
    campaign: {
      name: 'Thực tập hè 2026',
      status: 'CLOSED',
      phaseDeadlines: { intake_end: at(5).toISOString(), preference_end: at(8).toISOString(), testing_end: at(10).toISOString() },
      config: DEFAULT_CAMPAIGN_CONFIG,
    },
    phaseHistory: [
      { from: 'DRAFT', to: 'INTAKE', at: at(1) },
      { from: 'INTAKE', to: 'PREFERENCE_SELECTION', at: at(5) },
      { from: 'PREFERENCE_SELECTION', to: 'TESTING', at: at(8) },
      { from: 'TESTING', to: 'ALLOCATION_REVIEW', at: at(10) },
      { from: 'ALLOCATION_REVIEW', to: 'SUPPLEMENTARY', at: at(20) },
      { from: 'SUPPLEMENTARY', to: 'CLOSED', at: new Date(at(25).getTime() + 12 * 3_600_000) },
    ],
    exportedAt: at(26),
    exportedBy: 'Cán bộ Trung tâm',
    jds: [
      { jdId: 11, title: 'Backend', companyName: 'Beta', jdStatus: 'FILLED', quota: 2 },
      { jdId: 12, title: 'Frontend', companyName: 'Alpha', jdStatus: 'APPROVED', quota: 1 },
      { jdId: 13, title: 'Data', companyName: 'Gamma', jdStatus: 'APPROVED', quota: 0 },
    ],
    preferences: [
      // s1: A, B; s2: B, A; s3: A; s4: B, C, A (A as NV3); s5: C, B, A, … (A as NV4).
      { studentId: 1, jdId: 11, rank: 1 },
      { studentId: 1, jdId: 12, rank: 2 },
      { studentId: 2, jdId: 12, rank: 1 },
      { studentId: 2, jdId: 11, rank: 2 },
      { studentId: 3, jdId: 11, rank: 1 },
      { studentId: 4, jdId: 12, rank: 1 },
      { studentId: 4, jdId: 13, rank: 2 },
      { studentId: 4, jdId: 11, rank: 3 },
      { studentId: 5, jdId: 13, rank: 1 },
      { studentId: 5, jdId: 12, rank: 2 },
      { studentId: 5, jdId: 11, rank: 4 },
    ],
    nominations: [
      { id: 101, studentId: 1, jdId: 11, status: 'ACCEPTED' },
      { id: 102, studentId: 2, jdId: 12, status: 'HR_REJECTED' },
      { id: 103, studentId: 4, jdId: 11, status: 'ACCEPTED' },
      { id: 104, studentId: 2, jdId: 11, status: 'INTERVIEW_FAILED' },
      { id: 105, studentId: 5, jdId: 11, status: 'HR_REJECTED' },
    ],
    outcomes: { invited: new Set([101, 103, 104]), passed: new Set([101, 103]), accepted: new Set([101, 103]) },
    rejections: [
      { nominationId: 102, reasonCode: 'MISSING_SKILLS' },
      { nominationId: 105, reasonCode: 'MISSING_SKILLS' },
    ],
    students: new Map([
      [1, { studentCode: 'SV03', fullName: 'Nguyễn An', major: 'CNTT' }],
      [2, { studentCode: 'SV01', fullName: 'Trần Bình', major: null }],
      [3, { studentCode: 'SV05', fullName: 'Lê Chi', major: 'CNTT' }],
      [4, { studentCode: 'SV02', fullName: 'Phạm Dũng', major: 'KTPM' }],
      [5, { studentCode: 'SV04', fullName: 'Võ Em', major: 'HTTT' }],
    ]),
    rounds: [
      { roundNo: 1, publishedAt: at(12), blockingPairs: 0, aiProvenance: [{ model: 'gemini-3.8-flash', promptVersion: 'matching/v1' }], systemVersion: '0.36.0', algorithm: 'DEFERRED_ACCEPTANCE', totalSFinal: 312.5 },
      { roundNo: 2, publishedAt: at(21), blockingPairs: 1, aiProvenance: [{ model: 'gemini-3.8-flash', promptVersion: 'matching/v1' }], systemVersion: '0.36.0', algorithm: 'GLOBAL_OPTIMIZATION', totalSFinal: 80 },
    ],
    rejectionSummary: null,
    ...overrides,
  };
}

const metric = (report: ReturnType<typeof buildCloseReport>, key: string) => report.metrics.find((m) => m.key === key)?.value;

describe('close report (US-6.5)', () => {
  it('GĐ10 metrics follow PRD definitions', () => {
    const report = buildCloseReport(facts());
    // Σ accepted / Σ quota: s1 and s4 at A; quotas 2 + 1 + 0.
    expect(metric(report, 'FILL_RATE')).toEqual({ kind: 'RATE', rate: { numerator: 2, denominator: 3 } });
    // s1, s2, s4, s5 nominated, of the five who chose preferences.
    expect(metric(report, 'NOMINATED_RATE')).toEqual({ kind: 'RATE', rate: { numerator: 4, denominator: 5 } });
    // Of the two placed: s1 at its NV1, s4 at its NV3.
    expect(metric(report, 'NV1_RATE')).toEqual({ kind: 'RATE', rate: { numerator: 1, denominator: 2 } });
    expect(metric(report, 'TOP3_RATE')).toEqual({ kind: 'RATE', rate: { numerator: 2, denominator: 2 } });
    // JDs with a quota only: A 5 NV / 2, B 4 NV / 1 → σ of 2.5 and 4 is 0.75; nominations A 4 / 2, B 1 / 1 → σ 0.5.
    expect(metric(report, 'PREFERENCES_PER_QUOTA_STDDEV')).toEqual({ kind: 'DECIMAL', value: 0.75, fractionDigits: 3 });
    expect(metric(report, 'NOMINATIONS_PER_QUOTA_STDDEV')).toEqual({ kind: 'DECIMAL', value: 0.5, fractionDigits: 3 });
    expect(metric(report, 'BLOCKING_PAIRS_R1')).toEqual({ kind: 'COUNT', value: 0 });
    expect(metric(report, 'BLOCKING_PAIRS_R2')).toEqual({ kind: 'COUNT', value: 1 });
    expect(metric(report, 'TOTAL_S_FINAL_R1')).toEqual({ kind: 'DECIMAL', value: 312.5, fractionDigits: 2 });
    expect(report.metrics.find((m) => m.key === 'TOTAL_S_FINAL_R2')?.label).toContain('Tối ưu');
    expect(metric(report, 'CAMPAIGN_DURATION')).toEqual({ kind: 'DAYS', value: 24.5 });
    expect(metric(report, 'PHASE_DURATION_INTAKE')).toEqual({ kind: 'DAYS', value: 4 });
    expect(metric(report, 'PHASE_DURATION_SUPPLEMENTARY')).toEqual({ kind: 'DAYS', value: 5.5 });
    expect(metric(report, 'LLM_COST_PER_STUDENT')).toEqual({ kind: 'MISSING', reason: NO_DATA_TEXT });
    expect(report.metrics.every((m) => m.definition.length > 0)).toBe(true);
  });

  it('GĐ10 a rate without a denominator and a campaign without rounds are reported as missing', () => {
    const report = buildCloseReport(facts({ preferences: [], nominations: [], rejections: [], rounds: [], phaseHistory: [] }));
    expect(metric(report, 'NOMINATED_RATE')).toMatchObject({ kind: 'MISSING' });
    expect(metric(report, 'NV1_RATE')).toMatchObject({ kind: 'MISSING' });
    expect(metric(report, 'BLOCKING_PAIRS')).toMatchObject({ kind: 'MISSING' });
    expect(metric(report, 'CAMPAIGN_DURATION')).toEqual({ kind: 'MISSING', reason: NO_DATA_TEXT });
    expect(report.metrics.some((m) => m.key.startsWith('PHASE_DURATION_'))).toBe(false);
  });

  it('AC-2 rows by JD and by student, in a stable order', () => {
    const report = buildCloseReport(facts());
    expect(report.jds.map(({ jdId, preferences, nominated, invited, passed, accepted, fillRate }) => ({ jdId, preferences, nominated, invited, passed, accepted, fillRate }))).toEqual([
      // By company: Alpha, Beta, Gamma.
      { jdId: 12, preferences: 4, nominated: 1, invited: 0, passed: 0, accepted: 0, fillRate: { numerator: 0, denominator: 1 } },
      { jdId: 11, preferences: 5, nominated: 4, invited: 3, passed: 2, accepted: 2, fillRate: { numerator: 2, denominator: 2 } },
      { jdId: 13, preferences: 2, nominated: 0, invited: 0, passed: 0, accepted: 0, fillRate: null },
    ]);
    expect(report.students.map(({ studentCode, result, jd, preferenceRank }) => ({ studentCode, result, jd: jd?.title ?? null, preferenceRank }))).toEqual([
      { studentCode: 'SV01', result: UNPLACED_LABEL, jd: null, preferenceRank: null },
      { studentCode: 'SV02', result: PLACED_LABEL, jd: 'Backend', preferenceRank: 3 },
      { studentCode: 'SV03', result: PLACED_LABEL, jd: 'Backend', preferenceRank: 1 },
      { studentCode: 'SV04', result: UNPLACED_LABEL, jd: null, preferenceRank: null },
      { studentCode: 'SV05', result: UNPLACED_LABEL, jd: null, preferenceRank: null },
    ]);
    expect(report.overview.parameters).toHaveLength(10);
    expect(report.overview.milestones.map((m) => m.label)).toEqual([
      'Mở đợt',
      'Hết hạn nộp JD và CV',
      'Hết hạn chọn nguyện vọng',
      'Hết hạn làm bài test',
      'Đóng đợt',
    ]);
    expect(report.overview.aiProvenance).toEqual([{ model: 'gemini-3.8-flash', promptVersion: 'matching/v1' }]);
    // AC-7: the same facts give the same report.
    expect(JSON.stringify(buildCloseReport(facts()))).toBe(JSON.stringify(report));
  });

  it('AC-8 rejections are counted by reason and by JD in code; the summary is only attached', () => {
    const report = buildCloseReport(facts());
    expect(report.rejections.total).toBe(2);
    expect(report.rejections.byReason.find((r) => r.reasonCode === 'MISSING_SKILLS')?.count).toBe(2);
    expect(report.rejections.byReason.map((r) => r.reasonCode)).toEqual(['MISSING_SKILLS', 'TEST_BELOW_EXPECTATION', 'POSITION_FILLED', 'OTHER']);
    expect(report.rejections.byJd.map(({ jdId, total }) => ({ jdId, total }))).toEqual([
      { jdId: 12, total: 1 },
      { jdId: 11, total: 1 },
    ]);
    expect(report.rejections.summary).toBeNull();
    const summarised = buildCloseReport(facts({ rejectionSummary: { summary: 'Thiếu kỹ năng.', model: 'm', promptVersion: 'rejection_summary/v1' } }));
    expect(summarised.rejections.summary).toEqual({ text: 'Thiếu kỹ năng.', model: 'm', promptVersion: 'rejection_summary/v1' });
  });

  it('phase times sum a phase entered twice and stop at the final state', () => {
    const times = phaseTimes([
      { from: 'DRAFT', to: 'INTAKE', at: at(1) },
      { from: 'INTAKE', to: 'ALLOCATION_REVIEW', at: at(2) },
      { from: 'ALLOCATION_REVIEW', to: 'SUPPLEMENTARY', at: at(3) },
      { from: 'SUPPLEMENTARY', to: 'SUPPLEMENTARY', at: at(5) },
      { from: 'SUPPLEMENTARY', to: 'CLOSED', at: at(6) },
    ]);
    expect(times.byPhase.get('SUPPLEMENTARY')).toBe(3 * 86_400_000);
    expect(times.openedAt).toEqual(at(1));
    expect(times.closedAt).toEqual(at(6));
    expect(populationStdDev([])).toBeNull();
  });
});
