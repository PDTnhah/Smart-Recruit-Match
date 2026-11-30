import type { AppealStatus, QuestionReportStatus } from '@srm/shared';
import { CircleCheck, CircleMinus, CircleX, Hourglass } from 'lucide-react';
import type { IconBadgeStyle } from '@/shared/ui/icon-badge';

// Badges of appeals and reports of wrong questions (US-4.6, DESIGN.md §6 `badge`), the same in the
// student's result page and the center's "Phúc khảo".

export const APPEAL_STATUS_STYLE: Record<AppealStatus, IconBadgeStyle> = {
  REQUESTED: { variant: 'secondary', icon: Hourglass },
  RESOLVED: { variant: 'default', icon: CircleCheck },
};

export const REPORT_STATUS_STYLE: Record<QuestionReportStatus, IconBadgeStyle> = {
  OPEN: { variant: 'secondary', icon: Hourglass },
  REJECTED: { variant: 'outline', icon: CircleX },
  ACCEPTED: { variant: 'default', icon: CircleCheck },
};

/** A question retired after the test: it leaves the scores (CONTEXT D69). */
export const UNCOUNTED_STYLE: IconBadgeStyle = { variant: 'outline', icon: CircleMinus };
export const UNCOUNTED_LABEL = 'Đã loại, không tính điểm';
