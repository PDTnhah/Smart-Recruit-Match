import {
  type IneligibleReason,
  type MatchCodeCriteria,
  type ScvBreakdownRow,
  type StoredMatchAssessment,
  toHundredths,
} from '@srm/shared';
import { type ShortlistCandidate, selectShortlist } from './shortlist.js';

// What one student sees of a campaign's results (FR-15, US-3.3 AC-1, AC-2, AC-4, US-3.7 AC-1,
// CONTEXT D47, D73). Pure: the GET of the student's JDs, the auto-assignment of Q6 and the
// preference reminder all read "on the shortlist" from here, so they cannot disagree. Every current
// JD lands in exactly one bucket, and the student may choose any of them (BR-04 as of D73).

/**
 * What decides a stored result's bucket and its place on the shortlist: no verdicts, no
 * explanation. Q6 and the reminder read only this much of a whole campaign.
 */
export interface ShortlistKeyRow {
  cvId: number;
  cvVersion: number;
  jdId: number;
  jdVersion: number;
  eligible: boolean;
  skippedByPrefilter: boolean;
  needsReview: boolean;
  promptVersion: string | null;
  sCv: number | null;
}

/** A stored result as the shortlist shows it (`core.match_results`, US-3.2). */
export interface ShortlistRow extends ShortlistKeyRow {
  ineligibleReasons: IneligibleReason[];
  criteria: MatchCodeCriteria | null;
  assessment: StoredMatchAssessment | null;
  scvBreakdown: ScvBreakdownRow[] | null;
}

/** A JD the student may be suggested: approved, still recruiting, at its current version. */
export interface CurrentJd {
  jdId: number;
  jdVersion: number;
}

export interface ShortlistViewInput<J extends CurrentJd, R extends ShortlistKeyRow = ShortlistRow> {
  /** The student's active, confirmed CV. */
  cv: { cvId: number; cvVersion: number };
  /** By JD id. */
  jds: readonly J[];
  /** Rows of the campaign with the current rules, waiting or scored with the pinned prompt. */
  rows: readonly R[];
  pinnedPrompt: string | null;
  thetaCv: number;
}

/**
 * A pair with its S_cv and everything that explains it. A pair failing the hard filter has one
 * too once the student chose it (CONTEXT D73); it never reaches the shortlist.
 */
export interface ScoredPair<J extends CurrentJd> {
  jd: J;
  jdId: number;
  eligible: boolean;
  ineligibleReasons: IneligibleReason[];
  scvX100: number;
  criteria: MatchCodeCriteria;
  assessment: StoredMatchAssessment;
  breakdown: ScvBreakdownRow[];
}

export interface ShortlistView<J extends CurrentJd> {
  /** Eligible with S_cv ≥ θ_cv, best first, equal S_cv by JD id (`selectShortlist`). */
  shortlist: ScoredPair<J>[];
  /** Eligible and scored, S_cv below θ_cv; in the order of the JDs given. */
  belowThreshold: ScoredPair<J>[];
  /** Failed the hard filter, with one reason per failed condition, and the S_cv once scored. */
  ineligible: { jd: J; reasons: IneligibleReason[]; scored: ScoredPair<J> | null }[];
  /** Eligible, not scored by the campaign's runs: outside the top M, or left to staff. */
  notScored: J[];
  /** No result for this CV and JD version yet, or waiting for the LLM. */
  pending: J[];
  /** Whether any current JD has a result for this CV: none means the CV is still to be scored. */
  judged: boolean;
}

/** Where one current JD stands for the CV; `row` is the result that put it there. */
type Bucket<R> =
  | { kind: 'scored'; row: R }
  | { kind: 'ineligible'; row: R }
  | { kind: 'notScored' }
  | { kind: 'pending' };

/**
 * Sorts every current JD into one bucket. A row counts only for the CV version given, the JD's
 * current version, and (when scored) the campaign's pinned prompt (CONTEXT D46); a scored row wins
 * over a waiting one of the same pair. Older rows stay in the table and are ignored (BR-18).
 */
function bucketsOf<J extends CurrentJd, R extends ShortlistKeyRow>(
  input: ShortlistViewInput<J, R>,
): { buckets: { jd: J; bucket: Bucket<R> }[]; judged: boolean } {
  const { cv, pinnedPrompt } = input;
  const rowsByJd = new Map<number, R[]>();
  for (const row of input.rows) {
    if (row.cvId !== cv.cvId || row.cvVersion !== cv.cvVersion) continue;
    const rows = rowsByJd.get(row.jdId);
    if (rows) rows.push(row);
    else rowsByJd.set(row.jdId, [row]);
  }

  let judged = false;
  const buckets = input.jds.map((jd) => {
    const rows = (rowsByJd.get(jd.jdId) ?? []).filter((row) => row.jdVersion === jd.jdVersion);
    if (rows.length > 0) judged = true;
    return { jd, bucket: bucketOf(rows, pinnedPrompt) };
  });
  return { buckets, judged };
}

function bucketOf<R extends ShortlistKeyRow>(rows: readonly R[], pinnedPrompt: string | null): Bucket<R> {
  const result = pinnedPrompt === null ? undefined : rows.find((row) => row.promptVersion === pinnedPrompt);
  if (result) return { kind: 'scored', row: result };
  const waiting = rows.find((row) => row.promptVersion === null);
  if (!waiting) return { kind: 'pending' };
  if (!waiting.eligible) return { kind: 'ineligible', row: waiting };
  if (waiting.skippedByPrefilter || waiting.needsReview) return { kind: 'notScored' };
  return { kind: 'pending' };
}

/** Everything one student sees of the campaign's results (US-3.3 AC-1, AC-2, AC-4, US-3.7 AC-1). */
export function shortlistView<J extends CurrentJd>(input: ShortlistViewInput<J>): ShortlistView<J> {
  const { buckets, judged } = bucketsOf(input);
  const view: ShortlistView<J> = { shortlist: [], ineligible: [], belowThreshold: [], notScored: [], pending: [], judged };
  const scored: ScoredPair<J>[] = [];
  for (const { jd, bucket } of buckets) {
    if (bucket.kind === 'scored') {
      const pair = scoredPair(jd, bucket.row);
      if (pair.eligible) scored.push(pair);
      else view.ineligible.push({ jd, reasons: pair.ineligibleReasons, scored: pair });
    } else if (bucket.kind === 'ineligible') view.ineligible.push({ jd, reasons: bucket.row.ineligibleReasons, scored: null });
    else if (bucket.kind === 'notScored') view.notScored.push(jd);
    else view.pending.push(jd);
  }
  view.shortlist = selectShortlist(scored, input.thetaCv);
  const suggested = new Set(view.shortlist);
  view.belowThreshold = scored.filter((pair) => !suggested.has(pair));
  return view;
}

/** What Q6 and the reminder need of one student: the shortlist's JD ids in order, and the JDs still to be scored. */
export interface ShortlistSummary {
  jdIds: number[];
  /** How many JDs `ShortlistView.pending` holds. */
  pending: number;
}

/** The shortlist of `shortlistView` from the lean rows: the same buckets, the same order. */
export function shortlistSummary<J extends CurrentJd>(input: ShortlistViewInput<J, ShortlistKeyRow>): ShortlistSummary {
  const scored: ShortlistCandidate[] = [];
  let pending = 0;
  for (const { jd, bucket } of bucketsOf(input).buckets) {
    if (bucket.kind === 'scored') scored.push({ jdId: jd.jdId, eligible: bucket.row.eligible, scvX100: scvX100Of(bucket.row) });
    else if (bucket.kind === 'pending') pending += 1;
  }
  return { jdIds: selectShortlist(scored, input.thetaCv).map((candidate) => candidate.jdId), pending };
}

/** The JD ids of the shortlist in its order: what Q6 assigns. */
export function shortlistJdIds<J extends CurrentJd>(view: ShortlistView<J>): number[] {
  return view.shortlist.map((pair) => pair.jdId);
}

// A scored row has its code verdicts, the LLM part and S_cv (CHECKs of match_results, US-3.2,
// CONTEXT D73), eligible or not.
function scoredPair<J extends CurrentJd>(jd: J, row: ShortlistRow): ScoredPair<J> {
  if (row.criteria === null || row.assessment === null || row.scvBreakdown === null) {
    throw new Error(`match result of cv ${row.cvId} × jd ${row.jdId}: scored without its verdicts`);
  }
  return {
    jd,
    jdId: jd.jdId,
    eligible: row.eligible,
    ineligibleReasons: row.ineligibleReasons,
    scvX100: scvX100Of(row),
    criteria: row.criteria,
    assessment: row.assessment,
    breakdown: row.scvBreakdown,
  };
}

function scvX100Of(row: ShortlistKeyRow): number {
  if (row.sCv === null) {
    throw new Error(`match result of cv ${row.cvId} × jd ${row.jdId}: scored without its verdicts`);
  }
  return toHundredths(row.sCv);
}
