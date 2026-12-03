import { Inject, Injectable } from '@nestjs/common';
import type { CampaignTarget } from '@srm/shared';
import { eq, inArray } from 'drizzle-orm';
import { StudentCodeTakenError } from '../../../common/errors/index.js';
import { uniqueViolation } from '../../../db/errors.js';
import { students } from '../../../db/schema/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database, DbTx } from '../../../db/types.js';
import { isInTarget, type StudentAudience } from '../../campaign/index.js';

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

/** Owns `core.students`; other modules create students only through this service (Principle 13). */
@Injectable()
export class StudentService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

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
