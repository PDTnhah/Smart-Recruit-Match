import { Injectable, type OnModuleInit } from '@nestjs/common';
import { ReviewGateRegistry } from '../../allocation/index.js';
import { deadlineKey } from '../infrastructure/review.repository.js';
import { ReviewDeadlineService } from './review-deadline.service.js';
import { SupplementRequestService } from './supplement-request.service.js';

/**
 * Tells allocation, at startup, HR's deadlines and the supplement requests (US-5.5 AC-1, AC-2,
 * CONTEXT D67): the supplementary round opens only once HR has answered or its deadline passed, and
 * marks the JDs whose HR asked for more candidates. Allocation cannot import this module, which
 * depends on it (AGENTS › Invariant 13).
 */
@Injectable()
export class ReviewGateRegistration implements OnModuleInit {
  constructor(
    private readonly registry: ReviewGateRegistry,
    private readonly deadlines: ReviewDeadlineService,
    private readonly supplements: SupplementRequestService,
  ) {}

  onModuleInit(): void {
    this.registry.register({
      deadlinesOf: async (round, jdIds) => {
        const sources = jdIds.map((jdId) => ({ ...round, jdId }));
        const found = await this.deadlines.deadlinesOf(sources);
        const byJd = new Map<number, Date>();
        for (const jdId of jdIds) {
          const deadline = found.get(deadlineKey(round.roundId, jdId));
          if (deadline) byJd.set(jdId, deadline.dueAt);
        }
        return byJd;
      },
      supplementRequestedJdIds: async (campaignId) =>
        new Set((await this.supplements.listOfCampaign(campaignId)).map((request) => request.jdId)),
    });
  }
}
