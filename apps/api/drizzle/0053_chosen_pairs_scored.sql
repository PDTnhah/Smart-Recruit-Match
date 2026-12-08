ALTER TABLE "core"."match_results" DROP CONSTRAINT "match_results_eligible_check";--> statement-breakpoint
ALTER TABLE "core"."match_results" DROP CONSTRAINT "match_results_llm_sent_check";--> statement-breakpoint
ALTER TABLE "core"."match_results" DROP CONSTRAINT "match_results_needs_review_check";--> statement-breakpoint
ALTER TABLE "core"."match_results" ADD CONSTRAINT "match_results_eligible_check" CHECK ("core"."match_results"."eligible" = (jsonb_array_length("core"."match_results"."ineligible_reasons") = 0) and ("core"."match_results"."criteria" is null) = ("core"."match_results"."skill_fit" is null) and (not "core"."match_results"."eligible" or "core"."match_results"."criteria" is not null));--> statement-breakpoint
ALTER TABLE "core"."match_results" ADD CONSTRAINT "match_results_llm_sent_check" CHECK ("core"."match_results"."prompt_version" is null or ("core"."match_results"."criteria" is not null and not "core"."match_results"."skipped_by_prefilter"));--> statement-breakpoint
ALTER TABLE "core"."match_results" ADD CONSTRAINT "match_results_needs_review_check" CHECK (not "core"."match_results"."needs_review" or ("core"."match_results"."criteria" is not null and "core"."match_results"."prompt_version" is null));--> statement-breakpoint
-- Hand-written below (drizzle-kit cannot express views with options or grants). US-3.7, AD-4,
-- CONTEXT D73. A pair the student chose is sent to the Matching Agent even when it failed the hard
-- filter, so the view no longer requires `eligible`: every row waiting for the LLM with its code
-- verdicts, not outside the top M (a chosen pair is written with skipped_by_prefilter false), not
-- left to staff. Columns unchanged: `facts` (GPA, major) and the hard-filter reasons stay hidden.
CREATE OR REPLACE VIEW core.v_ai_match_pairs WITH (security_barrier) AS
  SELECT campaign_id, cv_id, cv_version, jd_id, jd_version, rules_version, criteria
  FROM core.match_results
  WHERE criteria IS NOT NULL AND NOT skipped_by_prefilter AND prompt_version IS NULL AND NOT needs_review;
