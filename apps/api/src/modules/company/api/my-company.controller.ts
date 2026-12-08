import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Company } from '@srm/shared';
import { ZodResponse } from 'nestjs-zod';
import { type AuthUser, CurrentUser, Roles } from '../../../common/auth/index.js';
import { CompanyService } from '../application/company.service.js';
import { CompanyDto, UpdateMyCompanyRequestDto } from './dto.js';

/**
 * HR's own company profile (US-1.12 AC-3, CONTEXT D74). The company comes from the token, so no id
 * is sent and no other company can be reached (BR-11). The name stays the center's to change.
 */
@ApiTags('companies')
@Roles('HR')
@Controller('me/company')
export class MyCompanyController {
  constructor(private readonly companies: CompanyService) {}

  @Get()
  @ZodResponse({ status: 200, type: CompanyDto })
  get(@CurrentUser() user: AuthUser): Promise<Company> {
    return this.companies.mine(user);
  }

  @Patch()
  @ZodResponse({ status: 200, type: CompanyDto })
  update(@CurrentUser() user: AuthUser, @Body() body: UpdateMyCompanyRequestDto): Promise<Company> {
    return this.companies.updateMine(user, body);
  }
}
