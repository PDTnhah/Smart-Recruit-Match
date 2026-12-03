import type { CampaignConfig, CampaignDeadlineKey, CampaignStatus, DashboardRate } from '@srm/shared';

// Wording and number formats of the close report (US-6.5), shared by the Excel and PDF files so both
// read the same. Vietnamese, as every user-facing string (AGENTS › Ngôn ngữ); times in Vietnam time.
// Pure: no NestJS, no Drizzle (AGENTS › Invariant 13).

export const REPORT_TIME_ZONE = 'Asia/Ho_Chi_Minh';

/** Phase names of PRD GĐ0, as the center portal shows them. */
export const CAMPAIGN_STATUS_LABELS: Readonly<Record<CampaignStatus, string>> = {
  DRAFT: 'Nháp',
  INTAKE: 'Mở nhận JD/CV',
  PREFERENCE_SELECTION: 'Chọn nguyện vọng',
  TESTING: 'Làm test',
  ALLOCATION_REVIEW: 'Phân bổ và HR duyệt',
  SUPPLEMENTARY: 'Vòng bổ sung',
  CLOSED: 'Đã đóng',
  CANCELLED: 'Đã hủy',
};

export const DEADLINE_LABELS: Readonly<Record<CampaignDeadlineKey, string>> = {
  intake_end: 'Hết hạn nộp JD và CV',
  preference_end: 'Hết hạn chọn nguyện vọng',
  testing_end: 'Hết hạn làm bài test',
};

/** AC-2: the parameters of the overview, in the PRD's order and notation. */
export const REPORT_PARAMETERS: readonly { key: keyof CampaignConfig; label: string }[] = [
  { key: 'n_nv', label: 'N_NV — số nguyện vọng tối đa' },
  { key: 'theta_cv', label: 'θ_cv — ngưỡng S_cv' },
  { key: 'theta_test', label: 'θ_test — ngưỡng S_test' },
  { key: 'alpha', label: 'α — trọng số S_cv trong S_final' },
  { key: 'beta', label: 'β — trọng số S_test trong S_final' },
  { key: 'k', label: 'k — hệ số đề cử trên chỉ tiêu' },
  { key: 'r_max', label: 'R_max — số vòng phân bổ tối đa' },
  { key: 't_test_minutes', label: 'T_test — thời gian làm bài (phút)' },
  { key: 'sla_hr_business_days', label: 'SLA_HR — hạn HR duyệt (ngày làm việc)' },
  { key: 't_offer_days', label: 'T_offer — hạn trả lời lời mời (ngày)' },
];

const dateTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: REPORT_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** `dd/MM/yyyy HH:mm` in Vietnam time. */
export function formatDateTime(at: Date | string): string {
  const parts = Object.fromEntries(dateTime.formatToParts(new Date(at)).map((part) => [part.type, part.value]));
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`;
}

const percent = new Intl.NumberFormat('vi-VN', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** `numerator / denominator` as a percentage with one decimal, e.g. `14,3%`. */
export function formatRate(rate: DashboardRate): string {
  return percent.format(rate.numerator / rate.denominator);
}

/** A decimal number in Vietnamese notation, e.g. `0,471`. */
export function formatDecimal(value: number, fractionDigits: number): string {
  return new Intl.NumberFormat('vi-VN', { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(value);
}
