/** Why ADMIN may not lock this account (US-1.15), or null when it may. */
export type LockRefusal = 'SELF' | 'LAST_ADMIN';

/**
 * US-1.15 AC-3: an ADMIN never locks themself, and the last active ADMIN stays active, so the
 * system always keeps someone able to unlock accounts. `activeAdminIds` are the ADMIN accounts
 * active now, read under lock in the caller's transaction.
 */
export function lockRefusal(
  actorUserId: number | null,
  target: { id: number; role: string },
  activeAdminIds: readonly number[],
): LockRefusal | null {
  if (actorUserId === target.id) return 'SELF';
  if (target.role === 'ADMIN' && activeAdminIds.every((id) => id === target.id)) return 'LAST_ADMIN';
  return null;
}
