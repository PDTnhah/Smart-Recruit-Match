import { Injectable } from '@nestjs/common';
import type { DbTx } from '../../../db/types.js';
import { ExamSessionsRepository } from '../infrastructure/exam-sessions.repository.js';

/**
 * Exam counts for the reporting module (US-6.1), so it never reads `core.exam_sessions` itself
 * (AGENTS › Invariant 13).
 */
@Injectable()
export class ExamStatsService {
  constructor(private readonly sessions: ExamSessionsRepository) {}

  /** Students of the campaign who handed in at least one paper (funnel stage 4). With `tx`, read in it. */
  submittedStudents(campaignId: number, options: { tx?: DbTx } = {}): Promise<number> {
    return this.sessions.countSubmittedStudents(campaignId, options.tx);
  }
}
