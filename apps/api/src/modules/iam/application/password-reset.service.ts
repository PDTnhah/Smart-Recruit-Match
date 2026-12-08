import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { resetPasswordPath } from '@srm/shared';
import { and, eq, isNotNull } from 'drizzle-orm';
import type { Redis } from 'ioredis';
import { InvitationTokenService } from '../../../common/auth/index.js';
import { ResetTokenInvalidError } from '../../../common/errors/index.js';
import { emitSafely } from '../../../common/events/index.js';
import { users } from '../../../db/schema/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database } from '../../../db/types.js';
import { REDIS } from '../../../redis/redis.module.js';
import { AuditService, SYSTEM_ACTOR } from '../../audit/index.js';
import { IAM_AUDIT_ACTIONS, USER_ENTITY } from '../domain/audit-actions.js';
import { PASSWORD_RESET_REQUESTED, type PasswordResetRequestedEvent } from '../domain/events.js';
import { hashPassword } from '../domain/password.js';
import { REFRESH_TOKEN_STORE, type RefreshTokenStore } from '../infrastructure/refresh-token.store.js';
import { ACCOUNT_COLUMNS } from './auth.service.js';
import { InvitationService } from './invitation.service.js';

/** One request per email in this many seconds; later ones are dropped silently. */
export const RESET_REQUEST_WINDOW_SECONDS = 60;

export const resetThrottleKey = (email: string) =>
  `auth:reset-throttle:${createHash('sha256').update(email).digest('hex')}`;

/**
 * Forgotten passwords (US-1.13, CONTEXT D74). A request stores a fresh nonce on the account and
 * queues an email; the email worker signs the link when sending (as invitations, CONTEXT D32), so
 * no live token is stored. Resetting needs the nonce of the newest request and clears it, so a
 * link works once, and ends every session of the account.
 */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    @Inject(REDIS) private readonly redis: Redis,
    private readonly tokens: InvitationTokenService,
    private readonly invitations: InvitationService,
    private readonly audit: AuditService,
    private readonly events: EventEmitter2,
    @Inject(REFRESH_TOKEN_STORE) private readonly refreshTokens: RefreshTokenStore,
  ) {}

  /**
   * AC-1: the caller always gets 204, whatever happens here, so the answer tells nothing about
   * which emails have an account. An active account with a password gets a reset email; one still
   * waiting for its invitation gets the invitation again; anything else gets nothing.
   */
  async request(email: string): Promise<void> {
    // SET NX: of many requests for one email within the window, only the first goes on.
    const first = await this.redis.set(resetThrottleKey(email), '1', 'EX', RESET_REQUEST_WINDOW_SECONDS, 'NX');
    if (first !== 'OK') return;
    const [account] = await this.db.select(ACCOUNT_COLUMNS).from(users).where(eq(users.email, email));
    if (!account?.isActive) return;
    if (account.passwordHash === null) {
      await this.invitations.reissue(SYSTEM_ACTOR, account.id);
      return;
    }
    const passwordResetNonce = randomBytes(24).toString('base64url');
    await this.db.transaction(async (tx) => {
      await tx.update(users).set({ passwordResetNonce }).where(eq(users.id, account.id));
      await this.audit.record(tx, {
        actor: SYSTEM_ACTOR,
        action: IAM_AUDIT_ACTIONS.PASSWORD_RESET_REQUESTED,
        entity: USER_ENTITY,
        entityId: account.id,
      });
    });
    emitSafely(this.events, this.logger, PASSWORD_RESET_REQUESTED, {
      userId: account.id,
    } satisfies PasswordResetRequestedEvent);
  }

  /** AC-2: sets the new password. Used, replaced, expired or forged links: 422 RESET_TOKEN_INVALID. */
  async reset(token: string, password: string): Promise<void> {
    const { userId, nonce } = await this.tokens.verify(token, 'password-reset');
    const passwordHash = await hashPassword(password);
    await this.db.transaction(async (tx) => {
      // Matching the newest nonce and clearing it in one statement: a link works once, even raced.
      const [updated] = await tx
        .update(users)
        .set({ passwordHash, passwordResetNonce: null })
        .where(
          and(
            eq(users.id, userId),
            eq(users.isActive, true),
            isNotNull(users.passwordHash),
            eq(users.passwordResetNonce, nonce),
          ),
        )
        .returning({ id: users.id });
      if (!updated) throw new ResetTokenInvalidError();
      await this.audit.record(tx, {
        actor: { kind: 'USER', userId },
        action: IAM_AUDIT_ACTIONS.PASSWORD_RESET,
        entity: USER_ENTITY,
        entityId: userId,
      });
    });
    await this.refreshTokens.revokeAll(userId);
  }

  /**
   * A freshly signed link to the account's newest reset request, for the email (valid 60 minutes
   * from now); null when there is none to use any more (reset done, account locked).
   */
  async currentResetLink(userId: number): Promise<{ invitationPath: string; expiresAt: string } | null> {
    const [account] = await this.db
      .select({ ...ACCOUNT_COLUMNS, passwordResetNonce: users.passwordResetNonce })
      .from(users)
      .where(eq(users.id, userId));
    if (!account?.passwordResetNonce || !account.isActive || account.passwordHash === null) return null;
    const signed = await this.tokens.sign(account.id, account.passwordResetNonce, 'password-reset');
    return { invitationPath: resetPasswordPath(signed.token), expiresAt: signed.expiresAt.toISOString() };
  }
}
