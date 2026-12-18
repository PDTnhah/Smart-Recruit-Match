import { Module } from '@nestjs/common';
import { StateModule } from '../../common/state/index.js';
import { AssessmentModule } from '../assessment/index.js';
import { AuditModule } from '../audit/index.js';
import { CampaignModule } from '../campaign/index.js';
import { CompanyModule } from '../company/index.js';
import { IamModule } from '../iam/index.js';
import { MatchingModule } from '../matching/index.js';
import { NotificationModule } from '../notification/index.js';
import { StudentModule } from '../student/index.js';
import { AllocationRoundsController, CampaignAllocationRoundsController } from './api/allocation-rounds.controller.js';
import { MeAllocationResultsController } from './api/me-allocation-results.controller.js';
import { CampaignSupplementaryController } from './api/supplementary-round.controller.js';
import { AllocationRoundService } from './application/allocation-round.service.js';
import { AllocationViewService } from './application/allocation-view.service.js';
import { CampaignCloseService } from './application/campaign-close.service.js';
import { ALLOCATION_ENGINES, type AllocationEngines, DEFERRED_ACCEPTANCE_ENGINE, GLOBAL_OPTIMIZATION_ENGINE } from './application/engine.js';
import { NominationService } from './application/nomination.service.js';
import { ReviewGateRegistry } from './application/review-gate.js';
import { SupplementaryRoundService } from './application/supplementary-round.service.js';
import { AllocationRoundRepository } from './infrastructure/allocation-round.repository.js';

/**
 * Allocation of GĐ7 and GĐ10 (ARCHITECTURE › Các module, FR-26, FR-27, FR-32, US-5.1, US-5.2, US-5.5,
 * CONTEXT D64, D67): the pure engine in `domain/`, the rounds and nominations this module owns,
 * supplementary rounds and closing the campaign; HR's deadlines come through ReviewGateRegistry. Reads preferences, tests,
 * students, JDs and accounts through the services those modules export; relies on the global
 * DbModule, RedisModule and ClockModule set up in AppModule.
 */
@Module({
  imports: [
    StateModule,
    AuditModule,
    CampaignModule,
    StudentModule,
    CompanyModule,
    MatchingModule,
    AssessmentModule,
    IamModule,
    NotificationModule,
  ],
  controllers: [
    CampaignAllocationRoundsController,
    AllocationRoundsController,
    MeAllocationResultsController,
    CampaignSupplementaryController,
  ],
  providers: [
    AllocationRoundService,
    AllocationViewService,
    AllocationRoundRepository,
    NominationService,
    SupplementaryRoundService,
    CampaignCloseService,
    ReviewGateRegistry,
    {
      provide: ALLOCATION_ENGINES,
      useValue: { DEFERRED_ACCEPTANCE: DEFERRED_ACCEPTANCE_ENGINE, GLOBAL_OPTIMIZATION: GLOBAL_OPTIMIZATION_ENGINE } satisfies AllocationEngines,
    },
  ],
  exports: [AllocationRoundService, AllocationViewService, NominationService, CampaignCloseService, ReviewGateRegistry],
})
export class AllocationModule {}
