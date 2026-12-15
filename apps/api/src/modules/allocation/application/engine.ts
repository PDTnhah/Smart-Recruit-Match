import type { AllocationAlgorithm } from '@srm/shared';
import {
  type AllocationResult,
  checkOptimality,
  checkStability,
  deferredAcceptance,
  type GlobalAssignmentInput,
  type GlobalAssignmentResult,
  globalAssignment,
} from '../domain/index.js';

/**
 * An engine a round can run (US-5.2 AC-4, US-5.9): Deferred Acceptance of US-5.1 (AD-7) or the
 * global assignment (CONTEXT D77). Injected, so a test can put a faulty one in its place and see the
 * check refuse the result.
 */
export interface AllocationEngine {
  allocate(input: GlobalAssignmentInput): AllocationResult | GlobalAssignmentResult;
}

/** One engine per `campaigns.config.allocation_algorithm`. */
export type AllocationEngines = Readonly<Record<AllocationAlgorithm, AllocationEngine>>;

export const ALLOCATION_ENGINES = Symbol('ALLOCATION_ENGINES');

export const DEFERRED_ACCEPTANCE_ENGINE: AllocationEngine = { allocate: deferredAcceptance };

export const GLOBAL_OPTIMIZATION_ENGINE: AllocationEngine = { allocate: globalAssignment };

/** The checks after every run (AGENTS › Invariant 9): violations, empty when the result holds. */
export function verifyEngineResult(
  algorithm: AllocationAlgorithm,
  input: GlobalAssignmentInput,
  result: AllocationResult | GlobalAssignmentResult,
): readonly unknown[] {
  if (algorithm === 'DEFERRED_ACCEPTANCE') return checkStability(input, result).violations;
  // An engine that returns no prices proves nothing: every pair counts as underpriced.
  const duals = 'duals' in result ? result.duals : { students: new Map(), jds: new Map(), demotedJds: new Map() };
  return checkOptimality(input, result, duals).violations;
}
