import { Inject, Injectable } from '@nestjs/common';
import type {
  CreateUserRequest,
  ListUsersQuery,
  UpdateUserStatusRequest,
  UserList,
  UserSummary,
} from '@srm/shared';
import { and, asc, count, eq, ilike, or, type SQL } from 'drizzle-orm';
import {
  CannotLockSelfError,
  EmailTakenError,
  EntityNotFoundError,
  LastAdminError,
  RoleNotAllowedError,
} from '../../../common/errors/index.js';
import { uniqueViolation } from '../../../db/errors.js';
import { users } from '../../../db/schema/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database } from '../../../db/types.js';
import { type Actor, AuditService } from '../../audit/index.js';
import { StudentService } from '../../student/index.js';
import { lockRefusal } from '../domain/account-lock.js';
import { accountStatusOf } from '../domain/account-status.js';
import { IAM_AUDIT_ACTIONS, USER_ENTITY } from '../domain/audit-actions.js';
import { hashPassword } from '../domain/password.js';
import { accountStatusWhere, likePattern } from '../infrastructure/account-filters.js';
import { REFRESH_TOKEN_STORE, type RefreshTokenStore } from '../infrastructure/refresh-token.store.js';

const SUMMARY_COLUMNS = {
  id: users.id,
  email: users.email,
  fullName: users.fullName,
  role: users.role,
  companyId: users.companyId,
  studentId: users.studentId,
  isActive: users.isActive,
  passwordHash: users.passwordHash,
};

type SummaryRow = Pick<typeof users.$inferSelect, keyof typeof SUMMARY_COLUMNS>;

/** Account administration by ADMIN (FR-1, US-1.3 AC-7, US-1.15, CONTEXT D25, D74). */
@Injectable()
export class AdminUsersService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly students: StudentService,
    private readonly audit: AuditService,
    @Inject(REFRESH_TOKEN_STORE) private readonly refreshTokens: RefreshTokenStore,
  ) {}

  /** Creates a CENTER, ADMIN or STUDENT account. HR accounts come only from invitations (US-1.5). */
  async create(input: CreateUserRequest): Promise<UserSummary> {
    if (input.role === 'HR') {
      throw new RoleNotAllowedError('HR', 'HR accounts are created by invitation only');
    }
    // CreateUserRequestSchema guarantees `student` is present exactly for STUDENT.
    const student = input.student;
    const passwordHash = await hashPassword(input.password);
    try {
      return await this.db.transaction(async (tx) => {
        const studentId = student
          ? (await this.students.createStudent(tx, { ...student, fullName: input.fullName })).id
          : null;
        const [row] = await tx
          .insert(users)
          .values({
            email: input.email,
            passwordHash,
            fullName: input.fullName,
            role: input.role,
            studentId,
          })
          .returning(SUMMARY_COLUMNS);
        if (!row) throw new Error('insert into users returned no row');
        return toSummary(row);
      });
    } catch (error) {
      if (uniqueViolation(error) === 'users_email_unique') throw new EmailTakenError();
      throw error;
    }
  }

  /** Accounts in ID order, filtered by role, state and email or name (US-1.15 AC-1). */
  async list(query: ListUsersQuery): Promise<UserList> {
    const conditions: SQL[] = [];
    if (query.role) conditions.push(eq(users.role, query.role));
    if (query.status) conditions.push(accountStatusWhere(query.status));
    if (query.query) {
      const pattern = likePattern(query.query);
      const match = or(ilike(users.email, pattern), ilike(users.fullName, pattern));
      if (match) conditions.push(match);
    }
    const where = conditions.length > 0 ? and(...conditions) : undefined;
    const [rows, [total]] = await Promise.all([
      this.db
        .select(SUMMARY_COLUMNS)
        .from(users)
        .where(where)
        .orderBy(asc(users.id))
        .limit(query.limit)
        .offset(query.offset),
      this.db.select({ value: count() }).from(users).where(where),
    ]);
    return { items: rows.map(toSummary), total: total?.value ?? 0 };
  }

  /**
   * US-1.15 AC-2, AC-3: locks or unlocks an account, with the reason in the audit entry. A locked
   * account loses every session (its access token lives at most 15 more minutes, CONTEXT D25). An
   * ADMIN cannot lock themself, nor the last active ADMIN: the active ADMIN rows are locked first,
   * so two ADMINs locking each other at once cannot both succeed.
   */
  async setStatus(actor: Actor, userId: number, body: UpdateUserStatusRequest): Promise<UserSummary> {
    const actorUserId = actor.kind === 'USER' ? actor.userId : null;
    const summary = await this.db.transaction(async (tx) => {
      const activeAdmins = body.isActive
        ? []
        : await tx
            .select({ id: users.id })
            .from(users)
            .where(and(eq(users.role, 'ADMIN'), eq(users.isActive, true)))
            .orderBy(asc(users.id))
            .for('update');
      const [target] = await tx.select(SUMMARY_COLUMNS).from(users).where(eq(users.id, userId)).for('update');
      if (!target) throw new EntityNotFoundError(USER_ENTITY, userId);
      if (target.isActive === body.isActive) return { row: target, changed: false };
      if (!body.isActive) {
        const refusal = lockRefusal(actorUserId, target, activeAdmins.map((admin) => admin.id));
        if (refusal === 'SELF') throw new CannotLockSelfError();
        if (refusal === 'LAST_ADMIN') throw new LastAdminError(userId);
      }
      const [updated] = await tx
        .update(users)
        .set({ isActive: body.isActive })
        .where(eq(users.id, userId))
        .returning(SUMMARY_COLUMNS);
      if (!updated) throw new Error(`users ${userId} vanished during update`);
      await this.audit.record(tx, {
        actor,
        action: body.isActive ? IAM_AUDIT_ACTIONS.USER_UNLOCKED : IAM_AUDIT_ACTIONS.USER_LOCKED,
        entity: USER_ENTITY,
        entityId: userId,
        before: { isActive: target.isActive },
        after: { isActive: body.isActive, reason: body.reason },
      });
      return { row: updated, changed: true };
    });
    if (summary.changed && !body.isActive) await this.refreshTokens.revokeAll(userId);
    return toSummary(summary.row);
  }
}

function toSummary({ passwordHash, ...row }: SummaryRow): UserSummary {
  return { ...row, status: accountStatusOf({ isActive: row.isActive, passwordHash }) };
}
