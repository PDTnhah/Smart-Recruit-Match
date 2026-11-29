import { Injectable } from '@nestjs/common';

/**
 * What HR review tells allocation about a published round (US-5.5 AC-1, AC-2, CONTEXT D67). The
 * module `review` owns HR's deadlines (SLA, extensions) and the supplement requests, and already
 * depends on allocation, so it registers this at startup instead of allocation importing it
 * (AGENTS › Invariant 13), the way modules register file resolvers in `FileAccessRegistry`.
 */
export interface ReviewGate {
  /** HR's deadline for each of `jdIds` in the round, by JD id (`published_at` + SLA, or the extension). */
  deadlinesOf(round: { roundId: number; campaignId: number; publishedAt: Date }, jdIds: readonly number[]): Promise<Map<number, Date>>;
  /** JDs of the campaign whose HR asked for more candidates in any round (GĐ8 step 3). */
  supplementRequestedJdIds(campaignId: number): Promise<Set<number>>;
}

@Injectable()
export class ReviewGateRegistry {
  private gate: ReviewGate | undefined;

  register(gate: ReviewGate): void {
    if (this.gate) throw new Error('ReviewGateRegistry: a review gate is already registered');
    this.gate = gate;
  }

  /** Fails loudly: without the review module, HR's deadlines are unknown and no round may open. */
  get(): ReviewGate {
    if (!this.gate) throw new Error('ReviewGateRegistry: no review gate registered (is ReviewModule imported?)');
    return this.gate;
  }
}
