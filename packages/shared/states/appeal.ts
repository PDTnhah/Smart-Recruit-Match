import { defineMachine } from './machine.js';

/**
 * Lifecycle of an appeal of an essay's score (PRD GĐ6 step 5, FR-24, US-4.6, CONTEXT D69): the
 * student asks once per answer within `appeal_window_hours` of the results; CENTER grades the
 * answer again by the rubric's criteria, and that score is final, lower or higher.
 */
export const APPEAL_STATES = ['REQUESTED', 'RESOLVED'] as const;

export type AppealStatus = (typeof APPEAL_STATES)[number];

export const appealMachine = defineMachine<AppealStatus>({
  // Also the audit entity of an appeal.
  name: 'exam_appeal',
  states: APPEAL_STATES,
  initial: 'REQUESTED',
  transitions: {
    REQUESTED: ['RESOLVED'],
    RESOLVED: [],
  },
});

export const APPEAL_STATUS_LABELS: Readonly<Record<AppealStatus, string>> = {
  REQUESTED: 'Đang chờ chấm lại',
  RESOLVED: 'Đã chấm lại',
};
