import { Body, Controller, Get, Header, HttpCode, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { CampaignReport, CampaignReportList, FileUrl } from '@srm/shared';
import { ZodResponse } from 'nestjs-zod';
import { type AuthUser, CurrentUser, Roles } from '../../../common/auth/index.js';
import { RateLimit } from '../../../common/rate-limit/index.js';
import { IdParamDto } from '../../../common/validation/id-param.dto.js';
import { CloseReportService } from '../application/close-report.service.js';
import {
  CampaignReportDto,
  CampaignReportListDto,
  CampaignReportParamDto,
  CampaignReportUrlDto,
  ExportCampaignReportRequestDto,
} from './dto.js';

/**
 * Close reports of a campaign for the center (FR-34, UC-08, US-6.5): export once the campaign is
 * CLOSED, list, and download through a URL valid for 5 minutes. CENTER only (AC-6).
 */
@ApiTags('reporting')
@Controller('campaigns')
export class ReportsController {
  constructor(private readonly reports: CloseReportService) {}

  /** AC-1, AC-6: 201 with the stored report; 409 CAMPAIGN_PHASE_MISMATCH unless the campaign is CLOSED. */
  @Roles('CENTER')
  @RateLimit('campaign.report', 10)
  @Post(':id/reports')
  @HttpCode(201)
  @ZodResponse({ status: 201, type: CampaignReportDto })
  export(
    @CurrentUser() user: AuthUser,
    @Param() { id }: IdParamDto,
    @Body() body: ExportCampaignReportRequestDto,
  ): Promise<CampaignReport> {
    return this.reports.export(id, body.format, user);
  }

  @Roles('CENTER')
  @Get(':id/reports')
  @ZodResponse({ status: 200, type: CampaignReportListDto })
  list(@Param() { id }: IdParamDto): Promise<CampaignReportList> {
    return this.reports.list(id);
  }

  @Roles('CENTER')
  @Get(':id/reports/:reportId/url')
  @Header('Cache-Control', 'no-store')
  @ZodResponse({ status: 200, type: CampaignReportUrlDto })
  url(@Param() { id, reportId }: CampaignReportParamDto): Promise<FileUrl> {
    return this.reports.url(id, reportId);
  }
}
