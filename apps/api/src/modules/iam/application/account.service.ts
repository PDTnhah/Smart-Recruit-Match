import { Inject, Injectable } from '@nestjs/common';
import type { ChangePasswordRequest, MyProfile, UpdateMyProfileRequest } from '@srm/shared';
import { and, eq } from 'drizzle-orm';
import type { AuthUser } from '../../../common/auth/index.js';
import { CurrentPasswordWrongError, UnauthenticatedError } from '../../../common/errors/index.js';
import { users } from '../../../db/schema/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database } from '../../../db/types.js';
import { AuditService, userActor } from '../../audit/index.js';
import { StudentService } from '../../student/index.js';
import { IAM_AUDIT_ACTIONS, USER_ENTITY } from '../domain/audit-actions.js';
import { hashPassword, verifyPassword } from '../domain/password.js';
import { REFRESH_TOKEN_STORE, type RefreshTokenStore } from '../infrastructure/refresh-token.store.js';
import { ACCOUNT_COLUMNS, AuthService, type IssuedSession } from './auth.service.js';

const PROFILE_COLUMNS = { ...ACCOUNT_COLUMNS, phone: users.phone };

/**
 * The signed-in user's own account (US-1.12, CONTEXT D74): display name, phone and password. The
 * school record of a student is read here but written only by the center (US-1.14).
 */
@Injectable()
export class AccountService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly auth: AuthService,
    private readonly students: StudentService,
    private readonly audit: AuditService,
    @Inject(REFRESH_TOKEN_STORE) private readonly refreshTokens: RefreshTokenStore,
  ) {}

  async profile(user: AuthUser): Promise<MyProfile> {
    const [account] = await this.db.select(PROFILE_COLUMNS).from(users).where(eq(users.id, user.userId));
    if (!account?.isActive) throw new UnauthenticatedError();
    const schoolRecord = account.studentId === null ? null : await this.students.schoolRecord(account.studentId);
    return {
      id: account.id,
      email: account.email,
      fullName: account.fullName,
      phone: account.phone,
      role: account.role,
      companyId: account.companyId,
      schoolRecord,
    };
  }

  /** Fields left out keep their value; an empty phone clears it. No change, no audit entry. */
  async updateProfile(user: AuthUser, patch: UpdateMyProfileRequest): Promise<MyProfile> {
    await this.db.transaction(async (tx) => {
      const [before] = await tx.select(PROFILE_COLUMNS).from(users).where(eq(users.id, user.userId)).for('update');
      if (!before?.isActive) throw new UnauthenticatedError();
      const after = {
        fullName: patch.fullName ?? before.fullName,
        phone: patch.phone === undefined ? before.phone : patch.phone || null,
      };
      if (after.fullName === before.fullName && after.phone === before.phone) return;
      await tx.update(users).set(after).where(eq(users.id, user.userId));
      await this.audit.record(tx, {
        actor: userActor(user),
        action: IAM_AUDIT_ACTIONS.PROFILE_UPDATED,
        entity: USER_ENTITY,
        entityId: user.userId,
        before: { fullName: before.fullName, phone: before.phone },
        after,
      });
    });
    return this.profile(user);
  }

  /**
   * US-1.12 AC-2: checks the current password, stores the new one, ends every session of the user
   * (other devices included) and opens a fresh one for this client.
   */
  async changePassword(user: AuthUser, body: ChangePasswordRequest): Promise<IssuedSession> {
    const [account] = await this.db.select(ACCOUNT_COLUMNS).from(users).where(eq(users.id, user.userId));
    if (!account?.isActive || !account.passwordHash) throw new UnauthenticatedError();
    if (!(await verifyPassword(body.currentPassword, account.passwordHash))) throw new CurrentPasswordWrongError();
    const passwordHash = await hashPassword(body.newPassword);
    const checkedHash = account.passwordHash;
    const updated = await this.db.transaction(async (tx) => {
      // Only if the hash is still the one checked: two concurrent changes cannot both win.
      const [row] = await tx
        .update(users)
        // A reset link asked for earlier is no longer needed.
        .set({ passwordHash, passwordResetNonce: null })
        .where(and(eq(users.id, user.userId), eq(users.passwordHash, checkedHash)))
        .returning(ACCOUNT_COLUMNS);
      if (!row) throw new CurrentPasswordWrongError();
      await this.audit.record(tx, {
        actor: userActor(user),
        action: IAM_AUDIT_ACTIONS.PASSWORD_CHANGED,
        entity: USER_ENTITY,
        entityId: user.userId,
      });
      return row;
    });
    await this.refreshTokens.revokeAll(user.userId);
    return this.auth.issue(updated);
  }
}
