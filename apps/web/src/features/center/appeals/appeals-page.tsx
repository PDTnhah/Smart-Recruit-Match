import { APPEAL_STATUS_LABELS, type AppealResolutionResult, type Campaign, type SessionToScore } from '@srm/shared';
import { ChevronLeft, ChevronRight, CircleAlert, Flag, MessageSquareWarning, PenLine, TriangleAlert } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCampaigns } from '@/features/center/campaigns/api';
import { isWorkCampaign } from '@/features/center/campaigns/running-campaign';
import { formatDateTime, formatNumber } from '@/lib/format';
import { ApiRequestError, apiErrorMessage } from '@/shared/api/errors';
import { APPEAL_STATUS_STYLE } from '@/features/exam/appeal-labels';
import { IconBadge } from '@/shared/ui/icon-badge';
import {
  APPEAL_QUEUE_PAGE_SIZE,
  type AppealFilter,
  type AppealQueuePage,
  type ReportFilter,
  useAppealQueue,
  useQuestionReports,
  useScoreRemainingPart,
} from './api';
import { AppealSheet } from './appeal-sheet';
import { QuestionReportsList } from './question-reports-panel';

/** History state of the entry that opened an appeal, so closing the sheet goes back to the list's. */
interface SheetState {
  appealSheet?: true;
}

const positiveInt = (value: string | null): number | null => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const score = (value: number) => formatNumber(value, Number.isInteger(value) ? 0 : 2);

/** The campaign shown when the URL names none: the one in its test phase, else the latest running. */
function defaultCampaignId(campaigns: readonly Campaign[]): number | null {
  return (campaigns.find((campaign) => campaign.status === 'TESTING') ?? campaigns[0])?.id ?? null;
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-busy="true">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}

function LoadError({ title, error, onRetry }: { title: string; error: unknown; onRetry: () => void }) {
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

function EmptyList({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

/**
 * AC-6: papers whose part lost every question to retired questions. Their scores stand and their
 * preference waits until CENTER scores them by the other part alone (CONTEXT D69).
 */
function SessionsToScoreCard({ sessions }: { sessions: SessionToScore[] }) {
  const [confirming, setConfirming] = useState<SessionToScore | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scoreRemaining = useScoreRemainingPart();
  if (sessions.length === 0) return null;
  const close = () => {
    setConfirming(null);
    setError(null);
  };
  async function confirm() {
    if (!confirming) return;
    setError(null);
    try {
      const result = await scoreRemaining.mutateAsync({ sessionId: confirming.sessionId, rowVersion: confirming.rowVersion });
      close();
      toast.success(`Bài #${result.sessionId}: điểm test ${score(result.sTest)}`);
    } catch (caught) {
      if (caught instanceof ApiRequestError && caught.status === 409) {
        close();
        toast.error(apiErrorMessage(caught));
        return;
      }
      setError(apiErrorMessage(caught));
    }
  }
  const pending = scoreRemaining.isPending;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
          <h2>Bài cần Trung tâm tính lại</h2>
        </CardTitle>
        <CardDescription>
          Mọi câu của một phần trong đề đã bị loại, nên hệ thống không tự tính điểm. Điểm cũ giữ nguyên và nguyện vọng chưa
          được xét ngưỡng hay phân bổ cho tới khi Trung tâm tính lại theo phần còn lại.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {sessions.map((session) => (
            <li key={session.sessionId} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-medium tabular-nums">Bài #{session.sessionId}</span>
                <span className="text-sm break-words text-muted-foreground">
                  {session.jdTitle}
                  {session.companyName && ` · ${session.companyName}`} · phần {session.emptyPart} không còn câu · điểm test hiện tại{' '}
                  {score(session.sTest)}
                </span>
              </div>
              <Button variant="outline" className="w-full sm:w-auto" onClick={() => setConfirming(session)}>
                Tính theo phần còn lại
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
      <AlertDialog open={confirming !== null} onOpenChange={(next) => !next && !pending && close()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tính bài #{confirming?.sessionId} theo phần còn lại?</AlertDialogTitle>
            <AlertDialogDescription>
              Phần {confirming?.emptyPart} không được tính; điểm test bằng điểm phần còn lại (100%). Điểm tổng hợp được tính lại
              và sinh viên nhận thông báo. Không hoàn tác được.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Chưa tính lại được</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Hủy</AlertDialogCancel>
            <Button onClick={() => void confirm()} disabled={pending}>
              {pending && <Spinner data-icon="inline-start" />}
              Tính lại
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

/** One row per appeal: the paper as "Bài #id" (BR-03), the question, the reason, the state. */
function AppealTable({ queue, onOpen }: { queue: AppealQueuePage; onOpen: (answerId: number) => void }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Bài</TableHead>
          <TableHead>Câu</TableHead>
          <TableHead>Lý do của sinh viên</TableHead>
          <TableHead>Điểm</TableHead>
          <TableHead>Trạng thái</TableHead>
          <TableHead>
            <span className="sr-only">Thao tác</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {queue.items.map((item) => (
          <TableRow key={item.appealId}>
            <TableCell className="whitespace-normal">
              <span className="flex flex-col">
                <span className="tabular-nums">Bài #{item.sessionId}</span>
                <span className="max-w-56 truncate text-muted-foreground" title={item.jdTitle}>
                  {item.jdTitle}
                </span>
              </span>
            </TableCell>
            <TableCell className="whitespace-normal">
              <span className="flex flex-col">
                <span className="tabular-nums">Câu {item.questionNo}</span>
                <span className="max-w-40 truncate text-muted-foreground" title={item.skill}>
                  {item.skill}
                </span>
              </span>
            </TableCell>
            <TableCell className="max-w-80 whitespace-normal">
              <span className="line-clamp-2 break-words">{item.reason}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{formatDateTime(item.requestedAt)}</span>
            </TableCell>
            <TableCell className="tabular-nums">
              {item.newScore === null
                ? `${score(item.oldScore)} / ${item.maxPoints}`
                : `${score(item.oldScore)} → ${score(item.newScore)} / ${item.maxPoints}`}
            </TableCell>
            <TableCell>
              <IconBadge style={APPEAL_STATUS_STYLE[item.status]}>{APPEAL_STATUS_LABELS[item.status]}</IconBadge>
            </TableCell>
            <TableCell>
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  onClick={() => onOpen(item.answerId)}
                  aria-label={`${item.status === 'REQUESTED' ? 'Chấm lại' : 'Xem'} câu ${item.questionNo} của bài #${item.sessionId}`}
                >
                  <PenLine data-icon="inline-start" />
                  {item.status === 'REQUESTED' ? 'Chấm lại' : 'Xem'}
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Pagination({ queue, page, onPage }: { queue: AppealQueuePage; page: number; onPage: (page: number) => void }) {
  const from = queue.offset + 1;
  const to = from + queue.items.length - 1;
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <p className="text-sm text-muted-foreground tabular-nums">
        {formatNumber(from)}–{formatNumber(to)} / {formatNumber(queue.total)} phúc khảo
      </p>
      <div className="flex gap-2">
        <Button variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft data-icon="inline-start" />
          Trang trước
        </Button>
        <Button variant="outline" disabled={to >= queue.total} onClick={() => onPage(page + 1)}>
          Trang sau
          <ChevronRight data-icon="inline-end" />
        </Button>
      </div>
    </div>
  );
}

/**
 * "Phúc khảo" of the center portal (US-4.6 AC-2, AC-5, AC-6, AC-9, FR-24, CONTEXT D69): the appeals
 * to grade again, the reports of wrong questions with how many students report each, and the
 * papers waiting to be scored by one part. Nothing of the students (BR-03). The campaign, tab,
 * filters, page and the appeal open are in the URL; opening an appeal adds a history entry.
 */
export function AppealsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const campaigns = useCampaigns();
  const running = (campaigns.data ?? []).filter((campaign) => isWorkCampaign(campaign.status));
  const campaignId = positiveInt(searchParams.get('campaign')) ?? defaultCampaignId(running);
  const tab = searchParams.get('tab') === 'reports' ? 'reports' : 'appeals';
  const appealFilter: AppealFilter = searchParams.get('status') === 'ALL' ? 'ALL' : 'REQUESTED';
  const reportFilter: ReportFilter = searchParams.get('reports') === 'ALL' ? 'ALL' : 'OPEN';
  const page = positiveInt(searchParams.get('page')) ?? 1;
  const answerId = positiveInt(searchParams.get('answer'));
  const queue = useAppealQueue(campaignId, appealFilter, (page - 1) * APPEAL_QUEUE_PAGE_SIZE);
  const reports = useQuestionReports(campaignId, reportFilter);

  const update = (changes: Record<string, string | null>, options: { replace?: boolean; state?: SheetState } = {}) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value === null) next.delete(key);
          else next.set(key, value);
        }
        return next;
      },
      { replace: options.replace ?? true, state: options.state },
    );
  const openAppeal = (id: number) => update({ answer: String(id) }, { replace: false, state: { appealSheet: true } });
  const closeAppeal = () => {
    if ((location.state as SheetState | null)?.appealSheet) void navigate(-1);
    else update({ answer: null });
  };
  function onSaved(result: AppealResolutionResult) {
    closeAppeal();
    toast.success(`Đã lưu điểm phúc khảo. Điểm test của bài: ${score(result.session.sTest)}`);
  }

  let appealContent;
  if (campaigns.isPending || (campaignId !== null && queue.isPending)) appealContent = <ListSkeleton />;
  else if (campaigns.isError)
    appealContent = <LoadError title="Không tải được danh sách đợt" error={campaigns.error} onRetry={() => void campaigns.refetch()} />;
  else if (campaignId === null)
    appealContent = (
      <EmptyList
        icon={<MessageSquareWarning />}
        title="Chưa có đợt nào đang chạy"
        description="Phúc khảo và báo lỗi câu hỏi hiện ở đây khi một đợt thực tập có kết quả bài test."
      />
    );
  else if (queue.isError)
    appealContent = <LoadError title="Không tải được danh sách phúc khảo" error={queue.error} onRetry={() => void queue.refetch()} />;
  else if (queue.data!.items.length === 0)
    appealContent = (
      <EmptyList
        icon={<MessageSquareWarning />}
        title={appealFilter === 'REQUESTED' ? 'Không còn phúc khảo chờ chấm lại' : 'Chưa có phúc khảo nào'}
        description="Sinh viên phúc khảo câu tự luận trong hạn phúc khảo sau khi có kết quả bài test."
      />
    );
  else
    appealContent = (
      <>
        <AppealTable queue={queue.data!} onOpen={openAppeal} />
        <Pagination queue={queue.data!} page={page} onPage={(next) => update({ page: next === 1 ? null : String(next) })} />
      </>
    );

  let reportContent;
  if (campaigns.isPending || (campaignId !== null && reports.isPending)) reportContent = <ListSkeleton />;
  else if (campaignId === null || campaigns.isError) reportContent = null;
  else if (reports.isError)
    reportContent = <LoadError title="Không tải được báo lỗi câu hỏi" error={reports.error} onRetry={() => void reports.refetch()} />;
  else if (reports.data!.items.length === 0)
    reportContent = (
      <EmptyList
        icon={<Flag />}
        title={reportFilter === 'OPEN' ? 'Không còn báo lỗi đang mở' : 'Chưa có báo lỗi nào'}
        description="Sinh viên báo lỗi câu hỏi trong lúc làm bài hoặc trong hạn phúc khảo."
      />
    );
  else reportContent = <QuestionReportsList items={reports.data!.items} />;

  const openAppeals = queue.data && appealFilter === 'REQUESTED' ? queue.data.total : null;
  const openReports = reports.data && reportFilter === 'OPEN' ? reports.data.items.length : null;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-xl font-semibold md:text-2xl">Phúc khảo</h1>
        <Select
          value={campaignId === null ? '' : String(campaignId)}
          onValueChange={(value) => update({ campaign: value, page: null })}
          disabled={campaigns.isPending || running.length === 0}
        >
          <SelectTrigger aria-label="Đợt thực tập" className="w-full sm:w-64">
            <SelectValue placeholder="Chọn đợt" />
          </SelectTrigger>
          <SelectContent>
            {running.map((campaign) => (
              <SelectItem key={campaign.id} value={String(campaign.id)}>
                {campaign.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <p className="text-sm text-muted-foreground">
        Chấm lại câu tự luận sinh viên phúc khảo, và xem các câu hỏi sinh viên báo sai. Bài không hiện thông tin của sinh viên.
      </p>
      {queue.data && <SessionsToScoreCard sessions={queue.data.sessionsToScore} />}
      <Tabs value={tab} onValueChange={(value) => update({ tab: value === 'reports' ? 'reports' : null, page: null })}>
        <TabsList className="max-w-full justify-start overflow-x-auto">
          <TabsTrigger value="appeals">Phúc khảo{openAppeals !== null && ` (${formatNumber(openAppeals)})`}</TabsTrigger>
          <TabsTrigger value="reports">Báo lỗi câu hỏi{openReports !== null && ` (${formatNumber(openReports)})`}</TabsTrigger>
        </TabsList>
        <TabsContent value="appeals" forceMount className="flex flex-col gap-4 data-[state=inactive]:hidden">
          <Select value={appealFilter} onValueChange={(value) => update({ status: value === 'ALL' ? 'ALL' : null, page: null })}>
            <SelectTrigger aria-label="Lọc phúc khảo" className="w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="REQUESTED">Chờ chấm lại</SelectItem>
              <SelectItem value="ALL">Tất cả</SelectItem>
            </SelectContent>
          </Select>
          {appealContent}
        </TabsContent>
        <TabsContent value="reports" forceMount className="flex flex-col gap-4 data-[state=inactive]:hidden">
          <Select value={reportFilter} onValueChange={(value) => update({ reports: value === 'ALL' ? 'ALL' : null })}>
            <SelectTrigger aria-label="Lọc báo lỗi" className="w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="OPEN">Đang mở</SelectItem>
              <SelectItem value="ALL">Tất cả</SelectItem>
            </SelectContent>
          </Select>
          {reportContent}
        </TabsContent>
      </Tabs>
      <AppealSheet answerId={answerId} onClose={closeAppeal} onSaved={onSaved} />
    </>
  );
}
