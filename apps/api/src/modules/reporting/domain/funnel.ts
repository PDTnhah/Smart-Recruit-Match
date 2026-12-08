import { FUNNEL_STAGES, type FunnelStage, type FunnelStep, type NominationStatus } from '@srm/shared';
import { rateOf } from './rate.js';

// Recruitment funnel of the campaign dashboard (FR-33, US-6.1 AC-1, AC-2). Pure: no NestJS, no
// Drizzle (AGENTS › Invariant 13).

/** Distinct students who ever reached each stage. */
export type FunnelCounts = Readonly<Record<FunnelStage, number>>;

/**
 * A later stage counts more students than the one before it. Every stage keeps the students of the
 * stages after it, so this is a bug in a count, never something to show (AC-2).
 */
export class FunnelOrderError extends Error {
  constructor(
    readonly stage: FunnelStage,
    readonly previous: number,
    readonly students: number,
  ) {
    super(`funnel stage ${stage} counts ${students} students, more than the ${previous} of the stage before it`);
    this.name = 'FunnelOrderError';
  }
}

/** AC-1: the eight stages in order, each with its conversion from the stage before. */
export function buildFunnel(counts: FunnelCounts): FunnelStep[] {
  let previous: number | null = null;
  return FUNNEL_STAGES.map((stage) => {
    const students = counts[stage];
    if (!Number.isInteger(students) || students < 0) {
      throw new RangeError(`funnel stage ${stage} must count a non-negative integer, got ${students}`);
    }
    if (previous !== null && students > previous) throw new FunnelOrderError(stage, previous, students);
    const step: FunnelStep = { stage, students, conversion: previous === null ? null : rateOf(students, previous) };
    previous = students;
    return step;
  });
}

/** A nomination of a published round, as the funnel and the fill rates read it. */
export interface NominationFact {
  id: number;
  studentId: number;
  jdId: number;
  status: NominationStatus;
}

/** Nominations HR invited, whose interview passed (PASSED or RESERVE), whose offer was accepted. */
export interface NominationOutcomes {
  invited: ReadonlySet<number>;
  passed: ReadonlySet<number>;
  accepted: ReadonlySet<number>;
}

function studentsOf(nominations: readonly NominationFact[], ids?: ReadonlySet<number>): number {
  return new Set(nominations.filter((n) => !ids || ids.has(n.id)).map((n) => n.studentId)).size;
}

/**
 * The last four stages, in distinct students: a student nominated in round 1, rejected by HR and
 * nominated again in round 2 counts once at NOMINATED (AC-1).
 */
export function nominationStages(
  nominations: readonly NominationFact[],
  outcomes: NominationOutcomes,
): Pick<FunnelCounts, 'NOMINATED' | 'INTERVIEW_INVITED' | 'INTERVIEW_PASSED' | 'OFFER_ACCEPTED'> {
  return {
    NOMINATED: studentsOf(nominations),
    INTERVIEW_INVITED: studentsOf(nominations, outcomes.invited),
    INTERVIEW_PASSED: studentsOf(nominations, outcomes.passed),
    OFFER_ACCEPTED: studentsOf(nominations, outcomes.accepted),
  };
}
