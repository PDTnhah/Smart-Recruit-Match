import { z } from 'zod';
import { GPA_SCALE_MAX } from '../contracts/jd.js';
import { ROLES } from './roles.js';

// Login, session and account schemas (FR-1, CONTEXT D25). The web form and the API
// validate with the same schema, so messages are user-facing Vietnamese strings.

/** Access token lifetime: 15 minutes (ARCHITECTURE › Security architecture). */
export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

/** Trimmed and lower-cased before the format check; `users.email` has a lowercase CHECK. */
export const EmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, { error: 'Vui lòng nhập email', abort: true })
  .max(254, { error: 'Email quá dài' })
  .email({ error: 'Email không hợp lệ' });

export const LoginRequestSchema = z.object({
  email: EmailSchema,
  password: z
    .string()
    .min(1, { error: 'Vui lòng nhập mật khẩu' })
    .max(128, { error: 'Mật khẩu quá dài' }),
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;

/** The signed-in account, as returned by `GET /api/me` and inside every session response. */
export const MeSchema = z.object({
  id: z.number().int(),
  email: z.string(),
  fullName: z.string().nullable(),
  role: z.enum(ROLES),
  companyId: z.number().int().nullable(),
  studentId: z.number().int().nullable(),
});

export type Me = z.infer<typeof MeSchema>;

/** Body of `POST /api/auth/login` and `POST /api/auth/refresh`; the refresh token travels only in a cookie. */
export const AuthSessionSchema = z.object({
  accessToken: z.string(),
  expiresIn: z.number().int(),
  user: MeSchema,
});

export type AuthSession = z.infer<typeof AuthSessionSchema>;

/** Initial password an ADMIN types when creating an account (CONTEXT D25). */
export const NewPasswordSchema = z
  .string()
  .min(8, { error: 'Mật khẩu cần ít nhất 8 ký tự' })
  .max(128, { error: 'Mật khẩu tối đa 128 ký tự' });

/** Body of `POST /api/auth/accept-invitation`: an invited HR sets a password (US-1.5, CONTEXT D28). */
export const AcceptInvitationRequestSchema = z.object({
  token: z.string().min(1, { error: 'Thiếu mã lời mời' }).max(4096),
  password: NewPasswordSchema,
});

export type AcceptInvitationRequest = z.infer<typeof AcceptInvitationRequestSchema>;

export const StudentProfileInputSchema = z.object({
  studentCode: z.string().trim().min(1, { error: 'Vui lòng nhập mã sinh viên' }).max(32),
  major: z.string().trim().min(1, { error: 'Vui lòng nhập ngành' }).max(200),
  cohort: z.string().trim().min(1, { error: 'Vui lòng nhập khóa' }).max(32),
  // 4-point scale, as the JD's min_gpa (US-3.1, CONTEXT D41).
  gpa: z
    .number()
    .min(0, { error: `GPA phải từ 0 đến ${GPA_SCALE_MAX}` })
    .max(GPA_SCALE_MAX, { error: `GPA phải từ 0 đến ${GPA_SCALE_MAX}` })
    .multipleOf(0.01, { error: 'GPA có tối đa hai chữ số thập phân' }),
});

export type StudentProfileInput = z.infer<typeof StudentProfileInputSchema>;

/**
 * Body of `POST /api/admin/users`. A flat object rather than a union: HR must reach the
 * service and get 422 ROLE_NOT_ALLOWED (HR joins only by invitation, US-1.5), not a 400.
 */
export const CreateUserRequestSchema = z
  .object({
    role: z.enum(ROLES),
    email: EmailSchema,
    password: NewPasswordSchema,
    fullName: z.string().trim().min(1, { error: 'Vui lòng nhập họ tên' }).max(200),
    student: StudentProfileInputSchema.optional(),
  })
  .refine((body) => (body.role === 'STUDENT') === (body.student !== undefined), {
    error: 'Thông tin sinh viên chỉ đi kèm và bắt buộc với vai trò STUDENT',
    path: ['student'],
  });

export type CreateUserRequest = z.infer<typeof CreateUserRequestSchema>;

/**
 * State of an account (US-1.14, US-1.15): PENDING has no password yet (an invitation or activation
 * email is out), ACTIVE can log in, LOCKED was deactivated.
 */
export const ACCOUNT_STATUSES = ['PENDING', 'ACTIVE', 'LOCKED'] as const;

export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const UserSummarySchema = z.object({
  id: z.number().int(),
  email: z.string(),
  fullName: z.string().nullable(),
  role: z.enum(ROLES),
  companyId: z.number().int().nullable(),
  studentId: z.number().int().nullable(),
  isActive: z.boolean(),
  status: z.enum(ACCOUNT_STATUSES),
});

export type UserSummary = z.infer<typeof UserSummarySchema>;

export const ListUsersQuerySchema = z.object({
  role: z.enum(ROLES).optional(),
  /** Part of the email or the name (US-1.15). */
  query: z.string().trim().max(200).optional(),
  status: z.enum(ACCOUNT_STATUSES).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export type ListUsersQuery = z.infer<typeof ListUsersQuerySchema>;

export const UserListSchema = z.object({ items: z.array(UserSummarySchema), total: z.number().int() });

export type UserList = z.infer<typeof UserListSchema>;

/** `PATCH /api/admin/users/{id}/status` (US-1.15): lock or unlock an account, with a reason. */
export const UpdateUserStatusRequestSchema = z.object({
  isActive: z.boolean(),
  reason: z
    .string()
    .trim()
    .min(1, { error: 'Vui lòng nhập lý do' })
    .max(500, { error: 'Lý do tối đa 500 ký tự' }),
});

export type UpdateUserStatusRequest = z.infer<typeof UpdateUserStatusRequestSchema>;
