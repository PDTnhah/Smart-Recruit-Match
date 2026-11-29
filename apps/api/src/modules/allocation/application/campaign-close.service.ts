import { Inject, Injectable } from '@nestjs/common';
import type { CloseCampaignRequest, CloseCampaignResult, UnplacedStudent } from '@srm/shared';
import { Clock } from '../../../common/clock/index.js';
import { CampaignCloseBlockedError, RowVersionConflictError } from '../../../common/errors/index.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database, DbTx } from '../../../db/types.js';
import type { Actor } from '../../audit/index.js';
import { CampaignService } from '../../campaign/index.js';
import { PreferenceAllocationService } from '../../matching/index.js';
import { StudentService } from '../../student/index.js';
import { closeBlockers, RUNNING_NOMINATION_STATES } from '../domain/index.js';
import { AllocationRoundRepository, type CampaignNominationRecord } from '../infrastructure/allocation-round.repository.js';
import { CAMPAIGN_CLOSED_REASON } from './audit-actions.js';
import { AFTER_ALLOCATION_PHASES } from './supplementary-round.service.js';

/** Audit and error entity of a campaign: the name of `campaignMachine`. */
const CAMPAIGN_ENTITY = 'campaign';

/**
 * Closing a campaign (PRD GĐ10 step 5, FR-32, US-5.5 AC-7, CONTEXT D67): once a round is
 * published, no round is a draft and no nomination runs (BR-08), the campaign moves to CLOSED and
 * every preference still waiting closes, in one transaction; what writes to the campaign after
 * that is refused by its phase check. The students left without a place are listed for the center
 * to handle by hand (and for the report of US-6.5).
 */
@Injectable()
export class CampaignCloseService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly clock: Clock,
    private readonly repository: AllocationRoundRepository,
    private readonly campaigns: CampaignService,
    private readonly preferences: PreferenceAllocationService,
    private readonly students: StudentService,
  ) {}

  /**
   * With the campaign row `FOR UPDATE` at the version the center saw: a nomination that HR or a
   * student moves at the same time (they take the row `FOR SHARE`) is seen, or waits and then finds
   * the campaign closed (LESSONS §38). 409 CAMPAIGN_CLOSE_BLOCKED lists what still runs.
   */
  async close(campaignId: number, request: CloseCampaignRequest, actor: Actor): Promise<CloseCampaignResult> {
    const { result, phaseChange } = await this.db.transaction(async (tx) => {
      const campaign = await this.campaigns.assertPhase(campaignId, AFTER_ALLOCATION_PHASES, { tx, lock: 'update' });
      if (campaign.rowVersion !== request.rowVersion) {
        throw new RowVersionConflictError(CAMPAIGN_ENTITY, campaignId, request.rowVersion, campaign.rowVersion);
      }
      const rounds = await this.repository.roundStates(campaignId, tx);
      const nominations = await this.repository.campaignNominations(campaignId, tx);
      const running = nominations.filter((nomination) => RUNNING_NOMINATION_STATES.has(nomination.status));
      const blockers = closeBlockers({
        phaseAllowed: true,
        publishedRounds: rounds.filter((round) => round.status === 'PUBLISHED').length,
        draftRound: rounds.some((round) => round.status === 'DRAFT'),
        runningNominations: running.length,
      });
      if (blockers.length > 0) {
        throw new CampaignCloseBlockedError(
          campaignId,
          blockers,
          running.map(({ id, studentId, jdId, status }) => ({ nominationId: id, studentId, jdId, status })),
        );
      }
      const phaseChange = await this.campaigns.close(campaignId, actor, CAMPAIGN_CLOSED_REASON, {
        tx,
        expectedRowVersion: request.rowVersion,
      });
      const closedPreferences = await this.preferences.closeOpen(campaignId, actor, CAMPAIGN_CLOSED_REASON, { tx });
      const result: CloseCampaignResult = {
        campaignId,
        status: 'CLOSED',
        closedAt: this.clock.now().toISOString(),
        closedPreferences,
        unplaced: await this.unplacedIn(tx, campaignId, nominations),
      };
      return { result, phaseChange };
    });
    this.campaigns.announcePhaseChange(phaseChange, actor.kind);
    return result;
  }

  /**
   * "Chưa được phân bổ" (PRD › Vòng đời › Sinh viên trong đợt): students who chose preferences in
   * the campaign and accepted no offer, by student code. For the report of US-6.5 as well.
   */
  async unplacedStudents(campaignId: number): Promise<UnplacedStudent[]> {
    return this.db.transaction(async (tx) => this.unplacedIn(tx, campaignId, await this.repository.campaignNominations(campaignId, tx)));
  }

  private async unplacedIn(
    tx: DbTx,
    campaignId: number,
    nominations: readonly CampaignNominationRecord[],
  ): Promise<UnplacedStudent[]> {
    const placed = new Set(nominations.filter((nomination) => nomination.status === 'ACCEPTED').map((n) => n.studentId));
    const studentIds = [...new Set((await this.preferences.listRows(campaignId, { tx })).map((row) => row.studentId))].filter(
      (studentId) => !placed.has(studentId),
    );
    const records = await this.students.allocationRecords(studentIds);
    return studentIds
      .map((studentId) => ({ studentId, studentCode: records.get(studentId)?.studentCode ?? '', fullName: records.get(studentId)?.fullName ?? '' }))
      .sort((a, b) => (a.studentCode < b.studentCode ? -1 : a.studentCode > b.studentCode ? 1 : 0) || a.studentId - b.studentId);
  }
}
