import {
  CAMPAIGN_CLOSE_BLOCKER_LABELS,
  type Campaign,
  NOMINATION_STATUS_LABELS,
  SUPPLEMENTARY_BLOCKER_LABELS,
  type SupplementaryOverview,
} from '@srm/shared';
import { CircleAlert, Lock, Play, Repeat } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDateTime, formatNumber } from '@/lib/format';
import { apiErrorMessage } from '@/shared/api/errors';
import { useCloseCampaign, useOpenSupplementaryRound, useRunAllocation, useSupplementaryOverview } from './api';
import { pendingSummary } from './labels';
import { ConfirmDialog, Count, LoadError } from './parts';

/** A blocker of the next round in words; REVIEW_PENDING says how many and until when. */
function openBlockerText(overview: SupplementaryOverview, code: SupplementaryOverview['open']['blockers'][number]): string {
  const label = SUPPLEMENTARY_BLOCKER_LABELS[code];
  if (code !== 'REVIEW_PENDING') return label;
  const { reviewPending, reviewDueAt } = overview.open;
  return `${label}: ${formatNumber(reviewPending)} đề cử${reviewDueAt ? `, hạn muộn nhất ${formatDateTime(reviewDueAt)}` : ''}`;
}

function BlockerList({ title, items }: { title: string; items: string[] }) {
  return (
    <Alert>
      <CircleAlert />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {items.map((item) => (
            <li key={item} className="break-words">
              {item}
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}

/** C_j(r) of each JD with a seat left, and whether its HR asked for more candidates (GĐ8 step 3). */
function SeatTable({ overview }: { overview: SupplementaryOverview }) {
  if (overview.jds.length === 0) return <p className="text-sm text-muted-foreground">Không JD nào còn suất cho vòng tiếp theo.</p>;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>JD</TableHead>
          <TableHead className="text-right">Chỉ tiêu</TableHead>
          <TableHead className="text-right">Đã nhận</TableHead>
          <TableHead className="text-right">Đang trong quy trình</TableHead>
          <TableHead className="text-right">Sức chứa vòng sau</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {overview.jds.map((jd) => (
          <TableRow key={jd.jdId}>
            <TableCell className="max-w-80 whitespace-normal">
              <span className="flex flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="break-words">{jd.title}</span>
                  {jd.supplementRequested && <Badge variant="outline">HR yêu cầu bổ sung hồ sơ</Badge>}
                </span>
                <span className="text-muted-foreground break-words">{jd.companyName}</span>
              </span>
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(jd.quota)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(jd.accepted)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(jd.inProcess)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(jd.capacity)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function UnplacedList({ overview }: { overview: SupplementaryOverview }) {
  const { unplaced } = overview.close;
  if (unplaced.length === 0) return <p className="text-sm text-muted-foreground">Mọi sinh viên đã chọn nguyện vọng đều đã nhận nơi thực tập.</p>;
  return (
    <ul className="flex max-h-60 flex-col gap-1 overflow-y-auto text-sm">
      {unplaced.map((student) => (
        <li key={student.studentId} className="flex min-w-0 gap-2">
          <span className="shrink-0 tabular-nums">{student.studentCode}</span>
          <span className="truncate text-muted-foreground" title={student.fullName}>
            {student.fullName}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * GĐ10 (US-5.5 AC-9): the waiting queue, the JDs with a seat for the next round, the rounds left,
 * and the button that opens the next round, then runs it. `onRan` shows the new draft.
 */
export function SupplementaryCard({ campaign, onRan }: { campaign: Campaign; onRan: (roundId: number) => void }) {
  const overview = useSupplementaryOverview(campaign.id);
  const open = useOpenSupplementaryRound(campaign.id);
  const run = useRunAllocation(campaign.id);
  const [confirming, setConfirming] = useState(false);

  if (overview.isPending) return <Skeleton className="h-48 w-full" />;
  if (overview.isError) return <LoadError title="Không tải được vòng bổ sung" error={overview.error} onRetry={() => void overview.refetch()} />;
  const view = overview.data;

  if (view.campaignStatus === 'CLOSED') {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock aria-hidden="true" className="size-4" />
            Đợt đã đóng
          </CardTitle>
          <CardDescription>
            Đã chạy {formatNumber(view.roundsRun)} vòng phân bổ. Sinh viên chưa được phân bổ ({formatNumber(view.close.unplaced.length)}) do
            Trung tâm xử lý thủ công.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UnplacedList overview={view} />
        </CardContent>
      </Card>
    );
  }

  const next = view.nextRound;
  const blockers = view.open.blockers.map((code) => openBlockerText(view, code));
  const runError = run.isError ? (pendingSummary(run.error) ?? apiErrorMessage(run.error)) : null;

  let action = null;
  if (next && !next.opened) {
    action = (
      <Button disabled={!view.open.allowed} onClick={() => setConfirming(true)}>
        <Repeat data-icon="inline-start" />
        Mở vòng bổ sung {formatNumber(next.roundNo)}
      </Button>
    );
  } else if (next?.opened) {
    action = (
      <Button
        disabled={run.isPending}
        onClick={() => run.mutate(null, { onSuccess: (round) => onRan(round.id) })}
      >
        {run.isPending ? <Spinner data-icon="inline-start" /> : <Play data-icon="inline-start" />}
        {run.isPending ? 'Đang chạy phân bổ' : `Chạy vòng ${formatNumber(next.roundNo)}`}
      </Button>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Vòng bổ sung</CardTitle>
        <CardDescription>
          Đã chạy {formatNumber(view.roundsRun)}/{formatNumber(view.rMax)} vòng · còn {formatNumber(view.roundsLeft)} vòng
          {next?.openedAt && ` · vòng ${formatNumber(next.roundNo)} mở lúc ${formatDateTime(next.openedAt)}`}
        </CardDescription>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!next?.opened && blockers.length > 0 && (
          <BlockerList
            title={view.open.blockers.includes('R_MAX_REACHED') ? 'Không mở thêm vòng bổ sung' : 'Chưa mở được vòng bổ sung'}
            items={blockers}
          />
        )}
        {runError && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Chưa chạy được vòng bổ sung</AlertTitle>
            <AlertDescription>{runError}</AlertDescription>
          </Alert>
        )}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Count label="Sinh viên trong hàng chờ" value={view.queue.students} />
          <Count label="Xếp sau do từ chối lời mời" value={view.queue.demoted} />
          <Count label="Không xét nữa do từ chối lời mời" value={view.queue.excluded} />
          <Count label="JD còn suất" value={view.jds.length} />
        </div>
        <SeatTable overview={view} />
      </CardContent>
      {next && (
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          title={`Mở vòng bổ sung ${formatNumber(next.roundNo)}?`}
          description={`Đợt chuyển sang giai đoạn "Vòng bổ sung". ${formatNumber(view.queue.students)} sinh viên trong hàng chờ nhận thông báo trong ứng dụng. Sau khi mở, bấm "Chạy vòng ${formatNumber(next.roundNo)}" để xét lại các nguyện vọng còn chờ.`}
          confirm="Mở vòng bổ sung"
          pendingLabel="Đang mở"
          onConfirm={async () => {
            await open.mutateAsync(undefined);
            toast.success(`Đã mở vòng bổ sung ${formatNumber(next.roundNo)}`);
          }}
        />
      )}
    </Card>
  );
}

/**
 * GĐ10 step 5 (US-5.5 AC-7, AC-9): its own card at the end of the page, as an action of the whole
 * campaign that cannot be undone (DESIGN.md §6, "Form sửa một phần theo giai đoạn").
 */
export function CloseCampaignCard({ campaign }: { campaign: Campaign }) {
  const overview = useSupplementaryOverview(campaign.id);
  const close = useCloseCampaign(campaign.id);
  const [confirming, setConfirming] = useState(false);
  if (!overview.data || overview.data.campaignStatus === 'CLOSED') return null;
  const view = overview.data;
  const reasons = view.close.blockers.map((code) => CAMPAIGN_CLOSE_BLOCKER_LABELS[code]);
  const running = view.close.running.slice(0, 10).map(
    (nomination) => `${nomination.studentCode} · ${nomination.jdTitle}: ${NOMINATION_STATUS_LABELS[nomination.status]}`,
  );
  const more = view.close.running.length - running.length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Đóng đợt</CardTitle>
        <CardDescription>
          Dùng khi không còn vòng nào cần chạy. Dữ liệu của đợt bị khóa, nguyện vọng còn chờ được đóng, sinh viên chưa có nơi thực tập
          được liệt kê để Trung tâm xử lý thủ công.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!view.close.allowed && (
          <BlockerList
            title="Chưa đóng được đợt"
            items={[...reasons, ...running, ...(more > 0 ? [`và ${formatNumber(more)} hồ sơ khác đang chạy`] : [])]}
          />
        )}
        <div>
          <Button variant="outline" disabled={!view.close.allowed} onClick={() => setConfirming(true)}>
            <Lock data-icon="inline-start" />
            Đóng đợt
          </Button>
        </div>
      </CardContent>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Đóng đợt thực tập?"
        description={`Sau khi đóng không chạy vòng phân bổ, duyệt hồ sơ hay phỏng vấn được nữa. ${formatNumber(view.close.unplaced.length)} sinh viên chưa được phân bổ:`}
        confirm="Đóng đợt"
        pendingLabel="Đang đóng đợt"
        destructive
        onConfirm={async () => {
          const result = await close.mutateAsync(view.campaignRowVersion);
          toast.success('Đã đóng đợt', { description: `${formatNumber(result.unplaced.length)} sinh viên chưa được phân bổ.` });
        }}
      >
        <UnplacedList overview={view} />
      </ConfirmDialog>
    </Card>
  );
}
