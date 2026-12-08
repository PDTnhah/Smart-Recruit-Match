import { randomBytes } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { type HrAccount, type HrAccountList, type HrInvitation, invitationPath, type InviteHrRequest } from '@srm/shared';
import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import { InvitationTokenService } from '../../../common/auth/index.js';
import { EmailTakenError, InvitationInvalidError } from '../../../common/errors/index.js';
import { emitSafely } from '../../../common/events/index.js';
import { uniqueViolation } from '../../../db/errors.js';
import { users } from '../../../db/schema/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database } from '../../../db/types.js';
import { type Actor, AuditService } from '../../audit/index.js';
import { IAM_AUDIT_ACTIONS, USER_ENTITY } from '../domain/audit-actions.js';
import { HR_INVITED, type HrInvitedEvent, STUDENT_INVITED, type StudentInvitedEvent } from '../domain/events.js';
import { hashPassword } from '../domain/password.js';
import { ACCOUNT_COLUMNS, type AccountRow, AuthService, type IssuedSession } from './auth.service.js';

export interface InviteHrInput extends InviteHrRequest {
  companyId: number;
}

/** Roles that join by invitation and set their own password: HR (US-1.5), STUDENT (US-1.14). */
const INVITED_ROLES = ['HR', 'STUDENT'] as const;

/**
 * Accounts by invitation: HR (FR-3, US-1.5 AC-2, AC-3, CONTEXT D28, D29) and students created
 * from the roster (US-1.14, CONTEXT D74). The company module checks
 * the company and calls `invite`; the HR accepts with the token and sets a password. Every
 * invitation stores a fresh nonce that its token carries: a re-invite replaces the nonce, so
 * earlier links stop working, and accepting clears it in the same statement that sets the
 * password, so a token works once even when two requests race.
 */
@Injectable()
export class InvitationService {
  private readonly logger = new Logger(InvitationService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly tokens: InvitationTokenService,
    private readonly audit: AuditService,
    private readonly auth: AuthService,
    private readonly events: EventEmitter2,
  ) {}

  /**
   * Creates an HR account without a password, or issues a new link for one that has not accepted
   * yet in the same company (its name is updated to the one sent). Any other existing account
   * with the email: 409 EMAIL_TAKEN.
   */
  async invite(actor: Actor, input: InviteHrInput): Promise<HrInvitation> {
    const invitationNonce = randomBytes(24).toString('base64url');
    let account: AccountRow;
    try {
      account = await this.db.transaction(async (tx) => {
        const [existing] = await tx
          .select(ACCOUNT_COLUMNS)
          .from(users)
          .where(eq(users.email, input.email))
          .for('update');
        if (existing) {
          if (!isPendingHrOf(existing, input.companyId)) throw new EmailTakenError();
          const [reinvited] = await tx
            .update(users)
            .set({ fullName: input.fullName, invitationNonce })
            .where(eq(users.id, existing.id))
            .returning(ACCOUNT_COLUMNS);
          if (!reinvited) throw new Error(`update of users ${existing.id} returned no row`);
          await this.audit.record(tx, {
            actor,
            action: IAM_AUDIT_ACTIONS.HR_REINVITED,
            entity: USER_ENTITY,
            entityId: existing.id,
            before: { fullName: existing.fullName },
            after: { role: 'HR', companyId: input.companyId, fullName: input.fullName },
          });
          return reinvited;
        }
        const [created] = await tx
          .insert(users)
          .values({
            email: input.email,
            fullName: input.fullName,
            role: 'HR',
            companyId: input.companyId,
            invitationNonce,
          })
          .returning(ACCOUNT_COLUMNS);
        if (!created) throw new Error('insert into users returned no row');
        await this.audit.record(tx, {
          actor,
          action: IAM_AUDIT_ACTIONS.HR_INVITED,
          entity: USER_ENTITY,
          entityId: created.id,
          after: { role: 'HR', companyId: input.companyId, fullName: input.fullName },
        });
        return created;
      });
    } catch (error) {
      // Two invitations of the same new email at once: the loser hits the unique constraint.
      if (uniqueViolation(error) === 'users_email_unique') throw new EmailTakenError();
      throw error;
    }

    const signed = await this.tokens.sign(account.id, invitationNonce);
    const invitation: HrInvitation = {
      account: toHrAccount(account),
      invitationPath: invitationPath(signed.token),
      expiresAt: signed.expiresAt.toISOString(),
    };
    this.emitHrInvited(account, input.companyId, invitation);
    return invitation;
  }

  /**
   * A fresh link for an account still waiting to set its password (HR or STUDENT): a new nonce, so
   * earlier links stop working, and a new email. False, and nothing written, for any other account
   * (US-1.13 forgot-password on a pending account, US-1.14 "gửi lại link").
   */
  async reissue(actor: Actor, userId: number): Promise<boolean> {
    const invitationNonce = randomBytes(24).toString('base64url');
    const account = await this.db.transaction(async (tx) => {
      const [updated] = await tx
        .update(users)
        .set({ invitationNonce })
        .where(
          and(
            eq(users.id, userId),
            inArray(users.role, [...INVITED_ROLES]),
            eq(users.isActive, true),
            isNull(users.passwordHash),
          ),
        )
        .returning(ACCOUNT_COLUMNS);
      if (!updated) return null;
      await this.audit.record(tx, {
        actor,
        action: updated.role === 'HR' ? IAM_AUDIT_ACTIONS.HR_REINVITED : IAM_AUDIT_ACTIONS.STUDENT_REINVITED,
        entity: USER_ENTITY,
        entityId: userId,
      });
      return updated;
    });
    if (!account) return false;
    if (account.role === 'HR' && account.companyId !== null) {
      const signed = await this.tokens.sign(account.id, invitationNonce);
      this.emitHrInvited(account, account.companyId, {
        invitationPath: invitationPath(signed.token),
        expiresAt: signed.expiresAt.toISOString(),
      });
    } else {
      this.emitStudentInvited(account.id);
    }
    return true;
  }

  /** After the student account commits (US-1.14): the email asks iam for the link when sent. */
  emitStudentInvited(userId: number): void {
    emitSafely(this.events, this.logger, STUDENT_INVITED, { userId } satisfies StudentInvitedEvent);
  }

  private emitHrInvited(
    account: AccountRow,
    companyId: number,
    link: { invitationPath: string; expiresAt: string },
  ): void {
    emitSafely(this.events, this.logger, HR_INVITED, {
      userId: account.id,
      companyId,
      email: account.email,
      fullName: account.fullName,
      invitationPath: link.invitationPath,
      expiresAt: link.expiresAt,
    } satisfies HrInvitedEvent);
  }

  /**
   * AC-3: sets the password and logs the invited HR or student in. Used, replaced, expired or
   * forged tokens: 422.
   */
  async accept(token: string, password: string): Promise<IssuedSession> {
    const { userId, nonce } = await this.tokens.verify(token);
    const passwordHash = await hashPassword(password);
    const account = await this.db.transaction(async (tx) => {
      // Only the latest invitation matches; clearing the nonce makes the token single-use, also
      // when two requests race.
      const [updated] = await tx
        .update(users)
        .set({ passwordHash, invitationNonce: null })
        .where(
          and(
            eq(users.id, userId),
            inArray(users.role, [...INVITED_ROLES]),
            eq(users.isActive, true),
            isNull(users.passwordHash),
            eq(users.invitationNonce, nonce),
          ),
        )
        .returning(ACCOUNT_COLUMNS);
      if (!updated) throw new InvitationInvalidError();
      await this.audit.record(tx, {
        actor: { kind: 'USER', userId },
        action: updated.role === 'HR' ? IAM_AUDIT_ACTIONS.HR_INVITATION_ACCEPTED : IAM_AUDIT_ACTIONS.STUDENT_ACTIVATED,
        entity: USER_ENTITY,
        entityId: userId,
      });
      return updated;
    });
    return this.auth.issue(account);
  }

  /**
   * A freshly signed link to the account's current invitation, for the invitation email (US-1.7,
   * CONTEXT D31). It carries the current nonce, so it is always the newest invitation, and it is
   * valid 7 days from now. Null when there is nothing to accept: not a pending HR account (already
   * accepted, deactivated) or no invitation nonce. HR and STUDENT alike.
   */
  async currentInvitationLink(userId: number): Promise<{ invitationPath: string; expiresAt: string } | null> {
    const [account] = await this.db
      .select({ ...ACCOUNT_COLUMNS, invitationNonce: users.invitationNonce })
      .from(users)
      .where(eq(users.id, userId));
    const invited = (INVITED_ROLES as readonly string[]).includes(account?.role ?? '');
    if (!account?.invitationNonce || !invited || !account.isActive || account.passwordHash !== null) {
      return null;
    }
    const signed = await this.tokens.sign(account.id, account.invitationNonce);
    return { invitationPath: invitationPath(signed.token), expiresAt: signed.expiresAt.toISOString() };
  }

  /** HR accounts of a company, oldest first; PENDING until the invitation is accepted. */
  async listHrAccounts(companyId: number): Promise<HrAccountList> {
    const rows = await this.db
      .select(ACCOUNT_COLUMNS)
      .from(users)
      .where(and(eq(users.role, 'HR'), eq(users.companyId, companyId)))
      .orderBy(asc(users.id));
    return { items: rows.map(toHrAccount) };
  }
}

function isPendingHrOf(account: AccountRow, companyId: number): boolean {
  return account.role === 'HR' && account.companyId === companyId && account.isActive && account.passwordHash === null;
}

function toHrAccount(account: AccountRow): HrAccount {
  return {
    id: account.id,
    email: account.email,
    fullName: account.fullName,
    status: account.passwordHash === null ? 'PENDING' : 'ACTIVE',
  };
}
