import {
  type RosterFileError,
  type RosterStudentInput,
  RosterStudentInputSchema,
  parseGpaText,
  STUDENT_ROSTER_COLUMNS,
  STUDENT_ROSTER_MAX_ROWS,
  type StudentRosterField,
} from '@srm/shared';
import type { ImportCell, ImportRow } from '../../../common/import/import-cells.js';

// The student roster import (US-1.14 AC-1, AC-2, CONTEXT D74): reading the rows of a sheet and
// deciding, against what the database holds, what each row does. Pure: the iam module reads the
// file and the accounts, the student module the school records.

export interface RosterRowIssue {
  /** Row number in the sheet (1 holds the headers). */
  row: number;
  messages: string[];
}

export interface RosterRow {
  row: number;
  input: RosterStudentInput;
}

export type RosterSheetResult =
  | { ok: false; fileError: RosterFileError; columns?: string[] }
  | { ok: true; rows: RosterRow[]; issues: RosterRowIssue[] };

const FIELDS = Object.keys(STUDENT_ROSTER_COLUMNS) as StudentRosterField[];

/** Headers compared without case, spaces at the ends or Unicode composition differences. */
function headerKey(text: string): string {
  return text.normalize('NFC').trim().toLocaleLowerCase('vi');
}

const EMPTY: ImportCell = { text: '', formula: false };

/**
 * AC-1, AC-2: the rows of the sheet as roster entries, and the problems of each row. The first
 * row holding something is the header row; columns are found by their header, in any order.
 * Codes and emails appearing twice in the file are reported on the later row.
 */
export function readRosterSheet(sheet: readonly ImportRow[]): RosterSheetResult {
  const [header, ...data] = sheet;
  if (!header) return { ok: false, fileError: 'EMPTY' };
  const indexOf = new Map(header.cells.map((cell, index) => [headerKey(cell.text), index]));
  const columnOf = new Map<StudentRosterField, number>();
  const missing: string[] = [];
  for (const field of FIELDS) {
    const index = indexOf.get(headerKey(STUDENT_ROSTER_COLUMNS[field]));
    if (index === undefined) missing.push(STUDENT_ROSTER_COLUMNS[field]);
    else columnOf.set(field, index);
  }
  if (missing.length > 0) return { ok: false, fileError: 'MISSING_COLUMNS', columns: missing };
  if (data.length === 0) return { ok: false, fileError: 'EMPTY' };
  if (data.length > STUDENT_ROSTER_MAX_ROWS) return { ok: false, fileError: 'TOO_MANY_ROWS' };

  const rows: RosterRow[] = [];
  const issues: RosterRowIssue[] = [];
  const codeRows = new Map<string, number>();
  const emailRows = new Map<string, number>();
  for (const { row, cells } of data) {
    const cellOf = (field: StudentRosterField) => cells[columnOf.get(field) ?? -1] ?? EMPTY;
    const messages: string[] = [];
    const formulas = FIELDS.filter((field) => cellOf(field).formula);
    for (const field of formulas) messages.push(`${STUDENT_ROSTER_COLUMNS[field]}: ô có công thức; nhập giá trị`);

    const gpaText = cellOf('gpa').text;
    const gpa = parseGpaText(gpaText);
    const parsed = RosterStudentInputSchema.safeParse({
      studentCode: cellOf('studentCode').text,
      fullName: cellOf('fullName').text,
      email: cellOf('email').text,
      major: cellOf('major').text,
      cohort: cellOf('cohort').text,
      gpa: gpa ?? 0,
    });
    if (gpa === undefined && !formulas.includes('gpa')) {
      messages.push(`${STUDENT_ROSTER_COLUMNS.gpa}: ${gpaText.trim() ? 'phải là số, ví dụ 3.25' : 'vui lòng nhập GPA'}`);
    }
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as StudentRosterField;
        if (formulas.includes(field) || (field === 'gpa' && gpa === undefined)) continue;
        messages.push(`${STUDENT_ROSTER_COLUMNS[field]}: ${issue.message}`);
      }
    }
    if (messages.length > 0 || !parsed.success) {
      issues.push({ row, messages });
      continue;
    }

    const input = parsed.data;
    const sameCode = codeRows.get(input.studentCode);
    const sameEmail = emailRows.get(input.email);
    if (sameCode !== undefined) messages.push(`${STUDENT_ROSTER_COLUMNS.studentCode}: trùng với dòng ${sameCode}`);
    if (sameEmail !== undefined) messages.push(`${STUDENT_ROSTER_COLUMNS.email}: trùng với dòng ${sameEmail}`);
    codeRows.set(input.studentCode, sameCode ?? row);
    emailRows.set(input.email, sameEmail ?? row);
    if (messages.length > 0) issues.push({ row, messages });
    else rows.push({ row, input });
  }
  return { ok: true, rows, issues };
}

/** The school record of a student as the import compares it. */
export interface SchoolFields {
  fullName: string;
  major: string | null;
  cohort: string | null;
  gpa: number | null;
}

export interface ExistingRosterStudent extends SchoolFields {
  id: number;
  studentCode: string;
  /** Email of the student's account; null when the student has none. */
  accountEmail: string | null;
}

export interface RosterPlan {
  /** New student and new account. */
  creates: RosterRow[];
  /** Existing student whose school record changes. */
  updates: { row: number; studentId: number; before: SchoolFields; after: SchoolFields }[];
  /** Existing student without an account: one is created with the row's email. */
  accounts: { row: number; studentId: number; email: string; fullName: string }[];
  /** Rows changing nothing. */
  unchanged: number;
  issues: RosterRowIssue[];
}

/**
 * AC-1, AC-2: what each valid row does. `existing` holds the students of the file's codes;
 * `emailOwners` maps each email of the file that already has an account to the code of the
 * student owning it, or null when the account is not a student's.
 */
export function planRoster(
  rows: readonly RosterRow[],
  existing: ReadonlyMap<string, ExistingRosterStudent>,
  emailOwners: ReadonlyMap<string, string | null>,
): RosterPlan {
  const plan: RosterPlan = { creates: [], updates: [], accounts: [], unchanged: 0, issues: [] };
  for (const { row, input } of rows) {
    const student = existing.get(input.studentCode);
    const owner = emailOwners.get(input.email);
    const emailTaken = emailOwners.has(input.email) && owner !== input.studentCode;
    if (!student) {
      if (emailTaken) plan.issues.push({ row, messages: [`${STUDENT_ROSTER_COLUMNS.email}: đã thuộc một tài khoản khác`] });
      else plan.creates.push({ row, input });
      continue;
    }
    if (student.accountEmail !== null && student.accountEmail !== input.email) {
      plan.issues.push({
        row,
        messages: [
          `${STUDENT_ROSTER_COLUMNS.email}: khác email tài khoản của SV (${student.accountEmail}); sửa email ở màn Sinh viên`,
        ],
      });
      continue;
    }
    if (student.accountEmail === null) {
      if (emailTaken) {
        plan.issues.push({ row, messages: [`${STUDENT_ROSTER_COLUMNS.email}: đã thuộc một tài khoản khác`] });
        continue;
      }
      plan.accounts.push({ row, studentId: student.id, email: input.email, fullName: input.fullName });
    }
    const after: SchoolFields = { fullName: input.fullName, major: input.major, cohort: input.cohort, gpa: input.gpa };
    const before: SchoolFields = { fullName: student.fullName, major: student.major, cohort: student.cohort, gpa: student.gpa };
    if (sameSchoolFields(before, after)) plan.unchanged += 1;
    else plan.updates.push({ row, studentId: student.id, before, after });
  }
  return plan;
}

export function sameSchoolFields(a: SchoolFields, b: SchoolFields): boolean {
  return a.fullName === b.fullName && a.major === b.major && a.cohort === b.cohort && a.gpa === b.gpa;
}
