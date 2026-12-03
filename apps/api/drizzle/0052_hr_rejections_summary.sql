ALTER TABLE "ai"."jobs" DROP CONSTRAINT "jobs_type_check";--> statement-breakpoint
ALTER TABLE "ai"."llm_batches" DROP CONSTRAINT "llm_batches_job_type_check";--> statement-breakpoint
ALTER TABLE "ai"."jobs" ADD CONSTRAINT "jobs_type_check" CHECK ("ai"."jobs"."type" in ('CV_PARSE', 'JD_ANALYZE', 'SKILL_NORMALIZE', 'MATCH', 'QUESTIONS_GENERATE', 'QUESTIONS_VALIDATE', 'ESSAY_GRADE', 'CV_VERIFY_GENERATE', 'CV_VERIFY_EVALUATE', 'REJECTION_SUMMARIZE'));--> statement-breakpoint
ALTER TABLE "ai"."llm_batches" ADD CONSTRAINT "llm_batches_job_type_check" CHECK ("ai"."llm_batches"."job_type" in ('CV_PARSE', 'JD_ANALYZE', 'SKILL_NORMALIZE', 'MATCH', 'QUESTIONS_GENERATE', 'QUESTIONS_VALIDATE', 'ESSAY_GRADE', 'CV_VERIFY_GENERATE', 'CV_VERIFY_EVALUATE', 'REJECTION_SUMMARIZE'));--> statement-breakpoint
-- Hand-written below (drizzle-kit cannot express views with options or grants). US-6.5, AD-4,
-- NFR-3, CONTEXT D71. The rejection summary agent reads HR's rejections of a closed campaign through
-- this view, never the tables: the JD, its title, the catalogue reason and the note. No column says
-- who the student is, and the nominated student's full name and student code are replaced in the
-- note by [SV], case-insensitively after NFC normalisation (`***=` makes the name a literal, not a
-- regular expression). A shortened or misspelt name is not caught.
CREATE OR REPLACE VIEW core.v_ai_hr_rejections WITH (security_barrier) AS
  SELECT n.campaign_id,
         r.id AS review_id,
         n.jd_id,
         j.title AS position,
         r.reason_code,
         regexp_replace(
           regexp_replace(
             normalize(coalesce(r.note, ''), NFC),
             '***=' || coalesce(nullif(btrim(normalize(s.full_name, NFC)), ''), '[SV]'),
             '[SV]',
             'gi'
           ),
           '***=' || coalesce(nullif(btrim(normalize(s.student_code, NFC)), ''), '[SV]'),
           '[SV]',
           'gi'
         ) AS note
  FROM core.hr_reviews r
  JOIN core.nominations n ON n.id = r.nomination_id
  JOIN core.students s ON s.id = n.student_id
  JOIN core.job_descriptions j ON j.id = n.jd_id
  JOIN core.campaigns c ON c.id = n.campaign_id
  WHERE r.decision = 'REJECT'
    AND c.status = 'CLOSED';
--> statement-breakpoint
GRANT SELECT ON core.v_ai_hr_rejections TO ai_service;
