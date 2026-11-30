// The appeal window of a session (US-4.6 AC-1, AC-4, CONTEXT D69). Pure.

const HOUR_MS = 60 * 60_000;

/** The last moment to appeal or report: `results_published_at` + `appeal_window_hours`. */
export function appealDeadlineOf(publishedAt: Date, windowHours: number): Date {
  return new Date(publishedAt.getTime() + windowHours * HOUR_MS);
}

/**
 * Whether the window is open at `now`: up to and including the deadline, as the threshold sweep
 * moves a preference only once `now` is past it (US-4.4 AC-14).
 */
export function isAppealOpen(deadline: Date, now: Date): boolean {
  return now.getTime() <= deadline.getTime();
}
