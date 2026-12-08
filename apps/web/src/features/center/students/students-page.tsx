import {
  type RosterStudent,
  STUDENT_ACCOUNT_STATUSES,
  type StudentAccountStatus,
} from '@srm/shared';
import { CircleAlert, GraduationCap, Plus, Search, Upload } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useDebounced } from '@/hooks/use-debounced';
import { formatNumber } from '@/lib/format';
import { apiErrorMessage } from '@/shared/api/errors';
import { useResendActivation, useRoster } from './api';
import { ImportRosterSheet } from './import-roster-sheet';
import { StudentFormSheet } from './student-form-sheet';

const PAGE_SIZE = 50;
const SEARCH_DELAY_MS = 300;
const ALL = 'ALL';

const STATUS_LABELS: Record<StudentAccountStatus, string> = {
  PENDING: 'Chưa kích hoạt',
  ACTIVE: 'Hoạt động',
  LOCKED: 'Bị khóa',
};

const STATUS_VARIANTS: Record<StudentAccountStatus, 'secondary' | 'default' | 'destructive'> = {
  PENDING: 'secondary',
  ACTIVE: 'default',
  LOCKED: 'destructive',
};

/**
 * "Sinh viên" of the center portal (FR-44, US-1.14 AC-5, CONTEXT D74): the roster from the
 * school's records, its accounts, import, add, edit and resend the activation email.
 */
export function StudentsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StudentAccountStatus | typeof ALL>(ALL);
  const [page, setPage] = useState(0);
  const query = useDebounced(search.trim(), SEARCH_DELAY_MS);
  const roster = useRoster({
    query: query || undefined,
    status: status === ALL ? undefined : status,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<RosterStudent | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  function openForm(student: RosterStudent | null) {
    setEditing(student);
    setFormOpen(true);
  }

  let content;
  if (roster.isPending) {
    content = (
      <div className="flex flex-col gap-2" aria-busy="true">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  } else if (roster.isError) {
    content = (
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>Không tải được danh sách sinh viên</AlertTitle>
        <AlertDescription>{apiErrorMessage(roster.error)}</AlertDescription>
        <AlertAction>
          <Button variant="outline" size="sm" onClick={() => void roster.refetch()}>
            Thử lại
          </Button>
        </AlertAction>
      </Alert>
    );
  } else if (roster.data.total === 0) {
    const filtered = query !== '' || status !== ALL;
    content = (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <GraduationCap />
          </EmptyMedia>
          <EmptyTitle>{filtered ? 'Không có sinh viên khớp bộ lọc' : 'Chưa có sinh viên'}</EmptyTitle>
          <EmptyDescription>
            {filtered
              ? 'Đổi từ khóa hoặc trạng thái để xem sinh viên khác.'
              : 'Import danh sách từ phòng đào tạo; mỗi sinh viên nhận email kích hoạt tài khoản.'}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  } else {
    const { items, total } = roster.data;
    const pages = Math.ceil(total / PAGE_SIZE);
    content = (
      <>
        <RosterTable students={items} onEdit={openForm} />
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <span>
            {formatNumber(page * PAGE_SIZE + 1)}–{formatNumber(page * PAGE_SIZE + items.length)} / {formatNumber(total)}{' '}
            sinh viên
          </span>
          {pages > 1 && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
                Trang trước
              </Button>
              <Button variant="outline" size="sm" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>
                Trang sau
              </Button>
            </div>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-xl font-semibold md:text-2xl">Sinh viên</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => openForm(null)}>
            <Plus data-icon="inline-start" />
            Thêm sinh viên
          </Button>
          <Button onClick={() => setImportOpen(true)}>
            <Upload data-icon="inline-start" />
            Import danh sách
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            placeholder="Mã SV, họ tên hoặc email"
            aria-label="Tìm sinh viên"
            className="pl-8"
          />
        </div>
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value as StudentAccountStatus | typeof ALL);
            setPage(0);
          }}
        >
          <SelectTrigger className="w-full sm:w-48" aria-label="Trạng thái tài khoản">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Mọi trạng thái</SelectItem>
            {STUDENT_ACCOUNT_STATUSES.map((value) => (
              <SelectItem key={value} value={value}>
                {STATUS_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {content}
      <ImportRosterSheet open={importOpen} onOpenChange={setImportOpen} />
      <StudentFormSheet student={editing} open={formOpen} onOpenChange={setFormOpen} />
    </>
  );
}

function RosterTable({ students, onEdit }: { students: RosterStudent[]; onEdit: (student: RosterStudent) => void }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Mã SV</TableHead>
          <TableHead>Họ tên</TableHead>
          <TableHead>Ngành · Khóa</TableHead>
          <TableHead className="text-right">GPA</TableHead>
          <TableHead>Tài khoản</TableHead>
          <TableHead>
            <span className="sr-only">Thao tác</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {students.map((student) => (
          <TableRow key={student.studentId}>
            <TableCell className="font-medium tabular-nums">{student.studentCode}</TableCell>
            <TableCell className="max-w-56 truncate" title={student.fullName}>
              {student.fullName}
            </TableCell>
            <TableCell>{[student.major, student.cohort].filter(Boolean).join(' · ') || '—'}</TableCell>
            <TableCell className="text-right tabular-nums">
              {student.gpa === null ? '—' : formatNumber(student.gpa, 2)}
            </TableCell>
            <TableCell>
              {student.account ? (
                <div className="flex flex-col gap-1">
                  <span className="max-w-56 truncate text-sm" title={student.account.email}>
                    {student.account.email}
                  </span>
                  <Badge variant={STATUS_VARIANTS[student.account.status]} className="w-fit">
                    {STATUS_LABELS[student.account.status]}
                  </Badge>
                </div>
              ) : (
                <span className="text-muted-foreground">Chưa có tài khoản</span>
              )}
            </TableCell>
            <TableCell>
              <div className="flex justify-end gap-2">
                {student.account?.status === 'PENDING' && <ResendButton studentId={student.studentId} />}
                <Button variant="outline" size="sm" onClick={() => onEdit(student)}>
                  Sửa
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function ResendButton({ studentId }: { studentId: number }) {
  const resend = useResendActivation();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={resend.isPending}
      onClick={() =>
        resend.mutate(studentId, {
          onSuccess: () => toast.success('Đã gửi lại email kích hoạt'),
          onError: (error) => toast.error(apiErrorMessage(error)),
        })
      }
    >
      {resend.isPending && <Spinner data-icon="inline-start" />}
      Gửi lại link
    </Button>
  );
}
