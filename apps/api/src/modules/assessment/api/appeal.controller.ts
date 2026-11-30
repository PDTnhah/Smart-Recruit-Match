import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type {
  AppealDetail,
  AppealQueue,
  AppealResolutionResult,
  ExamAppeal,
  MyQuestionReport,
  QuestionReportDecision,
  QuestionReportQueue,
  ScoreRemainingPartResult,
} from '@srm/shared';
import { ZodResponse } from 'nestjs-zod';
import { type AuthUser, CurrentUser, Roles } from '../../../common/auth/index.js';
import { RateLimit } from '../../../common/rate-limit/index.js';
import { IdParamDto } from '../../../common/validation/id-param.dto.js';
import { AppealService } from '../application/appeal.service.js';
import { QuestionReportService } from '../application/question-report.service.js';
import { RegradeService } from '../application/regrade.service.js';
import {
  AcceptQuestionReportRequestDto,
  AppealDetailDto,
  AppealQueueDto,
  AppealQueueQueryDto,
  AppealRequestDto,
  AppealResolutionRequestDto,
  AppealResolutionResultDto,
  ExamAppealDto,
  MyQuestionReportDto,
  QuestionReportDecisionDto,
  QuestionReportQueueDto,
  QuestionReportQueueQueryDto,
  QuestionReportRequestDto,
  RejectQuestionReportRequestDto,
  ScoreRemainingPartRequestDto,
  ScoreRemainingPartResultDto,
} from './dto.js';

/**
 * Appeals and reports of wrong questions (FR-24, US-4.6, CONTEXT D69). A student appeals an essay
 * or reports a question of their own paper (another student's reads as missing, 404, BR-11);
 * CENTER resolves them (a lecturer through a CENTER account, as US-4.5). Other roles get 403.
 * CENTER's responses show nothing of the student (BR-03); a student's never the answer key or the
 * rubric (AGENTS › Invariant 8).
 */
@ApiTags('appeals')
@Controller()
export class AppealController {
  constructor(
    private readonly appeals: AppealService,
    private readonly reports: QuestionReportService,
    private readonly regrade: RegradeService,
  ) {}

  /** AC-1: an appeal of an essay of the student's own published result, within the window. */
  @Roles('STUDENT')
  @RateLimit('exam.appeal', 10)
  @Post('exam-answers/:id/appeal')
  @ZodResponse({ status: 201, type: ExamAppealDto })
  appeal(@CurrentUser() user: AuthUser, @Param() { id }: IdParamDto, @Body() body: AppealRequestDto): Promise<ExamAppeal> {
    return this.appeals.request(user, id, body);
  }

  /** AC-4: a report of a question of the student's own paper, during the test or within the window. */
  @Roles('STUDENT')
  @RateLimit('exam.report', 20)
  @Post('questions/:id/reports')
  @ZodResponse({ status: 201, type: MyQuestionReportDto })
  report(
    @CurrentUser() user: AuthUser,
    @Param() { id }: IdParamDto,
    @Body() body: QuestionReportRequestDto,
  ): Promise<MyQuestionReport> {
    return this.reports.report(user, id, body);
  }

  /** AC-2, AC-6, AC-9: the campaign's appeals, and its sessions waiting to be scored by one part. */
  @Roles('CENTER')
  @Get('campaigns/:id/appeals')
  @ZodResponse({ status: 200, type: AppealQueueDto })
  queue(@Param() { id }: IdParamDto, @Query() query: AppealQueueQueryDto): Promise<AppealQueue> {
    return this.appeals.queue(id, query);
  }

  /** AC-2: the grading pane of the answer, with its appeal. */
  @Roles('CENTER')
  @Get('exam-answers/:id/appeal')
  @ZodResponse({ status: 200, type: AppealDetailDto })
  detail(@Param() { id }: IdParamDto): Promise<AppealDetail> {
    return this.appeals.detail(id);
  }

  /** AC-2, AC-3: points per criterion; code adds them and computes the session again. */
  @Roles('CENTER')
  @Post('exam-answers/:id/appeal/resolution')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: AppealResolutionResultDto })
  resolve(
    @CurrentUser() user: AuthUser,
    @Param() { id }: IdParamDto,
    @Body() body: AppealResolutionRequestDto,
  ): Promise<AppealResolutionResult> {
    return this.appeals.resolve(id, body, user);
  }

  /** AC-5, AC-9: the campaign's reported questions, with how many students report each. */
  @Roles('CENTER')
  @Get('campaigns/:id/question-reports')
  @ZodResponse({ status: 200, type: QuestionReportQueueDto })
  reportQueue(@Param() { id }: IdParamDto, @Query() query: QuestionReportQueueQueryDto): Promise<QuestionReportQueue> {
    return this.reports.queue(id, query);
  }

  /** AC-5: the report closed with a note for its student. */
  @Roles('CENTER')
  @Post('question-reports/:id/reject')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: QuestionReportDecisionDto })
  reject(
    @CurrentUser() user: AuthUser,
    @Param() { id }: IdParamDto,
    @Body() body: RejectQuestionReportRequestDto,
  ): Promise<QuestionReportDecision> {
    return this.reports.reject(user, id, body);
  }

  /** AC-5, AC-6: the question retired, its open reports closed, its papers graded again. */
  @Roles('CENTER')
  @Post('question-reports/:id/accept')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: QuestionReportDecisionDto })
  accept(
    @CurrentUser() user: AuthUser,
    @Param() { id }: IdParamDto,
    @Body() body: AcceptQuestionReportRequestDto,
  ): Promise<QuestionReportDecision> {
    return this.reports.accept(user, id, body);
  }

  /** AC-6: a paper whose part lost every question, scored by its other part alone. */
  @Roles('CENTER')
  @Post('exam-sessions/:id/score-remaining-part')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: ScoreRemainingPartResultDto })
  scoreRemainingPart(
    @CurrentUser() user: AuthUser,
    @Param() { id }: IdParamDto,
    @Body() body: ScoreRemainingPartRequestDto,
  ): Promise<ScoreRemainingPartResult> {
    return this.regrade.scoreRemainingPart(user, id, body);
  }
}
