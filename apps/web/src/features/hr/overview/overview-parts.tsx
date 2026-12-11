import type { HrCampaign } from '@srm/shared';
import { CalendarRange, CircleAlert, SearchX } from 'lucide-react';
import type { ReactNode } from 'react';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { apiErrorMessage } from '@/shared/api/errors';
import { HrCampaignSelect } from './campaign-select';
import { useSelectedHrCampaign } from './campaigns';

// Parts shared by "Ứng viên được đề cử" and "Phỏng vấn" of the HR portal (US-5.8, DESIGN.md §6, §7).

/** "Tất cả" of a filter: Radix refuses an empty value (DESIGN.md §6 › select). */
export const ALL = 'ALL';

export function LoadError({ title, error, onRetry }: { title: string; error: unknown; onRetry: () => void }) {
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{apiErrorMessage(error)}</AlertDescription>
      <AlertAction>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Thử lại
        </Button>
      </AlertAction>
    </Alert>
  );
}

export function OverviewSkeleton({ stats }: { stats: number }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className={cn('grid gap-4 sm:grid-cols-2', stats === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4')}>
        {Array.from({ length: stats }, (_, index) => (
          <Skeleton key={index} className="h-20 w-full" />
        ))}
      </div>
      <Skeleton className="h-10 w-full" />
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-12 w-full" />
      ))}
    </div>
  );
}

/**
 * The page: title, campaign picker and the four states of the campaign list (DESIGN.md §7); the
 * campaign's own content is keyed by its id, so switching campaigns starts it afresh.
 */
export function HrOverviewPage({
  title,
  description,
  stats,
  children,
}: {
  title: string;
  description: string;
  stats: number;
  children: (campaign: HrCampaign) => ReactNode;
}) {
  const { campaigns, campaign, select } = useSelectedHrCampaign();
  let content;
  if (campaigns.isPending) {
    content = <OverviewSkeleton stats={stats} />;
  } else if (campaigns.isError) {
    content = <LoadError title="Không tải được danh sách đợt" error={campaigns.error} onRetry={() => void campaigns.refetch()} />;
  } else if (campaign === null) {
    content = (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarRange />
          </EmptyMedia>
          <EmptyTitle>Chưa có đợt nào có JD của công ty</EmptyTitle>
          <EmptyDescription>Danh sách hiện ở đây khi công ty có JD trong một đợt thực tập đang mở.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  } else {
    content = <div key={campaign.id}>{children(campaign)}</div>;
  }
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="font-heading text-xl font-semibold md:text-2xl">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <HrCampaignSelect campaigns={campaigns.data?.items ?? []} value={campaign} onChange={select} />
      </div>
      {content}
    </div>
  );
}

/** One figure of the summary row; `alert` marks one that asks HR to act (words say why, §11). */
export function StatCard({ label, value, hint, alert = false }: { label: string; value: number | string; hint?: string; alert?: boolean }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className={alert ? 'text-2xl tabular-nums text-destructive' : 'text-2xl tabular-nums'}>
          {typeof value === 'number' ? formatNumber(value) : value}
        </CardTitle>
        {hint && <CardDescription>{hint}</CardDescription>}
      </CardHeader>
    </Card>
  );
}

export interface FilterOption {
  value: string;
  label: string;
}

/** A filter of the list (DESIGN.md §6 › select: `aria-label`, "Tất cả" as its own value). */
export function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly FilterOption[];
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full sm:w-56" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} textValue={option.label}>
            <span className="break-words">{option.label}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Search by the student's name or code (accent-insensitive, as the JD list of students). */
export function StudentSearch({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  return (
    <Field className="w-full sm:w-64">
      <FieldLabel htmlFor={id} className="sr-only">
        Tìm sinh viên
      </FieldLabel>
      <Input
        id={id}
        type="search"
        value={value}
        placeholder="Tìm theo họ tên hoặc mã sinh viên"
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

/** Nothing matches the filters: say so and offer to clear them. */
export function NoMatch({ onClear }: { onClear: () => void }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchX />
        </EmptyMedia>
        <EmptyTitle>Không có sinh viên khớp bộ lọc</EmptyTitle>
        <EmptyDescription>Đổi JD, trạng thái hoặc từ khóa tìm kiếm.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" onClick={onClear}>
          Bỏ lọc
        </Button>
      </EmptyContent>
    </Empty>
  );
}
