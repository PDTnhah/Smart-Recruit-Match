import { CircleAlert } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { formatNumber } from '@/lib/format';
import { ApiRequestError, apiErrorMessage } from '@/shared/api/errors';
import { pendingSummary } from './labels';

// Pieces shared by the round panel and the supplementary round cards of "Phân bổ" (US-5.2, US-5.5).

export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}

export function LoadError({ title, error, onRetry }: { title: string; error: unknown; onRetry: () => void }) {
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{apiErrorMessage(error)}</AlertDescription>
      <AlertAction>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Thử lại
        </Button>
      </AlertAction>
    </Alert>
  );
}

export function Count({ label, value, digits = 0 }: { label: string; value: number; digits?: number }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-xl font-semibold tabular-nums">{formatNumber(value, digits)}</span>
    </div>
  );
}

/** 409s whose reasons the dialog shows inside, instead of closing as "the page is out of date". */
const EXPLAINED_CONFLICTS: ReadonlySet<string> = new Set([
  'ALLOCATION_NOT_READY',
  'SUPPLEMENTARY_ROUND_NOT_READY',
  'CAMPAIGN_CLOSE_BLOCKED',
  'R_MAX_REACHED',
]);

/**
 * A confirmation that stays open until the request is done (DESIGN.md §6 `alert-dialog`). A 409
 * (another staff member moved the draft or the campaign on) closes it with a toast; one that says
 * what is missing, and other errors, stay inside.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirm,
  pendingLabel,
  destructive = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  /** Shown under the description, e.g. the students a close leaves without a place. */
  children?: ReactNode;
  confirm: string;
  pendingLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<unknown>;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function change(next: boolean) {
    if (pending) return;
    if (!next) setError(null);
    onOpenChange(next);
  }

  async function run() {
    setPending(true);
    setError(null);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (caught) {
      if (caught instanceof ApiRequestError && caught.status === 409 && !EXPLAINED_CONFLICTS.has(caught.body?.code ?? '')) {
        onOpenChange(false);
        toast.error(apiErrorMessage(caught));
      } else {
        setError(pendingSummary(caught) ?? apiErrorMessage(caught));
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={change}>
      <AlertDialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        {error && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Chưa thực hiện được</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <AlertDialogFooter>
          <Button type="button" variant="outline" disabled={pending} onClick={() => change(false)}>
            Quay lại
          </Button>
          <Button type="button" variant={destructive ? 'destructive' : 'default'} disabled={pending} onClick={() => void run()}>
            {pending && <Spinner data-icon="inline-start" />}
            {pending ? pendingLabel : confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
