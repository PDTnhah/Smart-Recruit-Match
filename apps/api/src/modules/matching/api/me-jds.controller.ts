import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { StudentJdDetail } from '@srm/shared';
import { ZodResponse } from 'nestjs-zod';
import { type AuthUser, CurrentUser, Roles } from '../../../common/auth/index.js';
import { IdParamDto } from '../../../common/validation/id-param.dto.js';
import { ShortlistService } from '../application/shortlist.service.js';
import { StudentJdDetailDto } from './dto.js';

/**
 * A JD of the campaign of the caller's CV, as the company published it (US-3.7 AC-2, CONTEXT D73).
 * The original file is `GET /api/files/student-jd:{id}/url`. Students only; 404 for any JD outside
 * their campaign (AGENTS › Invariant 7).
 */
@ApiTags('preferences')
@Controller('me/jds')
export class MeJdsController {
  constructor(private readonly shortlists: ShortlistService) {}

  @Roles('STUDENT')
  @Get(':id')
  @ZodResponse({ status: 200, type: StudentJdDetailDto })
  get(@CurrentUser() user: AuthUser, @Param() { id }: IdParamDto): Promise<StudentJdDetail> {
    return this.shortlists.jdDetailFor(user, id);
  }
}
