# Fixture: deliberate module-boundary violations

Not compiled, linted or tested. `pnpm depcruise:fixture` runs dependency-cruiser on this folder and
expects every rule to fire:

- `modules/alpha/domain/scoring.ts` imports `@nestjs/common` and `drizzle-orm` → `domain-no-framework`.
- `modules/alpha/application/alpha.service.ts` imports `modules/beta/application/beta.service.ts`
  directly instead of `modules/beta/index.ts` → `no-cross-module-internals`.
- `modules/allocation/domain/engine.ts` imports `node:fs` → `allocation-domain-self-contained` (US-5.1).
- `modules/reporting/application/report.service.ts` imports `modules/aigateway/index.ts` and
  `db/schema/cvs.ts` → `reporting-no-ai-no-tables` (US-6.1): even the public entry of the AI gateway
  is off limits, and reporting reads no table.
