import type { AccountStatus } from '@srm/shared';

/** PENDING: no password yet; ACTIVE: can log in; LOCKED: deactivated (US-1.14, US-1.15). */
export function accountStatusOf(account: { isActive: boolean; passwordHash: string | null }): AccountStatus {
  if (!account.isActive) return 'LOCKED';
  return account.passwordHash === null ? 'PENDING' : 'ACTIVE';
}
