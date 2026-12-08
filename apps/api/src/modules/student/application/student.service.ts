import { Inject, Injectable } from '@nestjs/common';
import type { CampaignTarget, SchoolRecord } from '@srm/shared';
import { and, asc, count, eq, ilike, inArray, or, type SQL } from 'drizzle-orm';
import { StudentCodeTakenError } from '../../../common/errors/index.js';
import { uniqueViolation } from '../../../db/errors.js';
import { students } from '../../../db/schema/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database, DbTx } from '../../../db/types.js';
import { type Actor, AuditService } from '../../audit/index.js';
import { isInTarget, type StudentAudience } from '../../campaign/index.js';
import { STUDENT_AUDIT_ACTIONS, STUDENT_ENTITY } from '../domain/audit-actions.js';
import { type SchoolFields, sameSchoolFields } from '../domain/roster.js';

/** What the hard filter and S_cv read of the school record (US-3.1, US-3.2, CONTEXT D41). */
export interface StudentSchoolRecord {
  major: string | null;
  /** `students.gpa`, on the 4-point scale. */
  gpa4: number | null;
}

export interface NewStudent {
  studentCode: string;
  fullName: string;
  major: string;
  cohort: string;
  gpa: number;
}

/** What an allocation round reads of a student (US-5.2). */
export interface StudentAllocationRecord {
  studentCode: string;
  fullName: string;
  /** 4-point scale; null when the school record has none. */
  gpa4: number | null;
}

export interface StudentReportRecord {
  studentCode: string;
  fullName: string;
  major: string | null;
}

/** A student as the roster shows it (US-1.14). */
export interface RosterRecord {
  id: number;
  studentCode: string;
  fullName: string;
  major: string | null;
  cohort: string | null;
  gpa: number | null;
}

const ROSTER_COLUMNS = {
  id: students.id,
  studentCode: students.studentCode,
  fullName: students.fullName,
  major: students.major,
  cohort: students.cohort,
  gpa: students.gpa,
};

/** Owns `core.students`; other modules create students only through this service (Principle 13). */
@Injectable()
export class StudentService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly audit: AuditService,
  ) {}

  /** Cohort and major of a student, which decide the campaigns they take part in (CONTEXT D27). */
  async findAudience(studentId: number): Promise<StudentAudience | null> {
    const [row] = await this.db
      .select({ cohort: students.cohort, major: students.major })
      .from(students)
      .where(eq(students.id, studentId));
    return row ?? null;
  }

  /**
   * Students in a campaign's target (US-1.7: who is told the campaign opened). Matched in code with
   * the same rule as campaign visibility, not with SQL `lower()`, whose result depends on the
   * database collation (CONTEXT D31).
   */
  async listIdsInTarget(target: CampaignTarget): Promise<number[]> {
    const rows = await this.db
      .select({ id: students.id, cohort: students.cohort, major: students.major })
      .from(students)
      .orderBy(students.id);
    return rows.filter((row) => isInTarget(target, row)).map((row) => row.id);
  }

  /** Major and GPA of each student, by student id; nothing else of the record (BR-03). */
  async matchingFacts(studentIds: readonly number[]): Promise<Map<number, StudentSchoolRecord>> {
    if (studentIds.length === 0) return new Map();
    const rows = await this.db
      .select({ id: students.id, major: students.major, gpa: students.gpa })
      .from(students)
      .where(inArray(students.id, [...new Set(studentIds)]));
    return new Map(rows.map((row) => [row.id, { major: row.major, gpa4: row.gpa }]));
  }

  /**
   * Code, name and 4-point GPA of each student, by student id (US-5.2): the code and GPA rank a
   * student in an allocation round (CONTEXT D63), the name is shown to the center only.
   */
  async allocationRecords(studentIds: readonly number[]): Promise<Map<number, StudentAllocationRecord>> {
    if (studentIds.length === 0) return new Map();
    const rows = await this.db
      .select({ id: students.id, studentCode: students.studentCode, fullName: students.fullName, gpa4: students.gpa })
      .from(students)
      .where(inArray(students.id, [...new Set(studentIds)]));
    return new Map(rows.map(({ id, ...record }) => [id, record]));
  }

  /** Code, name and major of each student, for the close report (US-6.5 AC-2). With `tx`, read in it. */
  async reportRecords(studentIds: readonly number[], options: { tx?: DbTx } = {}): Promise<Map<number, StudentReportRecord>> {
    if (studentIds.length === 0) return new Map();
    const rows = await (options.tx ?? this.db)
      .select({ id: students.id, studentCode: students.studentCode, fullName: students.fullName, major: students.major })
      .from(students)
      .where(inArray(students.id, [...new Set(studentIds)]));
    return new Map(rows.map(({ id, ...record }) => [id, record]));
  }

  /** The school record a student reads on the account page (US-1.12 AC-1); null if none. */
  async schoolRecord(studentId: number): Promise<SchoolRecord | null> {
    const [row] = await this.db
      .select({
        studentCode: students.studentCode,
        fullName: students.fullName,
        major: students.major,
        cohort: students.cohort,
        gpa: students.gpa,
      })
      .from(students)
      .where(eq(students.id, studentId));
    return row ?? null;
  }

  /** The students of these codes, by code (US-1.14: what an import row matches). */
  async findByCodes(codes: readonly string[], tx: DbTx | Database = this.db): Promise<Map<string, RosterRecord>> {
    if (codes.length === 0) return new Map();
    const rows = await tx.select(ROSTER_COLUMNS).from(students).where(inArray(students.studentCode, [...new Set(codes)]));
    return new Map(rows.map((row) => [row.studentCode, row]));
  }

  async findRosterRecord(studentId: number, tx: DbTx | Database = this.db): Promise<RosterRecord | undefined> {
    const [row] = await tx.select(ROSTER_COLUMNS).from(students).where(eq(students.id, studentId));
    return row;
  }

  /**
   * A page of the roster in code order (US-1.14 AC-5). `query` matches the code or the name;
   * `studentIds`, when given, narrows to those students (the iam module's account filters).
   */
  async listRoster(query: {
    query?: string;
    studentIds?: readonly number[];
    limit: number;
    offset: number;
  }): Promise<{ items: RosterRecord[]; total: number }> {
    if (query.studentIds?.length === 0) return { items: [], total: 0 };
    const conditions: SQL[] = [];
    if (query.studentIds) conditions.push(inArray(students.id, [...query.studentIds]));
    if (query.query) {
      // A literal pattern: `%`, `_` and the escape character match themselves.
      const pattern = `%${query.query.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
      const match = or(ilike(students.studentCode, pattern), ilike(students.fullName, pattern));
      if (match) conditions.push(match);
    }
    const where = conditions.length > 0 ? and(...conditions) : undefined;
    const [items, [total]] = await Promise.all([
      this.db
        .select(ROSTER_COLUMNS)
        .from(students)
        .where(where)
        .orderBy(asc(students.studentCode), asc(students.id))
        .limit(query.limit)
        .offset(query.offset),
      this.db.select({ value: count() }).from(students).where(where),
    ]);
    return { items, total: total?.value ?? 0 };
  }

  /**
   * The center changes a school record (US-1.14 AC-1, AC-4, CONTEXT D74), inside the caller's
   * transaction, with the reason in the audit entry. Scores already computed are not recomputed;
   * later steps read the new values. False, and nothing written, when nothing changes.
   */
  async updateSchoolRecord(
    tx: DbTx,
    actor: Actor,
    studentId: number,
    patch: Partial<SchoolFields>,
    reason: string,
  ): Promise<boolean> {
    const [before] = await tx.select(ROSTER_COLUMNS).from(students).where(eq(students.id, studentId)).for('update');
    if (!before) throw new Error(`students ${studentId} not found`);
    const was: SchoolFields = { fullName: before.fullName, major: before.major, cohort: before.cohort, gpa: before.gpa };
    const after: SchoolFields = {
      fullName: patch.fullName ?? was.fullName,
      major: patch.major ?? was.major,
      cohort: patch.cohort ?? was.cohort,
      gpa: patch.gpa ?? was.gpa,
    };
    if (sameSchoolFields(was, after)) return false;
    await tx.update(students).set(after).where(eq(students.id, studentId));
    await this.audit.record(tx, {
      actor,
      action: STUDENT_AUDIT_ACTIONS.SCHOOL_RECORD_UPDATED,
      entity: STUDENT_ENTITY,
      entityId: studentId,
      before: { ...was },
      after: { ...after, reason },
    });
    return true;
  }

  /** Inserts a student inside the caller's transaction, so the account and the student commit together. */
  async createStudent(tx: DbTx, input: NewStudent): Promise<{ id: number }> {
    try {
      const [row] = await tx.insert(students).values(input).returning({ id: students.id });
      if (!row) throw new Error('insert into students returned no row');
      return row;
    } catch (error) {
      if (uniqueViolation(error) === 'students_student_code_unique') throw new StudentCodeTakenError();
      throw error;
    }
  }
}
