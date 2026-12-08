import { z } from 'zod';
import { EmailSchema, NewPasswordSchema } from './auth.js';
import { ROLES } from './roles.js';

// The signed-in user's own account page (US-1.12, CONTEXT D74): every role edits its display name
// and phone and changes its password. A student's school record is read-only here: only the
// center edits it, because it feeds the hard filters, S_cv and allocation tie-breaks.

const FullNameSchema = z
  .string()
  .trim()
  .min(1, { error: 'Vui lòng nhập họ tên' })
  .max(200, { error: 'Họ tên tối đa 200 ký tự' });

/** Digits with an optional leading `+` and the separators people type; empty clears it. */
export const PhoneSchema = z
  .string()
  .trim()
  .max(20, { error: 'Số điện thoại tối đa 20 ký tự' })
  .refine((value) => value === '' || /^\+?[0-9 .-]{8,20}$/.test(value), { error: 'Số điện thoại không hợp lệ' });

/** What a student sees of their school record; the center keeps it (US-1.14). */
export const SchoolRecordSchema = z.object({
  studentCode: z.string(),
  fullName: z.string(),
  major: z.string().nullable(),
  cohort: z.string().nullable(),
  gpa: z.number().nullable(),
});

export type SchoolRecord = z.output<typeof SchoolRecordSchema>;

/** Body of `GET /api/me/profile`. */
export const MyProfileSchema = z.object({
  id: z.number().int(),
  email: z.string(),
  fullName: z.string().nullable(),
  phone: z.string().nullable(),
  role: z.enum(ROLES),
  companyId: z.number().int().nullable(),
  /** STUDENT only. */
  schoolRecord: SchoolRecordSchema.nullable(),
});

export type MyProfile = z.output<typeof MyProfileSchema>;

/** Body of `PATCH /api/me/profile`. Strict: school-record fields are refused, not ignored. */
export const UpdateMyProfileRequestSchema = z
  .object({
    fullName: FullNameSchema.optional(),
    phone: PhoneSchema.nullable().optional(),
  })
  .strict();

export type UpdateMyProfileRequest = z.output<typeof UpdateMyProfileRequestSchema>;

/** Body of `POST /api/me/password`. */
export const ChangePasswordRequestSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, { error: 'Vui lòng nhập mật khẩu hiện tại' })
      .max(128, { error: 'Mật khẩu quá dài' }),
    newPassword: NewPasswordSchema,
  })
  .refine((body) => body.currentPassword !== body.newPassword, {
    error: 'Mật khẩu mới phải khác mật khẩu hiện tại',
    path: ['newPassword'],
  });

export type ChangePasswordRequest = z.output<typeof ChangePasswordRequestSchema>;

// --- Password reset (US-1.13, CONTEXT D74) ----------------------------------------------------

/** A reset link stays valid for 60 minutes. */
export const PASSWORD_RESET_TTL_MINUTES = 60;

/** Web routes of the two pages; the token goes after `#`, out of server logs (as invitations). */
export const FORGOT_PASSWORD_PATH = '/forgot-password';
export const RESET_PASSWORD_PATH = '/reset-password';

export function resetPasswordPath(token: string): string {
  return `${RESET_PASSWORD_PATH}#${token}`;
}

/** Body of `POST /api/auth/forgot-password`: answered 204 whatever the email (no account probing). */
export const ForgotPasswordRequestSchema = z.object({ email: EmailSchema });

export type ForgotPasswordRequest = z.output<typeof ForgotPasswordRequestSchema>;

/** Body of `POST /api/auth/reset-password`. */
export const ResetPasswordRequestSchema = z.object({
  token: z.string().min(1, { error: 'Thiếu mã đặt lại mật khẩu' }).max(4096),
  password: NewPasswordSchema,
});

export type ResetPasswordRequest = z.output<typeof ResetPasswordRequestSchema>;
