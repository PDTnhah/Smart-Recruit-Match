import {
  ALLOCATION_ALGORITHM_LABELS,
  type AllocationAlgorithm,
  CAMPAIGN_DEADLINE_KEYS,
  type CampaignConfig,
  type CampaignDeadlines,
  type CampaignStatus,
  type DashboardRate,
  HR_REJECT_REASON_LABELS,
  HR_REJECT_REASONS,
  type HrRejectReason,
} from '@srm/shared';
import { type DashboardJd, sortDashboardJds } from './dashboard-jd.js';
import { computeFillRates, placementsByJd } from './fill-rate.js';
import type { NominationFact, NominationOutcomes } from './funnel.js';
import { rateOf } from './rate.js';
import { CAMPAIGN_STATUS_LABELS, DEADLINE_LABELS, REPORT_PARAMETERS } from './report-format.js';

// The close report of a campaign (FR-34, UC-08, PRD GĐ10 step 5, US-6.5): its parameters, the
// metrics of PRD › Chỉ số đánh giá hệ thống that the campaign's own data measures, and the results
// by JD, by student and by HR's rejection reason. Every number is computed here, by code; the LLM
// only wrote the summary paragraph (AGENTS › Invariant 1, 2). The fill rates are the dashboard's own
// functions, so both show the same numbers (AC-4). Pure: no NestJS, no Drizzle (Invariant 13).

/** A published round, as the allocation module reports it. */
export interface RoundFacts {
  roundNo: number;
  publishedAt: Date;
  blockingPairs: number;
  aiProvenance: readonly { model: string; promptVersion: string }[];
  systemVersion: string;
  /** The engine of the round (US-5.9, CONTEXT D77). */
  algorithm: AllocationAlgorithm;
  /** Σ S_final of the nominations as published, two decimals. */
  totalSFinal: number;
}

export interface StudentFacts {
  studentCode: string;
  fullName: string;
  major: string | null;
}

/** Everything the report is built from, read in one snapshot of the locked campaign. */
export interface CloseReportFacts {
  campaign: {
    name: string;
    status: CampaignStatus;
    phaseDeadlines: CampaignDeadlines;
    config: CampaignConfig;
  };
  /** Phase changes, oldest first. */
  phaseHistory: readonly { from: CampaignStatus; to: CampaignStatus; at: Date }[];
  exportedAt: Date;
  exportedBy: string;
  /** JDs the center approved. */
  jds: readonly DashboardJd[];
  /** Every preference of the campaign. */
  preferences: readonly { studentId: number; jdId: number; rank: number }[];
  /** Nominations of published rounds. */
  nominations: readonly NominationFact[];
  outcomes: NominationOutcomes;
  rejections: readonly { nominationId: number; reasonCode: HrRejectReason }[];
  students: ReadonlyMap<number, StudentFacts>;
  /** Published rounds, by round number. */
  rounds: readonly RoundFacts[];
  rejectionSummary: { summary: string; model: string; promptVersion: string } | null;
}

/** A metric's value as code computed it; the file builders format it. */
export type MetricValue =
  | { kind: 'RATE'; rate: DashboardRate }
  | { kind: 'DECIMAL'; value: number; fractionDigits: number }
  | { kind: 'COUNT'; value: number }
  /** A duration in days, rounded to hundredths. */
  | { kind: 'DAYS'; value: number }
  | { kind: 'MISSING'; reason: string };

export interface ReportMetric {
  key: string;
  label: string;
  value: MetricValue;
  /** Printed next to the number (AC-3). */
  definition: string;
}

export interface JdReportRow {
  jdId: number;
  companyName: string;
  title: string;
  quota: number;
  /** Preferences of every rank. */
  preferences: number;
  nominated: number;
  invited: number;
  passed: number;
  accepted: number;
  fillRate: DashboardRate | null;
}

export const PLACED_LABEL = 'Đã có nơi thực tập';
export const UNPLACED_LABEL = 'Chưa được phân bổ';

export interface StudentReportRow {
  studentId: number;
  studentCode: string;
  fullName: string;
  major: string | null;
  placed: boolean;
  result: typeof PLACED_LABEL | typeof UNPLACED_LABEL;
  /** The JD whose offer the student accepted. */
  jd: { companyName: string; title: string } | null;
  /** NV rank of that JD. */
  preferenceRank: number | null;
}

export interface RejectionReport {
  byReason: { reasonCode: HrRejectReason; label: string; count: number }[];
  total: number;
  /** JDs with at least one rejection, in the order of the JD table. */
  byJd: { jdId: number; companyName: string; title: string; counts: Record<HrRejectReason, number>; total: number }[];
  summary: { text: string; model: string; promptVersion: string } | null;
}

export interface CloseReport {
  overview: {
    campaignName: string;
    statusLabel: string;
    exportedAt: Date;
    exportedBy: string;
    milestones: { label: string; at: Date | null }[];
    parameters: { label: string; value: number }[];
    rounds: RoundFacts[];
    /** Every model and prompt version of the rounds' snapshots, distinct (BR-17). */
    aiProvenance: { model: string; promptVersion: string }[];
  };
  metrics: ReportMetric[];
  jds: JdReportRow[];
  students: StudentReportRow[];
  rejections: RejectionReport;
}

/** AC-9: printed where the summary would be when the job has not answered, failed or was refused. */
export const NO_SUMMARY_TEXT = 'Chưa có bản tổng hợp tự động';

/** AC-3: the cost per student needs `campaign_id` on each LLM call (US-6.2, CONTEXT D71). */
export const NO_DATA_TEXT = 'Chưa có số liệu';

const MS_PER_DAY = 86_400_000;

/** Phases a campaign spends time in, in order; the final states end it. */
const TIMED_PHASES = ['INTAKE', 'PREFERENCE_SELECTION', 'TESTING', 'ALLOCATION_REVIEW', 'SUPPLEMENTARY'] as const satisfies readonly CampaignStatus[];

const compareStrings = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Population standard deviation (divides by n); null without a value. */
export function populationStdDev(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length);
}

const toDays = (ms: number) => Math.round((ms / MS_PER_DAY) * 100) / 100;

function rateValue(numerator: number, denominator: number, emptyReason: string): MetricValue {
  const rate = rateOf(numerator, denominator);
  return rate ? { kind: 'RATE', rate } : { kind: 'MISSING', reason: emptyReason };
}

function stdDevValue(values: readonly number[]): MetricValue {
  const value = populationStdDev(values);
  return value === null ? { kind: 'MISSING', reason: 'Không có JD có chỉ tiêu' } : { kind: 'DECIMAL', value, fractionDigits: 3 };
}

/** When the campaign opened and closed, and the time it spent in each phase (sums, in ms). */
export function phaseTimes(history: CloseReportFacts['phaseHistory']): {
  openedAt: Date | null;
  closedAt: Date | null;
  byPhase: Map<CampaignStatus, number>;
} {
  const byPhase = new Map<CampaignStatus, number>();
  history.forEach((change, index) => {
    const next = history[index + 1];
    if (next && (TIMED_PHASES as readonly CampaignStatus[]).includes(change.to)) {
      byPhase.set(change.to, (byPhase.get(change.to) ?? 0) + (next.at.getTime() - change.at.getTime()));
    }
  });
  return {
    openedAt: history.find((change) => change.from === 'DRAFT' && change.to === 'INTAKE')?.at ?? null,
    closedAt: history.find((change) => change.to === 'CLOSED')?.at ?? null,
    byPhase,
  };
}

/** AC-2, AC-3, AC-7: the same facts always give the same report but for when and by whom it was exported. */
export function buildCloseReport(facts: CloseReportFacts): CloseReport {
  const jds = sortDashboardJds(facts.jds);
  const rankOf = new Map(facts.preferences.map((p) => [`${p.studentId}:${p.jdId}`, p.rank]));

  // By JD: the dashboard's fill rates (AC-4), then the other counts of the same nominations.
  const placements = placementsByJd(facts.nominations, facts.outcomes.accepted);
  const fillRates = computeFillRates(jds.map((jd) => ({ ...jd, ...(placements.get(jd.jdId) ?? { accepted: 0, inProgress: 0 }) })));
  const preferencesOfJd = countBy(facts.preferences, (p) => p.jdId);
  const nominatedOfJd = countBy(facts.nominations, (n) => n.jdId);
  const invitedOfJd = countBy(facts.nominations.filter((n) => facts.outcomes.invited.has(n.id)), (n) => n.jdId);
  const passedOfJd = countBy(facts.nominations.filter((n) => facts.outcomes.passed.has(n.id)), (n) => n.jdId);
  const jdRows: JdReportRow[] = fillRates.rows.map((row) => ({
    jdId: row.jdId,
    companyName: row.companyName,
    title: row.title,
    quota: row.quota,
    preferences: preferencesOfJd.get(row.jdId) ?? 0,
    nominated: nominatedOfJd.get(row.jdId) ?? 0,
    invited: invitedOfJd.get(row.jdId) ?? 0,
    passed: passedOfJd.get(row.jdId) ?? 0,
    accepted: row.accepted,
    fillRate: row.rate,
  }));

  // By student: everyone who chose a preference, placed or not (PRD › Vòng đời › Sinh viên trong đợt).
  const jdById = new Map(jds.map((jd) => [jd.jdId, jd]));
  const acceptedJdOf = new Map<number, number>();
  for (const nomination of [...facts.nominations].sort((a, b) => a.id - b.id)) {
    if (facts.outcomes.accepted.has(nomination.id) && !acceptedJdOf.has(nomination.studentId)) {
      acceptedJdOf.set(nomination.studentId, nomination.jdId);
    }
  }
  const studentRows: StudentReportRow[] = [...new Set(facts.preferences.map((p) => p.studentId))]
    .map((studentId): StudentReportRow => {
      const record = facts.students.get(studentId);
      const jdId = acceptedJdOf.get(studentId);
      const jd = jdId === undefined ? undefined : jdById.get(jdId);
      return {
        studentId,
        studentCode: record?.studentCode ?? '',
        fullName: record?.fullName ?? '',
        major: record?.major ?? null,
        placed: jdId !== undefined,
        result: jdId === undefined ? UNPLACED_LABEL : PLACED_LABEL,
        jd: jd ? { companyName: jd.companyName, title: jd.title } : null,
        preferenceRank: jdId === undefined ? null : (rankOf.get(`${studentId}:${jdId}`) ?? null),
      };
    })
    .sort((a, b) => compareStrings(a.studentCode, b.studentCode) || a.studentId - b.studentId);

  return {
    overview: overviewOf(facts),
    metrics: metricsOf(facts, jdRows, studentRows, fillRates.total.rate),
    jds: jdRows,
    students: studentRows,
    rejections: rejectionsOf(facts, jdRows),
  };
}

function overviewOf(facts: CloseReportFacts): CloseReport['overview'] {
  const { openedAt, closedAt } = phaseTimes(facts.phaseHistory);
  const deadlines = facts.campaign.phaseDeadlines;
  const provenance = new Map<string, { model: string; promptVersion: string }>();
  for (const round of facts.rounds) {
    for (const item of round.aiProvenance) provenance.set(`${item.model}\u0000${item.promptVersion}`, { ...item });
  }
  return {
    campaignName: facts.campaign.name,
    statusLabel: CAMPAIGN_STATUS_LABELS[facts.campaign.status],
    exportedAt: facts.exportedAt,
    exportedBy: facts.exportedBy,
    milestones: [
      { label: 'Mở đợt', at: openedAt },
      ...CAMPAIGN_DEADLINE_KEYS.map((key) => ({ label: DEADLINE_LABELS[key], at: deadlines[key] ? new Date(deadlines[key]) : null })),
      { label: 'Đóng đợt', at: closedAt },
    ],
    parameters: REPORT_PARAMETERS.map(({ key, label }) => ({ label, value: facts.campaign.config[key] as number })),
    rounds: facts.rounds.map((round) => ({ ...round, aiProvenance: [...round.aiProvenance] })),
    aiProvenance: [...provenance.values()].sort(
      (a, b) => compareStrings(a.model, b.model) || compareStrings(a.promptVersion, b.promptVersion),
    ),
  };
}

function metricsOf(
  facts: CloseReportFacts,
  jdRows: readonly JdReportRow[],
  studentRows: readonly StudentReportRow[],
  fillRate: DashboardRate | null,
): ReportMetric[] {
  const chose = studentRows.length;
  const nominatedStudents = new Set(facts.nominations.map((n) => n.studentId)).size;
  const placed = studentRows.filter((row) => row.placed);
  const withQuota = jdRows.filter((row) => row.quota > 0);
  const { openedAt, closedAt, byPhase } = phaseTimes(facts.phaseHistory);

  const metrics: ReportMetric[] = [
    {
      key: 'FILL_RATE',
      label: 'Tỷ lệ lấp đầy chỉ tiêu',
      value: fillRate ? { kind: 'RATE', rate: fillRate } : { kind: 'MISSING', reason: 'Không có chỉ tiêu' },
      definition: 'Tổng số sinh viên đã nhận thực tập / tổng chỉ tiêu của các JD đã duyệt (cùng số với dashboard).',
    },
    {
      key: 'NOMINATED_RATE',
      label: 'Tỷ lệ sinh viên có đề cử',
      value: rateValue(nominatedStudents, chose, 'Không có sinh viên chọn nguyện vọng'),
      definition: 'Số sinh viên có ít nhất một đề cử ở vòng đã công bố / số sinh viên đã chọn nguyện vọng.',
    },
    {
      key: 'NV1_RATE',
      label: 'Tỷ lệ vào NV1',
      value: rateValue(placed.filter((row) => row.preferenceRank === 1).length, placed.length, 'Chưa có sinh viên nhận thực tập'),
      definition: 'Số sinh viên nhận thực tập ở JD là NV1 của mình / số sinh viên đã nhận thực tập.',
    },
    {
      key: 'TOP3_RATE',
      label: 'Tỷ lệ vào top-3 nguyện vọng',
      value: rateValue(
        placed.filter((row) => row.preferenceRank !== null && row.preferenceRank <= 3).length,
        placed.length,
        'Chưa có sinh viên nhận thực tập',
      ),
      definition: 'Số sinh viên nhận thực tập ở JD thuộc NV1–NV3 của mình / số sinh viên đã nhận thực tập.',
    },
    {
      key: 'PREFERENCES_PER_QUOTA_STDDEV',
      label: 'Độ lệch chuẩn của số NV / chỉ tiêu giữa các JD',
      value: stdDevValue(withQuota.map((row) => row.preferences / row.quota)),
      definition: 'Độ lệch chuẩn tổng thể (chia cho số JD) của số nguyện vọng mọi thứ tự / chỉ tiêu, trên các JD có chỉ tiêu > 0.',
    },
    {
      key: 'NOMINATIONS_PER_QUOTA_STDDEV',
      label: 'Độ lệch chuẩn của số đề cử / chỉ tiêu giữa các JD',
      value: stdDevValue(withQuota.map((row) => row.nominated / row.quota)),
      definition: 'Độ lệch chuẩn tổng thể (chia cho số JD) của số đề cử ở các vòng đã công bố / chỉ tiêu, trên các JD có chỉ tiêu > 0.',
    },
  ];

  const unstable =
    'Số cặp (sinh viên, JD) bất ổn định của danh sách đề cử đã công bố, kể cả điều chỉnh tay, kiểm lại bằng checkStability trên snapshot đầu vào của vòng. Vòng chạy Deferred Acceptance không có cặp nào nếu không điều chỉnh tay; vòng tối ưu phân công toàn cục có thể có (CONTEXT D77).';
  const total = 'Tổng S_final của các đề cử đã công bố của vòng (kể cả điều chỉnh tay), kèm thuật toán phân bổ của vòng.';
  if (facts.rounds.length === 0) {
    metrics.push({ key: 'BLOCKING_PAIRS', label: 'Số cặp bất ổn định', value: { kind: 'MISSING', reason: 'Không có vòng đã công bố' }, definition: unstable });
  }
  for (const round of facts.rounds) {
    metrics.push({
      key: `BLOCKING_PAIRS_R${round.roundNo}`,
      label: `Số cặp bất ổn định — vòng ${round.roundNo}`,
      value: { kind: 'COUNT', value: round.blockingPairs },
      definition: unstable,
    });
    metrics.push({
      key: `TOTAL_S_FINAL_R${round.roundNo}`,
      label: `Tổng S_final — vòng ${round.roundNo} (${ALLOCATION_ALGORITHM_LABELS[round.algorithm]})`,
      value: { kind: 'DECIMAL', value: round.totalSFinal, fractionDigits: 2 },
      definition: total,
    });
  }

  metrics.push({
    key: 'CAMPAIGN_DURATION',
    label: 'Thời gian xử lý đợt (ngày)',
    value: openedAt && closedAt ? { kind: 'DAYS', value: toDays(closedAt.getTime() - openedAt.getTime()) } : { kind: 'MISSING', reason: NO_DATA_TEXT },
    definition: 'Từ lúc mở đợt đến lúc đóng đợt, theo thời điểm chuyển trạng thái của đợt.',
  });
  for (const phase of TIMED_PHASES) {
    const ms = byPhase.get(phase);
    if (ms === undefined) continue;
    metrics.push({
      key: `PHASE_DURATION_${phase}`,
      label: `Thời gian giai đoạn "${CAMPAIGN_STATUS_LABELS[phase]}" (ngày)`,
      value: { kind: 'DAYS', value: toDays(ms) },
      definition: 'Từ lúc đợt vào giai đoạn này đến lúc chuyển sang giai đoạn sau; cộng dồn nếu vào nhiều lần.',
    });
  }
  metrics.push({
    key: 'LLM_COST_PER_STUDENT',
    label: 'Chi phí LLM trên mỗi sinh viên',
    value: { kind: 'MISSING', reason: NO_DATA_TEXT },
    definition: 'Tổng chi phí các lượt gọi LLM của đợt / số sinh viên đã nộp CV. Cần chi phí theo đợt của US-6.2.',
  });
  return metrics;
}

function rejectionsOf(facts: CloseReportFacts, jdRows: readonly JdReportRow[]): RejectionReport {
  const jdOf = new Map(facts.nominations.map((n) => [n.id, n.jdId]));
  const zero = () => Object.fromEntries(HR_REJECT_REASONS.map((reason) => [reason, 0])) as Record<HrRejectReason, number>;
  const total = zero();
  const byJd = new Map<number, Record<HrRejectReason, number>>();
  for (const { nominationId, reasonCode } of facts.rejections) {
    total[reasonCode] += 1;
    const jdId = jdOf.get(nominationId);
    if (jdId === undefined) continue;
    const counts = byJd.get(jdId) ?? zero();
    counts[reasonCode] += 1;
    byJd.set(jdId, counts);
  }
  const sum = (counts: Record<HrRejectReason, number>) => HR_REJECT_REASONS.reduce((acc, reason) => acc + counts[reason], 0);
  return {
    byReason: HR_REJECT_REASONS.map((reasonCode) => ({ reasonCode, label: HR_REJECT_REASON_LABELS[reasonCode], count: total[reasonCode] })),
    total: sum(total),
    byJd: jdRows.flatMap((row) => {
      const counts = byJd.get(row.jdId);
      return counts ? [{ jdId: row.jdId, companyName: row.companyName, title: row.title, counts, total: sum(counts) }] : [];
    }),
    summary: facts.rejectionSummary
      ? { text: facts.rejectionSummary.summary, model: facts.rejectionSummary.model, promptVersion: facts.rejectionSummary.promptVersion }
      : null,
  };
}

function countBy<T>(items: readonly T[], keyOf: (item: T) => number): Map<number, number> {
  const counts = new Map<number, number>();
  for (const item of items) counts.set(keyOf(item), (counts.get(keyOf(item)) ?? 0) + 1);
  return counts;
}
