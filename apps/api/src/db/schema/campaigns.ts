import { CAMPAIGN_STATES, type CampaignStatus } from '@srm/shared';
import { sql } from 'drizzle-orm';
import { check, integer, jsonb, text, unique } from 'drizzle-orm/pg-core';
import { id, oneOf, ref, rowVersion, timestamptz, timestamps } from './columns.js';
import { core } from './core.js';
import { users } from './users.js';

export const campaigns = core.table(
  'campaigns',
  {
    id: id(),
    name: text('name').notNull(),
    status: text('status').$type<CampaignStatus>().notNull().default('DRAFT'),
    phaseDeadlines: jsonb('phase_deadlines').$type<Record<string, string>>().notNull().default({}),
    config: jsonb('config').$type<Record<string, unknown>>().notNull().default({}),
    rowVersion: rowVersion(),
    ...timestamps(),
  },
  (t) => [oneOf('campaigns_status_check', t.status, CAMPAIGN_STATES)],
);

/**
 * A supplementary round the center opened (PRD GĐ10, US-5.5 AC-1, CONTEXT D67): round `round_no`
 * (2 and up) may then run. Owned by the campaign module, so US-5.7 can hang the window for new
 * preferences and their tests on it where matching and assessment read it. Append-only.
 */
export const campaignSupplementaryRounds = core.table(
  'campaign_supplementary_rounds',
  {
    id: id(),
    campaignId: ref('campaign_id')
      .notNull()
      .references(() => campaigns.id),
    roundNo: integer('round_no').notNull(),
    openedAt: timestamptz('opened_at').notNull(),
    openedBy: ref('opened_by').references(() => users.id),
    ...timestamps(),
  },
  (t) => [
    unique('campaign_supplementary_rounds_campaign_round_key').on(t.campaignId, t.roundNo),
    check('campaign_supplementary_rounds_round_no_check', sql`${t.roundNo} >= 2`),
  ],
);
