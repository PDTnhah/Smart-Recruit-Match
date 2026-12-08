import { sql } from 'drizzle-orm';
import type { Pool } from 'pg';
import type { DbTx } from '../../db/types.js';

/**
 * Keys of the PostgreSQL advisory locks held by scheduled jobs (ARCHITECTURE › Tác vụ định kỳ).
 * One key per job, so two jobs never block each other; later jobs append here.
 */
export const ADVISORY_LOCK_KEYS = {
  /** Campaign phase changes by deadline (US-1.4). */
  CAMPAIGN_PHASE: 1_401,
  /** Deadline reminders (US-1.7). */
  DEADLINE_REMINDER: 1_701,
  /**
   * First key of the two-key transaction lock `pg_advisory_xact_lock(1_702, hashtext(userId))` that
   * orders HR invitation emails of one user (US-1.7). PostgreSQL keeps one-key and two-key locks apart.
   */
  HR_INVITATION_EMAIL: 1_702,
  /**
   * Transaction lock `pg_advisory_xact_lock(2_505)` taken by every ADMIN change to the names and
   * aliases of the skill catalogue (US-2.5), so the check that their keys stay distinct cannot race.
   */
  SKILL_CATALOGUE: 2_505,
  /**
   * First key of `pg_advisory_xact_lock(3_303, hashtext(studentId))`, taken by every change to a
   * student's preference list (US-3.3, CONTEXT D47): two saves, or a save and the auto-assignment
   * of Q6, run one after the other, even before the student has a row to lock.
   */
  STUDENT_PREFERENCES: 3_303,
  /** Sweep of Q6 over the campaigns in TESTING (US-3.3). */
  PREFERENCE_AUTO_ASSIGN: 3_304,
  /** Sweep scoring the chosen pairs without S_cv (US-3.7, CONTEXT D73). */
  PREFERENCE_SCORING: 3_305,
  /**
   * First key of `pg_advisory_xact_lock(3_401, hashtext(jdId))`, taken by each recount of a JD's
   * preferences (US-3.4, CONTEXT D48): two recounts of one JD write Redis one after the other, so
   * the last write has read every commit before it.
   */
  JD_COMPETITION: 3_401,
  /**
   * First key of `pg_advisory_xact_lock(4_101, hashtext(jdId))`, taken by every change to the
   * question bank of a JD (US-4.1, CONTEXT D49): its creation, its blueprint and the start of a
   * generation run happen one after the other, even before the bank has a row to lock.
   */
  QUESTION_BANK: 4_101,
  /** Sweep of the exam room: expired sessions and tests not taken by `testing_end` (US-4.3, CONTEXT D51). */
  EXAM_SWEEP: 4_301,
  /**
   * Sweep of grading (US-4.4, CONTEXT D53): multiple-choice backfill, essay jobs of the campaigns
   * past `testing_end`, stale runs and the results ready to publish.
   */
  GRADING_SWEEP: 4_401,
  /** Preferences below θ_test once the appeal window has passed (US-4.4 AC-14). */
  GRADING_THRESHOLD: 4_402,
  /**
   * First key of `pg_advisory_xact_lock(4_403, hashtext(campaignId))`, taken by every essay
   * dispatch of a campaign (US-4.4 AC-2): the sweep and CENTER's button never pick the same sessions.
   */
  ESSAY_GRADING: 4_403,
  /** Sweep of regrading (US-4.6 AC-6): published papers with a retired question not left out yet. */
  EXAM_REGRADE: 4_601,
  /** Sweep of part C (US-4.8, CONTEXT D57): drafting and checking jobs, stale rows. */
  CV_VERIFICATION_SWEEP: 4_801,
  /** HR's review deadline: reminders and overdue notices (US-5.3 AC-10). */
  REVIEW_SLA: 5_301,
  /**
   * First key of `pg_advisory_xact_lock(5_401, hashtext(jdId))`, taken by every change to the places
   * of a JD (US-5.4, BR-14, BR-15): an interview result, an answer to an offer, its expiry, a
   * reserve promoted or closed. Two of them for the same JD run one after the other, so the counts
   * of accepted and PASSED nominations they read are never stale (AGENTS › Invariant 11).
   */
  JD_SLOTS: 5_401,
  /** Sweep of GĐ9 (US-5.4): offers past `expires_at`, reserves past `reserve_ttl_days`. */
  INTERVIEW_SWEEP: 5_402,
} as const;

/**
 * Takes the two-key transaction lock `pg_advisory_xact_lock(key, hashtext(id))`, held until the
 * transaction ends: the writers of one entity (a user, a student) run one after the other.
 * `hashtext` maps the bigint id to int4, so a collision only serializes two entities.
 */
export async function lockEntityInTx(tx: DbTx, key: number, id: number): Promise<void> {
  await tx.execute(sql`select pg_advisory_xact_lock(${key}, hashtext(${String(id)}))`);
}

/**
 * `lockEntityInTx` for several entities in one statement, taken in order of their `hashtext` keys
 * rather than their ids: two transactions locking overlapping sets never wait on each other in a
 * cycle, even when two ids share a key.
 */
export async function lockEntitiesInTx(tx: DbTx, key: number, ids: readonly number[]): Promise<void> {
  if (ids.length === 0) return;
  const texts = sql.join(
    ids.map((id) => sql`${String(id)}`),
    sql`, `,
  );
  await tx.execute(
    sql`select pg_advisory_xact_lock(${key}, k) from (select distinct hashtext(id) as k from unnest(array[${texts}]::text[]) as entity(id) order by k) as keys`,
  );
}

export type AdvisoryLockResult<T> = { acquired: true; result: T } | { acquired: false };

/**
 * Runs `fn` while holding a session-level `pg_try_advisory_lock(key)`, so only one API instance
 * runs the job at a time. Another instance holding the lock makes this return
 * `{ acquired: false }` immediately instead of waiting. The lock lives on a dedicated client that
 * is released only after unlocking; `fn` itself queries through the usual pool.
 */
export async function withAdvisoryLock<T>(
  pool: Pool,
  key: number,
  fn: () => Promise<T>,
): Promise<AdvisoryLockResult<T>> {
  const client = await pool.connect();
  // Destroying the connection ends its session, which drops a lock we failed to release.
  let destroy = false;
  try {
    const { rows } = await client.query<{ locked: boolean }>('select pg_try_advisory_lock($1) as locked', [key]);
    if (!rows[0]?.locked) return { acquired: false };
    try {
      return { acquired: true, result: await fn() };
    } finally {
      await client.query('select pg_advisory_unlock($1)', [key]).catch(() => {
        destroy = true;
      });
    }
  } finally {
    client.release(destroy);
  }
}
