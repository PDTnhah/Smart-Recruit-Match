// The contract every allocation engine checks before it runs (US-5.1, US-5.9): seat counts are
// non-negative integers, no student lists a JD twice, and `compareAt` can rank every listed pair.

import { assertCapacity } from './capacity.js';
import { InvalidAllocationInputError } from './errors.js';
import type { AllocationInput, JdId } from './types.js';

/** Throws `InvalidAllocationInputError`; returns nothing when the input is well formed. */
export function validateAllocationInput({ preferences, capacity, compareAt }: AllocationInput): void {
  assertCapacity(capacity);
  for (const [student, jds] of preferences) {
    const seen = new Set<JdId>();
    for (const jd of jds) {
      if (seen.has(jd)) throw new InvalidAllocationInputError(`student ${student} lists JD ${jd} twice`);
      seen.add(jd);
      // Lets compareAt reject a pair it cannot rank (buildCompareAt: no rank key) before any work.
      if (compareAt(jd, student, student) !== 0) {
        throw new InvalidAllocationInputError(`compareAt(${jd}, ${student}, ${student}) must be 0`);
      }
    }
  }
}
