import type { RosterImportIssues, RosterImportResult } from '@srm/shared';
import { CircleAlert, CircleCheck, Download, Upload } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatNumber } from '@/lib/format';
import { apiErrorMessage } from '@/shared/api/errors';
import { downloadRosterTemplate, rosterFileErrorMessage, rosterImportIssues, useImportRoster } from './api';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * AC-1, AC-2: import the school's roster. One bad row and nothing is written: the sheet lists the
 * problems of every row so the center fixes the file once.
 */
export function ImportRosterSheet({ open, onOpenChange }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        {open && <ImportRoster onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  );
}

function ImportRoster({ onDone }: { onDone: () => void }) {
  const importRoster = useImportRoster();
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<RosterImportResult | null>(null);
  const [issues, setIssues] = useState<RosterImportIssues | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function download(format: 'xlsx' | 'csv') {
    try {
      await downloadRosterTemplate(format);
    } catch (downloadError) {
      toast.error(apiErrorMessage(downloadError));
    }
  }

  async function submit() {
    if (!file) return;
    setResult(null);
    setIssues(null);
    setError(null);
    setProgress(0);
    try {
      setResult(await importRoster.mutateAsync({ file, onProgress: setProgress }));
    } catch (importError) {
      const found = rosterImportIssues(importError);
      if (found) setIssues(found);
      else setError(apiErrorMessage(importError));
    }
  }

  const pending = importRoster.isPending;
  const fileMessage = issues && rosterFileErrorMessage(issues);

  return (
    <div className="flex min-h-full flex-col gap-6">
      <SheetHeader>
        <SheetTitle>Import danh sách sinh viên</SheetTitle>
        <SheetDescription>
          Mã SV mới được tạo tài khoản và nhận email kích hoạt. Mã SV đã có được cập nhật học vụ, không gửi email.
        </SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-6 px-4">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => void download('xlsx')}>
            <Download data-icon="inline-start" />
            File mẫu .xlsx
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => void download('csv')}>
            <Download data-icon="inline-start" />
            File mẫu .csv
          </Button>
        </div>
        <Field>
          <FieldLabel htmlFor="roster-file">File danh sách</FieldLabel>
          <Input
            id="roster-file"
            type="file"
            accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            disabled={pending}
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setResult(null);
              setIssues(null);
              setError(null);
            }}
          />
          <FieldDescription>
            Cột: Mã SV, Họ tên, Email, Ngành, Khóa, GPA. Có một dòng lỗi thì cả file không được ghi.
          </FieldDescription>
        </Field>
        {pending && <Progress value={Math.round(progress * 100)} aria-label="Tiến độ tải lên" />}

        {result && (
          <Alert>
            <CircleCheck />
            <AlertTitle>Đã import danh sách</AlertTitle>
            <AlertDescription>
              {formatNumber(result.created)} sinh viên mới (đã gửi email kích hoạt), {formatNumber(result.updated)} cập
              nhật, {formatNumber(result.unchanged)} không đổi.
            </AlertDescription>
          </Alert>
        )}
        {error && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Chưa import được</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {fileMessage && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>File không dùng được</AlertTitle>
            <AlertDescription>{fileMessage}</AlertDescription>
          </Alert>
        )}
        {issues && issues.rows.length > 0 && (
          <div className="flex flex-col gap-2">
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>{formatNumber(issues.rows.length)} dòng cần sửa; chưa ghi gì</AlertTitle>
              <AlertDescription>Sửa các dòng dưới đây trong file rồi tải lên lại.</AlertDescription>
            </Alert>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">Dòng</TableHead>
                  <TableHead>Vấn đề</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {issues.rows.map((issue) => (
                  <TableRow key={issue.row}>
                    <TableCell className="align-top tabular-nums">{issue.row}</TableCell>
                    <TableCell className="whitespace-normal">
                      <ul className="flex flex-col gap-1">
                        {issue.messages.map((message) => (
                          <li key={message}>{message}</li>
                        ))}
                      </ul>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
      <SheetFooter className="mt-auto flex-row justify-end">
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          Đóng
        </Button>
        <Button type="button" onClick={() => void submit()} disabled={!file || pending}>
          {pending ? <Spinner data-icon="inline-start" /> : <Upload data-icon="inline-start" />}
          Import
        </Button>
      </SheetFooter>
    </div>
  );
}
