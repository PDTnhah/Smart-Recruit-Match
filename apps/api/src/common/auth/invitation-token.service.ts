import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { HR_INVITATION_TTL_DAYS, PASSWORD_RESET_TTL_MINUTES } from '@srm/shared';
import { z } from 'zod';
import { Clock } from '../clock/index.js';
import { type DomainError, InvitationInvalidError, ResetTokenInvalidError } from '../errors/index.js';

/**
 * What a one-time link is for. `invite` keeps the audience `hr-invite` of the first HR links, so
 * links already sent stay valid; student invitations use it too (US-1.14). Each purpose has its
 * own audience, and access tokens carry none, so no token passes for another kind (CONTEXT D74).
 */
export type LinkPurpose = 'invite' | 'password-reset';

const PURPOSES: Record<LinkPurpose, { audience: string; ttlSeconds: number; invalid: () => DomainError }> = {
  invite: {
    audience: 'hr-invite',
    ttlSeconds: HR_INVITATION_TTL_DAYS * 24 * 60 * 60,
    invalid: () => new InvitationInvalidError(),
  },
  'password-reset': {
    audience: 'password-reset',
    ttlSeconds: PASSWORD_RESET_TTL_MINUTES * 60,
    invalid: () => new ResetTokenInvalidError(),
  },
};

const ClaimsSchema = z.object({
  sub: z.string().regex(/^\d+$/),
  nonce: z.string().min(16),
});

export interface SignedInvitation {
  token: string;
  expiresAt: Date;
}

export interface InvitationClaims {
  userId: number;
  /** Must equal the account's current nonce of that purpose: a newer link replaces it (CONTEXT D29). */
  nonce: string;
}

/**
 * One-time link tokens: invitations (FR-3, CONTEXT D28, D29), valid 7 days, and password resets
 * (US-1.13, CONTEXT D74), valid 60 minutes from the Clock's now. HS256 with the access-token key.
 * The token carries a nonce stored on the account; using the link requires it to match and clears
 * it, so a newer link revokes earlier ones and each link works once.
 */
@Injectable()
export class InvitationTokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly clock: Clock,
  ) {}

  async sign(userId: number, nonce: string, purpose: LinkPurpose = 'invite'): Promise<SignedInvitation> {
    const { audience, ttlSeconds } = PURPOSES[purpose];
    const iat = Math.floor(this.clock.now().getTime() / 1000);
    const exp = iat + ttlSeconds;
    const token = await this.jwt.signAsync({ sub: String(userId), aud: audience, nonce, iat, exp }, { algorithm: 'HS256' });
    return { token, expiresAt: new Date(exp * 1000) };
  }

  /** The user and nonce. A bad signature, expiry, other audience or malformed claims: 422. */
  async verify(token: string, purpose: LinkPurpose = 'invite'): Promise<InvitationClaims> {
    const { audience, invalid } = PURPOSES[purpose];
    let payload: Record<string, unknown>;
    try {
      payload = await this.jwt.verifyAsync<Record<string, unknown>>(token, {
        algorithms: ['HS256'],
        audience,
        clockTimestamp: Math.floor(this.clock.now().getTime() / 1000),
      });
    } catch {
      throw invalid();
    }
    const claims = ClaimsSchema.safeParse(payload);
    if (!claims.success) throw invalid();
    return { userId: Number(claims.data.sub), nonce: claims.data.nonce };
  }
}
