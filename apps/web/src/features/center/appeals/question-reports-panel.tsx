import {
  QUESTION_REPORT_NOTE_MAX,
  QUESTION_REPORT_STATUS_LABELS,
  type QuestionReportEntry,
  type ReportedQuestion,
} from '@srm/shared';
import { CircleAlert, CircleMinus, Flag, Users } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { REPORT_STATUS_STYLE } from '@/features/exam/appeal-labels';
import { QuestionBody } from '@/features/jds/question-review/question-body';
import { formatDateTime, formatNumber } from '@/lib/format';
import { ApiRequestError, apiErrorMessage } from '@/shared/api/errors';
import { IconBadge, type IconBadgeStyle } from '@/shared/ui/icon-badge';
import { useDecideReport } from './api';

const RETIRED_STYLE: IconBadgeStyle = { variant: 'outline', icon: CircleMinus };

type Decision = { kind: 'REJECT'; report: QuestionReportEntry } | { kind: 'ACCEPT'; report: QuestionReportEntry };

/**
 * The decision on a report (US-4.6 AC-5): rejecting needs a note for the student; accepting retires
 * the question, closes every open report of it and grades its papers again. Sent with the report's
 * row version of the list (LESSONS §25); a 409 closes the dialog and the list reloads.
 */
function DecisionDialog({ question, decision, onClose }: { question: ReportedQuestion; decision: Decision | null; onClose: () => void }) {
  const decide = useDecideReport();
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rejecting = decision?.kind === 'REJECT';
  const noteError = rejecting && submitted && note.trim() === '' ? 'Nhập ghi chú gửi sinh viên' : undefined;
  const close = () => {
    setNote('');
    setSubmitted(false);
    setError(null);
    onClose();
  };
  async function confirm() {
    if (!decision) return;
    setSubmitted(true);
    if (rejecting && note.trim() === '') return;
    setError(null);
    const { reportId, rowVersion } = decision.report;
    try {
      const result = await decide.mutateAsync(
        decision.kind === 'REJECT'
          ? { kind: 'REJECT', reportId, body: { rowVersion, note: note.trim() } }
          : { kind: 'ACCEPT', reportId, body: { rowVersion, note: note.trim() || null } },
      );
      close();
      if (result.status === 'REJECTED') toast.success('Đã từ chối báo lỗi');
      else if (result.regradedSessions === null) toast.warning('Đã loại câu. Các bài liên quan sẽ được chấm lại trong ít phút.');
      else toast.success(`Đã loại câu và chấm lại ${formatNumber(result.regradedSessions)} bài`);
    } catch (caught) {
      if (caught instanceof ApiRequestError && caught.status === 409) {
        close();
        toast.error(apiErrorMessage(caught));
        return;
      }
      setError(apiErrorMessage(caught));
    }
  }
  const pending = decide.isPending;
  return (
    <AlertDialog open={decision !== null} onOpenChange={(next) => !next && !pending && close()}>
      <AlertDialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>{rejecting ? 'Từ chối báo lỗi?' : 'Xác nhận câu sai và loại câu?'}</AlertDialogTitle>
          <AlertDialogDescription>
            {rejecting
              ? 'Câu hỏi giữ nguyên. Sinh viên đã báo nhận thông báo kèm ghi chú.'
              : `Câu bị loại khỏi ngân hàng (phiên bản ngân hàng tăng 1), ${formatNumber(question.openCount)} báo lỗi đang mở của câu được đóng, và mọi bài có câu này được chấm lại không tính câu đó. Không hoàn tác được.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Chưa lưu được quyết định</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Field data-invalid={noteError !== undefined}>
          <FieldLabel htmlFor={`report-note-${question.id}`}>{rejecting ? 'Ghi chú gửi sinh viên' : 'Ghi chú (không bắt buộc)'}</FieldLabel>
          <Textarea
            id={`report-note-${question.id}`}
            value={note}
            rows={3}
            maxLength={QUESTION_REPORT_NOTE_MAX}
            disabled={pending}
            aria-invalid={noteError !== undefined}
            onChange={(event) => setNote(event.target.value)}
          />
          {noteError ? (
            <FieldError>{noteError}</FieldError>
          ) : (
            <FieldDescription>Sinh viên thấy ghi chú này ở trang kết quả bài test.</FieldDescription>
          )}
        </Field>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Hủy</AlertDialogCancel>
          <Button variant={rejecting ? 'default' : 'destructive'} onClick={() => void confirm()} disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            {rejecting ? 'Từ chối báo lỗi' : 'Loại câu'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** One reported question: what it says with its answer, and its reports with their reasons (no student, BR-03). */
function ReportedQuestionCard({ question }: { question: ReportedQuestion }) {
  const [decision, setDecision] = useState<Decision | null>(null);
  const open = question.reports.filter((report) => report.status === 'OPEN');
  return (
    <Card>
      <CardHeader>
        <CardTitle className="break-words">
          <h3>
            Câu #{question.id} · {question.type === 'MCQ' ? 'Trắc nghiệm' : 'Tự luận'} · {question.skill}
          </h3>
        </CardTitle>
        <CardDescription className="break-words">
          {question.jdTitle}
          {question.companyName && ` · ${question.companyName}`}
        </CardDescription>
        <CardAction className="flex flex-wrap justify-end gap-2">
          {question.openCount > 0 && (
            <IconBadge style={{ variant: 'default', icon: Users }}>{formatNumber(question.openCount)} sinh viên báo</IconBadge>
          )}
          {question.status === 'RETIRED' && <IconBadge style={RETIRED_STYLE}>Ngừng dùng</IconBadge>}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <QuestionBody question={question} />
        <Separator />
        <ul className="flex flex-col gap-4" aria-label="Báo lỗi của sinh viên">
          {question.reports.map((report) => (
            <li key={report.reportId} className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2 text-sm">
                  <IconBadge style={REPORT_STATUS_STYLE[report.status]}>{QUESTION_REPORT_STATUS_LABELS[report.status]}</IconBadge>
                  <span className="text-muted-foreground tabular-nums">{formatDateTime(report.createdAt)}</span>
                </span>
                <p className="text-sm break-words whitespace-pre-wrap">{report.reason}</p>
                {report.resolutionNote && (
                  <p className="text-sm break-words whitespace-pre-wrap text-muted-foreground">Ghi chú: {report.resolutionNote}</p>
                )}
              </div>
              {report.status === 'OPEN' && (
                <Button variant="outline" className="w-full sm:w-auto" onClick={() => setDecision({ kind: 'REJECT', report })}>
                  Từ chối
                </Button>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
      {open.length > 0 && (
        <CardFooter>
          <Button variant="destructive" className="w-full sm:w-auto" onClick={() => setDecision({ kind: 'ACCEPT', report: open[0]! })}>
            <Flag data-icon="inline-start" />
            Xác nhận lỗi, loại câu
          </Button>
        </CardFooter>
      )}
      <DecisionDialog question={question} decision={decision} onClose={() => setDecision(null)} />
    </Card>
  );
}

/** AC-5, AC-9: the campaign's reported questions, most open reports first. */
export function QuestionReportsList({ items }: { items: ReportedQuestion[] }) {
  return (
    <div className="flex flex-col gap-4">
      {items.map((question) => (
        <ReportedQuestionCard key={question.id} question={question} />
      ))}
    </div>
  );
}

