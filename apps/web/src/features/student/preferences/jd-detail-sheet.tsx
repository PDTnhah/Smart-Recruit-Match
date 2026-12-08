import { fileId, type StudentJdItem } from '@srm/shared';
import { CircleAlert, FileSearch } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { WORK_MODE_LABELS } from '@/features/jds/labels';
import { useIsMobile } from '@/hooks/use-mobile';
import { apiErrorMessage } from '@/shared/api/errors';
import { ViewFileButton } from '@/shared/files/view-file-button';
import { useStudentJd } from './api';
import { FitBadge } from './fit';
import { choiceWarning, ineligibleReasonText } from './labels';
import { MatchExplanation, Section, TextList } from './match-explanation';

type DetailTab = 'info' | 'match';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm break-words">{children}</dd>
    </div>
  );
}

const missing = <span className="text-muted-foreground">Chưa có</span>;

/** "Thông tin JD": what the company published (US-3.7 AC-2), read when the sheet opens. */
function JdInfo({ jdId, open }: { jdId: number; open: boolean }) {
  const query = useStudentJd(jdId, open);
  if (query.isPending) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>Không tải được nội dung JD</AlertTitle>
        <AlertDescription>{apiErrorMessage(query.error)}</AlertDescription>
        <AlertAction>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Thử lại
          </Button>
        </AlertAction>
      </Alert>
    );
  }
  const jd = query.data;
  return (
    <div className="flex flex-col gap-6">
      <dl className="flex flex-col gap-3">
        <Row label="Doanh nghiệp">{jd.companyName}</Row>
        <Row label="Chỉ tiêu">
          <span className="tabular-nums">{jd.quota}</span>
        </Row>
        <Row label="Địa điểm">{jd.location ?? missing}</Row>
        <Row label="Hình thức">{jd.workMode ? WORK_MODE_LABELS[jd.workMode] : missing}</Row>
        <Row label="Thời gian thực tập">{jd.internshipPeriod ?? missing}</Row>
        <Row label="Phụ cấp">{jd.allowance ?? <span className="text-muted-foreground">Không có</span>}</Row>
      </dl>
      <Section title="Mô tả công việc">
        {/* Written by the company: plain text, never rendered as HTML (DESIGN.md §6 `sheet`). */}
        {jd.description ? (
          <p className="text-sm break-words whitespace-pre-wrap">{jd.description}</p>
        ) : (
          <p className="text-sm text-muted-foreground">Doanh nghiệp không nhập mô tả; xem file JD gốc.</p>
        )}
      </Section>
      {(jd.company.description || jd.company.field || jd.company.website) && (
        <Section title="Về doanh nghiệp">
          {/* The company's own profile (US-1.12 AC-4): plain text, the website only as a link. */}
          {jd.company.field && <p className="text-sm text-muted-foreground">{jd.company.field}</p>}
          {jd.company.description && (
            <p className="text-sm break-words whitespace-pre-wrap">{jd.company.description}</p>
          )}
          {jd.company.website && (
            <a
              href={jd.company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm break-all text-primary hover:underline"
            >
              {jd.company.website}
            </a>
          )}
        </Section>
      )}
      {jd.file ? (
        <ViewFileButton fileId={fileId('student-jd', jd.id)} label={`Xem file JD gốc: ${jd.file.name}`} />
      ) : (
        <p className="text-sm text-muted-foreground">Doanh nghiệp không tải file JD gốc.</p>
      )}
    </div>
  );
}

/** "Độ phù hợp": the explanation once scored, otherwise where the student stands and why. */
function FitInfo({ item }: { item: StudentJdItem }) {
  const warning = choiceWarning(item);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <FitBadge fit={item.fit} />
        {warning && <p className="text-sm text-muted-foreground">{warning}</p>}
      </div>
      {item.fit === 'INELIGIBLE' && (
        <Section title="Điều kiện chưa đáp ứng">
          <TextList items={item.ineligibleReasons.map(ineligibleReasonText)} />
        </Section>
      )}
      {item.match && <MatchExplanation match={item.match} />}
    </div>
  );
}

/**
 * A JD of the campaign in full (US-3.7 AC-2, US-3.3 AC-16, AC-17): the published content with its
 * original file, and the fit to the student's profile in a second tab. A bottom sheet on phones,
 * a side sheet from `md` (DESIGN.md §5 item 7). `footer` holds the choose action of the card.
 */
export function JdDetailSheet({ item, footer }: { item: StudentJdItem; footer?: ReactNode }) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<DetailTab>('info');
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" className="w-full sm:w-auto">
          <FileSearch data-icon="inline-start" />
          Xem chi tiết
        </Button>
      </SheetTrigger>
      <SheetContent
        side={isMobile ? 'bottom' : 'right'}
        className={isMobile ? 'max-h-[85svh]' : 'data-[side=right]:md:max-w-lg'}
      >
        {/* Room for the close button in the corner. */}
        <SheetHeader className="pr-12">
          <SheetTitle className="break-words">{item.jd.title}</SheetTitle>
          <SheetDescription className="break-words">{item.jd.companyName}</SheetDescription>
        </SheetHeader>
        <Tabs
          value={tab}
          onValueChange={(next) => setTab(next as DetailTab)}
          className="flex min-h-0 flex-1 flex-col gap-4 px-4"
        >
          <TabsList variant="line" aria-label="Phần của JD" className="w-full justify-start">
            <TabsTrigger value="info">Thông tin JD</TabsTrigger>
            <TabsTrigger value="match">Độ phù hợp</TabsTrigger>
          </TabsList>
          <TabsContent value="info" className="min-h-0 flex-1 overflow-y-auto">
            <JdInfo jdId={item.jd.id} open={open} />
          </TabsContent>
          <TabsContent value="match" className="min-h-0 flex-1 overflow-y-auto">
            <FitInfo item={item} />
          </TabsContent>
        </Tabs>
        <SheetFooter>
          {footer}
          <SheetClose asChild>
            <Button variant="outline">Đóng</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
