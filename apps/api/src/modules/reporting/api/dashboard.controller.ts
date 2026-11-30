import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { CampaignDashboard } from '@srm/shared';
import { ZodResponse } from 'nestjs-zod';
import { Roles } from '../../../common/auth/index.js';
import { IdParamDto } from '../../../common/validation/id-param.dto.js';
import { DashboardService } from '../application/dashboard.service.js';
import { CampaignDashboardDto } from './dto.js';

/** The campaign dashboard of the center portal (FR-33, US-6.1): CENTER only (AC-7). */
@ApiTags('reporting')
@Controller('campaigns')
export class DashboardController {
  constructor(private readonly dashboards: DashboardService) {}

  @Roles('CENTER')
  @Get(':id/dashboard')
  @ZodResponse({ status: 200, type: CampaignDashboardDto })
  dashboard(@Param() { id }: IdParamDto): Promise<CampaignDashboard> {
    return this.dashboards.dashboard(id);
  }
}
