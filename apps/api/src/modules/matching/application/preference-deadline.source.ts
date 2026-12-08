import { Injectable, type OnModuleInit } from '@nestjs/common';
import { CampaignService } from '../../campaign/index.js';
import { UserDirectory } from '../../iam/index.js';
import {
  DEDUPE_KEYS,
  DeadlineReminderRegistry,
  type DeadlineReminderSource,
  inReminderWindow,
  type ReminderBatch,
} from '../../notification/index.js';
import { PreferencesRepository } from '../infrastructure/preferences.repository.js';
import { ShortlistService } from './shortlist.service.js';

/**
 * "Sắp hết hạn chọn NV" (PRD › Thông báo, US-3.3 AC-18, CONTEXT D31, D47, D73): for each campaign
 * in PREFERENCE_SELECTION whose `preference_end` is within `reminder_hours_before` hours and that
 * has a JD still taking students, the students with an active confirmed CV and no preference yet.
 * Any open JD can be chosen (D73), so a student without a suggestion is reminded too: Q6 assigns
 * them nothing. Once per deadline (its dedupe key).
 */
@Injectable()
export class PreferenceDeadlineReminderSource implements DeadlineReminderSource, OnModuleInit {
  readonly name = 'preference-selection';

  constructor(
    private readonly registry: DeadlineReminderRegistry,
    private readonly campaigns: CampaignService,
    private readonly shortlists: ShortlistService,
    private readonly preferences: PreferencesRepository,
    private readonly directory: UserDirectory,
  ) {}

  onModuleInit(): void {
    this.registry.register(this);
  }

  async collect(now: Date): Promise<ReminderBatch[]> {
    const batches: ReminderBatch[] = [];
    for (const campaign of await this.campaigns.listSettingsInPhase('PREFERENCE_SELECTION')) {
      const preferenceEnd = campaign.phaseDeadlines.preference_end;
      if (!preferenceEnd) continue;
      const deadline = new Date(preferenceEnd);
      if (!inReminderWindow(deadline, campaign.config.reminder_hours_before, now)) continue;

      const [students, withAny] = await Promise.all([
        this.shortlists.studentsWithOpenJds(campaign.id),
        this.preferences.studentIdsWithAny(campaign.id),
      ]);
      const studentIds = students.filter((studentId) => !withAny.has(studentId));
      const userIds = await this.directory.userIdsForStudents(studentIds);
      if (userIds.length === 0) continue;

      batches.push({
        userIds,
        channels: ['IN_APP', 'EMAIL'],
        dedupeKey: DEDUPE_KEYS.deadline(campaign.id, 'preference_end', deadline),
        content: {
          type: 'DEADLINE_REMINDER',
          payload: {
            campaignId: campaign.id,
            campaignName: campaign.name,
            deadlineKey: 'preference_end',
            deadline: deadline.toISOString(),
          },
        },
      });
    }
    return batches;
  }
}
