import type { ShortlistCampaign, ShortlistJd, StudentJdFit, StudentJdItem } from '@srm/shared';
import { CalendarClock, CircleAlert, FileText, Hourglass, Lock, SearchX } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CAMPAIGN_STATUS_BADGE, CAMPAIGN_STATUS_LABELS } from '@/features/center/campaigns/labels';
import { ConfirmActionDialog } from '@/features/student/profile/confirm-action-dialog';
import { PROFILE_PATH } from '@/features/student/profile/intake';
import { formatDateTime } from '@/lib/format';
import { ApiRequestError, apiErrorMessage } from '@/shared/api/errors';
import { useCompetitionUpdates, useReplacePreferences, useShortlist } from './api';
import { addToDraft, type Draft, draftOf, removeFromDraft, requestOf, sameDraft } from './draft';
import { choiceWarning } from './labels';
import { JdCard } from './jd-card';
import { PreferenceList } from './preference-list';
import { UnsavedChangesGuard } from './unsaved-changes-guard';

type Tab = 'jds' | 'preferences';

/** What the list of JDs shows (US-3.7 AC-1): every JD, the suggested ones, the low-competition ones. */
type JdFilter = 'ALL' | 'SUGGESTED' | 'LOW_COMPETITION';

const JD_FILTER_LABELS: Record<JdFilter, string> = {
  ALL: 'Tất cả JD',
  SUGGESTED: 'Gợi ý cho bạn',
  LOW_COMPETITION: 'Phù hợp – ít cạnh tranh',
};

function PageTitle() {
  return <h1 className="font-heading text-xl font-semibold md:text-2xl">Nguyện vọng</h1>;
}

function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Skeleton className="h-6 w-2/3 max-w-sm" />
      <Skeleton className="h-11 w-full lg:hidden" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

function StateEmpty({ icon, title, children, action }: { icon: ReactNode; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{children}</EmptyDescription>
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}

function CampaignSummary({ campaign }: { campaign: ShortlistCampaign }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 font-medium break-words">{campaign.name}</span>
        <Badge variant={CAMPAIGN_STATUS_BADGE[campaign.status]}>{CAMPAIGN_STATUS_LABELS[campaign.status]}</Badge>
      </div>
      {campaign.preferenceEnd && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarClock className="size-4 shrink-0" aria-hidden="true" />
          Hạn chọn nguyện vọng: {formatDateTime(campaign.preferenceEnd)}
        </p>
      )}
    </div>
  );
}

/**
 * Heading of the JDs of one company (US-3.7 AC-1). A sibling of the cards rather than their parent
 * (DESIGN.md §6): a card that leaves the filter on a `competition.updated` event moves without
 * remounting the others, so an open detail sheet stays open.
 */
function CompanyHeading({ name, count }: { name: string; count: number }) {
  return (
    <h3 className="flex min-w-0 items-baseline gap-2 pt-2 text-sm font-medium">
      <span className="min-w-0 break-words">{name}</span>
      <span className="shrink-0 text-muted-foreground tabular-nums">({count} JD)</span>
    </h3>
  );
}

/** Case and accent-insensitive text to search in: "Ngân hàng" matches "ngan hang". */
function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function matchesFilter(item: StudentJdItem, filter: JdFilter, needle: string): boolean {
  if (filter === 'SUGGESTED' && item.fit !== 'SUGGESTED') return false;
  if (filter === 'LOW_COMPETITION' && !item.lowCompetitionSuggestion) return false;
  return needle === '' || searchKey(`${item.jd.title} ${item.jd.companyName}`).includes(needle);
}

/** The JDs by company, in the order of the response: the company of the best suggestion first. */
function byCompany(items: readonly StudentJdItem[]): { name: string; items: StudentJdItem[] }[] {
  const groups = new Map<string, StudentJdItem[]>();
  for (const item of items) {
    const group = groups.get(item.jd.companyName);
    if (group) group.push(item);
    else groups.set(item.jd.companyName, [item]);
  }
  return [...groups].map(([name, rows]) => ({ name, items: rows }));
}

/** Why the save failed; a deadline that passed meanwhile says so plainly (AC-9). */
function saveErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError && error.body?.code === 'CAMPAIGN_PHASE_MISMATCH') {
    return 'Đã hết hạn chọn nguyện vọng nên danh sách không lưu được nữa. Các nguyện vọng đã lưu trước đó vẫn được giữ.';
  }
  return apiErrorMessage(error);
}

/**
 * "Nguyện vọng" of the student portal (US-3.3, US-3.7, FR-15, FR-16, CONTEXT D47, D73): every JD
 * of the campaign by company, searchable, the suggested ones marked with the explanation of their
 * S_cv, any of them can be chosen (a warning first when not suggested); and the list of up to N_NV
 * preferences, sorted by drag or by buttons and saved whole. Two tabs on phones, two columns from
 * `lg` (DESIGN.md §6 `tabs`). US-3.4: the competition level of every JD, kept current over SSE.
 */
export function PreferencesPage() {
  const query = useShortlist();
  const save = useReplacePreferences();
  useCompetitionUpdates();
  // The draft exists only once the student changes something; until then the saved list shows.
  const [edited, setEdited] = useState<Draft | null>(null);
  const [tab, setTab] = useState<Tab>('jds');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [filter, setFilter] = useState<JdFilter>('ALL');
  const [search, setSearch] = useState('');
  // A JD the system does not suggest, waiting for the student to confirm the choice (US-3.7 AC-4).
  const [confirming, setConfirming] = useState<StudentJdItem | null>(null);

  const view = query.data;
  const campaign = view?.campaign ?? null;
  const editable = campaign?.editable ?? false;
  const saved = view ? draftOf(view.preferences) : [];
  const draft = editable ? (edited ?? saved) : saved;
  const dirty = editable && edited !== null && !sameDraft(edited, saved);

  function change(next: Draft) {
    setSaveError(null);
    setEdited(next);
  }

  async function onSave() {
    if (!campaign) return;
    setSaveError(null);
    try {
      await save.mutateAsync(requestOf(campaign.id, draft));
      setEdited(null);
      toast.success('Đã lưu nguyện vọng');
    } catch (failure) {
      setSaveError(saveErrorMessage(failure));
      // A deadline that passed or a phase that changed: read again, the screen turns read-only.
      if (failure instanceof ApiRequestError && failure.status === 409) void query.refetch();
    }
  }

  const guard = <UnsavedChangesGuard when={dirty} />;

  if (query.isPending) {
    return (
      <>
        <PageTitle />
        <PageSkeleton />
      </>
    );
  }
  if (query.isError) {
    return (
      <>
        <PageTitle />
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Không tải được danh sách JD</AlertTitle>
          <AlertDescription>{apiErrorMessage(query.error)}</AlertDescription>
          <AlertAction>
            <Button variant="outline" onClick={() => void query.refetch()}>
              Thử lại
            </Button>
          </AlertAction>
        </Alert>
      </>
    );
  }

  const data = query.data;
  if (data.state === 'NO_CONFIRMED_CV' || !campaign) {
    return (
      <>
        <PageTitle />
        {campaign && <CampaignSummary campaign={campaign} />}
        <StateEmpty
          icon={<FileText />}
          title="Chưa có hồ sơ đã xác nhận"
          action={
            <Button asChild>
              <Link to={campaign ? `${PROFILE_PATH}?campaign=${campaign.id}` : PROFILE_PATH}>Mở hồ sơ</Link>
            </Button>
          }
        >
          Chỉ sinh viên có hồ sơ năng lực đã xác nhận trong đợt thực tập mới xem JD và chọn nguyện vọng được. Nộp CV và
          xác nhận hồ sơ ở màn Hồ sơ trong thời gian đợt nhận CV.
        </StateEmpty>
      </>
    );
  }
  if (campaign.status === 'INTAKE') {
    return (
      <>
        <PageTitle />
        <CampaignSummary campaign={campaign} />
        <StateEmpty icon={<CalendarClock />} title="Chưa đến giai đoạn chọn nguyện vọng">
          Đợt đang nhận JD và CV. Danh sách JD của đợt và việc chọn nguyện vọng mở khi đợt chuyển sang giai đoạn chọn
          nguyện vọng.
        </StateEmpty>
      </>
    );
  }

  const scoring = data.state === 'SCORING';
  const scoringNotice = (
    <Alert>
      <Hourglass />
      <AlertTitle>Đang chấm độ phù hợp</AlertTitle>
      <AlertDescription>
        Hệ thống đang so hồ sơ với các JD của đợt; nhãn gợi ý và điểm phù hợp có thể còn thay đổi. Màn này tự cập nhật
        khi có kết quả.
      </AlertDescription>
    </Alert>
  );
  const lockedNotice = !editable && (
    <Alert>
      <Lock />
      <AlertTitle>Đã hết hạn chọn nguyện vọng</AlertTitle>
      <AlertDescription>
        Danh sách nguyện vọng đã khóa, không thêm, bỏ hay đổi thứ tự được nữa. Các nguyện vọng đã lưu được dùng cho các
        bước tiếp theo của đợt.
      </AlertDescription>
    </Alert>
  );

  // Nothing to choose from or to show yet.
  if (data.jds.length === 0 && data.preferences.length === 0) {
    return (
      <>
        <PageTitle />
        <CampaignSummary campaign={campaign} />
        {lockedNotice}
        <StateEmpty icon={<SearchX />} title="Đợt chưa có JD nào đang tuyển">
          Chưa có JD nào của đợt đang nhận sinh viên, nên chưa có JD để chọn nguyện vọng. Màn này hiện JD ngay khi Trung
          tâm duyệt.
        </StateEmpty>
      </>
    );
  }

  const jds = new Map<number, ShortlistJd>(data.jds.map(({ jd }) => [jd.id, jd] as const));
  const fits = new Map<number, StudentJdFit>(data.jds.map(({ jd, fit }) => [jd.id, fit] as const));
  const competitions = new Map(data.jds.map(({ jd, competition }) => [jd.id, competition] as const));
  const required = Math.min(campaign.nNv, data.jds.length);
  const full = draft.length >= campaign.nNv;
  const suggested = data.jds.filter((item) => item.fit === 'SUGGESTED').length;
  const needle = searchKey(search.trim());
  const shown = data.jds.filter((item) => matchesFilter(item, filter, needle));

  function add(item: StudentJdItem) {
    if (choiceWarning(item)) setConfirming(item);
    else change(addToDraft(draft, item.jd.id, campaign!.nNv));
  }

  const card = (item: StudentJdItem) => {
    const position = draft.indexOf(item.jd.id);
    return (
      <JdCard
        key={item.jd.id}
        item={item}
        rank={position === -1 ? null : position + 1}
        editable={editable}
        full={full}
        onAdd={() => add(item)}
        onRemove={() => change(removeFromDraft(draft, item.jd.id))}
      />
    );
  };
  const rows = byCompany(shown).flatMap((group) => [
    <CompanyHeading key={`company-${group.name}`} name={group.name} count={group.items.length} />,
    ...group.items.map(card),
  ]);

  return (
    <>
      {guard}
      <PageTitle />
      <CampaignSummary campaign={campaign} />
      {scoring && scoringNotice}
      {lockedNotice}
      <Tabs
        value={tab}
        onValueChange={(next) => setTab(next as Tab)}
        className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6"
      >
        <TabsList className="w-full lg:hidden">
          <TabsTrigger value="jds">JD của đợt ({data.jds.length})</TabsTrigger>
          <TabsTrigger value="preferences">
            Nguyện vọng {draft.length}/{campaign.nNv}
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value="jds"
          forceMount
          className="flex min-w-0 flex-col gap-6 data-[state=inactive]:hidden lg:data-[state=inactive]:flex"
        >
          <section aria-labelledby="campaign-jds-title" className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 id="campaign-jds-title" className="text-base font-medium">
                JD của đợt ({data.jds.length})
              </h2>
              <p className="text-sm text-muted-foreground">
                Mọi JD đang tuyển của đợt, nhóm theo doanh nghiệp. {suggested} JD có nhãn “Gợi ý cho bạn” vì vừa đáp ứng
                điều kiện bắt buộc vừa đạt ngưỡng điểm phù hợp; bạn vẫn chọn được JD khác.
              </p>
              <p className="text-sm text-muted-foreground">
                Mức cạnh tranh so số nguyện vọng sinh viên đã chọn JD với chỉ tiêu của JD, cập nhật ngay khi có thay
                đổi.
              </p>
              {editable && full && (
                <p className="text-sm text-muted-foreground">
                  Đã chọn đủ {campaign.nNv} nguyện vọng. Bỏ một nguyện vọng để chọn JD khác.
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Field className="min-w-0 flex-1">
                <FieldLabel htmlFor="jd-search" className="sr-only">
                  Tìm JD hoặc doanh nghiệp
                </FieldLabel>
                <Input
                  id="jd-search"
                  type="search"
                  placeholder="Tìm theo tên JD hoặc doanh nghiệp"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </Field>
              <Select value={filter} onValueChange={(next) => setFilter(next as JdFilter)}>
                <SelectTrigger aria-label="Lọc JD" className="w-full sm:w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(JD_FILTER_LABELS) as JdFilter[]).map((value) => (
                    <SelectItem key={value} value={value}>
                      {JD_FILTER_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {shown.length > 0 ? (
              rows
            ) : (
              <StateEmpty
                icon={<SearchX />}
                title="Không có JD nào khớp"
                action={
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearch('');
                      setFilter('ALL');
                    }}
                  >
                    Xem tất cả JD
                  </Button>
                }
              >
                Không có JD nào của đợt khớp với từ khóa và bộ lọc đang chọn.
              </StateEmpty>
            )}
          </section>
        </TabsContent>
        <TabsContent
          value="preferences"
          forceMount
          className="min-w-0 data-[state=inactive]:hidden lg:sticky lg:top-20 lg:max-h-[calc(100svh_-_6rem)] lg:overflow-y-auto lg:data-[state=inactive]:block"
        >
          <PreferenceList
            campaign={campaign}
            draft={draft}
            saved={data.preferences}
            jds={jds}
            competitions={competitions}
            fits={fits}
            required={required}
            dirty={dirty}
            saving={save.isPending}
            error={saveError}
            onChange={change}
            onSave={() => void onSave()}
            onDiscard={() => {
              setSaveError(null);
              setEdited(null);
            }}
            onBrowse={() => setTab('jds')}
          />
        </TabsContent>
      </Tabs>
      <ConfirmActionDialog
        open={confirming !== null}
        onClose={() => setConfirming(null)}
        title="Chọn JD ngoài gợi ý?"
        description={confirming ? (choiceWarning(confirming) ?? '') : ''}
        actionLabel="Vẫn chọn"
        onConfirm={() => {
          if (confirming) change(addToDraft(draft, confirming.jd.id, campaign.nNv));
          setConfirming(null);
        }}
        pending={false}
        error={null}
        errorTitle=""
      />
    </>
  );
}
