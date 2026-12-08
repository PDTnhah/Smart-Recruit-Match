import { zodResolver } from '@hookform/resolvers/zod';
import { FORGOT_PASSWORD_PATH, NewPasswordSchema } from '@srm/shared';
import { CircleAlert } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { z } from 'zod';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { api, unwrap } from '@/shared/api/client';
import { apiErrorMessage } from '@/shared/api/errors';
import { AuthCard } from './auth-card';

const FormSchema = z
  .object({
    password: NewPasswordSchema,
    confirm: z.string().min(1, { error: 'Nhập lại mật khẩu' }),
  })
  .refine((values) => values.password === values.confirm, {
    error: 'Mật khẩu nhập lại không khớp',
    path: ['confirm'],
  });

type FormValues = z.infer<typeof FormSchema>;

/**
 * `/reset-password#<token>` (US-1.13 AC-3): sets a new password from the emailed link. The token
 * sits in the URL fragment, which browsers never send to a server. Every session of the account
 * ends, so the user logs in again with the new password.
 */
export function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const token = location.hash.replace(/^#/, '');
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { password: '', confirm: '' },
    mode: 'onTouched',
  });

  const askAgain = (
    <p className="text-center text-sm text-muted-foreground">
      <Link to={FORGOT_PASSWORD_PATH} className="text-primary hover:underline">
        Yêu cầu đường dẫn mới
      </Link>
    </p>
  );

  if (!token) {
    return (
      <AuthCard title="Đặt lại mật khẩu" description="Đặt mật khẩu mới cho tài khoản Smart Recruit Match.">
        <div className="flex flex-col gap-4">
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Thiếu mã đặt lại mật khẩu</AlertTitle>
            <AlertDescription>Mở đúng đường dẫn trong email, hoặc yêu cầu một đường dẫn mới.</AlertDescription>
          </Alert>
          {askAgain}
        </div>
      </AuthCard>
    );
  }

  async function onSubmit(values: FormValues) {
    setFormError(null);
    try {
      unwrap(await api.POST('/api/auth/reset-password', { body: { token, password: values.password } }));
      toast.success('Đã đặt mật khẩu mới. Đăng nhập bằng mật khẩu mới.');
      // Replace the entry, so the used link does not stay in the history.
      void navigate('/login', { replace: true });
    } catch (error) {
      setFormError(apiErrorMessage(error));
    }
  }

  const submitting = form.formState.isSubmitting;

  return (
    <AuthCard title="Đặt lại mật khẩu" description="Đặt mật khẩu mới cho tài khoản Smart Recruit Match.">
      <form noValidate onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}>
        <FieldGroup>
          {formError && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Chưa đặt được mật khẩu</AlertTitle>
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <Controller
            name="password"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="reset-password">Mật khẩu mới</FieldLabel>
                <Input
                  {...field}
                  id="reset-password"
                  type="password"
                  autoComplete="new-password"
                  autoFocus
                  aria-invalid={fieldState.invalid}
                />
                <FieldDescription>Ít nhất 8 ký tự.</FieldDescription>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="confirm"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="reset-confirm">Nhập lại mật khẩu</FieldLabel>
                <Input
                  {...field}
                  id="reset-confirm"
                  type="password"
                  autoComplete="new-password"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting && <Spinner data-icon="inline-start" />}
            {submitting ? 'Đang lưu' : 'Đặt mật khẩu mới'}
          </Button>
          {askAgain}
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
