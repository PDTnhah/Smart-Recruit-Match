CREATE TABLE "core"."exam_appeals" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "core"."exam_appeals_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"answer_id" bigint NOT NULL,
	"session_id" bigint NOT NULL,
	"student_id" bigint NOT NULL,
	"reason" text NOT NULL,
	"status" text DEFAULT 'REQUESTED' NOT NULL,
	"old_score" numeric(6, 2) NOT NULL,
	"new_score" numeric(6, 2),
	"resolution" jsonb,
	"resolved_by" bigint,
	"resolved_at" timestamp with time zone,
	"requested_at" timestamp with time zone NOT NULL,
	"row_version" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exam_appeals_answer_id_key" UNIQUE("answer_id"),
	CONSTRAINT "exam_appeals_status_check" CHECK ("core"."exam_appeals"."status" in ('REQUESTED', 'RESOLVED')),
	CONSTRAINT "exam_appeals_reason_check" CHECK (btrim("core"."exam_appeals"."reason") <> ''),
	CONSTRAINT "exam_appeals_scores_check" CHECK ("core"."exam_appeals"."old_score" >= 0 and "core"."exam_appeals"."new_score" >= 0),
	CONSTRAINT "exam_appeals_resolution_check" CHECK (("core"."exam_appeals"."status" = 'RESOLVED') = ("core"."exam_appeals"."new_score" is not null) and ("core"."exam_appeals"."status" = 'RESOLVED') = ("core"."exam_appeals"."resolution" is not null) and ("core"."exam_appeals"."status" = 'RESOLVED') = ("core"."exam_appeals"."resolved_by" is not null) and ("core"."exam_appeals"."status" = 'RESOLVED') = ("core"."exam_appeals"."resolved_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "core"."question_reports" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "core"."question_reports_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"question_id" bigint NOT NULL,
	"session_id" bigint NOT NULL,
	"student_id" bigint NOT NULL,
	"reason" text NOT NULL,
	"status" text DEFAULT 'OPEN' NOT NULL,
	"resolved_by" bigint,
	"resolution_note" text,
	"resolved_at" timestamp with time zone,
	"row_version" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "question_reports_student_question_key" UNIQUE("student_id","question_id"),
	CONSTRAINT "question_reports_status_check" CHECK ("core"."question_reports"."status" in ('OPEN', 'REJECTED', 'ACCEPTED')),
	CONSTRAINT "question_reports_reason_check" CHECK (btrim("core"."question_reports"."reason") <> ''),
	CONSTRAINT "question_reports_resolution_check" CHECK (("core"."question_reports"."status" = 'OPEN') = ("core"."question_reports"."resolved_by" is null) and ("core"."question_reports"."status" = 'OPEN') = ("core"."question_reports"."resolved_at" is null) and ("core"."question_reports"."status" <> 'REJECTED' or btrim(coalesce("core"."question_reports"."resolution_note", '')) <> ''))
);
--> statement-breakpoint
ALTER TABLE "core"."notifications" DROP CONSTRAINT "notifications_type_check";--> statement-breakpoint
ALTER TABLE "core"."exam_sessions" ADD COLUMN "excluded_question_ids" bigint[] DEFAULT '{}'::bigint[] NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."exam_sessions" ADD COLUMN "empty_part" text;--> statement-breakpoint
ALTER TABLE "core"."exam_sessions" ADD COLUMN "empty_part_resolved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "core"."exam_appeals" ADD CONSTRAINT "exam_appeals_answer_id_exam_answers_id_fk" FOREIGN KEY ("answer_id") REFERENCES "core"."exam_answers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "core"."exam_appeals" ADD CONSTRAINT "exam_appeals_session_id_exam_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "core"."exam_sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "core"."exam_appeals" ADD CONSTRAINT "exam_appeals_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "core"."students"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "core"."exam_appeals" ADD CONSTRAINT "exam_appeals_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "core"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "core"."question_reports" ADD CONSTRAINT "question_reports_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "core"."questions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "core"."question_reports" ADD CONSTRAINT "question_reports_session_id_exam_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "core"."exam_sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "core"."question_reports" ADD CONSTRAINT "question_reports_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "core"."students"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "core"."question_reports" ADD CONSTRAINT "question_reports_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "core"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exam_appeals_session_id_idx" ON "core"."exam_appeals" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "question_reports_open_idx" ON "core"."question_reports" USING btree ("question_id") WHERE "core"."question_reports"."status" = 'OPEN';--> statement-breakpoint
CREATE INDEX "question_reports_session_id_idx" ON "core"."question_reports" USING btree ("session_id");--> statement-breakpoint
ALTER TABLE "core"."notifications" ADD CONSTRAINT "notifications_type_check" CHECK ("core"."notifications"."type" in ('CAMPAIGN_OPENED', 'HR_INVITED', 'DEADLINE_REMINDER', 'JD_REQUIREMENTS_READY', 'JD_ANALYSIS_FAILED', 'JD_REQUIREMENTS_VERSIONED', 'CV_PROFILE_READY', 'CV_ANALYSIS_FAILED', 'CV_NEEDS_ATTENTION', 'PREFERENCES_AUTO_ASSIGNED', 'JD_LOW_PREFERENCES', 'EXAM_NOT_TAKEN', 'EXAM_RESULT_PUBLISHED', 'CAMPAIGN_DEADLINES_CHANGED', 'CAMPAIGN_CANCELLED', 'NOMINATIONS_PUBLISHED', 'HR_REVIEW_DUE_SOON', 'HR_REVIEW_OVERDUE', 'SUPPLEMENT_REQUESTED', 'INTERVIEW_SCHEDULED', 'INTERVIEW_RESCHEDULED', 'INTERVIEW_RESCHEDULE_REQUESTED', 'INTERVIEW_RESULT', 'RESERVE_CLOSED', 'OFFER_ANSWERED', 'SUPPLEMENTARY_ROUND_OPENED', 'APPEAL_RESOLVED', 'QUESTION_REPORT_RESOLVED', 'EXAM_REGRADED'));--> statement-breakpoint
ALTER TABLE "core"."exam_sessions" ADD CONSTRAINT "exam_sessions_excluded_check" CHECK (cardinality("core"."exam_sessions"."excluded_question_ids") = 0 or ("core"."exam_sessions"."results_published_at" is not null and "core"."exam_sessions"."excluded_question_ids" <@ "core"."exam_sessions"."question_ids"));--> statement-breakpoint
ALTER TABLE "core"."exam_sessions" ADD CONSTRAINT "exam_sessions_empty_part_check" CHECK ("core"."exam_sessions"."empty_part" in ('A', 'B'));--> statement-breakpoint
ALTER TABLE "core"."exam_sessions" ADD CONSTRAINT "exam_sessions_empty_part_published_check" CHECK (("core"."exam_sessions"."empty_part" is null or "core"."exam_sessions"."results_published_at" is not null) and ("core"."exam_sessions"."empty_part_resolved_at" is null or "core"."exam_sessions"."empty_part" is not null));