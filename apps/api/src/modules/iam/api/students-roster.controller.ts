import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, StreamableFile, UploadedFile } from '@nestjs/common';
import { ApiProduces, ApiTags } from '@nestjs/swagger';
import type { RosterImportResult, RosterList, RosterStudent } from '@srm/shared';
import { ZodResponse } from 'nestjs-zod';
import { type AuthUser, CurrentUser, Roles } from '../../../common/auth/index.js';
import { ValidationFailedError } from '../../../common/errors/index.js';
import { contentDisposition } from '../../../common/storage/content-disposition.js';
import { SingleFileUpload, type UploadedFileLike } from '../../../common/storage/index.js';
import { IdParamDto } from '../../../common/validation/id-param.dto.js';
import { userActor } from '../../audit/index.js';
import { StudentAccountsService } from '../application/student-accounts.service.js';
import { buildRosterTemplate } from '../infrastructure/roster-template.js';
import {
  RosterImportResultDto,
  RosterListDto,
  RosterListQueryDto,
  RosterStudentDto,
  RosterStudentInputDto,
  RosterTemplateQueryDto,
  UpdateRosterStudentRequestDto,
} from './dto.js';

/**
 * The center's student roster (FR-44, US-1.14, CONTEXT D74): students and their accounts come
 * from the school's records. Only CENTER; HR, STUDENT and ADMIN get 403.
 */
@ApiTags('students')
@Roles('CENTER')
@Controller('students')
export class StudentsRosterController {
  constructor(private readonly roster: StudentAccountsService) {}

  /** AC-5: a page of the roster with each account's status. */
  @Get()
  @ZodResponse({ type: RosterListDto })
  list(@Query() query: RosterListQueryDto): Promise<RosterList> {
    return this.roster.list(query);
  }

  /** AC-1: the import template, `.xlsx` or `.csv`. */
  @Get('import-template')
  @ApiProduces('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv')
  async template(@Query() { format }: RosterTemplateQueryDto): Promise<StreamableFile> {
    const file = await buildRosterTemplate(format);
    return new StreamableFile(file.buffer, {
      type: file.contentType,
      disposition: contentDisposition(file.fileName).replace(/^inline/, 'attachment'),
      length: file.buffer.length,
    });
  }

  /** AC-1, AC-2: the whole file, or nothing and 400 with the problems of each row. */
  @Post('import')
  @HttpCode(200)
  @SingleFileUpload()
  @ZodResponse({ status: 200, type: RosterImportResultDto })
  import(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: UploadedFileLike | undefined,
  ): Promise<RosterImportResult> {
    if (!file) throw new ValidationFailedError([{ path: 'file', message: 'Chọn một file .xlsx hoặc .csv' }]);
    return this.roster.importFile(userActor(user), file);
  }

  /** AC-4: one student, with an account and its activation email. */
  @Post()
  @ZodResponse({ status: 201, type: RosterStudentDto })
  create(@CurrentUser() user: AuthUser, @Body() body: RosterStudentInputDto): Promise<RosterStudent> {
    return this.roster.create(userActor(user), body);
  }

  /** AC-4: the school record (with a reason), or the email of an account not yet activated. */
  @Patch(':id')
  @ZodResponse({ type: RosterStudentDto })
  update(
    @CurrentUser() user: AuthUser,
    @Param() { id }: IdParamDto,
    @Body() body: UpdateRosterStudentRequestDto,
  ): Promise<RosterStudent> {
    return this.roster.update(userActor(user), id, body);
  }

  /** AC-4: a new activation link; 409 ACCOUNT_ALREADY_ACTIVE once activated or locked. */
  @Post(':id/invitation')
  @HttpCode(204)
  resend(@CurrentUser() user: AuthUser, @Param() { id }: IdParamDto): Promise<void> {
    return this.roster.resendInvitation(userActor(user), id);
  }
}
