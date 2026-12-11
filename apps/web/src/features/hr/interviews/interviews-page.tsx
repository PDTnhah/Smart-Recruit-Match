import { type HrCampaign, type HrInterviewItem, type HrInterviewList, isCampaignFinal, NOMINATION_STATUS_LABELS } from '@srm/shared';
import { CalendarPlus, ClipboardCheck, PencilLine, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { hrJdInterviewsPath, hrNominationsPath } from '@/features/hr/jds/paths';
import { NOMINATION_STATUS_STYLE } from '@/features/hr/nominations/labels';
import {
  ALL,
  FilterSelect,
  HrOverviewPage,
  LoadError,
  NoMatch,
  OverviewSkeleton,
  StatCard,
  StudentSearch,
} from '@/features/hr/overview/overview-parts';
import { formatNumber } from '@/lib/format';
import { searchKey } from '@/lib/search';
import { IconBadge } from '@/shared/ui/icon-badge';
import { useHrInterviews } from './api';
import { InterviewResultDialog, InterviewSlotSheet } from './interview-dialogs';
import { InterviewCell, OfferCell, type OpenInterview, Slots } from './interviews-panel';

// "Phỏng vấn" of the HR portal (US-5.8 AC-6, CONTEXT D76): the invited nominations of every JD of
// the company in the campaign picked in `?campaign=`, by what HR has to do next. HR schedules,
// moves an interview and records the result with the dialogs of the JD's tab (US-5.4).

const JD_PARAM = 'jd';
const GROUP_PARAM = 'group';

/** What a row waits for, in the order the table shows them. */
const GROUPS = ['AWAITING_RESULT', 'UPCOMING', 'UNSCHEDULED', 'DONE'] as const;
type Group = (typeof GROUPS)[number];

const GROUP_LABELS: Record<Group, string> = {
  AWAITING_RESULT: 'Chờ nhập kết quả',
  UPCOMING: 'Sắp tới',
  UNSCHEDULED: 'Chưa xếp lịch',
  DONE: 'Đã có kết quả',
};

const positiveInt = (value: string | null): number | null => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

/**
 * Only an INTERVIEW nomination still waits for HR: past its time it waits for the result, before it
 * is upcoming, without one it waits for a time. Any other state already has its result.
 */
function groupOf(item: HrInterviewItem, now: number): Group {
  if (item.nominationStatus !== 'INTERVIEW') return 'DONE';
  if (!item.interview) return 'UNSCHEDULED';
  if (item.interview.status === 'DONE') return 'DONE';
  return Date.parse(item.interview.scheduledAt) <= now ? 'AWAITING_RESULT' : 'UPCOMING';
}

/** By group, then by time (the oldest result first, the next interview first); the rest keep S_final. */
function ordered(items: readonly HrInterviewItem[], now: number): HrInterviewItem[] {
  const time = (item: HrInterviewItem) => (item.interview ? Date.parse(item.interview.scheduledAt) : 0);
  return items
    .map((item, index) => ({ item, index, group: GROUPS.indexOf(groupOf(item, now)) }))
    .sort((a, b) => a.group - b.group || (a.group < 2 ? time(a.item) - time(b.item) : a.index - b.index))
    .map(({ item }) => item);
}

const isToday = (iso: string, now: number) => new Date(iso).toDateString() === new Date(now).toDateString();

const nameOf = (item: HrInterviewItem) => item.student.fullName || item.student.studentCode;

function Actions({ item, readOnly, onOpen }: { item: HrInterviewItem; readOnly: boolean; onOpen: (open: OpenInterview) => void }) {
  const canSchedule = !readOnly && item.nominationStatus === 'INTERVIEW';
  const canRecord = canSchedule && item.interview !== null && item.interview.status !== 'DONE';
  if (!canSchedule) return null;
  return (
    <span className="flex flex-wrap justify-end gap-2">
      <Button variant="outline" size="sm" onClick={() => onOpen({ kind: 'slot', nominationId: item.nominationId })}>
        {item.interview ? <PencilLine data-icon="inline-start" /> : <CalendarPlus data-icon="inline-start" />}
        {item.interview ? 'Đổi lịch' : 'Tạo lịch'}
        <span className="sr-only"> cho {nameOf(item)}</span>
      </Button>
      {canRecord && (
        <Button size="sm" onClick={() => onOpen({ kind: 'result', nominationId: item.nominationId })}>
          <ClipboardCheck data-icon="inline-start" />
          Nhập kết quả<span className="sr-only"> của {nameOf(item)}</span>
        </Button>
      )}
    </span>
  );
}

function InterviewTable({ items, readOnly, onOpen }: { items: HrInterviewItem[]; readOnly: boolean; onOpen: (open: OpenInterview) => void }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Sinh viên</TableHead>
          <TableHead>JD</TableHead>
          <TableHead className="text-right">S_final</TableHead>
          <TableHead>Trạng thái</TableHead>
          <TableHead>Lịch phỏng vấn</TableHead>
          <TableHead>Lời mời</TableHead>
          <TableHead>
            <span className="sr-only">Thao tác</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.nominationId}>
            <TableCell className="max-w-56">
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{nameOf(item)}</span>
                <span className="text-muted-foreground">{item.student.studentCode}</span>
              </span>
            </TableCell>
            <TableCell className="max-w-48">
              <Link to={hrJdInterviewsPath(item.jd.jdId)} className="block truncate underline-offset-4 hover:underline">
                {item.jd.title}
              </Link>
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(item.sFinal, 2)}</TableCell>
            <TableCell>
              <IconBadge style={NOMINATION_STATUS_STYLE[item.nominationStatus]}>
                {NOMINATION_STATUS_LABELS[item.nominationStatus]}
              </IconBadge>
            </TableCell>
            <TableCell className="max-w-72 whitespace-normal">
              <InterviewCell item={item} />
            </TableCell>
            <TableCell className="whitespace-normal">
              <OfferCell item={item} />
            </TableCell>
            <TableCell>
              <Actions item={item} readOnly={readOnly} onOpen={onOpen} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Phones: one card per student instead of the wide table (DESIGN.md §5 checklist item 4). */
function InterviewCards({ items, readOnly, onOpen }: { items: HrInterviewItem[]; readOnly: boolean; onOpen: (open: OpenInterview) => void }) {
  return (
    <ul className="flex flex-col gap-4">
      {items.map((item) => (
        <li key={item.nominationId}>
          <Card size="sm">
            <CardHeader>
              <CardTitle className="break-words">{nameOf(item)}</CardTitle>
              <CardDescription className="break-words">
                {item.student.studentCode} · {item.jd.title} · S_final {formatNumber(item.sFinal, 2)}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <span>
                <IconBadge style={NOMINATION_STATUS_STYLE[item.nominationStatus]}>
                  {NOMINATION_STATUS_LABELS[item.nominationStatus]}
                </IconBadge>
              </span>
              <InterviewCell item={item} />
              <OfferCell item={item} />
              <Actions item={item} readOnly={readOnly} onOpen={onOpen} />
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}

function JdSlotsCard({ jd, campaignId }: { jd: HrInterviewList['jds'][number]; campaignId: number }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="break-words">Suất thực tập · {jd.title}</CardTitle>
        <CardDescription>
          Số sinh viên Đạt không vượt chỉ tiêu còn lại; người đạt sau khi hết suất vào danh sách dự bị.{' '}
          <Link to={hrNominationsPath(campaignId, jd.jdId)} className="underline underline-offset-4">
            Xem đề cử của JD
          </Link>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Slots slots={jd.slots} />
      </CardContent>
    </Card>
  );
}

function CampaignInterviews({ campaign }: { campaign: HrCampaign }) {
  const list = useHrInterviews(campaign.id);
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<OpenInterview>(null);
  // Deadlines and interview times are judged at the last fetch, so a refetch (after an action, on
  // returning to the tab) moves overdue rows and past interviews without a reload.
  const now = list.dataUpdatedAt;
  const readOnly = isCampaignFinal(campaign.status);

  function setParam(key: string, value: string) {
    setParams(
      (current) => {
        const updated = new URLSearchParams(current);
        if (value === ALL) updated.delete(key);
        else updated.set(key, value);
        return updated;
      },
      { replace: true },
    );
  }

  if (list.isPending) return <OverviewSkeleton stats={5} />;
  if (list.isError) {
    return <LoadError title="Không tải được lịch phỏng vấn" error={list.error} onRetry={() => void list.refetch()} />;
  }

  const { jds, items } = list.data;
  const jdId = positiveInt(params.get(JD_PARAM));
  const jd = jds.find((item) => item.jdId === jdId) ?? null;
  const requestedGroup = params.get(GROUP_PARAM);
  const group = GROUPS.find((value) => value === requestedGroup) ?? ALL;
  const ofJd = jd ? items.filter((item) => item.jd.jdId === jd.jdId) : items;
  const needle = searchKey(search.trim());
  const shown = ordered(
    ofJd.filter(
      (item) =>
        (group === ALL || groupOf(item, now) === group) &&
        (needle === '' || searchKey(`${item.student.fullName} ${item.student.studentCode}`).includes(needle)),
    ),
    now,
  );
  const count = (wanted: Group) => ofJd.filter((item) => groupOf(item, now) === wanted).length;
  const today = ofJd.filter(
    (item) => item.interview && groupOf(item, now) !== 'DONE' && isToday(item.interview.scheduledAt, now),
  ).length;
  const awaiting = count('AWAITING_RESULT');
  const selected = open ? items.find((item) => item.nominationId === open.nominationId) : undefined;
  const slotsOf = (item: HrInterviewItem) => jds.find((entry) => entry.jdId === item.jd.jdId)!.slots;

  let body;
  if (items.length === 0) {
    body = (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Users />
          </EmptyMedia>
          <EmptyTitle>Chưa có sinh viên được mời phỏng vấn</EmptyTitle>
          <EmptyDescription>
            Mời phỏng vấn ở màn{' '}
            <Link to={hrNominationsPath(campaign.id)} className="underline underline-offset-4">
              Ứng viên được đề cử
            </Link>
            , rồi tạo lịch ở đây.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  } else if (shown.length === 0) {
    body = (
      <NoMatch
        onClear={() => {
          setSearch('');
          setParams((current) => {
            const updated = new URLSearchParams(current);
            updated.delete(JD_PARAM);
            updated.delete(GROUP_PARAM);
            return updated;
          });
        }}
      />
    );
  } else {
    body = (
      <>
        <div className="hidden md:block">
          <InterviewTable items={shown} readOnly={readOnly} onOpen={setOpen} />
        </div>
        <div className="md:hidden">
          <InterviewCards items={shown} readOnly={readOnly} onOpen={setOpen} />
        </div>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Phỏng vấn hôm nay" value={today} />
        <StatCard label="Sắp tới" value={count('UPCOMING')} />
        <StatCard label="Chưa xếp lịch" value={count('UNSCHEDULED')} />
        <StatCard label="Chờ nhập kết quả" value={awaiting} alert={awaiting > 0} hint={awaiting > 0 ? 'Đã qua giờ phỏng vấn' : undefined} />
        <StatCard label="Lời mời chờ trả lời" value={ofJd.filter((item) => item.offer?.status === 'PENDING').length} />
      </div>
      {items.length > 0 && (
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
          <FilterSelect
            label="JD"
            value={jd ? String(jd.jdId) : ALL}
            options={[{ value: ALL, label: 'Mọi JD' }, ...jds.map((item) => ({ value: String(item.jdId), label: item.title }))]}
            onChange={(value) => setParam(JD_PARAM, value)}
          />
          <FilterSelect
            label="Nhóm"
            value={group}
            options={[{ value: ALL, label: 'Mọi nhóm' }, ...GROUPS.map((value) => ({ value, label: GROUP_LABELS[value] }))]}
            onChange={(value) => setParam(GROUP_PARAM, value)}
          />
          <StudentSearch id="interview-search" value={search} onChange={setSearch} />
          <p className="text-sm text-muted-foreground sm:ml-auto" aria-live="polite">
            {formatNumber(shown.length)}/{formatNumber(items.length)} sinh viên
          </p>
        </div>
      )}
      {jd && <JdSlotsCard jd={jd} campaignId={campaign.id} />}
      {body}
      {open?.kind === 'slot' && selected && (
        <InterviewSlotSheet
          nominationId={selected.nominationId}
          studentName={nameOf(selected)}
          interview={selected.interview ?? undefined}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.kind === 'result' && selected?.interview && (
        <InterviewResultDialog
          studentName={nameOf(selected)}
          interview={selected.interview}
          slots={slotsOf(selected)}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}

/** `/hr/interviews` (US-5.8): replaces the placeholder of the menu item. */
export function HrInterviewsPage() {
  return (
    <HrOverviewPage
      title="Phỏng vấn"
      description="Sinh viên được mời phỏng vấn của mọi JD trong đợt đã chọn: việc cần làm trước, rồi lịch sắp tới."
      stats={5}
    >
      {(campaign) => <CampaignInterviews campaign={campaign} />}
    </HrOverviewPage>
  );
}
