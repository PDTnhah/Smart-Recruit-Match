import { z } from 'zod';
import { ACCOUNT_STATUSES, type AccountStatus, EmailSchema, StudentProfileInputSchema } from './auth.js';

// The student roster the center keeps (US-1.14, CONTEXT D74): students are imported from the
// school's records (`.xlsx`/`.csv`) or added one by one, and get an email to activate their
// account. The school record feeds the hard filters, S_cv and allocation, so only the center
// edits it; a student only reads it (US-1.12).

/** Sheet the rows are read from; the first sheet when a file has none of this name. */
export const STUDENT_ROSTER_SHEET = 'Sinh viên';

/** Columns of the import file, in the template's order; a file may order them as it likes. */
export const STUDENT_ROSTER_COLUMNS = {
  studentCode: 'Mã SV',
  fullName: 'Họ tên',
  email: 'Email',
  major: 'Ngành',
  cohort: 'Khóa',
  gpa: 'GPA',
} as const;

export type StudentRosterField = keyof typeof STUDENT_ROSTER_COLUMNS;

export const STUDENT_ROSTER_HEADERS: readonly string[] = Object.values(STUDENT_ROSTER_COLUMNS);

/** Rows of one import file at most. */
export const STUDENT_ROSTER_MAX_ROWS = 2000;

export const STUDENT_ROSTER_FORMATS = ['xlsx', 'csv'] as const;

export type StudentRosterFormat = (typeof STUDENT_ROSTER_FORMATS)[number];

const FullNameSchema = z
  .string()
  .trim()
  .min(1, { error: 'Vui lòng nhập họ tên' })
  .max(200, { error: 'Họ tên tối đa 200 ký tự' });

/** One student of the roster: the account's email plus the school record. */
export const RosterStudentInputSchema = StudentProfileInputSchema.extend({
  fullName: FullNameSchema,
  email: EmailSchema,
});

export type RosterStudentInput = z.output<typeof RosterStudentInputSchema>;

/** A GPA typed in a sheet: `3.25` or `3,25` (Vietnamese decimal comma); empty or other text is refused. */
export function parseGpaText(text: string): number | undefined {
  const value = text.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(value) ? Number(value) : undefined;
}

/** The states of a student account: those of every account (`ACCOUNT_STATUSES`). */
export const STUDENT_ACCOUNT_STATUSES = ACCOUNT_STATUSES;

export type StudentAccountStatus = AccountStatus;

/** One row of `GET /api/students`. `account` is null for a student without an account (old seed). */
export const RosterStudentSchema = z.object({
  studentId: z.number().int(),
  studentCode: z.string(),
  fullName: z.string(),
  major: z.string().nullable(),
  cohort: z.string().nullable(),
  gpa: z.number().nullable(),
  account: z
    .object({
      userId: z.number().int(),
      email: z.string(),
      status: z.enum(STUDENT_ACCOUNT_STATUSES),
    })
    .nullable(),
});

export type RosterStudent = z.output<typeof RosterStudentSchema>;

/** Query of `GET /api/students`: `query` matches the code, the name or the email. */
export const RosterListQuerySchema = z.object({
  query: z.string().trim().max(200).optional(),
  status: z.enum(STUDENT_ACCOUNT_STATUSES).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export type RosterListQuery = z.output<typeof RosterListQuerySchema>;

export const RosterListSchema = z.object({
  items: z.array(RosterStudentSchema),
  total: z.number().int(),
});

export type RosterList = z.output<typeof RosterListSchema>;

/**
 * Body of `PATCH /api/students/{id}` (US-1.14 AC-4): the fields that change, and why. The email can
 * change only while the account is not activated; the activation email is then sent again. Scores
 * already computed are not recomputed (CONTEXT D74).
 */
export const UpdateRosterStudentRequestSchema = z.object({
  fullName: FullNameSchema.optional(),
  email: EmailSchema.optional(),
  major: StudentProfileInputSchema.shape.major.optional(),
  cohort: StudentProfileInputSchema.shape.cohort.optional(),
  gpa: StudentProfileInputSchema.shape.gpa.optional(),
  reason: z
    .string()
    .trim()
    .min(1, { error: 'Vui lòng nhập lý do sửa' })
    .max(500, { error: 'Lý do tối đa 500 ký tự' }),
});

export type UpdateRosterStudentRequest = z.output<typeof UpdateRosterStudentRequestSchema>;

/** Query of `GET /api/students/import-template`. */
export const RosterTemplateQuerySchema = z.object({
  format: z.enum(STUDENT_ROSTER_FORMATS).default('xlsx'),
});

/** Answer of `POST /api/students/import`: how many rows did what. */
export const RosterImportResultSchema = z.object({
  created: z.number().int(),
  updated: z.number().int(),
  unchanged: z.number().int(),
});

export type RosterImportResult = z.output<typeof RosterImportResultSchema>;

/** Why a whole roster file is refused before its rows are checked. */
export const ROSTER_FILE_ERRORS = ['UNSUPPORTED_TYPE', 'UNREADABLE', 'MISSING_COLUMNS', 'EMPTY', 'TOO_MANY_ROWS'] as const;

export type RosterFileError = (typeof ROSTER_FILE_ERRORS)[number];

/** `details` of `400 ROSTER_IMPORT_INVALID`: the file's error, or every row's problems. */
export const RosterImportIssuesSchema = z.object({
  fileError: z.enum(ROSTER_FILE_ERRORS).optional(),
  /** Headers missing from the file, with MISSING_COLUMNS. */
  columns: z.array(z.string()).optional(),
  rows: z.array(z.object({ row: z.number().int(), messages: z.array(z.string()) })),
});

export type RosterImportIssues = z.output<typeof RosterImportIssuesSchema>;
