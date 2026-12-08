import type { AccountStatus } from '@srm/shared';
import { and, eq, isNotNull, isNull, type SQL } from 'drizzle-orm';
import { users } from '../../../db/schema/index.js';

/** `users` rows in this state (the SQL side of `accountStatusOf`). */
export function accountStatusWhere(status: AccountStatus): SQL {
  switch (status) {
    case 'LOCKED':
      return eq(users.isActive, false);
    case 'PENDING':
      return and(eq(users.isActive, true), isNull(users.passwordHash)) as SQL;
    case 'ACTIVE':
      return and(eq(users.isActive, true), isNotNull(users.passwordHash)) as SQL;
  }
}

/** `query` as a literal LIKE pattern: `%`, `_` and the escape character match themselves. */
export function likePattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}
