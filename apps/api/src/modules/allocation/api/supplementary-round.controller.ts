import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { CloseCampaignResult, SupplementaryOverview } from '@srm/shared';
import { ZodResponse } from 'nestjs-zod';
import { type AuthUser, CurrentUser, Roles } from '../../../common/auth/index.js';
import { IdParamDto } from '../../../common/validation/id-param.dto.js';
import { userActor } from '../../audit/index.js';
import { CampaignCloseService } from '../application/campaign-close.service.js';
import { SupplementaryRoundService } from '../application/supplementary-round.service.js';
import { CloseCampaignRequestDto, CloseCampaignResultDto, SupplementaryOverviewDto } from './dto.js';

/**
 * GĐ10 for the center (FR-32, US-5.5 AC-1, AC-2, AC-7, AC-8): the next supplementary round, opening
 * it, closing the campaign. CENTER only; round r itself runs through `POST …/allocation-rounds`.
 */
@ApiTags('allocation')
@Controller('campaigns/:id')
export class CampaignSupplementaryController {
  constructor(
    private readonly rounds: SupplementaryRoundService,
    private readonly closing: CampaignCloseService,
  ) {}

  @Roles('CENTER')
  @Get('supplementary-rounds')
  @ZodResponse({ status: 200, type: SupplementaryOverviewDto })
  overview(@Param() { id }: IdParamDto): Promise<SupplementaryOverview> {
    return this.rounds.overview(id);
  }

  @Roles('CENTER')
  @Post('supplementary-rounds')
  @HttpCode(201)
  @ZodResponse({ status: 201, type: SupplementaryOverviewDto })
  open(@CurrentUser() user: AuthUser, @Param() { id }: IdParamDto): Promise<SupplementaryOverview> {
    return this.rounds.open(id, userActor(user));
  }

  @Roles('CENTER')
  @Post('close')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: CloseCampaignResultDto })
  close(
    @CurrentUser() user: AuthUser,
    @Param() { id }: IdParamDto,
    @Body() body: CloseCampaignRequestDto,
  ): Promise<CloseCampaignResult> {
    return this.closing.close(id, body, userActor(user));
  }
}
