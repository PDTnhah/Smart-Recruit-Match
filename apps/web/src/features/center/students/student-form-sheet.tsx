import { zodResolver } from '@hookform/resolvers/zod';
import {
  EmailSchema,
  parseGpaText,
  RosterStudentInputSchema,
  type RosterStudent,
} from '@srm/shared';
import { CircleAlert, TriangleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Controller, type FieldPath, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { formatNumber } from '@/lib/format';
import { apiErrorMessage } from '@/shared/api/errors';
import { applyServerFieldErrors } from '@/shared/forms/server-errors';
import { useCreateRosterStudent, useUpdateRosterStudent } from './api';

/** GPA typed as text: `3.25` or `3,25`, on the 4-point scale. */
const GpaTextSchema = z
  .string()
  .trim()
  .min(1, { error: 'Vui lòng nhập GPA' })
  .transform((text, ctx) => {
    const value = parseGpaText(text);
    if (value === undefined || value > 4) {
      ctx.addIssue({ code: 'custom', message: 'GPA là số từ 0 đến 4, ví dụ 3.25' });
      return z.NEVER;
    }
    return value;
  });

const FIELDS = RosterStudentInputSchema.shape;

const StudentFormBase = z.object({
  studentCode: FIELDS.studentCode,
  fullName: FIELDS.fullName,
  email: z.union([EmailSchema, z.literal('')]),
  major: FIELDS.major,
  cohort: FIELDS.cohort,
  gpa: GpaTextSchema,
  reason: z.string().trim().max(500, { error: 'Lý do tối đa 500 ký tự' }),
});

/** Adding needs an email (the account's); editing needs a reason (AC-4, CONTEXT D74). */
function studentFormSchema(editing: boolean) {
  return StudentFormBase.superRefine((values, ctx) => {
    if (!editing && values.email === '') {
      ctx.addIssue({ code: 'custom', path: ['email'], message: 'Vui lòng nhập email' });
    }
    if (editing && values.reason === '') {
      ctx.addIssue({ code: 'custom', path: ['reason'], message: 'Vui lòng nhập lý do sửa' });
    }
  });
}

type FormValues = z.input<typeof StudentFormBase>;
type FormOutput = z.output<typeof StudentFormBase>;
type FieldName = FieldPath<FormValues>;

interface Props {
  /** The student to edit; null to add one. */
  student: RosterStudent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** AC-4: adds a student (account and activation email) or edits a school record with a reason. */
export function StudentFormSheet({ student, open, onOpenChange }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {open && <StudentForm key={student?.studentId ?? 'new'} student={student} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  );
}

function StudentForm({ student, onDone }: { student: RosterStudent | null; onDone: () => void }) {
  const editing = student !== null;
  // The email changes only while the account is not activated (AC-4).
  const emailEditable = !editing || student.account === null || student.account.status === 'PENDING';
  const create = useCreateRosterStudent();
  const update = useUpdateRosterStudent(student?.studentId ?? 0);
  const [formError, setFormError] = useState<string | null>(null);

  const schema = useMemo(() => studentFormSchema(editing), [editing]);
  const form = useForm<FormValues, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: {
      studentCode: student?.studentCode ?? '',
      fullName: student?.fullName ?? '',
      email: student?.account?.email ?? '',
      major: student?.major ?? '',
      cohort: student?.cohort ?? '',
      gpa: student?.gpa === null || student?.gpa === undefined ? '' : String(student.gpa),
      reason: '',
    },
    mode: 'onTouched',
  });

  async function onSubmit({ studentCode, fullName, email, major, cohort, gpa, reason }: FormOutput) {
    setFormError(null);
    try {
      if (editing) {
        const newEmail = emailEditable && email !== '' ? { email } : {};
        await update.mutateAsync({ fullName, major, cohort, gpa, reason, ...newEmail });
        toast.success('Đã lưu hồ sơ học vụ');
      } else {
        await create.mutateAsync({ studentCode, fullName, email, major, cohort, gpa });
        toast.success('Đã thêm sinh viên và gửi email kích hoạt');
      }
      onDone();
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ['studentCode', 'fullName', 'email', 'major', 'cohort', 'gpa', 'reason']);
      setFormError(apiErrorMessage(error));
    }
  }

  const submitting = form.formState.isSubmitting;

  function textField(name: FieldName, label: string, extra: { description?: string; disabled?: boolean; type?: string } = {}) {
    return (
      <Controller
        name={name}
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={`student-${name}`}>{label}</FieldLabel>
            <Input
              {...field}
              id={`student-${name}`}
              type={extra.type ?? 'text'}
              disabled={extra.disabled || submitting}
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid ? (
              <FieldError errors={[fieldState.error]} />
            ) : (
              extra.description && <FieldDescription>{extra.description}</FieldDescription>
            )}
          </Field>
        )}
      />
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
      className="flex min-h-full flex-col gap-6"
    >
      <SheetHeader>
        <SheetTitle>{editing ? `Sửa ${student.studentCode}` : 'Thêm sinh viên'}</SheetTitle>
        <SheetDescription>
          {editing
            ? 'Thông tin học vụ do Trung tâm quản lý; sinh viên không tự sửa được.'
            : 'Hệ thống tạo tài khoản và gửi email kích hoạt tới địa chỉ bên dưới.'}
        </SheetDescription>
      </SheetHeader>
      <FieldGroup className="px-4">
        {formError && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Chưa lưu được</AlertTitle>
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}
        {editing && (
          <Alert>
            <TriangleAlert />
            <AlertTitle>Điểm đã chấm không tính lại</AlertTitle>
            <AlertDescription>
              S_cv đã chấm giữ nguyên; các bước sau (phân bổ vòng sau, báo cáo) dùng giá trị mới. Thay đổi được ghi vào
              nhật ký kèm lý do.
            </AlertDescription>
          </Alert>
        )}
        {textField('studentCode', 'Mã sinh viên', { disabled: editing })}
        {textField('fullName', 'Họ tên')}
        {textField('email', 'Email', {
          type: 'email',
          disabled: !emailEditable,
          description: emailEditable
            ? editing
              ? 'Đổi email sẽ gửi lại email kích hoạt tới địa chỉ mới; link cũ hết hiệu lực.'
              : undefined
            : 'Tài khoản đã kích hoạt: sinh viên tự đổi email không được, Trung tâm cũng không.',
        })}
        <div className="grid gap-4 sm:grid-cols-2">
          {textField('major', 'Ngành')}
          {textField('cohort', 'Khóa')}
        </div>
        {textField('gpa', 'GPA (thang 4)', {
          description: `Ví dụ ${formatNumber(3.25)}.`,
        })}
        {editing && (
          <Controller
            name="reason"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="student-reason">Lý do sửa</FieldLabel>
                <Textarea {...field} id="student-reason" rows={3} disabled={submitting} aria-invalid={fieldState.invalid} />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        )}
      </FieldGroup>
      <SheetFooter className="mt-auto flex-row justify-end">
        <Button type="button" variant="outline" onClick={onDone} disabled={submitting}>
          Hủy
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting && <Spinner data-icon="inline-start" />}
          {editing ? 'Lưu thay đổi' : 'Thêm sinh viên'}
        </Button>
      </SheetFooter>
    </form>
  );
}
