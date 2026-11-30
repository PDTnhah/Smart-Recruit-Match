import { Module } from '@nestjs/common';
import { AllocationModule } from '../allocation/index.js';
import { AssessmentModule } from '../assessment/index.js';
import { CampaignModule } from '../campaign/index.js';
import { CompanyModule } from '../company/index.js';
import { InterviewModule } from '../interview/index.js';
import { MatchingModule } from '../matching/index.js';
import { ReviewModule } from '../review/index.js';
import { StudentModule } from '../student/index.js';
import { DashboardController } from './api/dashboard.controller.js';
import { DashboardService } from './application/dashboard.service.js';

/**
 * Dashboard and reports of a campaign (ARCHITECTURE › Các module, FR-33, US-6.1). Owns no table:
 * it counts through the services the other modules export and never calls the LLM (AGENTS ›
 * Invariant 13, `.dependency-cruiser.cjs` › reporting-no-ai-no-tables). Relies on the global
 * DbModule and ClockModule set up in AppModule.
 */
@Module({
  imports: [
    CampaignModule,
    CompanyModule,
    StudentModule,
    MatchingModule,
    AssessmentModule,
    AllocationModule,
    ReviewModule,
    InterviewModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class ReportingModule {}
