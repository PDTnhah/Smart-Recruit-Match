import type { CampaignReport, ReportFormat } from '@srm/shared';
import { Download, FileChartColumn, FileSpreadsheet, FileText } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDateTime } from '@/lib/format';
import { apiErrorMessage } from '@/shared/api/errors';
import { fetchReportUrl, useCampaignReports, useExportCampaignReport } from './api';
import { LoadError } from './load-error';
import { formatFileSize } from './format';

// "Báo cáo đóng đợt" of a CLOSED campaign (FR-34, US-6.5): export the final numbers to Excel or
// PDF, and get back any file exported before. Every number is computed by the API.

const FORMAT_LABELS: Record<ReportFormat, string> = { xlsx: 'Excel', pdf: 'PDF' };

const FORMAT_ICONS = { xlsx: FileSpreadsheet, pdf: FileText } as const;

const exporterName = (report: CampaignReport) => report.exportedBy.fullName ?? `Người dùng #${report.exportedBy.userId}`;

/**
 * A PDF opens in a new tab, opened inside the click so pop-up blockers allow it; an Excel file
 * downloads and the page stays (the browser cannot show it). Throws when the URL is refused.
 */
async function openReport(campaignId: number, report: CampaignReport): Promise<void> {
  const tab = report.format === 'pdf' ? window.open('', '_blank') : null;
  try {
    const url = await fetchReportUrl(campaignId, report);
    if (tab) {
      tab.opener = null;
      tab.location.href = url;
    } else {
      window.location.assign(url);
    }
  } catch (error) {
    tab?.close();
    throw error;
  }
}

function openFailed(error: unknown) {
  toast.error(`Không mở được báo cáo: ${apiErrorMessage(error)}`);
}

function OpenReportButton({ campaignId, report }: { campaignId: number; report: CampaignReport }) {
  const [pending, setPending] = useState(false);
  const isPdf = report.format === 'pdf';

  async function open() {
    setPending(true);
    try {
      await openReport(campaignId, report);
    } catch (error) {
      openFailed(error);
    } finally {
      setPending(false);
    }
  }

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() => void open()}
      aria-label={`${isPdf ? 'Mở' : 'Tải về'} báo cáo ${FORMAT_LABELS[report.format]} xuất lúc ${formatDateTime(report.exportedAt)}`}
    >
      {pending ? <Spinner data-icon="inline-start" /> : isPdf ? <FileText data-icon="inline-start" /> : <Download data-icon="inline-start" />}
      {isPdf ? 'Mở' : 'Tải về'}
    </Button>
  );
}

function ReportTable({ campaignId, reports }: { campaignId: number; reports: CampaignReport[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Định dạng</TableHead>
          <TableHead>Thời điểm xuất</TableHead>
          <TableHead>Người xuất</TableHead>
          <TableHead className="text-right">Dung lượng</TableHead>
          <TableHead>
            <span className="sr-only">Thao tác</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {reports.map((report) => {
          const Icon = FORMAT_ICONS[report.format];
          return (
            <TableRow key={report.reportId}>
              <TableCell>
                <span className="flex items-center gap-2">
                  <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                  {FORMAT_LABELS[report.format]}
                </span>
              </TableCell>
              <TableCell className="tabular-nums">{formatDateTime(report.exportedAt)}</TableCell>
              <TableCell className="max-w-60 truncate">{exporterName(report)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatFileSize(report.sizeBytes)}</TableCell>
              <TableCell className="text-right">
                <OpenReportButton campaignId={campaignId} report={report} />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function ReportList({ campaignId }: { campaignId: number }) {
  const reports = useCampaignReports(campaignId);
  if (reports.isPending) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }
  if (reports.isError) {
    return <LoadError title="Không tải được danh sách báo cáo" error={reports.error} onRetry={() => void reports.refetch()} />;
  }
  if (reports.data.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileChartColumn />
          </EmptyMedia>
          <EmptyTitle>Chưa xuất báo cáo nào</EmptyTitle>
          <EmptyDescription>Bấm "Xuất Excel" hoặc "Xuất PDF" để tạo file đầu tiên.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return <ReportTable campaignId={campaignId} reports={reports.data} />;
}

/** AC-1, AC-2, AC-7: shown on the dashboard of a CLOSED campaign only (AC-6). */
export function CloseReportCard({ campaignId }: { campaignId: number }) {
  const exportReport = useExportCampaignReport(campaignId);
  const exporting = exportReport.isPending ? exportReport.variables : null;

  async function run(format: ReportFormat) {
    try {
      const report = await exportReport.mutateAsync(format);
      toast.success(`Đã xuất báo cáo ${FORMAT_LABELS[report.format]}`, {
        action: {
          label: report.format === 'pdf' ? 'Mở' : 'Tải về',
          onClick: () => void openReport(campaignId, report).catch(openFailed),
        },
      });
    } catch (error) {
      toast.error(`Không xuất được báo cáo: ${apiErrorMessage(error)}`);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Báo cáo đóng đợt</CardTitle>
        <CardDescription>
          Excel có 5 sheet: Tổng quan, Chỉ số, Theo JD, Theo sinh viên, Lý do từ chối. PDF là bản tóm tắt để in, không có
          danh sách sinh viên. Mỗi lần xuất tạo một file mới; các file cũ vẫn giữ.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Button disabled={exporting !== null} onClick={() => void run('xlsx')} className="w-full sm:w-auto">
            {exporting === 'xlsx' ? <Spinner data-icon="inline-start" /> : <FileSpreadsheet data-icon="inline-start" />}
            Xuất Excel
          </Button>
          <Button variant="outline" disabled={exporting !== null} onClick={() => void run('pdf')} className="w-full sm:w-auto">
            {exporting === 'pdf' ? <Spinner data-icon="inline-start" /> : <FileText data-icon="inline-start" />}
            Xuất PDF
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Đoạn tổng hợp lý do HR từ chối do AI viết sau khi đợt đóng, các con số do hệ thống đếm. File xuất trước khi có đoạn
          này ghi "Chưa có bản tổng hợp tự động"; xuất lại sau ít phút để có bản đầy đủ.
        </p>
        <ReportList campaignId={campaignId} />
      </CardContent>
    </Card>
  );
}
