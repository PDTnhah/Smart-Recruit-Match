import {
  AcceptInvitationRequestSchema,
  AuthSessionSchema,
  ChangePasswordRequestSchema,
  CreateUserRequestSchema,
  ForgotPasswordRequestSchema,
  ListUsersQuerySchema,
  LoginRequestSchema,
  MeSchema,
  MyProfileSchema,
  ResetPasswordRequestSchema,
  RosterImportResultSchema,
  RosterListQuerySchema,
  RosterListSchema,
  RosterStudentInputSchema,
  RosterStudentSchema,
  RosterTemplateQuerySchema,
  UpdateMyProfileRequestSchema,
  UpdateRosterStudentRequestSchema,
  UpdateUserStatusRequestSchema,
  UserListSchema,
  UserSummarySchema,
} from '@srm/shared';
import { createZodDto } from 'nestjs-zod';

// DTO classes over the shared Zod schemas (AD-6): the global pipe validates requests with them,
// @ZodResponse serializes responses, and @nestjs/swagger documents both.

export class LoginRequestDto extends createZodDto(LoginRequestSchema) {}
export class AcceptInvitationRequestDto extends createZodDto(AcceptInvitationRequestSchema) {}
export class AuthSessionDto extends createZodDto(AuthSessionSchema) {}
export class MeDto extends createZodDto(MeSchema) {}
export class CreateUserRequestDto extends createZodDto(CreateUserRequestSchema) {}
export class UserSummaryDto extends createZodDto(UserSummarySchema) {}
export class ListUsersQueryDto extends createZodDto(ListUsersQuerySchema) {}
export class UserListDto extends createZodDto(UserListSchema) {}
export class UpdateUserStatusRequestDto extends createZodDto(UpdateUserStatusRequestSchema) {}
export class MyProfileDto extends createZodDto(MyProfileSchema) {}
export class UpdateMyProfileRequestDto extends createZodDto(UpdateMyProfileRequestSchema) {}
export class ForgotPasswordRequestDto extends createZodDto(ForgotPasswordRequestSchema) {}
export class ResetPasswordRequestDto extends createZodDto(ResetPasswordRequestSchema) {}
export class ChangePasswordRequestDto extends createZodDto(ChangePasswordRequestSchema) {}
export class RosterListQueryDto extends createZodDto(RosterListQuerySchema) {}
export class RosterListDto extends createZodDto(RosterListSchema) {}
export class RosterStudentDto extends createZodDto(RosterStudentSchema) {}
export class RosterStudentInputDto extends createZodDto(RosterStudentInputSchema) {}
export class UpdateRosterStudentRequestDto extends createZodDto(UpdateRosterStudentRequestSchema) {}
export class RosterTemplateQueryDto extends createZodDto(RosterTemplateQuerySchema) {}
export class RosterImportResultDto extends createZodDto(RosterImportResultSchema) {}
