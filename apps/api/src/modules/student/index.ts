// Public entry of the student module (CONTEXT D22): other code imports only from here.
export { StudentModule } from './student.module.js';
export {
  StudentService,
  type NewStudent,
  type RosterRecord,
  type StudentAllocationRecord,
  type StudentReportRecord,
  type StudentSchoolRecord,
} from './application/student.service.js';
export { ConsentService } from './application/consent.service.js';
export { CvService, type ReviewCv } from './application/cv.service.js';
export type { ActiveCv, ConfirmedCv, ConfirmedCvKey } from './infrastructure/cv.repository.js';
export { studentIdOf } from './application/current-student.js';
export {
  type ExistingRosterStudent,
  planRoster,
  readRosterSheet,
  type RosterPlan,
  type RosterRow,
  type RosterRowIssue,
} from './domain/roster.js';
export { CvAnalysisService, type RedispatchSummary } from './application/cv-analysis.service.js';
export { CV_ANALYSIS_SETTLED, CV_SUBMITTED, type CvAnalysisSettledEvent, type CvSubmittedEvent } from './domain/events.js';
