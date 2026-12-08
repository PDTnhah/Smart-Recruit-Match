import { APPEAL_STATUS_LABELS, type ExamResultEssay, type ExamResultQuestion, QUESTION_REPORT_STATUS_LABELS } from '@srm/shared';
import { Flag, MessageSquareWarning } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { apiErrorMessage } from '@/shared/api/errors';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatX100 } from '@/features/student/preferences/labels';
import { IconBadge } from '@/shared/ui/icon-badge';
import { useAppealEssay, useReportQuestion } from './api';
import { APPEAL_STATUS_STYLE, REPORT_STATUS_STYLE, UNCOUNTED_LABEL, UNCOUNTED_STYLE } from './appeal-labels';
import { PART_LABELS } from './labels';
import { ReasonDialog } from './reason-dialog';
import { useTimeLeft } from './server-clock';

// Appeals and reports of wrong questions on the result page (US-4.6 AC-8, CONTEXT D69). A student
// appeals each essay once and reports each question once, until the appeal deadline; an MCQ shows
// only its number, type and skill (other students draw the same questions).

/** A score or points as the API gives them, two decimals at most: 72,5 and 8. */
const points = (value: number) => formatX100(Math.round(value * 100));

/** The badge of a question that no longer counts. */
export function UncountedBadge() {
  return <IconBadge style={UNCOUNTED_STYLE}>{UNCOUNTED_LABEL}</IconBadge>;
}

/**
 * AC-8: the appeal of one essay: a button with the time left while it may still be appealed, then
 * its status, and once resolved the old and new points with CENTER's note.
 */
export function EssayAppeal({
  sessionId,
  essay,
  open,
  deadline,
}: {
  sessionId: number;
  essay: ExamResultEssay;
  /** `appealOpen` of the result: the server's clock says the window is open. */
  open: boolean;
  deadline: string;
}) {
  const [dialog, setDialog] = useState(false);
  const mutation = useAppealEssay(sessionId);
  const timeLeft = useTimeLeft(deadline);
  const { appeal } = essay;

  if (appeal) {
    return (
      <div className="flex flex-col gap-2">
        <span className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium">Phúc khảo</span>
          <IconBadge style={APPEAL_STATUS_STYLE[appeal.status]}>{APPEAL_STATUS_LABELS[appeal.status]}</IconBadge>
        </span>
        {appeal.status === 'RESOLVED' && appeal.newScore !== null && (
          <p className="text-sm tabular-nums">
            Kết quả phúc khảo: {points(appeal.oldScore)} → {points(appeal.newScore)} / {essay.maxPoints} điểm
          </p>
        )}
        {appeal.note && <p className="text-sm break-words whitespace-pre-wrap text-muted-foreground">Nhận xét: {appeal.note}</p>}
      </div>
    );
  }
  if (!open || essay.answerId === null || !essay.counted) return null;
  const answerId = essay.answerId;
  return (
    <>
      <Button variant="outline" className="w-full sm:w-auto sm:self-start" onClick={() => setDialog(true)}>
        <MessageSquareWarning data-icon="inline-start" />
        {timeLeft ? `Phúc khảo (${timeLeft})` : 'Phúc khảo'}
      </Button>
      <ReasonDialog
        id={`appeal-${essay.questionId}`}
        open={dialog}
        onClose={() => setDialog(false)}
        title={`Phúc khảo câu ${essay.no}?`}
        description="Cán bộ Trung tâm chấm lại câu này theo các tiêu chí của đề. Điểm chấm lại là điểm cuối cùng, có thể cao hơn hoặc thấp hơn điểm hiện tại. Mỗi câu chỉ phúc khảo một lần."
        actionLabel="Gửi phúc khảo"
        errorTitle="Chưa gửi được phúc khảo"
        placeholder="Ví dụ: bài làm đã nêu ví dụ ở đoạn 2 nhưng tiêu chí 2 chấm 0 điểm"
        hint="Cán bộ chấm lại đọc lý do này; họ không thấy họ tên của bạn."
        pending={mutation.isPending}
        onSubmit={(reason) => mutation.mutateAsync({ answerId, body: { reason } })}
        onDone={(conflict) => (conflict ? toast.error(apiErrorMessage(conflict)) : toast.success('Đã gửi phúc khảo'))}
      />
    </>
  );
}

const TYPE_LABELS: Record<ExamResultQuestion['type'], string> = { MCQ: 'Trắc nghiệm', ESSAY: 'Tự luận' };

/**
 * AC-8: every question of parts A and B by number, each with a button to report it as wrong until
 * the deadline, then the report's status and CENTER's note. An MCQ shows no stem or option.
 */
export function QuestionReportsCard({
  sessionId,
  questions,
  open,
  deadline,
}: {
  sessionId: number;
  questions: ExamResultQuestion[];
  open: boolean;
  deadline: string;
}) {
  const [reporting, setReporting] = useState<ExamResultQuestion | null>(null);
  const mutation = useReportQuestion(sessionId);
  const timeLeft = useTimeLeft(deadline);
  const canReport = open;
  if (questions.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Báo lỗi câu hỏi</h2>
        </CardTitle>
        <CardDescription>
          {canReport
            ? `Báo khi một câu của đề sai hoặc không có đáp án đúng${timeLeft ? ` (${timeLeft})` : ''}. Trung tâm xác nhận lỗi thì câu bị loại và bài được chấm lại không tính câu đó.`
            : 'Đã hết hạn báo lỗi câu hỏi.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {questions.map((question) => (
            <li key={question.questionId} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-medium">Câu {question.no}</span>
                <span className="text-sm break-words text-muted-foreground">
                  {PART_LABELS[question.part]} · {TYPE_LABELS[question.type]} · {question.skill}
                </span>
                {question.report?.resolutionNote && (
                  <span className="text-sm break-words whitespace-pre-wrap">Trung tâm: {question.report.resolutionNote}</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!question.counted && <UncountedBadge />}
                {question.report ? (
                  <IconBadge style={REPORT_STATUS_STYLE[question.report.status]}>
                    {QUESTION_REPORT_STATUS_LABELS[question.report.status]}
                  </IconBadge>
                ) : (
                  canReport &&
                  question.counted && (
                    <Button variant="outline" className="w-full sm:w-auto" onClick={() => setReporting(question)}>
                      <Flag data-icon="inline-start" />
                      Báo lỗi câu hỏi
                    </Button>
                  )
                )}
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
      <ReasonDialog
        id="result-report"
        open={reporting !== null}
        onClose={() => setReporting(null)}
        title={reporting ? `Báo lỗi câu ${reporting.no}?` : 'Báo lỗi câu hỏi?'}
        description="Nêu rõ chỗ sai: đề, phương án hay đáp án. Mỗi câu chỉ báo được một lần."
        actionLabel="Gửi báo lỗi"
        errorTitle="Chưa gửi được báo lỗi"
        placeholder="Ví dụ: phương án B và C cùng đúng"
        hint="Cán bộ Trung tâm đọc lý do này; họ không thấy họ tên của bạn."
        pending={mutation.isPending}
        onSubmit={(reason) => mutation.mutateAsync({ questionId: reporting!.questionId, body: { reason } })}
        onDone={(conflict) => (conflict ? toast.error(apiErrorMessage(conflict)) : toast.success('Đã gửi báo lỗi câu hỏi'))}
      />
    </Card>
  );
}
