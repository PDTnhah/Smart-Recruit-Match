import { createHash, randomBytes } from 'node:crypto';
import type { Redis } from 'ioredis';

// Refresh tokens (CONTEXT D25): 32 random bytes handed to the client in a cookie. Redis keeps only
// the SHA-256 of the token, under `auth:refresh:{sha256}`, with `{userId}:{generation}` as value.
// The hashes of one user's tokens are also listed in the set `auth:user-sessions:{userId}`, so a
// password change, a reset or a locked account ends every session of the user at once (CONTEXT
// D74). `revokeAll` also bumps the user's generation `auth:user-session-gen:{userId}`: a token of
// an older generation is refused, which ends tokens missing from the set (issued before it
// existed) and a refresh that was half-way when the sessions were revoked.

export const REFRESH_TOKEN_STORE = Symbol('REFRESH_TOKEN_STORE');

/** What a consumed refresh token proves: its user, and the session generation it was issued in. */
export interface RefreshGrant {
  userId: number;
  generation: number;
}

export interface RefreshTokenStore {
  readonly ttlSeconds: number;
  /**
   * Creates a new token for the user. With `generation` (a rotation), returns null when the
   * user's sessions were revoked since that generation.
   */
  issue(userId: number, generation?: number): Promise<string | null>;
  /** Atomically removes the token; null if unknown, used, revoked, of an older generation or expired. */
  consume(token: string): Promise<RefreshGrant | null>;
  revoke(token: string): Promise<void>;
  /** Revokes every refresh token of the user. */
  revokeAll(userId: number): Promise<void>;
}

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

const KEY_PREFIX = 'auth:refresh:';
const SESSIONS_PREFIX = 'auth:user-sessions:';
const GENERATION_PREFIX = 'auth:user-session-gen:';

function hashOf(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function userSessionsKey(userId: number): string {
  return `${SESSIONS_PREFIX}${userId}`;
}

function generationKey(userId: number): string {
  return `${GENERATION_PREFIX}${userId}`;
}

/**
 * KEYS: token, sessions set, generation. ARGV: user id, TTL, token hash, expected generation ('' =
 * current). Returns 0 when the expected generation is no longer current.
 */
const ISSUE_SCRIPT = `
local current = redis.call('GET', KEYS[3]) or '0'
if ARGV[4] ~= '' and ARGV[4] ~= current then return 0 end
redis.call('SET', KEYS[1], ARGV[1] .. ':' .. current, 'EX', ARGV[2])
redis.call('SADD', KEYS[2], ARGV[3])
redis.call('EXPIRE', KEYS[2], ARGV[2])
return 1
`;

/**
 * KEYS: token. ARGV: sessions prefix, generation prefix, token hash. Returns { userId, generation }
 * or nil. A value without generation was issued before generations existed: generation 0.
 */
const CONSUME_SCRIPT = `
local value = redis.call('GETDEL', KEYS[1])
if not value then return nil end
local sep = string.find(value, ':', 1, true)
local userId = value
local generation = '0'
if sep then
  userId = string.sub(value, 1, sep - 1)
  generation = string.sub(value, sep + 1)
end
redis.call('SREM', ARGV[1] .. userId, ARGV[3])
local current = redis.call('GET', ARGV[2] .. userId) or '0'
if current ~= generation then return nil end
return { userId, generation }
`;

/**
 * KEYS: sessions set, generation. ARGV: token key prefix. Deletes every token listed in the set,
 * then the set, and bumps the generation, in one step: a refresh cannot slip between. The
 * generation key has no TTL: a token outliving it would otherwise be refused by mistake.
 */
const REVOKE_ALL_SCRIPT = `
local hashes = redis.call('SMEMBERS', KEYS[1])
for _, hash in ipairs(hashes) do
  redis.call('DEL', ARGV[1] .. hash)
end
redis.call('DEL', KEYS[1])
redis.call('INCR', KEYS[2])
return #hashes
`;

export class RedisRefreshTokenStore implements RefreshTokenStore {
  constructor(
    private readonly redis: Redis,
    readonly ttlSeconds: number,
  ) {}

  async issue(userId: number, generation?: number): Promise<string | null> {
    const token = randomBytes(32).toString('base64url');
    const issued = await this.redis.eval(
      ISSUE_SCRIPT,
      3,
      `${KEY_PREFIX}${hashOf(token)}`,
      userSessionsKey(userId),
      generationKey(userId),
      String(userId),
      String(this.ttlSeconds),
      hashOf(token),
      generation === undefined ? '' : String(generation),
    );
    return issued === 1 ? token : null;
  }

  async consume(token: string): Promise<RefreshGrant | null> {
    if (!TOKEN_PATTERN.test(token)) return null;
    // GETDEL: of two concurrent refreshes with the same token, exactly one wins.
    const result = await this.redis.eval(
      CONSUME_SCRIPT,
      1,
      `${KEY_PREFIX}${hashOf(token)}`,
      SESSIONS_PREFIX,
      GENERATION_PREFIX,
      hashOf(token),
    );
    if (!Array.isArray(result)) return null;
    const userId = Number(result[0]);
    const generation = Number(result[1]);
    if (!Number.isSafeInteger(userId) || !Number.isSafeInteger(generation)) return null;
    return { userId, generation };
  }

  async revoke(token: string): Promise<void> {
    if (!TOKEN_PATTERN.test(token)) return;
    const value = await this.redis.getdel(`${KEY_PREFIX}${hashOf(token)}`);
    const userId = Number(value?.split(':', 1)[0]);
    if (value !== null && Number.isSafeInteger(userId)) await this.redis.srem(userSessionsKey(userId), hashOf(token));
  }

  async revokeAll(userId: number): Promise<void> {
    await this.redis.eval(REVOKE_ALL_SCRIPT, 2, userSessionsKey(userId), generationKey(userId), KEY_PREFIX);
  }
}
