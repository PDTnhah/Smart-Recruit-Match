import { Module } from '@nestjs/common';
import { AllocationModule } from '../allocation/index.js';
import { AssessmentModule } from '../assessment/index.js';
import { CampaignModule } from '../campaign/index.js';
import { CompanyModule } from '../company/index.js';
import { IamModule } from '../iam/index.js';
import { InterviewModule } from '../interview/index.js';
import { MatchingModule } from '../matching/index.js';
import { ReviewModule } from '../review/index.js';
import { StudentModule } from '../student/index.js';
import { DashboardController } from './api/dashboard.controller.js';
import { ReportsController } from './api/reports.controller.js';
import { CloseReportService } from './application/close-report.service.js';
import { DashboardService } from './application/dashboard.service.js';

/**
 * Dashboard and close reports of a campaign (ARCHITECTURE › Các module, FR-33, FR-34, US-6.1,
 * US-6.5). Owns no table: it counts through the services the other modules export and never calls
 * the LLM; the summary of HR's rejection reasons is read from the review module, which owns that job
 * (AGENTS › Invariant 13, `.dependency-cruiser.cjs` › reporting-no-ai-no-tables, CONTEXT D71).
 * Reports are files in the `reports` bucket. Relies on the global DbModule, ClockModule and
 * StorageModule set up in AppModule.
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
    IamModule,
  ],
  controllers: [DashboardController, ReportsController],
  providers: [DashboardService, CloseReportService],
})
export class ReportingModule {}
