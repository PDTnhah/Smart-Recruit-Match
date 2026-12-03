// Public entry of the audit module (CONTEXT D22): other code imports only from here.
export { AuditModule } from './audit.module.js';
export { AuditService, type AuditTransition } from './application/audit.service.js';
export { SYSTEM_ACTOR, type Actor, userActor } from './domain/actor.js';
export { AUDIT_ACTION_TRANSITION, type AuditEntry } from './domain/audit-entry.js';
