import { zodResolver } from '@hookform/resolvers/zod';
import { type Company, type UpdateMyCompanyRequest, UpdateMyCompanyRequestSchema } from '@srm/shared';
import { CircleAlert } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Controller, type FieldPath, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { useMyCompany, useUpdateMyCompany } from '@/features/account/api';
import { apiErrorMessage } from '@/shared/api/errors';
import { applyServerFieldErrors } from '@/shared/forms/server-errors';

type FormInput = z.input<typeof UpdateMyCompanyRequestSchema>;

interface TextField {
  name: FieldPath<FormInput>;
  label: string;
  autoComplete?: string;
  type?: 'email' | 'tel' | 'url';
  hint?: string;
  multiline?: boolean;
}

const PROFILE_FIELDS: readonly TextField[] = [
  { name: 'field', label: 'Lĩnh vực' },
  { name: 'address', label: 'Địa chỉ', autoComplete: 'street-address' },
  { name: 'website', label: 'Website', type: 'url', autoComplete: 'url', hint: 'Bắt đầu bằng https://' },
  {
    name: 'description',
    label: 'Giới thiệu',
    multiline: true,
    hint: 'Sinh viên đọc phần này ở trang chi tiết JD của doanh nghiệp.',
  },
];

const CONTACT_FIELDS: readonly TextField[] = [
  { name: 'contact.name', label: 'Họ tên người liên hệ', autoComplete: 'name' },
  { name: 'contact.email', label: 'Email người liên hệ', autoComplete: 'email', type: 'email' },
  { name: 'contact.phone', label: 'Số điện thoại', autoComplete: 'tel', type: 'tel' },
];

const FIELDS = [...PROFILE_FIELDS, ...CONTACT_FIELDS].map((field) => field.name);

function defaultsOf(company: Company): FormInput {
  return {
    field: company.field ?? '',
    address: company.address ?? '',
    website: company.website ?? '',
    description: company.description ?? '',
    contact: {
      name: company.contact.name ?? '',
      email: company.contact.email ?? '',
      phone: company.contact.phone ?? '',
    },
  };
}

/** `/hr/company` (US-1.12 AC-3, AC-5): HR edits its company's profile; the name is the center's. */
export function CompanyProfilePage() {
  const company = useMyCompany();

  if (company.isPending) {
    return (
      <Page>
        <Skeleton className="h-8 w-2/3 max-w-sm" />
        <Skeleton className="h-80 w-full" />
      </Page>
    );
  }

  if (company.isError) {
    return (
      <Page>
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Không tải được hồ sơ doanh nghiệp</AlertTitle>
          <AlertDescription>{apiErrorMessage(company.error)}</AlertDescription>
          <AlertAction>
            <Button variant="outline" size="sm" onClick={() => void company.refetch()}>
              Thử lại
            </Button>
          </AlertAction>
        </Alert>
      </Page>
    );
  }

  return (
    <Page name={company.data.name}>
      <ProfileForm key={company.data.updatedAt} company={company.data} />
    </Page>
  );
}

function Page({ name, children }: { name?: string; children: ReactNode }) {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-xl font-semibold md:text-2xl">Hồ sơ doanh nghiệp</h1>
        {name && <p className="break-words text-muted-foreground">{name}</p>}
      </div>
      {children}
    </div>
  );
}

function ProfileForm({ company }: { company: Company }) {
  const update = useUpdateMyCompany();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<FormInput, unknown, UpdateMyCompanyRequest>({
    resolver: zodResolver(UpdateMyCompanyRequestSchema),
    defaultValues: defaultsOf(company),
    mode: 'onTouched',
  });

  async function onSubmit(values: UpdateMyCompanyRequest) {
    setFormError(null);
    try {
      await update.mutateAsync(values);
      toast.success('Đã lưu hồ sơ doanh nghiệp');
    } catch (error) {
      applyServerFieldErrors(error, form.setError, FIELDS);
      setFormError(apiErrorMessage(error));
    }
  }

  const submitting = form.formState.isSubmitting;

  const renderField = ({ name, label, autoComplete, type, hint, multiline }: TextField) => (
    <Controller
      key={name}
      name={name}
      control={form.control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={`my-company-${name}`}>{label}</FieldLabel>
          {multiline ? (
            <Textarea
              {...field}
              value={typeof field.value === 'string' ? field.value : ''}
              id={`my-company-${name}`}
              rows={6}
              aria-invalid={fieldState.invalid}
            />
          ) : (
            <Input
              {...field}
              value={typeof field.value === 'string' ? field.value : ''}
              id={`my-company-${name}`}
              type={type ?? 'text'}
              autoComplete={autoComplete ?? 'off'}
              aria-invalid={fieldState.invalid}
            />
          )}
          {hint && <FieldDescription>{hint}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );

  return (
    <form noValidate onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} className="flex flex-col gap-6">
      {formError && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Chưa lưu được thay đổi</AlertTitle>
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Thông tin doanh nghiệp</CardTitle>
          <CardDescription>Muốn đổi tên doanh nghiệp, liên hệ Trung tâm.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>{PROFILE_FIELDS.map(renderField)}</FieldGroup>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Người liên hệ</CardTitle>
          <CardDescription>Không bắt buộc. Trung tâm dùng khi cần liên hệ doanh nghiệp.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>{CONTACT_FIELDS.map(renderField)}</FieldGroup>
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
          {submitting && <Spinner data-icon="inline-start" />}
          {submitting ? 'Đang lưu' : 'Lưu hồ sơ'}
        </Button>
      </div>
    </form>
  );
}
