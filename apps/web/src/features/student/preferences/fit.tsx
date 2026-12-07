import type { StudentJdFit } from '@srm/shared';
import { CircleDashed, CircleMinus, Star, TriangleAlert } from 'lucide-react';
import { IconBadge, type IconBadgeStyle } from '@/shared/ui/icon-badge';
import { FIT_LABELS } from './labels';

// Where the student stands on a JD of their campaign (US-3.7, CONTEXT D73), as a badge with an icon
// (DESIGN.md §6 `badge`, §11).

const FIT_STYLE: Record<StudentJdFit, IconBadgeStyle> = {
  SUGGESTED: { variant: 'default', icon: Star },
  BELOW_THRESHOLD: { variant: 'outline', icon: CircleMinus },
  INELIGIBLE: { variant: 'outline', icon: TriangleAlert },
  NOT_SCORED: { variant: 'outline', icon: CircleDashed },
  PENDING: { variant: 'outline', icon: CircleDashed },
};

export function FitBadge({ fit }: { fit: StudentJdFit }) {
  return <IconBadge style={FIT_STYLE[fit]}>{FIT_LABELS[fit]}</IconBadge>;
}
