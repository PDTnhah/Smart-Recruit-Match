import type { DbTx } from '../../../db/types.js';

/**
 * A hook of the threshold sweep (US-4.4 AC-14, CONTEXT D53): sessions whose preference must not
 * turn BELOW_THRESHOLD yet. US-4.6 provides `AppealHolds` (CONTEXT D69): an open appeal, an open
 * report of a question of the paper, a retired question not regraded yet, an empty part waiting for
 * CENTER. The allocation round waits for them too (US-5.2 AC-6).
 */
export interface ThresholdHolds {
  /** The sessions among `sessionIds` to leave as they are on this run; read in `tx` when given. */
  heldSessionIds(sessionIds: readonly number[], options?: { tx?: DbTx }): Promise<Set<number>>;
}

/** Injection token of ThresholdHolds. */
export const THRESHOLD_HOLDS = Symbol('THRESHOLD_HOLDS');

/** Holds nothing back. */
export const NO_THRESHOLD_HOLDS: ThresholdHolds = {
  heldSessionIds: () => Promise.resolve(new Set<number>()),
};
