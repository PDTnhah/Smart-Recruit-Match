import {
  type HrCampaign,
  type HrNominationItem,
  type HrNominationList,
  isCampaignFinal,
  NOMINATION_STATES,
  NOMINATION_STATUS_LABELS,
  type NominationStatus,
} from '@srm/shared';
import { FileSearch, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { hrJdNominationsPath } from '@/features/hr/jds/paths';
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
import { useHrNominations } from './api';
import { HR_STATUS_LABELS, NOMINATION_STATUS_STYLE, score } from './labels';
import { NominationSheet } from './nomination-sheet';
import { DueCell, NOMINATION_PARAM, NominationTable, SupplementButton } from './nominations-panel';

// "Ứng viên được đề cử" of the HR portal (US-5.8 AC-5, CONTEXT D76): the nominations of every JD of
// the company in the campaign picked in `?campaign=`, deadline first. The JD and status filters live
// in the URL (`?jd=`, `?status=`) so a notification can open one JD; the search does not.

const JD_PARAM = 'jd';
const STATUS_PARAM = 'status';
/** A status filter of its own: waiting for HR past the deadline. */
const OVERDUE = 'OVERDUE';
/** "Sắp hết hạn": a deadline within this many hours. */
const DUE_SOON_HOURS = 24;
const HOUR = 3_600_000;

const statusLabel = (status: NominationStatus) => HR_STATUS_LABELS[status] ?? NOMINATION_STATUS_LABELS[status];

const positiveInt = (value: string | null): number | null => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

function isOverdue(item: HrNominationItem, now: number): boolean {
  return item.status === 'NOMINATED' && Date.parse(item.reviewDueAt) <= now;
}

function isDueSoon(item: HrNominationItem, now: number): boolean {
  const due = Date.parse(item.reviewDueAt);
  return item.status === 'NOMINATED' && due > now && due - now <= DUE_SOON_HOURS * HOUR;
}

/** Phones: one card per nomination instead of the wide table (DESIGN.md §5 checklist item 4). */
function NominationCards({ items, now, onOpen }: { items: HrNominationItem[]; now: number; onOpen: (id: number) => void }) {
  return (
    <ul className="flex flex-col gap-4">
      {items.map((item) => (
        <li key={item.nominationId}>
          <Card size="sm">
            <CardHeader>
              <CardTitle className="break-words">{item.student.fullName}</CardTitle>
              <CardDescription className="break-words">
                {item.student.studentCode} · {item.jd.title}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <span className="flex flex-wrap items-center gap-2">
                <IconBadge style={NOMINATION_STATUS_STYLE[item.status]}>{statusLabel(item.status)}</IconBadge>
                <span className="tabular-nums">S_final {score(item.sFinal)}</span>
              </span>
              <DueCell item={item} now={now} />
              <Button variant="outline" className="w-full" onClick={() => onOpen(item.nominationId)}>
                <FileSearch data-icon="inline-start" />
                Xem hồ sơ
              </Button>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}

/** The JD picked in the filter: its invitations against the quota and the supplement request (AC-5). */
function JdCard({ jd, readOnly }: { jd: HrNominationList['jds'][number]; readOnly: boolean }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="break-words">{jd.title}</CardTitle>
        <CardDescription>
          Đã mời phỏng vấn {formatNumber(jd.invitedCount)}/{formatNumber(jd.quota)} chỉ tiêu ·{' '}
          <Link to={hrJdNominationsPath(jd.jdId)} className="underline underline-offset-4">
            Mở trang JD
          </Link>
        </CardDescription>
        <CardAction>
          <SupplementButton list={jd} readOnly={readOnly} />
        </CardAction>
      </CardHeader>
    </Card>
  );
}

function CampaignNominations({ campaign }: { campaign: HrCampaign }) {
  const list = useHrNominations(campaign.id);
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  // Deadlines and interview times are judged at the last fetch, so a refetch (after an action, on
  // returning to the tab) moves overdue rows and past interviews without a reload.
  const now = list.dataUpdatedAt;
  const readOnly = isCampaignFinal(campaign.status);

  function setParam(key: string, value: string | null, replace = true) {
    setParams(
      (current) => {
        const updated = new URLSearchParams(current);
        if (value === null || value === ALL) updated.delete(key);
        else updated.set(key, value);
        return updated;
      },
      { replace },
    );
  }
  const open = (id: number | null) => setParam(NOMINATION_PARAM, id === null ? null : String(id), id === null);

  if (list.isPending) return <OverviewSkeleton stats={4} />;
  if (list.isError) {
    return <LoadError title="Không tải được danh sách đề cử" error={list.error} onRetry={() => void list.refetch()} />;
  }

  const { jds, items } = list.data;
  const jdId = positiveInt(params.get(JD_PARAM));
  const jd = jds.find((item) => item.jdId === jdId) ?? null;
  const requestedStatus = params.get(STATUS_PARAM) ?? ALL;
  const ofJd = jd ? items.filter((item) => item.jd.jdId === jd.jdId) : items;
  const present = NOMINATION_STATES.filter((status) => ofJd.some((item) => item.status === status));
  const status = requestedStatus === OVERDUE || present.some((value) => value === requestedStatus) ? requestedStatus : ALL;
  const needle = searchKey(search.trim());
  const shown = ofJd.filter(
    (item) =>
      (status === ALL || (status === OVERDUE ? isOverdue(item, now) : item.status === status)) &&
      (needle === '' || searchKey(`${item.student.fullName} ${item.student.studentCode}`).includes(needle)),
  );
  const ofJds = jd ? [jd] : jds;
  const invited = ofJds.reduce((sum, item) => sum + item.invitedCount, 0);
  const quota = ofJds.reduce((sum, item) => sum + item.quota, 0);
  const overdue = ofJd.filter((item) => isOverdue(item, now)).length;
  const opened = positiveInt(params.get(NOMINATION_PARAM));

  let body;
  if (items.length === 0) {
    body = (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Users />
          </EmptyMedia>
          <EmptyTitle>Chưa có sinh viên được đề cử trong đợt này</EmptyTitle>
          <EmptyDescription>Danh sách hiện khi Trung tâm công bố vòng phân bổ có đề cử vào JD của công ty.</EmptyDescription>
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
            updated.delete(STATUS_PARAM);
            return updated;
          });
        }}
      />
    );
  } else {
    body = (
      <>
        <div className="hidden md:block">
          <NominationTable items={shown} onOpen={open} jdPath={hrJdNominationsPath} />
        </div>
        <div className="md:hidden">
          <NominationCards items={shown} now={now} onOpen={open} />
        </div>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Chờ HR duyệt" value={ofJd.filter((item) => item.status === 'NOMINATED').length} />
        <StatCard
          label="Sắp hết hạn"
          value={ofJd.filter((item) => isDueSoon(item, now)).length}
          hint={`Hạn trong ${DUE_SOON_HOURS} giờ tới`}
        />
        <StatCard label="Quá hạn duyệt" value={overdue} alert={overdue > 0} hint={overdue > 0 ? 'Cần quyết định ngay' : undefined} />
        <StatCard
          label="Đã mời phỏng vấn"
          value={`${formatNumber(invited)}/${formatNumber(quota)}`}
          hint={jd ? 'Trên chỉ tiêu của JD' : `Trên tổng chỉ tiêu của ${formatNumber(jds.length)} JD`}
        />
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
            label="Trạng thái"
            value={status}
            options={[
              { value: ALL, label: 'Mọi trạng thái' },
              { value: OVERDUE, label: 'Quá hạn duyệt' },
              ...present.map((value) => ({ value, label: statusLabel(value) })),
            ]}
            onChange={(value) => setParam(STATUS_PARAM, value)}
          />
          <StudentSearch id="nomination-search" value={search} onChange={setSearch} />
          <p className="text-sm text-muted-foreground sm:ml-auto" aria-live="polite">
            {formatNumber(shown.length)}/{formatNumber(items.length)} đề cử
          </p>
        </div>
      )}
      {jd && <JdCard jd={jd} readOnly={readOnly} />}
      {body}
      <NominationSheet nominationId={opened} readOnly={readOnly} onClose={() => open(null)} />
    </div>
  );
}

/** `/hr/nominations` (US-5.8): replaces the placeholder of the menu item. */
export function HrNominationsPage() {
  return (
    <HrOverviewPage
      title="Ứng viên được đề cử"
      description="Đề cử của mọi JD của công ty trong đợt đã chọn, hạn duyệt gần nhất trước. Mở hồ sơ để mời phỏng vấn hoặc từ chối."
      stats={4}
    >
      {(campaign) => <CampaignNominations campaign={campaign} />}
    </HrOverviewPage>
  );
}
