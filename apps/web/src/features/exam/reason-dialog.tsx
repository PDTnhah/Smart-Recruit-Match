import { APPEAL_REASON_MAX } from '@srm/shared';
import { useState } from 'react';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmActionDialog } from '@/features/student/profile/confirm-action-dialog';
import { ApiRequestError, apiErrorMessage } from '@/shared/api/errors';

interface ReasonDialogProps {
  /** Ids the textarea from, so two dialogs on a page never share one. */
  id: string;
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  actionLabel: string;
  errorTitle: string;
  placeholder: string;
  /** Who reads the reason, under the box. */
  hint: string;
  pending: boolean;
  /** Sends the trimmed reason; resolves once saved. */
  onSubmit: (reason: string) => Promise<unknown>;
  /** After the request: saved, or `conflict` is the 409 that says why it was not. */
  onDone: (conflict?: ApiRequestError) => void;
}

/**
 * A step of the student that needs a reason (US-4.6: an appeal, a report of a wrong question): the
 * reason is required, then the request runs inside the dialog (DESIGN.md §6 `alert-dialog`, a bottom
 * sheet on phones). A 409 means it was already done, or the window closed: the dialog closes and the
 * page reads again (`onDone`), with the API's message as a toast.
 */
export function ReasonDialog({
  id,
  open,
  onClose,
  title,
  description,
  actionLabel,
  errorTitle,
  placeholder,
  hint,
  pending,
  onSubmit,
  onDone,
}: ReasonDialogProps) {
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reasonError = submitted && reason.trim() === '' ? 'Nhập lý do' : undefined;
  const close = () => {
    setReason('');
    setSubmitted(false);
    setError(null);
    onClose();
  };

  return (
    <ConfirmActionDialog
      open={open}
      onClose={close}
      title={title}
      description={description}
      actionLabel={actionLabel}
      pending={pending}
      error={error}
      errorTitle={errorTitle}
      onConfirm={() => {
        setSubmitted(true);
        if (reason.trim() === '') return;
        setError(null);
        onSubmit(reason.trim()).then(
          () => {
            close();
            onDone();
          },
          (caught: unknown) => {
            if (caught instanceof ApiRequestError && caught.status === 409) {
              close();
              onDone(caught);
              return;
            }
            setError(apiErrorMessage(caught));
          },
        );
      }}
    >
      <Field data-invalid={reasonError !== undefined}>
        <FieldLabel htmlFor={id}>Lý do</FieldLabel>
        <Textarea
          id={id}
          value={reason}
          rows={4}
          maxLength={APPEAL_REASON_MAX}
          disabled={pending}
          placeholder={placeholder}
          aria-invalid={reasonError !== undefined}
          onChange={(event) => setReason(event.target.value)}
        />
        {reasonError ? <FieldError>{reasonError}</FieldError> : <FieldDescription>{hint}</FieldDescription>}
      </Field>
    </ConfirmActionDialog>
  );
}
