import { Inject, Injectable } from '@nestjs/common';
import type { ApplicationStatus, PreferenceItem } from '@srm/shared';
import { and, asc, count, desc, eq, inArray, sql } from 'drizzle-orm';
import { ADVISORY_LOCK_KEYS, lockEntityInTx } from '../../../common/scheduling/advisory-lock.js';
import { preferences } from '../../../db/schema/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database, DbTx } from '../../../db/types.js';
import type { PreferenceEntry } from '../domain/preference-list.js';

const ITEM_COLUMNS = { jdId: preferences.jdId, rank: preferences.rank, status: preferences.status };

const ROW_COLUMNS = {
  id: preferences.id,
  campaignId: preferences.campaignId,
  studentId: preferences.studentId,
  jdId: preferences.jdId,
  rank: preferences.rank,
  status: preferences.status,
  sFinal: preferences.sFinal,
  sCv: preferences.sCv,
  rowVersion: preferences.rowVersion,
};

/** A whole preference row, as the exam room reads it (US-4.3). */
export interface PreferenceRow {
  id: number;
  campaignId: number;
  studentId: number;
  jdId: number;
  rank: number;
  status: ApplicationStatus;
  /** 0–100, set with TEST_GRADED (US-4.4 AC-10); null before. */
  sFinal: number | null;
  /** The S_cv (0–100) S_final was computed from, set with it; null before. */
  sCv: number | null;
  rowVersion: number;
}

/** Drizzle access to `core.preferences`, owned by the matching module (AGENTS › Invariant 13). */
@Injectable()
export class PreferencesRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  /** Serializes every change to one student's list until the transaction ends (AC-13, CONTEXT D47). */
  async lockStudent(tx: DbTx, studentId: number): Promise<void> {
    await lockEntityInTx(tx, ADVISORY_LOCK_KEYS.STUDENT_PREFERENCES, studentId);
  }

  /** The student's list in the campaign, NV1 first. */
  async listOf(campaignId: number, studentId: number, tx: DbTx | Database = this.db): Promise<PreferenceItem[]> {
    return tx
      .select(ITEM_COLUMNS)
      .from(preferences)
      .where(and(eq(preferences.campaignId, campaignId), eq(preferences.studentId, studentId)))
      .orderBy(asc(preferences.rank));
  }

  /**
   * Replaces the whole list: delete, then insert in PENDING_TEST (the initial state of the
   * application lifecycle, AD-8). Nothing points at a preference before the tests, so deleting is
   * safe, and no rank is ever held twice in between (CONTEXT D47). Call under `lockStudent`.
   */
  async replace(tx: DbTx, campaignId: number, studentId: number, items: readonly PreferenceEntry[]): Promise<PreferenceItem[]> {
    await tx.delete(preferences).where(and(eq(preferences.campaignId, campaignId), eq(preferences.studentId, studentId)));
    if (items.length === 0) return [];
    const rows = await tx
      .insert(preferences)
      .values(items.map((item) => ({ campaignId, studentId, jdId: item.jdId, rank: item.rank })))
      .returning(ITEM_COLUMNS);
    return rows.sort((a, b) => a.rank - b.rank);
  }

  /**
   * Preferences of each JD of the campaign, every rank counted once (US-3.4, CONTEXT D48), only for
   * `jdIds` when given. A JD nobody chose is missing from the map: read it as 0.
   */
  async countByJd(campaignId: number, jdIds?: readonly number[], tx: DbTx | Database = this.db): Promise<Map<number, number>> {
    if (jdIds?.length === 0) return new Map();
    const rows = await tx
      .select({ jdId: preferences.jdId, nvCount: count() })
      .from(preferences)
      .where(
        and(eq(preferences.campaignId, campaignId), jdIds ? inArray(preferences.jdId, [...jdIds]) : undefined),
      )
      .groupBy(preferences.jdId);
    return new Map(rows.map((row) => [row.jdId, row.nvCount]));
  }

  /** Preferences of the campaign per JD and rank (US-6.1 heatmap); a pair nobody chose is missing. */
  async countByJdRank(campaignId: number, tx: DbTx | Database = this.db): Promise<{ jdId: number; rank: number; count: number }[]> {
    return tx
      .select({ jdId: preferences.jdId, rank: preferences.rank, count: count() })
      .from(preferences)
      .where(eq(preferences.campaignId, campaignId))
      .groupBy(preferences.jdId, preferences.rank)
      .orderBy(asc(preferences.jdId), asc(preferences.rank));
  }

  /** Every preference of the campaign as (student, JD, rank), by student then rank (US-6.5). */
  async ranksOfCampaign(campaignId: number, tx: DbTx | Database = this.db): Promise<{ studentId: number; jdId: number; rank: number }[]> {
    return tx
      .select({ studentId: preferences.studentId, jdId: preferences.jdId, rank: preferences.rank })
      .from(preferences)
      .where(eq(preferences.campaignId, campaignId))
      .orderBy(asc(preferences.studentId), asc(preferences.rank));
  }

  /** How many students of the campaign have at least one preference (US-6.1 funnel). */
  async countStudentsWithAny(campaignId: number, tx: DbTx | Database = this.db): Promise<number> {
    const [row] = await tx
      .select({ students: sql<number>`count(distinct ${preferences.studentId})::int` })
      .from(preferences)
      .where(eq(preferences.campaignId, campaignId));
    return row?.students ?? 0;
  }

  /** Students of the campaign with at least one preference. */
  async studentIdsWithAny(campaignId: number): Promise<Set<number>> {
    const rows = await this.db
      .selectDistinct({ studentId: preferences.studentId })
      .from(preferences)
      .where(eq(preferences.campaignId, campaignId));
    return new Set(rows.map((row) => row.studentId));
  }

  /** One preference by id; `FOR UPDATE` when `lock` is set, inside `tx`. */
  async findRow(id: number, options: { tx?: DbTx; lock?: 'update' } = {}): Promise<PreferenceRow | undefined> {
    const query = (options.tx ?? this.db).select(ROW_COLUMNS).from(preferences).where(eq(preferences.id, id));
    const [row] = options.lock ? await query.for(options.lock) : await query;
    return row;
  }

  /**
   * The student's preference for the JD (unique `(student_id, jd_id)`); `FOR UPDATE` when `lock`
   * is set, inside `tx`.
   */
  async findByStudentAndJd(
    studentId: number,
    jdId: number,
    options: { tx?: DbTx; lock?: 'update' } = {},
  ): Promise<PreferenceRow | undefined> {
    const query = (options.tx ?? this.db)
      .select(ROW_COLUMNS)
      .from(preferences)
      .where(and(eq(preferences.studentId, studentId), eq(preferences.jdId, jdId)));
    const [row] = options.lock ? await query.for(options.lock) : await query;
    return row;
  }

  /** Every preference of the student, newest campaign first, NV1 first within one. */
  async rowsOfStudent(studentId: number): Promise<PreferenceRow[]> {
    return this.db
      .select(ROW_COLUMNS)
      .from(preferences)
      .where(eq(preferences.studentId, studentId))
      .orderBy(desc(preferences.campaignId), asc(preferences.rank));
  }

  /** The student's preferences of the campaign by rank, in `tx`; `FOR UPDATE` when `lock` is set (US-5.4). */
  async rowsOfStudentInCampaign(
    tx: DbTx,
    studentId: number,
    campaignId: number,
    options: { lock?: 'update' } = {},
  ): Promise<PreferenceRow[]> {
    const query = tx
      .select(ROW_COLUMNS)
      .from(preferences)
      .where(and(eq(preferences.studentId, studentId), eq(preferences.campaignId, campaignId)))
      .orderBy(asc(preferences.rank));
    return options.lock ? query.for(options.lock) : query;
  }

  /** Every preference of the campaign, by student then rank; in `tx`, `FOR UPDATE` when `lock` is set (US-5.2). */
  async rowsOfCampaign(tx: DbTx, campaignId: number, options: { lock?: 'update' } = {}): Promise<PreferenceRow[]> {
    const query = tx
      .select(ROW_COLUMNS)
      .from(preferences)
      .where(eq(preferences.campaignId, campaignId))
      .orderBy(asc(preferences.studentId), asc(preferences.rank));
    return options.lock ? query.for(options.lock) : query;
  }

  /** Preferences of the campaign in `status`, by id. */
  async rowsInStatus(campaignId: number, status: ApplicationStatus): Promise<PreferenceRow[]> {
    return this.db
      .select(ROW_COLUMNS)
      .from(preferences)
      .where(and(eq(preferences.campaignId, campaignId), eq(preferences.status, status)))
      .orderBy(asc(preferences.id));
  }

  /**
   * US-4.6 AC-3, AC-6: a new S_final of a preference still TEST_GRADED, with a new row version; the
   * status is not touched, so no `transitionTo`. Null when the row changed or moved on meanwhile.
   */
  async writeSFinal(tx: DbTx, id: number, rowVersion: number, sFinal: number): Promise<number | null> {
    const [row] = await tx
      .update(preferences)
      .set({ sFinal, rowVersion: rowVersion + 1 })
      .where(and(eq(preferences.id, id), eq(preferences.rowVersion, rowVersion), eq(preferences.status, 'TEST_GRADED')))
      .returning({ rowVersion: preferences.rowVersion });
    return row?.rowVersion ?? null;
  }
}
