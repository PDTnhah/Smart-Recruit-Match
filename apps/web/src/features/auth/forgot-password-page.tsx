import { zodResolver } from '@hookform/resolvers/zod';
import { type ForgotPasswordRequest, ForgotPasswordRequestSchema } from '@srm/shared';
import { CircleAlert, MailCheck } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router';
import type { z } from 'zod';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { api, unwrap } from '@/shared/api/client';
import { apiErrorMessage } from '@/shared/api/errors';
import { AuthCard } from './auth-card';

type FormInput = z.input<typeof ForgotPasswordRequestSchema>;

/**
 * `/forgot-password` (US-1.13 AC-3): asks for a reset link. The API answers the same whatever the
 * email, so the page says the same too: it never tells which emails have an account.
 */
export function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<FormInput, unknown, ForgotPasswordRequest>({
    resolver: zodResolver(ForgotPasswordRequestSchema),
    defaultValues: { email: '' },
    mode: 'onTouched',
  });

  async function onSubmit(values: ForgotPasswordRequest) {
    setFormError(null);
    try {
      unwrap(await api.POST('/api/auth/forgot-password', { body: values }));
      setSentTo(values.email);
    } catch (error) {
      setFormError(apiErrorMessage(error));
    }
  }

  const submitting = form.formState.isSubmitting;
  const backToLogin = (
    <p className="text-center text-sm text-muted-foreground">
      <Link to="/login" className="text-primary hover:underline">
        Quay lại đăng nhập
      </Link>
    </p>
  );

  if (sentTo) {
    return (
      <AuthCard title="Kiểm tra email" description="Yêu cầu đặt lại mật khẩu đã được ghi nhận.">
        <div className="flex flex-col gap-4">
          <Alert>
            <MailCheck />
            <AlertTitle>Đã gửi yêu cầu</AlertTitle>
            <AlertDescription>
              Nếu {sentTo} có tài khoản trên hệ thống, email chứa đường dẫn đặt lại mật khẩu sẽ đến trong vài phút. Đường
              dẫn hết hạn sau 60 phút. Tài khoản chưa kích hoạt sẽ nhận lại email kích hoạt.
            </AlertDescription>
          </Alert>
          {backToLogin}
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Quên mật khẩu" description="Nhập email của tài khoản để nhận đường dẫn đặt lại mật khẩu.">
      <form noValidate onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}>
        <FieldGroup>
          {formError && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Chưa gửi được yêu cầu</AlertTitle>
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <Controller
            name="email"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="forgot-email">Email</FieldLabel>
                <Input
                  {...field}
                  id="forgot-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoFocus
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting && <Spinner data-icon="inline-start" />}
            {submitting ? 'Đang gửi' : 'Gửi đường dẫn'}
          </Button>
          {backToLogin}
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
