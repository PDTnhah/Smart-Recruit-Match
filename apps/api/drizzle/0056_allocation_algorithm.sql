-- Hand-written. US-5.9 AC-1, CONTEXT D77.
-- campaigns.config gains `allocation_algorithm`; a config without it reads with the new default,
-- GLOBAL_OPTIMIZATION. Campaigns created before keep the engine they were set up with: Deferred
-- Acceptance. Their rounds already ran with it, and their students chose preferences in NV order.
UPDATE core.campaigns
SET config = config || '{"allocation_algorithm": "DEFERRED_ACCEPTANCE"}'::jsonb
WHERE jsonb_typeof(config) = 'object'
  AND NOT config ? 'allocation_algorithm';
