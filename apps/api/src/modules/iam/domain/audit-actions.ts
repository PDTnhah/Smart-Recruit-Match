/** Audit actions written by the iam module (entity `user`). */
export const IAM_AUDIT_ACTIONS = {
  /** A new HR account without a password, bound to a company. */
  HR_INVITED: 'HR_INVITED',
  /** A fresh link for an HR account that has not accepted yet. */
  HR_REINVITED: 'HR_REINVITED',
  /** The invited HR set a password. */
  HR_INVITATION_ACCEPTED: 'HR_INVITATION_ACCEPTED',
  /** The account holder changed their display name or phone (US-1.12). */
  PROFILE_UPDATED: 'PROFILE_UPDATED',
  /** The account holder changed their password; every other session ended (US-1.12). */
  PASSWORD_CHANGED: 'PASSWORD_CHANGED',
  /** Someone asked for a reset link of this account (US-1.13). */
  PASSWORD_RESET_REQUESTED: 'PASSWORD_RESET_REQUESTED',
  /** The password was set again through a reset link; every session ended (US-1.13). */
  PASSWORD_RESET: 'PASSWORD_RESET',
  /** A student account without a password was created from the roster (US-1.14). */
  STUDENT_INVITED: 'STUDENT_INVITED',
  /** A fresh activation link for a student account not yet activated (US-1.14). */
  STUDENT_REINVITED: 'STUDENT_REINVITED',
  /** The student set a password through the activation link (US-1.14). */
  STUDENT_ACTIVATED: 'STUDENT_ACTIVATED',
  /** The center changed the email of a student account not yet activated (US-1.14). */
  STUDENT_EMAIL_CHANGED: 'STUDENT_EMAIL_CHANGED',
  /** ADMIN locked the account; every session ended (US-1.15). */
  USER_LOCKED: 'USER_LOCKED',
  /** ADMIN unlocked the account (US-1.15). */
  USER_UNLOCKED: 'USER_UNLOCKED',
} as const;

/** Audit entity of `users` rows. */
export const USER_ENTITY = 'user';
