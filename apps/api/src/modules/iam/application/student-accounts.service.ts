import { randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  type RosterImportResult,
  type RosterList,
  type RosterListQuery,
  type RosterStudent,
  type RosterStudentInput,
  STUDENT_ROSTER_MAX_ROWS,
  STUDENT_ROSTER_SHEET,
  type UpdateRosterStudentRequest,
} from '@srm/shared';
import { and, eq, ilike, inArray, type SQL } from 'drizzle-orm';
import {
  AccountAlreadyActiveError,
  EmailTakenError,
  EntityNotFoundError,
  RosterEmailNotEditableError,
  RosterImportInvalidError,
  RowVersionConflictError,
  StudentCodeTakenError,
} from '../../../common/errors/index.js';
import { readTabularFile, TabularFileReadError } from '../../../common/import/tabular-file.js';
import { uniqueViolation } from '../../../db/errors.js';
import { users } from '../../../db/schema/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database, DbTx } from '../../../db/types.js';
import { type Actor, AuditService } from '../../audit/index.js';
import {
  type ExistingRosterStudent,
  planRoster,
  readRosterSheet,
  type RosterRecord,
  type RosterRow,
  type RosterRowIssue,
  StudentService,
} from '../../student/index.js';
import { accountStatusOf } from '../domain/account-status.js';
import { IAM_AUDIT_ACTIONS, USER_ENTITY } from '../domain/audit-actions.js';
import { accountStatusWhere, likePattern } from '../infrastructure/account-filters.js';
import { InvitationService } from './invitation.service.js';

/** Audit entity of `students` rows (the student module's name for them). */
const STUDENT_ENTITY = 'student';

interface StudentAccountRow {
  id: number;
  email: string;
  studentId: number | null;
  isActive: boolean;
  passwordHash: string | null;
}

const STUDENT_ACCOUNT_COLUMNS = {
  id: users.id,
  email: users.email,
  studentId: users.studentId,
  isActive: users.isActive,
  passwordHash: users.passwordHash,
};

/** A file the center uploads: multer's fields the import reads. */
export interface RosterFile {
  originalname: string;
  buffer: Buffer;
}

/**
 * The student roster of the center (FR-44, US-1.14, CONTEXT D74): students come from the school's
 * records, by file or one by one, each with an account that has no password until the student
 * opens the activation email. The student module owns the school records; this service owns the
 * accounts and keeps the two in one transaction (AGENTS › Invariant 13: iam already depends on
 * student, so the dependency stays one way).
 */
@Injectable()
export class StudentAccountsService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly students: StudentService,
    private readonly invitations: InvitationService,
    private readonly audit: AuditService,
  ) {}

  /** AC-5: a page of the roster; `query` is a code or a name, or an email when it holds `@`. */
  async list(query: RosterListQuery): Promise<RosterList> {
    const byAccount: SQL[] = [];
    if (query.status) byAccount.push(accountStatusWhere(query.status));
    const byEmail = query.query?.includes('@') ? query.query : undefined;
    if (byEmail) byAccount.push(ilike(users.email, likePattern(byEmail)));
    let studentIds: number[] | undefined;
    if (byAccount.length > 0) {
      const rows = await this.db
        .select({ studentId: users.studentId })
        .from(users)
        .where(and(eq(users.role, 'STUDENT'), ...byAccount));
      studentIds = rows.flatMap((row) => (row.studentId === null ? [] : [row.studentId]));
    }
    const page = await this.students.listRoster({
      query: byEmail ? undefined : query.query,
      studentIds,
      limit: query.limit,
      offset: query.offset,
    });
    const accounts = await this.accountsOf(page.items.map((item) => item.id));
    return { items: page.items.map((record) => toRosterStudent(record, accounts.get(record.id))), total: page.total };
  }

  /**
   * AC-1, AC-2: every row of the file checked first; one problem anywhere and nothing is written.
   * New codes get a student and an account (activation email after commit); known codes get their
   * school record updated, with the file named as the reason.
   */
  async importFile(actor: Actor, file: RosterFile): Promise<RosterImportResult> {
    let sheet;
    try {
      sheet = await readTabularFile(file.buffer, { sheet: STUDENT_ROSTER_SHEET, maxDataRows: STUDENT_ROSTER_MAX_ROWS });
    } catch (error) {
      if (error instanceof TabularFileReadError) throw new RosterImportInvalidError({ fileError: error.reason, rows: [] });
      throw error;
    }
    const read = readRosterSheet(sheet);
    if (!read.ok) throw new RosterImportInvalidError({ fileError: read.fileError, columns: read.columns, rows: [] });
    return this.apply(actor, read.rows, read.issues, `Import file ${file.originalname}`);
  }

  /** AC-4: one new student; a known code or a taken email is a conflict, not an update. */
  async create(actor: Actor, input: RosterStudentInput): Promise<RosterStudent> {
    const studentId = await this.inTx(async (tx) => {
      if ((await this.students.findByCodes([input.studentCode], tx)).size > 0) throw new StudentCodeTakenError();
      const { id } = await this.students.createStudent(tx, schoolFieldsOf(input));
      const userId = await this.insertInvited(tx, actor, id, input.email, input.fullName);
      return { id, invited: [userId] };
    });
    return this.get(studentId);
  }

  /**
   * AC-4: the center edits a school record, with a reason; scores already computed are not
   * recomputed (CONTEXT D74). The email changes only while the account is not activated, and the
   * activation email then goes to the new address (earlier links stop working).
   */
  async update(actor: Actor, studentId: number, body: UpdateRosterStudentRequest): Promise<RosterStudent> {
    let reinvite: number | null = null;
    await this.inTx(async (tx) => {
      const record = await this.students.findRosterRecord(studentId, tx);
      if (!record) throw new EntityNotFoundError(STUDENT_ENTITY, studentId);
      const [account] = await tx
        .select(STUDENT_ACCOUNT_COLUMNS)
        .from(users)
        .where(eq(users.studentId, studentId))
        .for('update');
      const invited: number[] = [];
      if (body.email !== undefined && account && body.email !== account.email) {
        if (account.passwordHash !== null) throw new RosterEmailNotEditableError(studentId);
        await tx.update(users).set({ email: body.email }).where(eq(users.id, account.id));
        await this.audit.record(tx, {
          actor,
          action: IAM_AUDIT_ACTIONS.STUDENT_EMAIL_CHANGED,
          entity: USER_ENTITY,
          entityId: account.id,
          before: { email: account.email },
          after: { email: body.email, reason: body.reason },
        });
        reinvite = account.id;
      }
      if (body.email !== undefined && !account) {
        invited.push(await this.insertInvited(tx, actor, studentId, body.email, body.fullName ?? record.fullName));
      }
      const { fullName, major, cohort, gpa } = body;
      await this.students.updateSchoolRecord(tx, actor, studentId, { fullName, major, cohort, gpa }, body.reason);
      return { id: studentId, invited };
    });
    if (reinvite !== null) await this.invitations.reissue(actor, reinvite);
    return this.get(studentId);
  }

  /** AC-4: a new activation link; 409 when the account is activated or locked. */
  async resendInvitation(actor: Actor, studentId: number): Promise<void> {
    const [account] = await this.db.select({ id: users.id }).from(users).where(eq(users.studentId, studentId));
    if (!account) throw new EntityNotFoundError(STUDENT_ENTITY, studentId);
    if (!(await this.invitations.reissue(actor, account.id))) throw new AccountAlreadyActiveError(account.id);
  }

  private async get(studentId: number): Promise<RosterStudent> {
    const record = await this.students.findRosterRecord(studentId);
    if (!record) throw new EntityNotFoundError(STUDENT_ENTITY, studentId);
    return toRosterStudent(record, (await this.accountsOf([studentId])).get(studentId));
  }

  private async apply(
    actor: Actor,
    rows: readonly RosterRow[],
    readIssues: readonly RosterRowIssue[],
    reason: string,
  ): Promise<RosterImportResult> {
    const codes = rows.map((row) => row.input.studentCode);
    const emails = rows.map((row) => row.input.email);
    const records = await this.students.findByCodes(codes);
    const accounts = await this.accountsOf([...records.values()].map((record) => record.id));
    const existing = new Map<string, ExistingRosterStudent>();
    const codeOf = new Map<number, string>();
    for (const record of records.values()) {
      existing.set(record.studentCode, { ...record, accountEmail: accounts.get(record.id)?.email ?? null });
      codeOf.set(record.id, record.studentCode);
    }
    const owners =
      emails.length === 0
        ? []
        : await this.db
            .select({ email: users.email, studentId: users.studentId })
            .from(users)
            .where(inArray(users.email, [...new Set(emails)]));
    // An email owned by a student outside the file's codes is "another account" (null).
    const emailOwners = new Map(owners.map((owner) => [owner.email, codeOf.get(owner.studentId ?? -1) ?? null]));

    const plan = planRoster(rows, existing, emailOwners);
    const issues = [...readIssues, ...plan.issues].sort((a, b) => a.row - b.row);
    if (issues.length > 0) throw new RosterImportInvalidError({ rows: issues });

    await this.inTx(async (tx) => {
      const invited: number[] = [];
      for (const { input } of plan.creates) {
        const { id } = await this.students.createStudent(tx, schoolFieldsOf(input));
        invited.push(await this.insertInvited(tx, actor, id, input.email, input.fullName));
      }
      for (const account of plan.accounts) {
        invited.push(await this.insertInvited(tx, actor, account.studentId, account.email, account.fullName));
      }
      for (const update of plan.updates) {
        await this.students.updateSchoolRecord(tx, actor, update.studentId, update.after, reason);
      }
      return { id: 0, invited };
    });
    return { created: plan.creates.length, updated: plan.updates.length, unchanged: plan.unchanged };
  }

  /**
   * Runs the writes in one transaction, then sends the activation emails of the accounts it
   * created. Two imports racing on a code or an email: the loser gets 409 and writes nothing.
   */
  private async inTx(work: (tx: DbTx) => Promise<{ id: number; invited: number[] }>): Promise<number> {
    let result: { id: number; invited: number[] };
    try {
      result = await this.db.transaction(work);
    } catch (error) {
      const constraint = uniqueViolation(error);
      if (constraint === 'users_email_unique') throw new EmailTakenError();
      // Another request gave the same student an account first.
      if (constraint === 'users_student_id_unique') throw new RowVersionConflictError('users', 0, null);
      throw error;
    }
    for (const userId of result.invited) this.invitations.emitStudentInvited(userId);
    return result.id;
  }

  /** A student account without a password, waiting for its activation link (US-1.14 AC-3). */
  private async insertInvited(tx: DbTx, actor: Actor, studentId: number, email: string, fullName: string): Promise<number> {
    const [row] = await tx
      .insert(users)
      .values({
        email,
        fullName,
        role: 'STUDENT',
        studentId,
        invitationNonce: randomBytes(24).toString('base64url'),
      })
      .returning({ id: users.id });
    if (!row) throw new Error('insert into users returned no row');
    await this.audit.record(tx, {
      actor,
      action: IAM_AUDIT_ACTIONS.STUDENT_INVITED,
      entity: USER_ENTITY,
      entityId: row.id,
      after: { role: 'STUDENT', studentId },
    });
    return row.id;
  }

  private async accountsOf(studentIds: readonly number[]): Promise<Map<number, StudentAccountRow>> {
    if (studentIds.length === 0) return new Map();
    const rows = await this.db
      .select(STUDENT_ACCOUNT_COLUMNS)
      .from(users)
      .where(inArray(users.studentId, [...new Set(studentIds)]));
    return new Map(rows.flatMap((row) => (row.studentId === null ? [] : [[row.studentId, row] as const])));
  }
}

function schoolFieldsOf(input: RosterStudentInput) {
  const { studentCode, fullName, major, cohort, gpa } = input;
  return { studentCode, fullName, major, cohort, gpa };
}

function toRosterStudent(record: RosterRecord, account: StudentAccountRow | undefined): RosterStudent {
  return {
    studentId: record.id,
    studentCode: record.studentCode,
    fullName: record.fullName,
    major: record.major,
    cohort: record.cohort,
    gpa: record.gpa,
    account: account ? { userId: account.id, email: account.email, status: accountStatusOf(account) } : null,
  };
}
