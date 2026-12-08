import { Injectable } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';
import { auditLogs } from '../../../db/schema/index.js';
import type { Database, DbTx } from '../../../db/types.js';
import { AUDIT_ACTION_TRANSITION, type AuditEntry } from '../domain/audit-entry.js';

/** A state change `transitionTo` recorded (AD-8). */
export interface AuditTransition {
  from: string;
  to: string;
  at: Date;
}

@Injectable()
export class AuditService {
  /**
   * Appends one entry using the caller's transaction, so the entry commits or rolls back together
   * with the change it records (AD-8, BR-10). Entries are never updated or deleted.
   */
  async record(tx: DbTx, entry: AuditEntry): Promise<void> {
    await tx.insert(auditLogs).values({
      actorKind: entry.actor.kind,
      actorId: entry.actor.kind === 'USER' ? entry.actor.userId : null,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      before: entry.before ?? null,
      after: entry.after ?? null,
      reason: entry.reason ?? null,
    });
  }

  /**
   * Every state change of one record, oldest first (by time, then entry id), as `transitionTo`
   * wrote them; e.g. the phases of a campaign for its close report (US-6.5 AC-3). Reads with `db`,
   * which may be the caller's transaction.
   */
  async transitionsOf(db: Database | DbTx, entity: string, entityId: number): Promise<AuditTransition[]> {
    const rows = await db
      .select({ before: auditLogs.before, after: auditLogs.after, at: auditLogs.at })
      .from(auditLogs)
      .where(and(eq(auditLogs.entity, entity), eq(auditLogs.entityId, entityId), eq(auditLogs.action, AUDIT_ACTION_TRANSITION)))
      .orderBy(asc(auditLogs.at), asc(auditLogs.id));
    return rows.flatMap(({ before, after, at }) =>
      typeof before?.status === 'string' && typeof after?.status === 'string' ? [{ from: before.status, to: after.status, at }] : [],
    );
  }
}
