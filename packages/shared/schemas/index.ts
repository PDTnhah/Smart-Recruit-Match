import { z } from 'zod';

export * from './roles.js';
export * from './errors.js';
export * from './common.js';
export * from './audit.js';
export * from './auth.js';
export * from './account.js';
export * from './student-roster.js';
export * from './portal.js';
export * from './campaign.js';
export * from './files.js';
export * from './company.js';
export * from './job-description.js';
export * from './consent.js';
export * from './cv.js';
export * from './student-campaign.js';
export * from './notification.js';
export * from './skill.js';
export * from './matching.js';
export * from './majors.js';
export * from './exam-blueprint.js';
export * from './exam-session.js';
export * from './exam-result.js';
export * from './manual-grading.js';
export * from './appeal.js';
export * from './cv-trust.js';
export * from './question-review.js';
export * from './bank-question.js';
export * from './manual-question.js';
export * from './allocation.js';
export * from './supplementary-round.js';
export * from './review.js';
export * from './interview.js';
export * from './reporting.js';

/** Global route prefix of the Core Backend; the web client builds API URLs from it. */
export const API_PREFIX = 'api';

/** Body of `GET /api/health` (shape produced by @nestjs/terminus). */
export const HealthCheckSchema = z.object({
  status: z.enum(['ok', 'error', 'shutting_down']),
  info: z.record(z.string(), z.unknown()).optional(),
  error: z.record(z.string(), z.unknown()).optional(),
  details: z.record(z.string(), z.unknown()).optional(),
});

export type HealthCheck = z.infer<typeof HealthCheckSchema>;
