import { ACCOUNT_STATUSES, type AccountStatus, ROLES, type Role, type UserSummary } from '@srm/shared';
import { CircleAlert, Plus, Search, UserCog } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ROLE_LABELS } from '@/app/roles';
import { useCurrentUser } from '@/app/session';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useDebounced } from '@/hooks/use-debounced';
import { formatNumber } from '@/lib/format';
import { apiErrorMessage } from '@/shared/api/errors';
import { useSetUserStatus, useUsers } from './api';
import { CreateUserSheet } from './create-user-sheet';

const PAGE_SIZE = 50;
const SEARCH_DELAY_MS = 300;
const ALL = 'ALL';

const STATUS_LABELS: Record<AccountStatus, string> = {
  PENDING: 'Chưa kích hoạt',
  ACTIVE: 'Hoạt động',
  LOCKED: 'Bị khóa',
};

const STATUS_VARIANTS: Record<AccountStatus, 'secondary' | 'default' | 'destructive'> = {
  PENDING: 'secondary',
  ACTIVE: 'default',
  LOCKED: 'destructive',
};

/** "Tài khoản" of the ADMIN portal (US-1.15): every account, its state, create staff, lock and unlock. */
export function UsersPage() {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<Role | typeof ALL>(ALL);
  const [status, setStatus] = useState<AccountStatus | typeof ALL>(ALL);
  const [page, setPage] = useState(0);
  const query = useDebounced(search.trim(), SEARCH_DELAY_MS);
  const users = useUsers({
    query: query || undefined,
    role: role === ALL ? undefined : role,
    status: status === ALL ? undefined : status,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });
  const [createOpen, setCreateOpen] = useState(false);
  const [target, setTarget] = useState<UserSummary | null>(null);

  let content;
  if (users.isPending) {
    content = (
      <div className="flex flex-col gap-2" aria-busy="true">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  } else if (users.isError) {
    content = (
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>Không tải được danh sách tài khoản</AlertTitle>
        <AlertDescription>{apiErrorMessage(users.error)}</AlertDescription>
        <AlertAction>
          <Button variant="outline" size="sm" onClick={() => void users.refetch()}>
            Thử lại
          </Button>
        </AlertAction>
      </Alert>
    );
  } else if (users.data.total === 0) {
    content = (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <UserCog />
          </EmptyMedia>
          <EmptyTitle>Không có tài khoản khớp bộ lọc</EmptyTitle>
          <EmptyDescription>Đổi từ khóa, vai trò hoặc trạng thái để xem tài khoản khác.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  } else {
    const { items, total } = users.data;
    const pages = Math.ceil(total / PAGE_SIZE);
    content = (
      <>
        <UsersTable users={items} onToggle={setTarget} />
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <span>
            {formatNumber(page * PAGE_SIZE + 1)}–{formatNumber(page * PAGE_SIZE + items.length)} / {formatNumber(total)}{' '}
            tài khoản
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
        <h1 className="font-heading text-xl font-semibold md:text-2xl">Tài khoản</h1>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus data-icon="inline-start" />
          Tạo tài khoản
        </Button>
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
            placeholder="Email hoặc họ tên"
            aria-label="Tìm tài khoản"
            className="pl-8"
          />
        </div>
        <Select
          value={role}
          onValueChange={(value) => {
            setRole(value as Role | typeof ALL);
            setPage(0);
          }}
        >
          <SelectTrigger className="w-full sm:w-48" aria-label="Vai trò">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Mọi vai trò</SelectItem>
            {ROLES.map((value) => (
              <SelectItem key={value} value={value}>
                {ROLE_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value as AccountStatus | typeof ALL);
            setPage(0);
          }}
        >
          <SelectTrigger className="w-full sm:w-44" aria-label="Trạng thái">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Mọi trạng thái</SelectItem>
            {ACCOUNT_STATUSES.map((value) => (
              <SelectItem key={value} value={value}>
                {STATUS_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {content}
      <CreateUserSheet open={createOpen} onOpenChange={setCreateOpen} />
      <StatusDialog target={target} onClose={() => setTarget(null)} />
    </>
  );
}

function UsersTable({ users, onToggle }: { users: UserSummary[]; onToggle: (user: UserSummary) => void }) {
  const me = useCurrentUser();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Email</TableHead>
          <TableHead>Họ tên</TableHead>
          <TableHead>Vai trò</TableHead>
          <TableHead>Trạng thái</TableHead>
          <TableHead>
            <span className="sr-only">Thao tác</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell className="max-w-64 truncate font-medium" title={user.email}>
              {user.email}
            </TableCell>
            <TableCell className="max-w-56 truncate" title={user.fullName ?? undefined}>
              {user.fullName ?? <span className="text-muted-foreground">—</span>}
            </TableCell>
            <TableCell>{ROLE_LABELS[user.role]}</TableCell>
            <TableCell>
              <Badge variant={STATUS_VARIANTS[user.status]}>{STATUS_LABELS[user.status]}</Badge>
            </TableCell>
            <TableCell>
              <div className="flex justify-end">
                {user.id !== me.id && (
                  <Button variant="outline" size="sm" onClick={() => onToggle(user)}>
                    {user.isActive ? 'Khóa' : 'Mở khóa'}
                  </Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** US-1.15 AC-2: confirm locking (sessions end) or unlocking, with the reason the audit keeps. */
function StatusDialog({ target, onClose }: { target: UserSummary | null; onClose: () => void }) {
  const setStatus = useSetUserStatus();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const locking = target?.isActive ?? false;

  function close() {
    setReason('');
    setError(null);
    onClose();
  }

  function submit() {
    if (!target) return;
    if (reason.trim() === '') {
      setError('Vui lòng nhập lý do');
      return;
    }
    setStatus.mutate(
      { id: target.id, isActive: !target.isActive, reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success(locking ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản');
          close();
        },
        onError: (mutationError) => setError(apiErrorMessage(mutationError)),
      },
    );
  }

  return (
    <AlertDialog open={target !== null} onOpenChange={(open) => !open && close()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{locking ? 'Khóa tài khoản?' : 'Mở khóa tài khoản?'}</AlertDialogTitle>
          <AlertDialogDescription>
            {target?.email}.{' '}
            {locking
              ? 'Người dùng bị đăng xuất khỏi mọi thiết bị trong tối đa 15 phút và không đăng nhập được nữa.'
              : 'Người dùng đăng nhập lại được bằng mật khẩu cũ.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Field data-invalid={error !== null}>
          <FieldLabel htmlFor="status-reason">Lý do</FieldLabel>
          <Textarea
            id="status-reason"
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            disabled={setStatus.isPending}
            aria-invalid={error !== null}
          />
          {error && <FieldError>{error}</FieldError>}
        </Field>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={setStatus.isPending}>Hủy</AlertDialogCancel>
          <Button variant={locking ? 'destructive' : 'default'} onClick={submit} disabled={setStatus.isPending}>
            {setStatus.isPending && <Spinner data-icon="inline-start" />}
            {locking ? 'Khóa' : 'Mở khóa'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
