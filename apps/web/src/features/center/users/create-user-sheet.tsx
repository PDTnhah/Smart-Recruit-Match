import { zodResolver } from '@hookform/resolvers/zod';
import { EmailSchema, NewPasswordSchema } from '@srm/shared';
import { CircleAlert } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { ROLE_LABELS } from '@/app/roles';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import { apiErrorMessage } from '@/shared/api/errors';
import { applyServerFieldErrors } from '@/shared/forms/server-errors';
import { useCreateUser } from './api';

/** Students come from the roster (US-1.14) and HR from invitations (US-1.5): ADMIN creates staff only. */
const STAFF_ROLES = ['CENTER', 'ADMIN'] as const;

const CreateStaffSchema = z.object({
  role: z.enum(STAFF_ROLES),
  email: EmailSchema,
  fullName: z.string().trim().min(1, { error: 'Vui lòng nhập họ tên' }).max(200),
  password: NewPasswordSchema,
});

type CreateStaffInput = z.input<typeof CreateStaffSchema>;
type CreateStaff = z.output<typeof CreateStaffSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** US-1.15 AC-4: a CENTER or ADMIN account with an initial password the ADMIN hands over. */
export function CreateUserSheet({ open, onOpenChange }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        {open && <CreateUserForm onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  );
}

function CreateUserForm({ onDone }: { onDone: () => void }) {
  const create = useCreateUser();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<CreateStaffInput, unknown, CreateStaff>({
    resolver: zodResolver(CreateStaffSchema),
    defaultValues: { role: 'CENTER', email: '', fullName: '', password: '' },
    mode: 'onTouched',
  });

  async function onSubmit(values: CreateStaff) {
    setFormError(null);
    try {
      await create.mutateAsync(values);
      toast.success('Đã tạo tài khoản');
      onDone();
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ['role', 'email', 'fullName', 'password']);
      setFormError(apiErrorMessage(error));
    }
  }

  const submitting = form.formState.isSubmitting;

  return (
    <form noValidate onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} className="flex min-h-full flex-col gap-6">
      <SheetHeader>
        <SheetTitle>Tạo tài khoản</SheetTitle>
        <SheetDescription>
          Sinh viên được thêm ở màn Sinh viên của Trung tâm; HR được Trung tâm mời từ màn Doanh nghiệp.
        </SheetDescription>
      </SheetHeader>
      <FieldGroup className="px-4">
        {formError && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Chưa tạo được tài khoản</AlertTitle>
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}
        <Controller
          name="role"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="user-role">Vai trò</FieldLabel>
              <Select value={field.value} onValueChange={field.onChange} disabled={submitting}>
                <SelectTrigger id="user-role" ref={field.ref} className="w-full" onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STAFF_ROLES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="fullName"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="user-full-name">Họ tên</FieldLabel>
              <Input {...field} id="user-full-name" disabled={submitting} aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="user-email">Email</FieldLabel>
              <Input {...field} id="user-email" type="email" disabled={submitting} aria-invalid={fieldState.invalid} />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="user-password">Mật khẩu ban đầu</FieldLabel>
              <Input
                {...field}
                id="user-password"
                type="password"
                autoComplete="new-password"
                disabled={submitting}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid ? (
                <FieldError errors={[fieldState.error]} />
              ) : (
                <FieldDescription>Gửi riêng cho người dùng; họ nên đổi ở trang Tài khoản sau lần đăng nhập đầu.</FieldDescription>
              )}
            </Field>
          )}
        />
      </FieldGroup>
      <SheetFooter className="mt-auto flex-row justify-end">
        <Button type="button" variant="outline" onClick={onDone} disabled={submitting}>
          Hủy
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting && <Spinner data-icon="inline-start" />}
          Tạo tài khoản
        </Button>
      </SheetFooter>
    </form>
  );
}
