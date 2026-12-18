// What the close report keeps of a published round (US-6.5 AC-2, AC-3, BR-17): the pairs its
// nominations leave unstable, manual adjustments included (BR-10), and the AI results it rests on.
// Pure, like the rest of the engine (AGENTS › Invariant 9).

import { checkStability } from './check-stability.js';
import { compareCodeUnits } from './compare.js';
import { type AiProvenance, type AllocationInputSnapshot, snapshotToEngineInput } from './snapshot.js';
import type { JdId, StudentId } from './types.js';

/**
 * Blocking pairs of the nominations as published, against the round's own snapshot. The engine's
 * result has none (Invariant 9); a manual adjustment may add some, and each one counts.
 */
export function countBlockingPairs(snapshot: AllocationInputSnapshot, held: ReadonlyMap<JdId, readonly StudentId[]>): number {
  return checkStability(snapshotToEngineInput(snapshot), { held }).violations.filter((violation) => violation.type === 'BLOCKING_PAIR')
    .length;
}

/** Σ S_final ×100 of the nominations as they stand, read from the snapshot's pairs (US-5.9 AC-7). */
export function totalSFinal(snapshot: AllocationInputSnapshot, held: ReadonlyMap<JdId, readonly StudentId[]>): number {
  const sFinalAt = new Map(snapshot.pairs.map((pair) => [`${pair.jdId}:${pair.studentId}`, pair.rankKey.sFinal]));
  let total = 0;
  for (const [jdId, students] of held) for (const student of students) total += sFinalAt.get(`${jdId}:${student}`) ?? 0;
  return total;
}

/** Every model and prompt version S_cv and S_test of the rounds came from, distinct, by model then prompt. */
export function aiProvenanceOf(snapshots: readonly AllocationInputSnapshot[]): AiProvenance[] {
  const seen = new Map<string, AiProvenance>();
  for (const snapshot of snapshots) {
    for (const pair of snapshot.pairs) {
      for (const item of [...(pair.matching ? [pair.matching] : []), ...pair.grading]) {
        seen.set(`${item.model}\u0000${item.promptVersion}`, { model: item.model, promptVersion: item.promptVersion });
      }
    }
  }
  return [...seen.values()].sort((a, b) => compareCodeUnits(a.model, b.model) || compareCodeUnits(a.promptVersion, b.promptVersion));
}
