// Public entry of the iam module (CONTEXT D22): other code imports only from here.
export { IamModule } from './iam.module.js';
export { hashPassword } from './domain/password.js';
export { InvitationService, type InviteHrInput } from './application/invitation.service.js';
export { UserDirectory, type UserContact } from './application/user-directory.service.js';
export { PasswordResetService } from './application/password-reset.service.js';
export {
  HR_INVITED,
  type HrInvitedEvent,
  PASSWORD_RESET_REQUESTED,
  type PasswordResetRequestedEvent,
  STUDENT_INVITED,
  type StudentInvitedEvent,
} from './domain/events.js';
