CREATE TABLE "core"."campaign_supplementary_rounds" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "core"."campaign_supplementary_rounds_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"campaign_id" bigint NOT NULL,
	"round_no" integer NOT NULL,
	"opened_at" timestamp with time zone NOT NULL,
	"opened_by" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "campaign_supplementary_rounds_campaign_round_key" UNIQUE("campaign_id","round_no"),
	CONSTRAINT "campaign_supplementary_rounds_round_no_check" CHECK ("core"."campaign_supplementary_rounds"."round_no" >= 2)
);
--> statement-breakpoint
ALTER TABLE "core"."notifications" DROP CONSTRAINT "notifications_type_check";--> statement-breakpoint
ALTER TABLE "core"."campaign_supplementary_rounds" ADD CONSTRAINT "campaign_supplementary_rounds_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "core"."campaigns"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "core"."campaign_supplementary_rounds" ADD CONSTRAINT "campaign_supplementary_rounds_opened_by_users_id_fk" FOREIGN KEY ("opened_by") REFERENCES "core"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "core"."nominations" ADD CONSTRAINT "nominations_campaign_student_jd_key" UNIQUE("campaign_id","student_id","jd_id");--> statement-breakpoint
ALTER TABLE "core"."notifications" ADD CONSTRAINT "notifications_type_check" CHECK ("core"."notifications"."type" in ('CAMPAIGN_OPENED', 'HR_INVITED', 'DEADLINE_REMINDER', 'JD_REQUIREMENTS_READY', 'JD_ANALYSIS_FAILED', 'JD_REQUIREMENTS_VERSIONED', 'CV_PROFILE_READY', 'CV_ANALYSIS_FAILED', 'CV_NEEDS_ATTENTION', 'PREFERENCES_AUTO_ASSIGNED', 'JD_LOW_PREFERENCES', 'EXAM_NOT_TAKEN', 'EXAM_RESULT_PUBLISHED', 'CAMPAIGN_DEADLINES_CHANGED', 'CAMPAIGN_CANCELLED', 'NOMINATIONS_PUBLISHED', 'HR_REVIEW_DUE_SOON', 'HR_REVIEW_OVERDUE', 'SUPPLEMENT_REQUESTED', 'INTERVIEW_SCHEDULED', 'INTERVIEW_RESCHEDULED', 'INTERVIEW_RESCHEDULE_REQUESTED', 'INTERVIEW_RESULT', 'RESERVE_CLOSED', 'OFFER_ANSWERED', 'SUPPLEMENTARY_ROUND_OPENED'));