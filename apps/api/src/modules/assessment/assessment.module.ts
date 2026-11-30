import { Module } from '@nestjs/common';
import { StateModule } from '../../common/state/index.js';
import { AiGatewayModule } from '../aigateway/index.js';
import { AuditModule } from '../audit/index.js';
import { CampaignModule } from '../campaign/index.js';
import { CompanyModule } from '../company/index.js';
import { IamModule } from '../iam/index.js';
import { MatchingModule } from '../matching/index.js';
import { NotificationModule } from '../notification/index.js';
import { StudentModule } from '../student/index.js';
import { AppealController } from './api/appeal.controller.js';
import { BlueprintController } from './api/blueprint.controller.js';
import { CvTrustController } from './api/cv-trust.controller.js';
import { EssayGradingController } from './api/essay-grading.controller.js';
import { ExamSessionController } from './api/exam-session.controller.js';
import { ManualGradingController } from './api/manual-grading.controller.js';
import { ManualQuestionsController } from './api/manual-questions.controller.js';
import { QuestionBankController } from './api/question-bank.controller.js';
import { QuestionController } from './api/question.controller.js';
import { ReviewSampleController } from './api/review-sample.controller.js';
import { AppealHolds } from './application/appeal-holds.js';
import { AppealService } from './application/appeal.service.js';
import { BankQuestionsService } from './application/bank-questions.service.js';
import { BlueprintService } from './application/blueprint.service.js';
import { CvTrustService } from './application/cv-trust.service.js';
import { CvVerificationResultsHandler } from './application/cv-verification-results.handler.js';
import { CvVerificationScheduler } from './application/cv-verification.scheduler.js';
import { DrawableBankCache } from './application/drawable-bank-cache.js';
import { EssayGradingService } from './application/essay-grading.service.js';
import { EssayResultsHandler } from './application/essay-results.handler.js';
import { ExamResultService } from './application/exam-result.service.js';
import { ExamScheduler } from './application/exam-scheduler.js';
import { ExamSessionService } from './application/exam-session.service.js';
import { ExamStatsService } from './application/exam-stats.service.js';
import { ManualQuestionsService } from './application/manual-questions.service.js';
import { GradingScheduler } from './application/grading.scheduler.js';
import { GradingService } from './application/grading.service.js';
import { ManualGradingService } from './application/manual-grading.service.js';
import { McqGrader } from './application/mcq-grader.js';
import { QuestionBankService } from './application/question-bank.service.js';
import { QuestionReportService } from './application/question-report.service.js';
import { QuestionResultsHandler } from './application/question-results.handler.js';
import { RegradeScheduler } from './application/regrade.scheduler.js';
import { RegradeService } from './application/regrade.service.js';
import { ReviewSampleService } from './application/review-sample.service.js';
import { AllocationResultsService } from './application/allocation-results.service.js';
import { ReviewResultsService } from './application/review-results.service.js';
import { THRESHOLD_HOLDS } from './application/threshold-holds.js';
import { ThresholdScheduler } from './application/threshold.scheduler.js';
import { AppealsRepository } from './infrastructure/appeals.repository.js';
import { CvVerificationsRepository } from './infrastructure/cv-verifications.repository.js';
import { EssayGradingRunsRepository } from './infrastructure/essay-grading-runs.repository.js';
import { ExamAnswerStore } from './infrastructure/exam-answer-store.js';
import { ExamGradingRepository } from './infrastructure/exam-grading.repository.js';
import { ExamSessionsRepository } from './infrastructure/exam-sessions.repository.js';
import { ManualGradingRepository } from './infrastructure/manual-grading.repository.js';
import { QuestionBanksRepository } from './infrastructure/question-banks.repository.js';
import { QuestionGenerationRunsRepository } from './infrastructure/question-generation-runs.repository.js';
import { QuestionReviewsRepository } from './infrastructure/question-reviews.repository.js';

/**
 * Tests of GĐ5 (ARCHITECTURE › Các module, FR-18, FR-20, US-4.1–US-4.3): the exam blueprint of
 * each approved JD, its question bank, the generation runs of the Test Generator with the
 * Validator's verdicts, the lock, the exam room with its sweep, and grading (US-4.4): multiple
 * choice by code, essays by the Grader, S_test and S_final, the grading and threshold sweeps; and
 * manual grading of the essays the Grader handed over (US-4.5); part C, the CV verification
 * questions and their trust index (US-4.8); the sample review of a bank by HR or CENTER (US-4.9);
 * every question of a bank, and CENTER rejecting one by hand (US-4.11); appeals, reports of wrong
 * questions and the regrade of the papers with a retired question (US-4.6).
 * Reads JDs, campaigns, preferences and CVs through the services those modules export, finds
 * students' accounts through IamModule and notifies through NotificationModule; sends jobs through
 * AiGatewayModule. Relies on
 * the global DbModule, RedisModule, ClockModule and EventEmitterModule set up in AppModule.
 */
@Module({
  imports: [
    StateModule,
    AuditModule,
    CampaignModule,
    CompanyModule,
    AiGatewayModule,
    MatchingModule,
    IamModule,
    NotificationModule,
    StudentModule,
  ],
  controllers: [
    BlueprintController,
    QuestionBankController,
    QuestionController,
    ReviewSampleController,
    ManualQuestionsController,
    ExamSessionController,
    EssayGradingController,
    ManualGradingController,
    CvTrustController,
    AppealController,
  ],
  providers: [
    QuestionBankService,
    BankQuestionsService,
    BlueprintService,
    QuestionResultsHandler,
    QuestionBanksRepository,
    QuestionGenerationRunsRepository,
    ReviewSampleService,
    ManualQuestionsService,
    QuestionReviewsRepository,
    DrawableBankCache,
    ExamSessionService,
    ExamStatsService,
    ExamScheduler,
    ExamSessionsRepository,
    ExamAnswerStore,
    McqGrader,
    GradingService,
    EssayGradingService,
    EssayResultsHandler,
    ExamResultService,
    GradingScheduler,
    ThresholdScheduler,
    ExamGradingRepository,
    EssayGradingRunsRepository,
    ManualGradingService,
    ManualGradingRepository,
    CvVerificationsRepository,
    CvVerificationScheduler,
    CvVerificationResultsHandler,
    CvTrustService,
    AllocationResultsService,
    ReviewResultsService,
    AppealsRepository,
    AppealService,
    QuestionReportService,
    RegradeService,
    RegradeScheduler,
    AppealHolds,
    // US-4.6: sessions with an open appeal or report, a retired question not regraded, an empty part.
    { provide: THRESHOLD_HOLDS, useExisting: AppealHolds },
  ],
  exports: [
    QuestionBankService,
    GradingService,
    CvTrustService,
    AllocationResultsService,
    ReviewResultsService,
    ExamStatsService,
  ],
})
export class AssessmentModule {}
