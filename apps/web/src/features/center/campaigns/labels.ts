import type {
  CampaignConfig,
  CampaignDeadlineKey,
  CampaignStatus,
  CompetitionThresholds,
  NoPreferencePolicy,
  OfferDeclinePolicy,
  ScvCriterion,
} from '@srm/shared';
import type { badgeVariants } from '@/components/ui/badge';
import type { VariantProps } from 'class-variance-authority';

// UI wording of the campaign screens (DESIGN.md §9). Phase names follow PRD GĐ0.

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  DRAFT: 'Nháp',
  INTAKE: 'Mở nhận JD/CV',
  PREFERENCE_SELECTION: 'Chọn nguyện vọng',
  TESTING: 'Làm test',
  ALLOCATION_REVIEW: 'Phân bổ và HR duyệt',
  SUPPLEMENTARY: 'Vòng bổ sung',
  CLOSED: 'Đã đóng',
  CANCELLED: 'Đã hủy',
};

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>['variant']>;

/** The label always carries the meaning; the variant only separates draft, running and closed. */
export const CAMPAIGN_STATUS_BADGE: Record<CampaignStatus, BadgeVariant> = {
  DRAFT: 'outline',
  INTAKE: 'default',
  PREFERENCE_SELECTION: 'default',
  TESTING: 'default',
  ALLOCATION_REVIEW: 'default',
  SUPPLEMENTARY: 'default',
  CLOSED: 'secondary',
  CANCELLED: 'secondary',
};

export const DEADLINE_LABELS: Record<CampaignDeadlineKey, { label: string; description: string }> = {
  intake_end: {
    label: 'Hết hạn nộp JD và CV',
    description: 'Đến mốc này, đợt chuyển sang giai đoạn chọn nguyện vọng.',
  },
  preference_end: {
    label: 'Hết hạn chọn nguyện vọng',
    description: 'Đến mốc này, đợt chuyển sang giai đoạn làm test.',
  },
  testing_end: {
    label: 'Hết hạn làm bài test',
    description: 'Đến mốc này, đợt chuyển sang giai đoạn phân bổ và HR duyệt.',
  },
};

/** Parameters entered as numbers; the policy keys of US-3.3 are choices, not numbers. */
export type NumericConfigKey = { [K in keyof CampaignConfig]: CampaignConfig[K] extends number ? K : never }[keyof CampaignConfig];

export interface ParameterField {
  key: NumericConfigKey;
  label: string;
  description: string;
  /** Step of the number input; decimals use 0.01, counts use 1. */
  step: number;
}

/** Campaign parameters of PRD GĐ0, in the order of its table, then the reminder lead time (US-1.7). */
export const PARAMETER_FIELDS: readonly ParameterField[] = [
  { key: 'n_nv', label: 'Số nguyện vọng tối đa (N_NV)', description: 'Mặc định 3.', step: 1 },
  {
    key: 'theta_cv',
    label: 'Ngưỡng điểm phù hợp CV (θ_cv)',
    description: 'Thang 0–100. JD có S_cv từ ngưỡng này trở lên mới vào shortlist. Mặc định 50.',
    step: 1,
  },
  {
    key: 'theta_test',
    label: 'Ngưỡng điểm test (θ_test)',
    description: 'Thang 0–100. Điểm test tối thiểu để được đề cử. Mặc định 40.',
    step: 1,
  },
  { key: 'alpha', label: 'Trọng số điểm CV (α)', description: 'Từ 0 đến 1, α + β = 1. Mặc định 0,4.', step: 0.01 },
  { key: 'beta', label: 'Trọng số điểm test (β)', description: 'Từ 0 đến 1, α + β = 1. Mặc định 0,6.', step: 0.01 },
  { key: 'k', label: 'Hệ số đề cử (k)', description: 'Từ 1 trở lên. Mặc định 1,5.', step: 0.1 },
  { key: 'r_max', label: 'Số vòng phân bổ tối đa (R_max)', description: 'Mặc định 3.', step: 1 },
  { key: 't_test_minutes', label: 'Thời gian làm bài test (phút)', description: 'Mặc định 45.', step: 1 },
  {
    key: 'sla_hr_business_days',
    label: 'Hạn HR phản hồi (ngày làm việc)',
    description: 'Mặc định 5.',
    step: 1,
  },
  {
    key: 't_offer_days',
    label: 'Hạn sinh viên xác nhận lời mời (ngày)',
    description: 'Mặc định 3.',
    step: 1,
  },
  {
    key: 'reserve_ttl_days',
    label: 'Thời hạn dự bị (ngày)',
    description:
      'Sinh viên dự bị chờ suất trống tối đa chừng này ngày, tính từ lúc HR nhập kết quả; hết hạn thì về hàng chờ. Từ 1 đến 60. Mặc định 7.',
    step: 1,
  },
  {
    key: 'reminder_hours_before',
    label: 'Nhắc trước hạn (giờ)',
    description: 'Sinh viên chưa hoàn thành việc của giai đoạn được nhắc khi còn chừng này giờ. Từ 1 đến 168. Mặc định 24.',
    step: 1,
  },
  {
    key: 'match_top_m',
    label: 'Số JD AI chấm cho mỗi CV (M)',
    description: 'AI chỉ chấm dự án cho M JD có điểm kỹ năng cao nhất của mỗi CV. Từ 1 đến 50. Mặc định 10.',
    step: 1,
  },
  {
    key: 'appeal_window_hours',
    label: 'Thời hạn phúc khảo (giờ)',
    description:
      'Tính từ lúc sinh viên nhận kết quả test. Hết hạn này, nguyện vọng có điểm test dưới θ_test mới bị loại. Từ 1 đến 168. Mặc định 48.',
    step: 1,
  },
  {
    key: 'bank_review_sample_size',
    label: 'Số câu của mẫu duyệt đề',
    description:
      'HR hoặc Trung tâm duyệt chừng này câu chọn ngẫu nhiên từ ngân hàng câu hỏi của mỗi JD, chia đều theo các ô của ma trận đề. Từ 1 đến 50. Mặc định 10.',
    step: 1,
  },
];

/** The five S_cv criteria (PRD › S_cv table); the student's explanation of a score uses the same names. */
export const SCV_CRITERION_LABELS: Record<ScvCriterion, string> = {
  must_have: 'Kỹ năng bắt buộc',
  nice_to_have: 'Kỹ năng bổ trợ',
  project: 'Dự án, kinh nghiệm liên quan',
  education: 'Học vấn (ngành, GPA)',
  language: 'Ngoại ngữ, chứng chỉ',
};

/** Weights wᵢ of the five S_cv criteria, in PRD › S_cv table order (US-3.1, CONTEXT D41). */
export const SCV_WEIGHT_FIELDS: readonly ParameterField[] = [
  { key: 'scv_weight_must_have', label: SCV_CRITERION_LABELS.must_have, description: 'Mặc định 0,4.', step: 0.01 },
  { key: 'scv_weight_nice_to_have', label: SCV_CRITERION_LABELS.nice_to_have, description: 'Mặc định 0,15.', step: 0.01 },
  { key: 'scv_weight_project', label: SCV_CRITERION_LABELS.project, description: 'Mặc định 0,2.', step: 0.01 },
  { key: 'scv_weight_education', label: SCV_CRITERION_LABELS.education, description: 'Mặc định 0,15.', step: 0.01 },
  { key: 'scv_weight_language', label: SCV_CRITERION_LABELS.language, description: 'Mặc định 0,1.', step: 0.01 },
];

/** Q6 (CONTEXT D47): what happens at `preference_end` to a student with suggestions and no saved preference. */
export const NO_PREFERENCE_POLICY_LABELS: Record<NoPreferencePolicy, string> = {
  AUTO_ASSIGN_TOP_SCV: 'Tự gán các JD có điểm phù hợp cao nhất',
  NONE: 'Không tự gán',
};

/** Q4 (US-5.4, CONTEXT D66): what a declined or expired offer means for the next rounds. */
export const OFFER_DECLINE_POLICY_LABELS: Record<OfferDeclinePolicy, string> = {
  DEMOTE: 'Xếp sau mọi sinh viên ở các vòng còn lại',
  EXCLUDE: 'Không xét ở các vòng còn lại',
};

export { ALLOCATION_ALGORITHM_LABELS } from '@srm/shared';

/** US-5.9 (CONTEXT D77): the engine of GĐ7, locked from preference selection on. */
export const ALLOCATION_ALGORITHM_FIELD = {
  label: 'Thuật toán phân bổ',
  description:
    'Tối ưu toàn cục: tổng S_final của cả đợt lớn nhất, không xét thứ tự nguyện vọng, có thể có cặp bất ổn định. Trì hoãn chấp nhận: ưu tiên nguyện vọng cao hơn, kết quả ổn định. Không đổi được từ giai đoạn chọn nguyện vọng.',
} as const;

export const OFFER_DECLINE_POLICY_FIELD = {
  label: 'Khi sinh viên từ chối hoặc quá hạn trả lời lời mời',
  description: 'Áp dụng ở các vòng bổ sung của đợt. Mặc định: xếp sau mọi sinh viên khác.',
} as const;

/** `require_full_preferences`, keyed by the value the Select carries. */
export const REQUIRE_FULL_PREFERENCES_LABELS: Record<'true' | 'false', string> = {
  false: 'Khuyến nghị chọn đủ N_NV',
  true: 'Bắt buộc chọn đủ N_NV',
};

/** The two choices of GĐ4 (US-3.3 AC-19), after the numbers. */
export const PREFERENCE_POLICY_FIELDS = {
  no_preference_policy: {
    label: 'Khi sinh viên không chọn nguyện vọng',
    description:
      'Đến hạn chọn nguyện vọng, sinh viên có JD được gợi ý mà chưa lưu nguyện vọng nào được xử lý theo lựa chọn này. Mặc định: tự gán tối đa N_NV JD đầu danh sách gợi ý.',
  },
  require_full_preferences: {
    label: 'Số nguyện vọng phải chọn',
    description:
      'Bắt buộc: sinh viên phải chọn đủ N_NV nguyện vọng (hoặc tất cả JD được gợi ý nếu ít hơn) mới lưu được. Mặc định: khuyến nghị.',
  },
} as const satisfies Partial<Record<keyof CampaignConfig, { label: string; description: string }>>;

/**
 * The two ratios of preferences per quota where the competition level of a JD changes (US-3.4
 * AC-9, CONTEXT D48). Labels match the shared schema's error messages.
 */
export const COMPETITION_THRESHOLD_FIELDS: readonly {
  key: keyof CompetitionThresholds;
  label: string;
  description: string;
}[] = [
  {
    key: 'low_below',
    label: 'Ngưỡng cạnh tranh thấp',
    description:
      'Số nguyện vọng / chỉ tiêu dưới ngưỡng này là cạnh tranh thấp; JD được gợi ý ở mức này có nhãn "Phù hợp – ít cạnh tranh". Mặc định 1.',
  },
  {
    key: 'high_from',
    label: 'Ngưỡng cạnh tranh cao',
    description:
      'Số nguyện vọng / chỉ tiêu từ ngưỡng này trở lên là cạnh tranh cao; giữa hai ngưỡng là trung bình. Lớn hơn ngưỡng thấp. Mặc định 3.',
  },
];

/** Why a draft could not be opened, by `reasonCode` of the 422 answer (US-1.4 AC-5). */
export const OPEN_FAILURE_MESSAGES: Record<string, string> = {
  DEADLINES_MISSING: 'Đợt chưa đủ ba mốc thời gian. Thêm các mốc còn thiếu rồi mở lại.',
  DEADLINE_IN_PAST: 'Có mốc thời gian đã qua. Lùi các mốc đó về sau rồi mở lại.',
};

/** Phases in which CENTER can send the closed sessions' essays early (US-4.4 AC-2, CONTEXT D53). */
export const ESSAY_GRADING_PHASES: readonly CampaignStatus[] = ['TESTING', 'ALLOCATION_REVIEW'];
