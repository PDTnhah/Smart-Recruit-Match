import type {
  ApiErrorCode,
  ManualQuestionIssue,
  MissingCell,
  PreferenceRejectionCode,
  QuestionImportFileError,
  RosterImportIssues,
  SupplementBlock,
} from '@srm/shared';

// Plain classes without NestJS imports, so domain/ code may throw them too.
// ApiExceptionFilter (or DomainErrorFilter) turns them into `{ code, message, details }` responses.

export abstract class DomainError extends Error {
  abstract readonly code: ApiErrorCode;
  abstract readonly httpStatus: number;

  constructor(
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/** The state table has no edge from the current state to the requested one (AD-8). */
export class InvalidTransitionError extends DomainError {
  readonly code = 'INVALID_TRANSITION';
  readonly httpStatus = 422;

  constructor(entity: string, from: string, to: string) {
    super(`${entity}: transition ${from} -> ${to} is not allowed`, { entity, from, to });
  }
}

/** The edge exists but a business condition (guard) does not hold; `reasonCode` says which. */
export class TransitionConditionFailedError extends DomainError {
  readonly code = 'TRANSITION_CONDITION_FAILED';
  readonly httpStatus = 422;

  constructor(entity: string, from: string, to: string, reasonCode: string, message?: string) {
    super(message ?? `${entity}: condition ${reasonCode} not met for ${from} -> ${to}`, {
      entity,
      from,
      to,
      reasonCode,
    });
  }
}

/** Someone else changed the row since the caller read it (optimistic lock on row_version). */
export class RowVersionConflictError extends DomainError {
  readonly code = 'ROW_VERSION_CONFLICT';
  readonly httpStatus = 409;

  /** `expected` is null when the caller saw no row at all (a draft created since). */
  constructor(entity: string, id: number, expected: number | null, actual?: number) {
    super(`${entity} ${id} was modified concurrently (expected row_version ${expected ?? 'none'})`, {
      entity,
      id,
      expectedRowVersion: expected,
      ...(actual === undefined ? {} : { actualRowVersion: actual }),
    });
  }
}

export class EntityNotFoundError extends DomainError {
  readonly code = 'ENTITY_NOT_FOUND';
  readonly httpStatus = 404;

  constructor(entity: string, id: number) {
    super(`${entity} ${id} not found`, { entity, id });
  }
}

// Authentication, authorization and validation (US-1.3, CONTEXT D25).

/** No access token, or the token is malformed, expired or signed with another key. */
export class UnauthenticatedError extends DomainError {
  readonly code = 'UNAUTHENTICATED';
  readonly httpStatus = 401;

  constructor(message = 'Authentication required') {
    super(message);
  }
}

/** Login failed. Unknown email and wrong password share this error so neither leaks (AC-2). */
export class InvalidCredentialsError extends DomainError {
  readonly code = 'INVALID_CREDENTIALS';
  readonly httpStatus = 401;

  constructor() {
    super('Invalid email or password');
  }
}

/** The caller's role is not allowed on this route. Out-of-scope records use EntityNotFoundError. */
export class ForbiddenError extends DomainError {
  readonly code = 'FORBIDDEN';
  readonly httpStatus = 403;

  constructor(message = 'Forbidden') {
    super(message);
  }
}

export interface ValidationIssue {
  path: string;
  message: string;
}

/** Request body, query or params failed its Zod schema. Details never echo the submitted values. */
export class ValidationFailedError extends DomainError {
  readonly code = 'VALIDATION_FAILED';
  readonly httpStatus = 400;

  constructor(issues: ValidationIssue[]) {
    super('Request validation failed', { issues });
  }
}

export class EmailTakenError extends DomainError {
  readonly code = 'EMAIL_TAKEN';
  readonly httpStatus = 409;

  constructor() {
    super('An account with this email already exists');
  }
}

export class StudentCodeTakenError extends DomainError {
  readonly code = 'STUDENT_CODE_TAKEN';
  readonly httpStatus = 409;

  constructor() {
    super('A student with this student code already exists');
  }
}

/** The request is well-formed but this role cannot be created this way (HR joins by invitation). */
export class RoleNotAllowedError extends DomainError {
  readonly code = 'ROLE_NOT_ALLOWED';
  readonly httpStatus = 422;

  constructor(role: string, message: string) {
    super(message, { role });
  }
}

/** Changing one's password: the current password typed is wrong (US-1.12, CONTEXT D74). */
export class CurrentPasswordWrongError extends DomainError {
  readonly code = 'CURRENT_PASSWORD_WRONG';
  readonly httpStatus = 422;

  constructor() {
    super('The current password is wrong');
  }
}

/** A password-reset link is malformed, expired, replaced by a newer one or already used (US-1.13). */
export class ResetTokenInvalidError extends DomainError {
  readonly code = 'RESET_TOKEN_INVALID';
  readonly httpStatus = 422;

  constructor() {
    super('The password reset link is invalid, expired or already used');
  }
}

/**
 * A student roster file was refused (US-1.14 AC-1, AC-2): the file as a whole, or the problems of
 * every row. Nothing was written.
 */
export class RosterImportInvalidError extends DomainError {
  readonly code = 'ROSTER_IMPORT_INVALID';
  readonly httpStatus = 400;

  constructor(issues: RosterImportIssues) {
    super('The student roster has errors; nothing was imported', { ...issues });
  }
}

/** A student's email changes only while the account is not activated (US-1.14 AC-4). */
export class RosterEmailNotEditableError extends DomainError {
  readonly code = 'ROSTER_EMAIL_NOT_EDITABLE';
  readonly httpStatus = 409;

  constructor(studentId: number) {
    super(`the account of student ${studentId} is activated; its email cannot change here`, { studentId });
  }
}

/** US-1.15: an ADMIN cannot lock their own account. */
export class CannotLockSelfError extends DomainError {
  readonly code = 'CANNOT_LOCK_SELF';
  readonly httpStatus = 409;

  constructor() {
    super('an administrator cannot lock their own account');
  }
}

/** US-1.15: locking this ADMIN would leave no active ADMIN. */
export class LastAdminError extends DomainError {
  readonly code = 'LAST_ADMIN';
  readonly httpStatus = 409;

  constructor(userId: number) {
    super(`account ${userId} is the last active administrator`, { userId });
  }
}

/** No activation link to send again: the account set its password already, or is locked. */
export class AccountAlreadyActiveError extends DomainError {
  readonly code = 'ACCOUNT_ALREADY_ACTIVE';
  readonly httpStatus = 409;

  constructor(userId: number) {
    super(`account ${userId} has no pending activation`, { userId });
  }
}

// Campaign setup and phase checks (US-1.4, CONTEXT D27).

/**
 * The campaign's actual phase no longer lets these fields change: a parameter a phase already
 * uses, the target after intake, a passed deadline, anything once closed or cancelled (US-1.10).
 */
export class CampaignConfigLockedError extends DomainError {
  readonly code = 'CAMPAIGN_CONFIG_LOCKED';
  readonly httpStatus = 409;

  constructor(campaignId: number, status: string, fields: string[]) {
    super(`campaign ${campaignId} is ${status}; ${fields.join(', ')} can no longer change`, {
      campaignId,
      status,
      fields,
    });
  }
}

/**
 * Other rows still refer to the campaign (a consent, CV, JD…), so it cannot be deleted; it can be
 * cancelled instead, keeping the data (US-1.10 AC-9, CONTEXT D56). The foreign keys decide.
 */
export class CampaignHasDataError extends DomainError {
  readonly code = 'CAMPAIGN_HAS_DATA';
  readonly httpStatus = 409;

  constructor(campaignId: number) {
    super(`campaign ${campaignId} has data and cannot be deleted; cancel it instead`, { campaignId });
  }
}

// Companies, HR invitations, JDs and file uploads (US-1.5, CONTEXT D28).

/** The invitation token is malformed, expired, signed with another key, or already used. */
export class InvitationInvalidError extends DomainError {
  readonly code = 'INVITATION_INVALID';
  readonly httpStatus = 422;

  constructor() {
    super('The invitation link is invalid, expired or already used');
  }
}

/** Only a DRAFT JD can be edited or get a new file; after submission the content is frozen. */
export class JdNotEditableError extends DomainError {
  readonly code = 'JD_NOT_EDITABLE';
  readonly httpStatus = 409;

  constructor(id: number, status: string) {
    super(`job_description ${id} is ${status}; only a DRAFT can be edited`, { id, status });
  }
}

/**
 * The JD's normalised requirements cannot be changed by this caller now (US-2.3, CONTEXT D35);
 * `reasonCode` says why: still a draft, awaiting approval, confirmation belongs to HR, …
 */
export class JdRequirementsNotEditableError extends DomainError {
  readonly code = 'JD_REQUIREMENTS_NOT_EDITABLE';
  readonly httpStatus = 409;

  constructor(id: number, status: string, reasonCode: string) {
    super(`job_description ${id} (${status}): requirements cannot be changed (${reasonCode})`, {
      id,
      status,
      reasonCode,
    });
  }
}

/** The upload exceeded the size limit; multer stopped reading it before it reached storage. */
export class FileTooLargeError extends DomainError {
  readonly code = 'FILE_TOO_LARGE';
  readonly httpStatus = 413;

  constructor(maxBytes: number) {
    super(`The file is larger than ${maxBytes} bytes`, { maxBytes });
  }
}

/** The file content (magic bytes) is not one of the allowed types, whatever its name says. */
export class UnsupportedFileTypeError extends DomainError {
  readonly code = 'UNSUPPORTED_FILE_TYPE';
  readonly httpStatus = 415;

  constructor(allowed: readonly string[], detected?: string) {
    super(`Only ${allowed.join(', ')} files are accepted`, {
      allowed: [...allowed],
      ...(detected ? { detected } : {}),
    });
  }
}

/**
 * The action belongs to another phase of the campaign (FR-2): the status is not one of `allowed`,
 * or the deadline ending the current phase has passed before the scheduler moved the campaign.
 */
export class CampaignPhaseMismatchError extends DomainError {
  readonly code = 'CAMPAIGN_PHASE_MISMATCH';
  readonly httpStatus = 409;

  constructor(campaignId: number, status: string, allowed: readonly string[], phaseEndedAt?: string) {
    super(
      phaseEndedAt
        ? `campaign ${campaignId}: phase ${status} ended at ${phaseEndedAt}`
        : `campaign ${campaignId} is ${status}; this action needs ${allowed.join(' or ')}`,
      { campaignId, status, allowed: [...allowed], ...(phaseEndedAt ? { phaseEndedAt } : {}) },
    );
  }
}

// Data-processing consent and CV submission (US-1.6, CONTEXT D30).

/** The student has not accepted the current terms for this campaign; nothing of theirs is processed (NFR-2). */
export class ConsentRequiredError extends DomainError {
  readonly code = 'CONSENT_REQUIRED';
  readonly httpStatus = 403;

  constructor(campaignId: number, termsVersion: number) {
    super(`consent to terms v${termsVersion} for campaign ${campaignId} is required`, { campaignId, termsVersion });
  }
}

/** The student accepted a terms version other than the current one (the page was stale). */
export class TermsOutdatedError extends DomainError {
  readonly code = 'TERMS_OUTDATED';
  readonly httpStatus = 409;

  constructor(accepted: number, current: number) {
    super(`terms v${accepted} is not the current version v${current}`, { accepted, current });
  }
}

/** Another upload of the same student and campaign committed first; at most one CV is active (BR-01). */
export class CvSubmissionConflictError extends DomainError {
  readonly code = 'CV_SUBMISSION_CONFLICT';
  readonly httpStatus = 409;

  constructor(campaignId: number) {
    super(`another CV for campaign ${campaignId} was submitted at the same time`, { campaignId });
  }
}

/**
 * The CV version named is not one whose profile the student may change now: it is still being
 * analysed, already confirmed (or awaiting confirmation, for "Sửa lại"), or a newer version
 * replaced it (US-2.6, CONTEXT D40).
 */
export class CvProfileNotEditableError extends DomainError {
  readonly code = 'CV_PROFILE_NOT_EDITABLE';
  readonly httpStatus = 409;

  constructor(id: number, status: string, active: boolean) {
    super(`cv ${id} (${status}${active ? '' : ', superseded'}): the profile cannot be changed now`, { id, status, active });
  }
}

/**
 * A CV can be reused in a campaign only if its student confirmed it in another campaign (US-1.11
 * AC-4, CONTEXT D72): one awaiting analysis or confirmation, or one of the same campaign, is not.
 */
export class CvNotReusableError extends DomainError {
  readonly code = 'CV_NOT_REUSABLE';
  readonly httpStatus = 409;

  constructor(id: number, status: string, campaignId: number) {
    super(`cv ${id} (${status}) cannot be reused in campaign ${campaignId}`, { id, status, campaignId });
  }
}

// Skill catalogue review (US-2.5, CONTEXT D39).

/**
 * The name would share its match key with another skill (its name, or an approved skill's alias):
 * two catalogue skills must never match one spelling. `details` names that skill, so ADMIN can
 * merge into it instead.
 */
export class SkillNameTakenError extends DomainError {
  readonly code = 'SKILL_NAME_TAKEN';
  readonly httpStatus = 409;

  constructor(name: string, owner: { id: number; canonicalName: string; status: string }) {
    super(`"${name}" matches skill ${owner.id} (${owner.canonicalName}, ${owner.status})`, {
      name,
      skillId: owner.id,
      canonicalName: owner.canonicalName,
      status: owner.status,
    });
  }
}

// Skill taxonomy (US-2.7, CONTEXT D43).

/**
 * The implications asked for would close a cycle, or a skill would imply itself. `details.path`
 * runs from the skill being edited back to it (`[A, B, A]`; `[A, A]` for itself).
 */
export class SkillImplicationCycleError extends DomainError {
  readonly code = 'SKILL_IMPLICATION_CYCLE';
  readonly httpStatus = 422;

  constructor(path: ReadonlyArray<{ id: number; canonicalName: string }>) {
    super(`implications would form a cycle: ${path.map((skill) => skill.canonicalName).join(' => ')}`, {
      path: path.map(({ id, canonicalName }) => ({ id, canonicalName })),
    });
  }
}

/**
 * Only approved skills carry a taxonomy and only they may be implied: `skillIds` are the skills
 * named that are not approved (or do not exist).
 */
export class SkillNotApprovedError extends DomainError {
  readonly code = 'SKILL_NOT_APPROVED';
  readonly httpStatus = 422;

  constructor(skillIds: readonly number[]) {
    super(`skills ${skillIds.join(', ')} are not approved skills`, { skillIds: [...skillIds] });
  }
}

/** The campaign has a matching run that has not finished (US-3.2 AC-13); one runs at a time. */
export class MatchingRunInProgressError extends DomainError {
  readonly code = 'MATCHING_RUN_IN_PROGRESS';
  readonly httpStatus = 409;

  constructor(campaignId: number) {
    super(`campaign ${campaignId} already has a matching run in progress`, { campaignId });
  }
}

/**
 * A matching run would send more pairs than one job carries (MATCH_RUN_MAX_PAIRS, US-3.2): nothing
 * is stored, and a lower `match_top_m` brings it under the limit.
 */
export class MatchingRunTooLargeError extends DomainError {
  readonly code = 'MATCHING_RUN_TOO_LARGE';
  readonly httpStatus = 409;

  constructor(campaignId: number, pairs: number, max: number) {
    super(`campaign ${campaignId}: a matching run would send ${pairs} pairs, more than ${max}`, { campaignId, pairs, max });
  }
}

/**
 * The broker did not take an AI job the caller waits on (US-3.2). Nothing was sent; what the job
 * was for is marked failed, so the caller may try again.
 */
export class AiUnavailableError extends DomainError {
  readonly code = 'AI_UNAVAILABLE';
  readonly httpStatus = 503;

  constructor(jobType: string) {
    super(`the ${jobType} job could not be sent to the AI Service`, { jobType });
  }
}

// Preference lists (US-3.3, CONTEXT D47).

/**
 * A preference list breaks a rule of BR-04 or of the campaign (AC-6, AC-8); nothing is stored. The
 * code names the rule and the message, in Vietnamese, is the one the web shows.
 */
export class PreferencesRejectedError extends DomainError {
  readonly httpStatus = 422;

  constructor(
    readonly code: PreferenceRejectionCode,
    message: string,
    details: { campaignId: number; jdIds?: number[] },
  ) {
    super(message, details);
  }
}

// Exam blueprint and question bank (US-4.1, CONTEXT D49).

/** The JD has no question bank before the center approves it (BR-02, US-4.1 AC-3). */
export class JdNotApprovedError extends DomainError {
  readonly code = 'JD_NOT_APPROVED';
  readonly httpStatus = 409;

  constructor(jdId: number, status: string) {
    super(`job_description ${jdId} is ${status}; its question bank comes once it is approved`, { jdId, status });
  }
}

/** CENTER locked the bank (US-4.2 AC-6): its blueprint and questions are final. */
export class QuestionBankLockedError extends DomainError {
  readonly code = 'QUESTION_BANK_LOCKED';
  readonly httpStatus = 409;

  constructor(bankId: number) {
    super(`question bank ${bankId} is locked`, { bankId });
  }
}

/**
 * A run of the bank is RUNNING, generation or AI check (US-4.1 AC-3, US-4.10 AC-2): the blueprint
 * cannot change under it, and no other run starts.
 */
export class QuestionGenerationRunningError extends DomainError {
  readonly code = 'QUESTION_GENERATION_RUNNING';
  readonly httpStatus = 409;

  constructor(bankId: number, runId: number) {
    super(`question bank ${bankId} has run ${runId} in progress`, { bankId, runId });
  }
}

/** "Kiểm câu bằng AI" with no DRAFT question of a blueprint cell left to check (US-4.10 AC-2). */
export class NothingToValidateError extends DomainError {
  readonly code = 'NOTHING_TO_VALIDATE';
  readonly httpStatus = 409;

  constructor(bankId: number) {
    super(`question bank ${bankId} has no question left for the Validator to check`, { bankId });
  }
}

/**
 * The JD's requirements are newer than the bank's blueprint (BR-18, US-4.2 AC-11): CENTER saves the
 * blueprint again against them before the bank is locked or filled.
 */
export class QuestionBankJdOutdatedError extends DomainError {
  readonly code = 'QUESTION_BANK_JD_OUTDATED';
  readonly httpStatus = 409;

  constructor(bankId: number, bankJdVersion: number, jdVersion: number) {
    super(`question bank ${bankId} was made for JD version ${bankJdVersion}; the JD is at version ${jdVersion}`, {
      bankId,
      bankJdVersion,
      jdVersion,
    });
  }
}

/** A cell has fewer usable questions than 3× the questions it draws (US-4.2 AC-6, US-4.10 AC-4). */
export class QuestionBankIncompleteError extends DomainError {
  readonly code = 'QUESTION_BANK_INCOMPLETE';
  readonly httpStatus = 409;

  constructor(bankId: number, missingCells: readonly MissingCell[]) {
    super(`question bank ${bankId} has ${missingCells.length} cells short of usable questions`, {
      bankId,
      missingCells,
    });
  }
}

/**
 * Questions are drawn only from a locked bank (US-4.2 AC-8). `bankId` is null when the JD has no
 * bank yet (US-4.3: an exam started before CENTER made one); `jdId` then says whose.
 */
export class BankNotLockedError extends DomainError {
  readonly code = 'BANK_NOT_LOCKED';
  readonly httpStatus = 409;

  constructor(bankId: number | null, options: { jdId?: number } = {}) {
    super(bankId === null ? `JD ${options.jdId ?? '?'} has no question bank yet` : `question bank ${bankId} is not locked`, {
      bankId,
      ...(options.jdId === undefined ? {} : { jdId: options.jdId }),
    });
  }
}

// Exam room (US-4.3, CONTEXT D51).

/** The preference's test was already taken: its session is SUBMITTED or EXPIRED (BR-06, AC-4). */
export class ExamAlreadyTakenError extends DomainError {
  readonly code = 'EXAM_ALREADY_TAKEN';
  readonly httpStatus = 409;

  constructor(sessionId: number, status: string) {
    super(`exam session ${sessionId} is ${status}; a test is taken once`, { sessionId, status });
  }
}

/**
 * The session takes no more answers (AC-6): it is closed, or the server's clock passed
 * `deadline_at` plus the grace.
 */
export class ExamClosedError extends DomainError {
  readonly code = 'EXAM_CLOSED';
  readonly httpStatus = 409;

  constructor(sessionId: number, reason: 'CLOSED' | 'DEADLINE_PASSED') {
    super(
      reason === 'CLOSED' ? `exam session ${sessionId} is closed` : `exam session ${sessionId}: the deadline has passed`,
      { sessionId, reason },
    );
  }
}

/** An answer names a question not on the paper, or an option code the question does not have (AC-6). */
export class ExamAnswerInvalidError extends DomainError {
  readonly code = 'EXAM_ANSWER_INVALID';
  readonly httpStatus = 422;

  constructor(sessionId: number, questionIds: readonly number[]) {
    super(`exam session ${sessionId}: invalid answers for questions ${questionIds.join(', ')}`, {
      sessionId,
      questionIds: [...questionIds],
    });
  }
}

/**
 * A cell of the locked bank holds fewer drawable questions than the blueprint draws, e.g. after a
 * question was retired (US-4.3 AC-1); `shortCells` says which and by how much.
 */
export class ExamBankIncompleteError extends DomainError {
  readonly code = 'EXAM_BANK_INCOMPLETE';
  readonly httpStatus = 409;

  constructor(bankId: number, shortCells: readonly object[]) {
    super(`question bank ${bankId} has ${shortCells.length} cells too short to draw an exam`, {
      bankId,
      shortCells: [...shortCells],
    });
  }
}

/**
 * A question of the review sample that is no longer usable (retired or rejected since the reviewer
 * opened the sample) takes no further verdict (US-4.9 AC-3).
 */
export class QuestionNotReviewableError extends DomainError {
  readonly code = 'QUESTION_NOT_REVIEWABLE';
  readonly httpStatus = 409;

  constructor(questionId: number, status: string) {
    super(`question ${questionId} is ${status}; only a usable question can be reviewed`, { questionId, status });
  }
}

/** CENTER rejects only a usable question; one already rejected or retired stays as it is (US-4.11 AC-3). */
export class QuestionNotRejectableError extends DomainError {
  readonly code = 'QUESTION_NOT_REJECTABLE';
  readonly httpStatus = 409;

  constructor(questionId: number, status: string) {
    super(`question ${questionId} is ${status}; only a usable question can be rejected`, { questionId, status });
  }
}

/**
 * Questions added by hand that break a rule of the bank (US-4.13 AC-2, AC-5): every issue, by the
 * question's position in the request. Nothing of the request was saved.
 */
export class ManualQuestionsInvalidError extends DomainError {
  readonly code = 'MANUAL_QUESTIONS_INVALID';
  readonly httpStatus = 400;

  constructor(issues: readonly ManualQuestionIssue[]) {
    super(`${issues.length} rule(s) broken by the questions added by hand`, { issues: [...issues] });
  }
}

/** An import file refused as a whole (US-4.13 AC-4): `reason` says why; `columns` lists the missing headers. */
export class QuestionImportFileInvalidError extends DomainError {
  readonly code = 'QUESTION_IMPORT_FILE_INVALID';
  readonly httpStatus = 400;

  constructor(reason: QuestionImportFileError, extra: { columns?: string[]; maxRows?: number } = {}) {
    super(`import file refused: ${reason}`, { reason, ...extra });
  }
}

/** Only a preference waiting for its test may start one (AC-5). */
export class PreferenceNotPendingTestError extends DomainError {
  readonly code = 'PREFERENCE_NOT_PENDING_TEST';
  readonly httpStatus = 409;

  constructor(preferenceId: number, status: string) {
    super(`preference ${preferenceId} is ${status}, not PENDING_TEST`, { preferenceId, status });
  }
}

// Grading (US-4.4, CONTEXT D53).

/** A session still open has no result to show (AC-12). */
export class ExamNotClosedError extends DomainError {
  readonly code = 'EXAM_NOT_CLOSED';
  readonly httpStatus = 409;

  constructor(sessionId: number) {
    super(`exam session ${sessionId} is still in progress`, { sessionId });
  }
}

// Manual grading (US-4.5, CONTEXT D54).

/**
 * The answer already has its final score (AC-4): someone graded it first. A change of a final score
 * goes through an appeal (US-4.6).
 */
export class ExamAnswerAlreadyGradedError extends DomainError {
  readonly code = 'EXAM_ANSWER_ALREADY_GRADED';
  readonly httpStatus = 409;

  constructor(answerId: number) {
    super(`exam answer ${answerId} is already graded`, { answerId });
  }
}

// Appeals and question reports (US-4.6, CONTEXT D69).

/**
 * An appeal or a report outside its window (AC-1, AC-4): `NOT_PUBLISHED` before the results of an
 * appeal are out, `PASSED` after `results_published_at + appeal_window_hours`.
 */
export class AppealWindowClosedError extends DomainError {
  readonly code = 'APPEAL_WINDOW_CLOSED';
  readonly httpStatus = 409;

  constructor(sessionId: number, reason: 'NOT_PUBLISHED' | 'PASSED', deadline: Date | null) {
    super(`exam session ${sessionId}: no appeal or report now (${reason})`, {
      sessionId,
      reason,
      deadline: deadline?.toISOString() ?? null,
    });
  }
}

/** Only an essay may be appealed (AC-1): a multiple-choice grade is the code's. */
export class AppealNotEssayError extends DomainError {
  readonly code = 'APPEAL_NOT_ESSAY';
  readonly httpStatus = 400;

  constructor(answerId: number) {
    super(`exam answer ${answerId} is not an essay`, { answerId });
  }
}

/** The answer was appealed already (AC-1): one appeal per answer. */
export class AppealAlreadyRequestedError extends DomainError {
  readonly code = 'APPEAL_ALREADY_REQUESTED';
  readonly httpStatus = 409;

  constructor(answerId: number) {
    super(`exam answer ${answerId} was appealed already`, { answerId });
  }
}

/** The appeal was resolved already (AC-2): someone graded it first. */
export class AppealAlreadyResolvedError extends DomainError {
  readonly code = 'APPEAL_ALREADY_RESOLVED';
  readonly httpStatus = 409;

  constructor(appealId: number) {
    super(`appeal ${appealId} is resolved already`, { appealId });
  }
}

/** The student reported this question already (AC-4): once per student and question. */
export class QuestionAlreadyReportedError extends DomainError {
  readonly code = 'QUESTION_ALREADY_REPORTED';
  readonly httpStatus = 409;

  constructor(questionId: number) {
    super(`question ${questionId} was reported already by this student`, { questionId });
  }
}

/** The report was decided already (AC-5), by CENTER or by the acceptance of another report. */
export class QuestionReportAlreadyResolvedError extends DomainError {
  readonly code = 'QUESTION_REPORT_ALREADY_RESOLVED';
  readonly httpStatus = 409;

  constructor(reportId: number, status: string) {
    super(`question report ${reportId} is ${status}`, { reportId, status });
  }
}

/** The question was retired: it no longer counts, so there is nothing to appeal or report. */
export class QuestionNotCountedError extends DomainError {
  readonly code = 'QUESTION_NOT_COUNTED';
  readonly httpStatus = 409;

  constructor(questionId: number) {
    super(`question ${questionId} is retired and no longer counts`, { questionId });
  }
}

/**
 * AC-6: the session is not waiting for CENTER to score it by one part, or its other part has no
 * question left either.
 */
export class ExamNothingToScoreError extends DomainError {
  readonly code = 'EXAM_NOTHING_TO_SCORE';
  readonly httpStatus = 409;

  constructor(sessionId: number, reason: 'NOT_WAITING' | 'NO_QUESTION_LEFT') {
    super(`exam session ${sessionId}: nothing to score by the other part (${reason})`, { sessionId, reason });
  }
}

/** Too many calls of one route by one user within the window (AC-12); `Retry-After` says when to retry. */
export class RateLimitedError extends DomainError {
  readonly code = 'RATE_LIMITED';
  readonly httpStatus = 429;

  constructor(route: string, retryAfterSeconds: number) {
    super(`too many requests to ${route}; retry in ${retryAfterSeconds} s`, { route, retryAfterSeconds });
  }
}

// Allocation rounds (US-5.2, CONTEXT D64).

/** Another run of the campaign holds `lock:allocation:{campaignId}` (AC-5). */
export class AllocationInProgressError extends DomainError {
  readonly code = 'ALLOCATION_IN_PROGRESS';
  readonly httpStatus = 409;

  constructor(campaignId: number) {
    super(`campaign ${campaignId} already has an allocation running`, { campaignId });
  }
}

/** What keeps a round from running (AC-6); `until` is when an appeal window ends. */
export interface AllocationPendingItem {
  kind: 'TEST_NOT_FINAL' | 'APPEAL_WINDOW_OPEN' | 'APPEAL_OPEN' | 'MATCH_NOT_CURRENT';
  preferenceId: number;
  studentId: number;
  jdId: number;
  until?: string;
}

/** AC-6: some preference has no final test score yet, or may still be appealed. The first 50 are listed. */
export class AllocationNotReadyError extends DomainError {
  readonly code = 'ALLOCATION_NOT_READY';
  readonly httpStatus = 409;

  constructor(campaignId: number, pending: readonly AllocationPendingItem[]) {
    super(`campaign ${campaignId}: ${pending.length} preferences are not final yet`, {
      campaignId,
      total: pending.length,
      pending: pending.slice(0, 50),
    });
  }
}

/** The round is published: it is not run, adjusted or published again (AC-6, AC-10). */
export class AllocationRoundPublishedError extends DomainError {
  readonly code = 'ALLOCATION_ROUND_PUBLISHED';
  readonly httpStatus = 409;

  constructor(campaignId: number, roundNo: number) {
    super(`campaign ${campaignId}: allocation round ${roundNo} is already published`, { campaignId, roundNo });
  }
}

/** `checkStability` refused the engine's result (AC-4): nothing was stored. A bug, never the user's fault. */
export class AllocationUnstableError extends DomainError {
  readonly code = 'ALLOCATION_UNSTABLE';
  readonly httpStatus = 500;

  constructor(campaignId: number, violations: readonly unknown[]) {
    super(`campaign ${campaignId}: the allocation result failed the stability check`, {
      campaignId,
      violations: violations.slice(0, 50),
    });
  }
}

/** US-5.9 AC-4: `checkOptimality` refused the global assignment: nothing was stored. A bug, never the user's fault. */
export class AllocationNotOptimalError extends DomainError {
  readonly code = 'ALLOCATION_NOT_OPTIMAL';
  readonly httpStatus = 500;

  constructor(campaignId: number, violations: readonly unknown[]) {
    super(`campaign ${campaignId}: the allocation result failed the optimality check`, {
      campaignId,
      violations: violations.slice(0, 50),
    });
  }
}

/** AC-8 (BR-07): the pair is not one of the round's eligible preferences; `reasons` say why. */
export class NominationNotEligibleError extends DomainError {
  readonly code = 'NOMINATION_NOT_ELIGIBLE';
  readonly httpStatus = 422;

  constructor(studentId: number, jdId: number, reasons: readonly string[]) {
    super(`student ${studentId} cannot be nominated to JD ${jdId}`, { studentId, jdId, reasons: [...reasons] });
  }
}

/** AC-8 (BR-09): the JD already holds C_j nominations in this round. */
export class NominationOverCapacityError extends DomainError {
  readonly code = 'NOMINATION_OVER_CAPACITY';
  readonly httpStatus = 422;

  constructor(jdId: number, capacity: number) {
    super(`JD ${jdId} already holds its ${capacity} nominations`, { jdId, capacity });
  }
}

/** AC-9 (BR-08): the student already has a running nomination in the campaign. */
export class NominationStudentActiveError extends DomainError {
  readonly code = 'NOMINATION_STUDENT_ACTIVE';
  readonly httpStatus = 409;

  constructor(studentId: number) {
    super(`student ${studentId} already has a running nomination`, { studentId });
  }
}

/** HR decides once per nomination (US-5.3 AC-7): it is no longer NOMINATED. */
export class NominationAlreadyDecidedError extends DomainError {
  readonly code = 'NOMINATION_ALREADY_DECIDED';
  readonly httpStatus = 409;

  constructor(nominationId: number, status: string) {
    super(`nomination ${nominationId} is already decided (${status})`, { nominationId, status });
  }
}

/**
 * HR may not ask for more candidates for the JD now (US-5.3 AC-9, GĐ8 step 3): no round published
 * yet, HR already invited as many as the quota, or already asked in this round.
 */
export class SupplementNotAllowedError extends DomainError {
  readonly code = 'SUPPLEMENT_NOT_ALLOWED';
  readonly httpStatus = 409;

  constructor(jdId: number, blockedBy: SupplementBlock, extra: Record<string, unknown> = {}) {
    super(`job description ${jdId}: a supplement request is not allowed (${blockedBy})`, { jdId, blockedBy, ...extra });
  }
}

/** An extension must move HR's deadline later than both now and the current deadline (US-5.3 AC-10). */
export class ReviewDeadlineNotLaterError extends DomainError {
  readonly code = 'REVIEW_DEADLINE_NOT_LATER';
  readonly httpStatus = 422;

  constructor(roundId: number, jdId: number, currentDueAt: Date) {
    super(`round ${roundId}, job description ${jdId}: the new deadline must be after ${currentDueAt.toISOString()} and now`, {
      roundId,
      jdId,
      currentDueAt: currentDueAt.toISOString(),
    });
  }
}

/** An interview needs a nomination HR invited and that has no result yet (US-5.4 AC-1, AC-3). */
export class NominationNotInInterviewError extends DomainError {
  readonly code = 'NOMINATION_NOT_IN_INTERVIEW';
  readonly httpStatus = 409;

  constructor(nominationId: number, status: string) {
    super(`nomination ${nominationId} is not in INTERVIEW (${status})`, { nominationId, status });
  }
}

/** A nomination has one interview (US-5.4 AC-1); HR moves it with `PUT /api/interviews/{id}`. */
export class InterviewAlreadyScheduledError extends DomainError {
  readonly code = 'INTERVIEW_ALREADY_SCHEDULED';
  readonly httpStatus = 409;

  constructor(nominationId: number, interviewId?: number) {
    super(`nomination ${nominationId} already has an interview`, { nominationId, ...(interviewId ? { interviewId } : {}) });
  }
}

/** The student asks for another time once per interview (FR-30, US-5.4 AC-2). */
export class InterviewRescheduleAlreadyRequestedError extends DomainError {
  readonly code = 'INTERVIEW_RESCHEDULE_ALREADY_REQUESTED';
  readonly httpStatus = 409;

  constructor(interviewId: number) {
    super(`interview ${interviewId}: the one reschedule request was already made`, { interviewId });
  }
}

/** An interview is scheduled for later than now, by the server's clock (US-5.4 AC-1, AC-2). */
export class InterviewTimeNotFutureError extends DomainError {
  readonly code = 'INTERVIEW_TIME_NOT_FUTURE';
  readonly httpStatus = 422;

  constructor(scheduledAt: Date) {
    super(`an interview must be scheduled after now (${scheduledAt.toISOString()})`, { scheduledAt: scheduledAt.toISOString() });
  }
}

/** BR-14 (CONTEXT D66): RESERVE is for a student who passed once no place is left; this JD still has one. */
export class InterviewReservePlacesLeftError extends DomainError {
  readonly code = 'INTERVIEW_RESERVE_PLACES_LEFT';
  readonly httpStatus = 409;

  constructor(interviewId: number, placesLeft: number) {
    super(`interview ${interviewId}: RESERVE while the JD has ${placesLeft} free place(s)`, { interviewId, placesLeft });
  }
}

/** The offer's deadline has passed by the server's clock (US-5.4 AC-8); the sweep expires it. */
export class OfferExpiredError extends DomainError {
  readonly code = 'OFFER_EXPIRED';
  readonly httpStatus = 409;

  constructor(offerId: number, expiresAt: Date) {
    super(`offer ${offerId} expired at ${expiresAt.toISOString()}`, { offerId, expiresAt: expiresAt.toISOString() });
  }
}

/** An offer is answered once (US-5.4 AC-6…AC-8): accepted, declined or expired already. */
export class OfferAlreadyAnsweredError extends DomainError {
  readonly code = 'OFFER_ALREADY_ANSWERED';
  readonly httpStatus = 409;

  constructor(offerId: number, status: string) {
    super(`offer ${offerId} is already answered (${status})`, { offerId, status });
  }
}

/**
 * The next supplementary round cannot be opened yet (US-5.5 AC-1, CONTEXT D67): `blockers` are the
 * codes of SUPPLEMENTARY_BLOCKERS; with REVIEW_PENDING, the last deadline of HR's open nominations.
 */
export class SupplementaryRoundNotReadyError extends DomainError {
  readonly code = 'SUPPLEMENTARY_ROUND_NOT_READY';
  readonly httpStatus = 409;

  constructor(campaignId: number, roundNo: number | null, blockers: readonly string[], review: { pending: number; dueAt: string | null }) {
    super(`campaign ${campaignId}: supplementary round ${roundNo ?? '?'} cannot be opened (${blockers.join(', ')})`, {
      campaignId,
      roundNo,
      blockers: [...blockers],
      reviewPending: review.pending,
      reviewDueAt: review.dueAt,
    });
  }
}

/** R_max rounds were run (US-5.5 AC-5, PRD GĐ10 step 4): no round opens or runs any more. */
export class RMaxReachedError extends DomainError {
  readonly code = 'R_MAX_REACHED';
  readonly httpStatus = 409;

  constructor(campaignId: number, rMax: number) {
    super(`campaign ${campaignId}: ${rMax} allocation rounds were run (R_max)`, { campaignId, rMax });
  }
}

/** Round `roundNo` ≥ 2 runs only once the center opened it (US-5.5 AC-3). */
export class SupplementaryRoundNotOpenError extends DomainError {
  readonly code = 'SUPPLEMENTARY_ROUND_NOT_OPEN';
  readonly httpStatus = 409;

  constructor(campaignId: number, roundNo: number) {
    super(`campaign ${campaignId}: supplementary round ${roundNo} is not open`, { campaignId, roundNo });
  }
}

/**
 * The campaign cannot be closed yet (US-5.5 AC-7, CONTEXT D67): `blockers` are the codes of
 * CAMPAIGN_CLOSE_BLOCKERS; `running` lists the nominations still running (first 50).
 */
export class CampaignCloseBlockedError extends DomainError {
  readonly code = 'CAMPAIGN_CLOSE_BLOCKED';
  readonly httpStatus = 409;

  constructor(
    campaignId: number,
    blockers: readonly string[],
    running: readonly { nominationId: number; studentId: number; jdId: number; status: string }[],
  ) {
    super(`campaign ${campaignId}: cannot be closed (${blockers.join(', ')})`, {
      campaignId,
      blockers: [...blockers],
      total: running.length,
      running: running.slice(0, 50),
    });
  }
}

/** BR-12 (US-5.5 AC-4): the pair was nominated before and that nomination ended. */
export class NominationPairEndedError extends DomainError {
  readonly code = 'NOMINATION_PAIR_ENDED';
  readonly httpStatus = 409;

  constructor(studentId: number, jdId: number) {
    super(`student ${studentId} was nominated to JD ${jdId} before: not again in this campaign`, { studentId, jdId });
  }
}
