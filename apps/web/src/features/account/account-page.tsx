import { zodResolver } from '@hookform/resolvers/zod';
import {
  type ChangePasswordRequest,
  ChangePasswordRequestSchema,
  type MyProfile,
  type SchoolRecord,
  type UpdateMyProfileRequest,
  UpdateMyProfileRequestSchema,
} from '@srm/shared';
import { CircleAlert } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { ROLE_LABELS } from '@/app/roles';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { formatNumber } from '@/lib/format';
import { ApiRequestError, apiErrorMessage } from '@/shared/api/errors';
import { applyServerFieldErrors } from '@/shared/forms/server-errors';
import { useChangePassword, useMyProfile, useUpdateMyProfile } from './api';

/**
 * `/sv/account`, `/hr/account`, `/admin/account` (US-1.12 AC-5, CONTEXT D74): the signed-in user's
 * display name, phone and password. A student also sees the school record, which only the center
 * edits.
 */
export function AccountPage() {
  const profile = useMyProfile();

  if (profile.isPending) {
    return (
      <Page>
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-48 w-full" />
      </Page>
    );
  }

  if (profile.isError) {
    return (
      <Page>
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Không tải được thông tin tài khoản</AlertTitle>
          <AlertDescription>{apiErrorMessage(profile.error)}</AlertDescription>
          <AlertAction>
            <Button variant="outline" size="sm" onClick={() => void profile.refetch()}>
              Thử lại
            </Button>
          </AlertAction>
        </Alert>
      </Page>
    );
  }

  return (
    <Page>
      <div className="grid gap-6 @4xl:grid-cols-2 @4xl:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Remount when the saved values change, so the form starts from what the API returned. */}
          <ProfileForm key={`${profile.data.fullName}|${profile.data.phone}`} profile={profile.data} />
          {profile.data.schoolRecord && <SchoolRecordCard record={profile.data.schoolRecord} />}
        </div>
        <PasswordForm />
      </div>
    </Page>
  );
}

function Page({ children }: { children: ReactNode }) {
  return (
    // Two columns once the page is wide enough (56rem: the student portal from `lg`, beside the
    // sidebar of the other portals from `xl`); until then one readable column.
    <div className="@container w-full">
      <div className="flex w-full max-w-3xl flex-col gap-6 @4xl:max-w-none">
        <h1 className="font-heading text-xl font-semibold md:text-2xl">Tài khoản</h1>
        {children}
      </div>
    </div>
  );
}

type ProfileInput = z.input<typeof UpdateMyProfileRequestSchema>;

function ProfileForm({ profile }: { profile: MyProfile }) {
  const update = useUpdateMyProfile();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ProfileInput, unknown, UpdateMyProfileRequest>({
    resolver: zodResolver(UpdateMyProfileRequestSchema),
    defaultValues: { fullName: profile.fullName ?? '', phone: profile.phone ?? '' },
    mode: 'onTouched',
  });

  async function onSubmit(values: UpdateMyProfileRequest) {
    setFormError(null);
    try {
      await update.mutateAsync(values);
      toast.success('Đã lưu thông tin tài khoản');
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ['fullName', 'phone']);
      setFormError(apiErrorMessage(error));
    }
  }

  const submitting = form.formState.isSubmitting;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Thông tin cá nhân</CardTitle>
        <CardDescription>
          {ROLE_LABELS[profile.role]} · {profile.email}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}>
          <FieldGroup>
            {formError && (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>Chưa lưu được thay đổi</AlertTitle>
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}
            <Controller
              name="fullName"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="account-full-name">Họ tên hiển thị</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ''}
                    id="account-full-name"
                    autoComplete="name"
                    aria-invalid={fieldState.invalid}
                  />
                  {profile.schoolRecord && (
                    <FieldDescription>Họ tên trong hồ sơ học vụ không đổi theo tên này.</FieldDescription>
                  )}
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="phone"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="account-phone">Số điện thoại</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ''}
                    id="account-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldDescription>Không bắt buộc. Trung tâm dùng khi cần liên hệ.</FieldDescription>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <div className="flex justify-end">
              <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
                {submitting && <Spinner data-icon="inline-start" />}
                {submitting ? 'Đang lưu' : 'Lưu thông tin'}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

function SchoolRecordCard({ record }: { record: SchoolRecord }) {
  const missing = <span className="text-muted-foreground">Chưa có</span>;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Hồ sơ học vụ</CardTitle>
        <CardDescription>Do Trung tâm quản lý. Thông tin sai thì liên hệ Trung tâm để sửa.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Item label="Mã sinh viên">{record.studentCode}</Item>
          <Item label="Họ tên">{record.fullName}</Item>
          <Item label="Ngành">{record.major ?? missing}</Item>
          <Item label="Khóa">{record.cohort ?? missing}</Item>
          <Item label="GPA (thang 4)">
            {record.gpa === null ? missing : <span className="tabular-nums">{formatNumber(record.gpa, 2)}</span>}
          </Item>
        </dl>
      </CardContent>
    </Card>
  );
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}

const PasswordFormSchema = ChangePasswordRequestSchema.and(
  z.object({ confirm: z.string().min(1, { error: 'Nhập lại mật khẩu mới' }) }),
).refine((values) => values.newPassword === values.confirm, {
  error: 'Mật khẩu nhập lại không khớp',
  path: ['confirm'],
});

type PasswordValues = ChangePasswordRequest & { confirm: string };

function PasswordForm() {
  const change = useChangePassword();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<PasswordValues>({
    resolver: zodResolver(PasswordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirm: '' },
    mode: 'onTouched',
  });

  async function onSubmit({ currentPassword, newPassword }: PasswordValues) {
    setFormError(null);
    try {
      await change.mutateAsync({ currentPassword, newPassword });
      form.reset();
      toast.success('Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất.');
    } catch (error) {
      if (error instanceof ApiRequestError && error.body?.code === 'CURRENT_PASSWORD_WRONG') {
        form.setError('currentPassword', { type: 'server', message: apiErrorMessage(error) }, { shouldFocus: true });
      } else if (!applyServerFieldErrors(error, form.setError, ['currentPassword', 'newPassword'])) {
        setFormError(apiErrorMessage(error));
      }
    }
  }

  const submitting = form.formState.isSubmitting;
  const fields = [
    { name: 'currentPassword', label: 'Mật khẩu hiện tại', autoComplete: 'current-password' },
    { name: 'newPassword', label: 'Mật khẩu mới', autoComplete: 'new-password', hint: 'Ít nhất 8 ký tự.' },
    { name: 'confirm', label: 'Nhập lại mật khẩu mới', autoComplete: 'new-password' },
  ] as const;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Đổi mật khẩu</CardTitle>
        <CardDescription>Sau khi đổi, mọi thiết bị khác đang đăng nhập tài khoản này sẽ bị đăng xuất.</CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}>
          <FieldGroup>
            {formError && (
              <Alert variant="destructive">
                <CircleAlert />
                <AlertTitle>Chưa đổi được mật khẩu</AlertTitle>
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}
            {fields.map((item) => (
              <Controller
                key={item.name}
                name={item.name}
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={`password-${item.name}`}>{item.label}</FieldLabel>
                    <Input
                      {...field}
                      id={`password-${item.name}`}
                      type="password"
                      autoComplete={item.autoComplete}
                      aria-invalid={fieldState.invalid}
                    />
                    {'hint' in item && <FieldDescription>{item.hint}</FieldDescription>}
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            ))}
            <div className="flex justify-end">
              <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
                {submitting && <Spinner data-icon="inline-start" />}
                {submitting ? 'Đang đổi' : 'Đổi mật khẩu'}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
