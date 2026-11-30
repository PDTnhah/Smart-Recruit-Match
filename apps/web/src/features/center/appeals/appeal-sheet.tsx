import { APPEAL_STATUS_LABELS, type AppealDetail, type AppealResolutionResult } from '@srm/shared';
import { CircleAlert } from 'lucide-react';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { CriteriaGradeForm, type CriteriaGradeTexts } from '@/features/center/grading/manual-grade-form';
import { AnswerSections, CloseFooter, PlainText, Section } from '@/features/center/grading/manual-grade-sheet';
import { useIsMobile } from '@/hooks/use-mobile';
import { formatDateTime, formatNumber } from '@/lib/format';
import { apiErrorMessage } from '@/shared/api/errors';
import { useAppealDetail, useResolveAppeal } from './api';

const APPEAL_GRADE_TEXTS: CriteriaGradeTexts = {
  noteLabel: 'Nhận xét gửi sinh viên (không bắt buộc)',
  noteDescription: 'Sinh viên thấy nhận xét này cùng điểm mới ở trang kết quả.',
  confirmTitle: 'Lưu điểm phúc khảo?',
  confirmDescription: (total, maxPoints) =>
    `Câu được ${total} / ${maxPoints} điểm, thay cho điểm hiện tại dù cao hay thấp hơn. Điểm test và điểm tổng hợp được tính lại ngay; sinh viên nhận thông báo.`,
};

const score = (value: number) => formatNumber(value, Number.isInteger(value) ? 0 : 2);

/** The student's appeal: their reason and the score they appealed (no identity, BR-03). */
function AppealSection({ detail }: { detail: AppealDetail }) {
  return (
    <Section title="Yêu cầu phúc khảo">
      <p className="text-sm tabular-nums">
        Gửi lúc {formatDateTime(detail.requestedAt)} · điểm khi gửi {score(detail.oldScore)} / {formatNumber(detail.maxPoints)}
      </p>
      <PlainText text={detail.appealReason} />
    </Section>
  );
}

/** A resolved appeal, read only: CENTER's points by criterion and the note. */
function ResolutionSummary({ detail }: { detail: AppealDetail }) {
  const resolution = detail.resolution!;
  return (
    <Section title="Kết quả phúc khảo">
      <p className="text-sm font-medium tabular-nums">
        {score(detail.oldScore)} → {score(resolution.newScore)} / {formatNumber(detail.maxPoints)} điểm · chấm lại lúc{' '}
        {formatDateTime(resolution.resolvedAt)}
      </p>
      <ol className="flex flex-col gap-1 text-sm">
        {resolution.criteria.map((criterion) => (
          <li key={criterion.index} className="break-words tabular-nums">
            Tiêu chí {criterion.index + 1}: {formatNumber(criterion.points)} /{' '}
            {formatNumber(detail.rubric[criterion.index]?.maxPoints ?? 0)}
          </li>
        ))}
      </ol>
      {resolution.note && <PlainText text={`Nhận xét: ${resolution.note}`} />}
    </Section>
  );
}

function SheetBody({ answerId, onSaved }: { answerId: number; onSaved: (result: AppealResolutionResult) => void }) {
  const detail = useAppealDetail(answerId);
  const resolve = useResolveAppeal(answerId);

  if (detail.isPending || detail.isError) {
    return (
      <>
        <SheetHeader className="pr-12">
          <SheetTitle>Chấm lại phúc khảo</SheetTitle>
          <SheetDescription>{detail.isPending ? 'Đang tải bài làm' : 'Không mở được bài làm'}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-4 px-4" aria-busy={detail.isPending}>
          {detail.isPending ? (
            <>
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-32 w-full" />
            </>
          ) : (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Không tải được phúc khảo</AlertTitle>
              <AlertDescription>{apiErrorMessage(detail.error)}</AlertDescription>
              <AlertAction>
                <Button variant="outline" size="sm" onClick={() => void detail.refetch()}>
                  Thử lại
                </Button>
              </AlertAction>
            </Alert>
          )}
        </div>
        <CloseFooter />
      </>
    );
  }

  const data = detail.data;
  const header = (
    <SheetHeader className="pr-12">
      <SheetTitle className="break-words">
        Bài #{data.sessionId} · Câu {data.questionNo} · {APPEAL_STATUS_LABELS[data.status]}
      </SheetTitle>
      <SheetDescription className="break-words">
        {data.jdTitle}
        {data.companyName && ` · ${data.companyName}`} · Kỹ năng {data.skill} · Tối đa {formatNumber(data.maxPoints)} điểm
      </SheetDescription>
    </SheetHeader>
  );
  const sections = (
    <>
      <AppealSection detail={data} />
      <Separator />
      <AnswerSections detail={data} />
    </>
  );
  if (data.resolution) {
    return (
      <>
        {header}
        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4">
          {sections}
          <ResolutionSummary detail={data} />
        </div>
        <CloseFooter />
      </>
    );
  }
  return (
    <>
      {header}
      {/* A new row version (resolved meanwhile) refills the form from the appeal as it is now. */}
      <CriteriaGradeForm
        key={`${data.appealId}:${data.rowVersion}`}
        detail={data}
        texts={APPEAL_GRADE_TEXTS}
        save={(body) => resolve.mutateAsync(body)}
        pending={resolve.isPending}
        onSaved={onSaved}
      >
        {sections}
      </CriteriaGradeForm>
    </>
  );
}

/**
 * The pane of one appeal (US-4.6 AC-2, AC-9): the student's reason, the paper as the grading pane of
 * US-4.5 shows it, and the same grade per criterion. A side sheet from `md`, a bottom sheet on
 * phones (DESIGN.md §5 item 7); the appeal open is in the URL (`?answer=`).
 */
export function AppealSheet({
  answerId,
  onClose,
  onSaved,
}: {
  answerId: number | null;
  onClose: () => void;
  onSaved: (result: AppealResolutionResult) => void;
}) {
  const isMobile = useIsMobile();
  return (
    <Sheet open={answerId !== null} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side={isMobile ? 'bottom' : 'right'} className={isMobile ? 'max-h-[85svh]' : 'data-[side=right]:md:max-w-2xl'}>
        {answerId !== null && <SheetBody key={answerId} answerId={answerId} onSaved={onSaved} />}
      </SheetContent>
    </Sheet>
  );
}
