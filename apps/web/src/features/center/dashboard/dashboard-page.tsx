import { type Campaign, type CampaignDashboard, type CampaignStatus, FUNNEL_STAGE_LABELS, isCampaignFinal } from '@srm/shared';
import { ChartColumn, Grid3x3, Info, ListOrdered, RefreshCw, Table2, TriangleAlert } from 'lucide-react';
import { lazy, type ReactNode, Suspense } from 'react';
import { useSearchParams } from 'react-router';
import { PortalHomePage } from '@/app/pages/portal-pages';
import { useCurrentUser } from '@/app/session';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useCampaigns } from '@/features/center/campaigns/api';
import { CAMPAIGN_STATUS_LABELS } from '@/features/center/campaigns/labels';
import { formatDateTime, formatNumber } from '@/lib/format';
import { useCampaignDashboard } from './api';
import { CloseReportCard } from './close-report-card';
import { FillRateTable } from './fill-rate-table';
import { formatRate } from './format';
import { LoadError } from './load-error';
import { HeatmapLegend, PreferenceHeatmapTable } from './preference-heatmap';

// "Tổng quan" of the center portal (FR-33, US-6.1 AC-10): the campaign in `?campaign=` (LESSONS
// §46), its funnel, the fill rate of each JD and the preference / quota heatmap; a CLOSED campaign
// also has its close reports (US-6.5). Loaded when the page opens and on "Làm mới"; every number
// comes from the API, nothing is computed by AI.

const FunnelChart = lazy(() => import('./funnel-chart').then((module) => ({ default: module.FunnelChart })));

const positiveInt = (value: string | null): number | null => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

/** Campaigns the dashboard offers: every opened one, closed and cancelled too (their data stays). */
const isDashboardCampaign = (status: CampaignStatus) => status !== 'DRAFT';

/** The campaign shown when the URL names none: the latest one still running, else the latest. */
function defaultCampaignId(campaigns: readonly Campaign[]): number | null {
  return (campaigns.find((campaign) => !isCampaignFinal(campaign.status)) ?? campaigns[0])?.id ?? null;
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Skeleton className="h-96 w-full" />
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

function SectionEmpty({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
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

/** AC-1, AC-10: the chart, and the same numbers in words with each stage's conversion. */
function FunnelCard({ dashboard }: { dashboard: CampaignDashboard }) {
  const { funnel } = dashboard;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sinh viên qua từng bước</CardTitle>
        <CardDescription>
          Bao nhiêu sinh viên đi tới từng bước của quy trình, từ nộp CV tới nhận thực tập, và tỷ lệ còn lại so với
          bước trước. Sinh viên đã được đề cử rồi bị HR từ chối vẫn tính ở bước "Đã được đề cử".
        </CardDescription>
      </CardHeader>
      <CardContent>
        {(funnel[0]?.students ?? 0) === 0 ? (
          <SectionEmpty
            icon={<ChartColumn />}
            title="Chưa có sinh viên nộp CV"
            description="Số sinh viên ở từng bước hiện khi sinh viên bắt đầu nộp CV vào đợt."
          />
        ) : (
          <div className="grid gap-6 xl:grid-cols-2 xl:items-center">
            <Suspense fallback={<Skeleton className="h-80 w-full" />}>
              <FunnelChart funnel={funnel} />
            </Suspense>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bước</TableHead>
                  <TableHead className="text-right">Sinh viên</TableHead>
                  <TableHead className="text-right">So với bước trước</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {funnel.map((step, index) => (
                  <TableRow key={step.stage}>
                    <TableCell>
                      <span className="text-muted-foreground tabular-nums">{index + 1}.</span>{' '}
                      {FUNNEL_STAGE_LABELS[step.stage]}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatNumber(step.students)}</TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">
                      {index > 0 ? formatRate(step.conversion) : '–'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** No student has chosen a preference yet (every JD, if any, has 0). */
const hasNoPreference = (dashboard: CampaignDashboard) => dashboard.preferenceHeatmap.rows.every((row) => row.total.count === 0);

/**
 * AC-5: JDs whose preferences are fewer than their places, for the center to follow up. Hidden
 * until a student chooses a preference: before that every JD would be listed for nothing.
 */
function UnderSubscribedCard({ dashboard }: { dashboard: CampaignDashboard }) {
  const items = dashboard.underSubscribedJds;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TriangleAlert className="size-4" aria-hidden="true" />
          JD thiếu nguyện vọng ({formatNumber(items.length)})
        </CardTitle>
        <CardDescription>Tổng nguyện vọng ít hơn chỉ tiêu: liên hệ doanh nghiệp hoặc nhắc sinh viên xem các JD này.</CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Không có JD nào có ít nguyện vọng hơn chỉ tiêu.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border text-sm">
            {items.map((jd) => (
              <li key={jd.jdId} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2">
                <span className="flex min-w-0 flex-col">
                  <span className="break-words font-medium">{jd.title}</span>
                  <span className="break-words text-muted-foreground">{jd.companyName}</span>
                </span>
                <span className="shrink-0 tabular-nums">
                  {formatNumber(jd.nvCount)} nguyện vọng / {formatNumber(jd.quota)} chỉ tiêu
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function FillRateCard({ dashboard }: { dashboard: CampaignDashboard }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tỷ lệ lấp đầy chỉ tiêu</CardTitle>
        <CardDescription>
          Đã nhận: sinh viên đã nhận lời mời thực tập. Đang trong quy trình: đề cử chờ HR, đang phỏng vấn, chờ trả lời lời
          mời hoặc dự bị. Bấm tiêu đề cột để sắp xếp.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {dashboard.fillRates.rows.length === 0 ? (
          <SectionEmpty
            icon={<Table2 />}
            title="Đợt chưa có JD được duyệt"
            description="Bảng hiện khi Trung tâm duyệt JD đầu tiên của đợt."
          />
        ) : (
          <FillRateTable fillRates={dashboard.fillRates} />
        )}
      </CardContent>
    </Card>
  );
}

function HeatmapCard({ dashboard }: { dashboard: CampaignDashboard }) {
  const { preferenceHeatmap: heatmap } = dashboard;
  const noJd = heatmap.rows.length === 0;
  const noPreference = hasNoPreference(dashboard);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Nguyện vọng / chỉ tiêu</CardTitle>
        <CardDescription>Nguyện vọng của sinh viên theo thứ tự NV1, NV2… so với chỉ tiêu của từng JD.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {noJd ? (
          <SectionEmpty
            icon={<Grid3x3 />}
            title="Đợt chưa có JD được duyệt"
            description="Bảng hiện khi Trung tâm duyệt JD đầu tiên của đợt."
          />
        ) : noPreference ? (
          <SectionEmpty
            icon={<ListOrdered />}
            title="Chưa có nguyện vọng"
            description="Bảng hiện khi sinh viên bắt đầu chọn nguyện vọng."
          />
        ) : (
          <>
            <HeatmapLegend />
            <PreferenceHeatmapTable heatmap={heatmap} />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function DashboardContent({ campaign }: { campaign: Campaign }) {
  const dashboard = useCampaignDashboard(campaign.id);
  if (dashboard.isPending) return <DashboardSkeleton />;
  if (dashboard.isError) {
    return <LoadError title="Không tải được số liệu của đợt" error={dashboard.error} onRetry={() => void dashboard.refetch()} />;
  }
  const data = dashboard.data;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">Số liệu lúc {formatDateTime(data.generatedAt)}</p>
        <Button variant="outline" disabled={dashboard.isFetching} onClick={() => void dashboard.refetch()}>
          {dashboard.isFetching ? <Spinner data-icon="inline-start" /> : <RefreshCw data-icon="inline-start" />}
          Làm mới
        </Button>
      </div>
      {data.campaign.status === 'CANCELLED' && (
        <Alert>
          <Info />
          <AlertTitle>Đợt đã hủy</AlertTitle>
          <AlertDescription>Số liệu giữ nguyên như lúc hủy đợt.</AlertDescription>
        </Alert>
      )}
      {data.campaign.status === 'CLOSED' && <CloseReportCard campaignId={campaign.id} />}
      <FunnelCard dashboard={data} />
      <FillRateCard dashboard={data} />
      <HeatmapCard dashboard={data} />
      {!hasNoPreference(data) && <UnderSubscribedCard dashboard={data} />}
    </div>
  );
}

/** The center's campaign dashboard, the home of `/admin` for CENTER. */
export function CampaignDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const campaigns = useCampaigns();
  const offered = (campaigns.data ?? []).filter((campaign) => isDashboardCampaign(campaign.status));
  const campaignId = positiveInt(searchParams.get('campaign')) ?? defaultCampaignId(offered);
  const campaign = offered.find((item) => item.id === campaignId) ?? null;

  let content;
  if (campaigns.isPending) {
    content = <DashboardSkeleton />;
  } else if (campaigns.isError) {
    content = <LoadError title="Không tải được danh sách đợt" error={campaigns.error} onRetry={() => void campaigns.refetch()} />;
  } else if (campaign === null) {
    content = (
      <SectionEmpty
        icon={<ChartColumn />}
        title={offered.length === 0 ? 'Chưa có đợt nào đã mở' : 'Không tìm thấy đợt này'}
        description={
          offered.length === 0
            ? 'Số liệu của đợt hiện ở đây khi một đợt thực tập được mở.'
            : 'Chọn một đợt trong danh sách để xem số liệu.'
        }
      />
    );
  } else {
    content = <DashboardContent key={campaign.id} campaign={campaign} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-xl font-semibold md:text-2xl">Tổng quan đợt</h1>
        {offered.length > 0 && (
          <Select
            value={campaign ? String(campaign.id) : undefined}
            onValueChange={(value) => setSearchParams({ campaign: value }, { replace: true })}
          >
            <SelectTrigger className="w-full sm:w-72" aria-label="Đợt thực tập">
              <SelectValue placeholder="Chọn đợt" />
            </SelectTrigger>
            {/* Opens downwards under the trigger, not centred on the selected campaign. */}
            <SelectContent position="popper">
              {offered.map((item) => (
                <SelectItem key={item.id} value={String(item.id)} textValue={item.name}>
                  <span className="flex flex-col">
                    <span className="break-words">{item.name}</span>
                    <span className="text-xs text-muted-foreground">{CAMPAIGN_STATUS_LABELS[item.status]}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
      {content}
    </div>
  );
}

/** Home of `/admin`: the campaign dashboard for CENTER (US-6.1); ADMIN keeps the welcome page. */
export function CenterHomePage() {
  const user = useCurrentUser();
  return user.role === 'CENTER' ? <CampaignDashboardPage /> : <PortalHomePage portal="/admin" />;
}
