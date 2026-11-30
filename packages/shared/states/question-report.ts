import { defineMachine } from './machine.js';

/**
 * Lifecycle of a student's report of a wrong question (FR-24, US-4.6, CONTEXT D69): OPEN until
 * CENTER rejects it with a note, or accepts it. Accepting retires the question and closes every
 * other open report of it as ACCEPTED.
 */
export const QUESTION_REPORT_STATES = ['OPEN', 'REJECTED', 'ACCEPTED'] as const;

export type QuestionReportStatus = (typeof QUESTION_REPORT_STATES)[number];

export const questionReportMachine = defineMachine<QuestionReportStatus>({
  // Also the audit entity of a report.
  name: 'question_report',
  states: QUESTION_REPORT_STATES,
  initial: 'OPEN',
  transitions: {
    OPEN: ['REJECTED', 'ACCEPTED'],
    REJECTED: [],
    ACCEPTED: [],
  },
});

export const QUESTION_REPORT_STATUS_LABELS: Readonly<Record<QuestionReportStatus, string>> = {
  OPEN: 'Đang chờ Trung tâm xem',
  REJECTED: 'Không xác nhận lỗi',
  ACCEPTED: 'Đã xác nhận lỗi',
};
