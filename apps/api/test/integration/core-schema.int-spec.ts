import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Client } from 'pg';
import { runMigrations } from '../../src/db/migrate.js';
import { ownerDatabaseUrl } from '../helpers/db.js';

const CORE_TABLES = [
  'allocation_rounds',
  'audit_logs',
  'campaign_supplementary_rounds',
  'campaigns',
  'companies',
  'consents',
  'cv_verification_questions',
  'cv_verifications',
  'cvs',
  'essay_grading_runs',
  'exam_answers',
  'exam_appeals',
  'exam_events',
  'exam_sessions',
  'hr_reviews',
  'interviews',
  'job_descriptions',
  'match_results',
  'match_runs',
  'nominations',
  'notifications',
  'offers',
  'preferences',
  'question_banks',
  'question_generation_runs',
  'question_reports',
  'question_reviews',
  'questions',
  'review_deadline_extensions',
  'skill_implications',
  'skills',
  'students',
  'supplement_requests',
  'users',
];

/** Migrations in apps/api/drizzle; each one applied leaves one row in drizzle.__drizzle_migrations. */
const MIGRATION_COUNT = (
  JSON.parse(readFileSync(path.resolve(__dirname, '../../drizzle/meta/_journal.json'), 'utf8')) as {
    entries: unknown[];
  }
).entries.length;

/** Expects `query` to fail with the given SQLSTATE and constraint name. */
async function expectViolation(promise: Promise<unknown>, code: string, constraint: string): Promise<void> {
  await expect(promise).rejects.toMatchObject({ code, constraint });
}

describe('AD-9: migrations apply on empty DB and create core tables with constraints', () => {
  // A database of its own, created empty, so this suite proves the migrations alone build the schema.
  const name = `schema_check_${process.pid}`;
  let admin: Client;
  let client: Client;
  let url: string;

  beforeAll(async () => {
    admin = new Client({ connectionString: ownerDatabaseUrl() });
    await admin.connect();
    await admin.query(`CREATE DATABASE ${name}`);
    const target = new URL(ownerDatabaseUrl());
    target.pathname = `/${name}`;
    url = target.toString();
    await runMigrations(url);
    client = new Client({ connectionString: url });
    await client.connect();
  });

  afterAll(async () => {
    await client?.end();
    await admin?.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
    await admin?.end();
  });

  it('creates exactly the eleven core tables', async () => {
    const { rows } = await client.query<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'core' AND table_type = 'BASE TABLE' ORDER BY table_name",
    );
    expect(rows.map((r) => r.table_name)).toEqual(CORE_TABLES);
  });

  it('enables pgcrypto and records every migration', async () => {
    const ext = await client.query("SELECT 1 FROM pg_extension WHERE extname = 'pgcrypto'");
    expect(ext.rowCount).toBe(1);
    const applied = await client.query<{ n: string }>('SELECT count(*) AS n FROM drizzle.__drizzle_migrations');
    expect(Number(applied.rows[0]!.n)).toBe(MIGRATION_COUNT);
  });

  it('is a no-op when run again', async () => {
    await runMigrations(url);
    const applied = await client.query<{ n: string }>('SELECT count(*) AS n FROM drizzle.__drizzle_migrations');
    expect(Number(applied.rows[0]!.n)).toBe(MIGRATION_COUNT);
  });

  it('gives every lifecycle table row_version default 0', async () => {
    const { rows } = await client.query<{ table_name: string; column_default: string; is_nullable: string }>(
      `SELECT table_name, column_default, is_nullable FROM information_schema.columns
       WHERE table_schema = 'core' AND column_name = 'row_version' ORDER BY table_name`,
    );
    expect(rows).toEqual(
      [
        'allocation_rounds',
        'campaigns',
        'cv_verifications',
        'cvs',
        'exam_answers',
        'exam_appeals',
        'exam_sessions',
        'interviews',
        'job_descriptions',
        'nominations',
        'offers',
        'preferences',
        'question_banks',
        'question_reports',
        'questions',
        'skills',
      ].map((table_name) => ({
        table_name,
        column_default: '0',
        is_nullable: 'NO',
      })),
    );
  });

  it('indexes job_descriptions by (campaign_id, status)', async () => {
    const { rows } = await client.query<{ indexdef: string }>(
      "SELECT indexdef FROM pg_indexes WHERE schemaname = 'core' AND indexname = 'job_descriptions_campaign_id_status_idx'",
    );
    expect(rows[0]?.indexdef).toContain('(campaign_id, status)');
  });

  describe('constraints', () => {
    let companyId: number;
    let studentId: number;

    beforeAll(async () => {
      companyId = (await client.query<{ id: number }>("INSERT INTO core.companies (name) VALUES ('ACME') RETURNING id"))
        .rows[0]!.id;
      studentId = (
        await client.query<{ id: number }>(
          "INSERT INTO core.students (student_code, full_name) VALUES ('SV001', 'Trần Thị B') RETURNING id",
        )
      ).rows[0]!.id;
    });

    it('rejects a duplicate users.email and students.student_code', async () => {
      await client.query("INSERT INTO core.users (email, role) VALUES ('center@uni.edu.vn', 'CENTER')");
      await expectViolation(
        client.query("INSERT INTO core.users (email, role) VALUES ('center@uni.edu.vn', 'ADMIN')"),
        '23505',
        'users_email_unique',
      );
      await expectViolation(
        client.query("INSERT INTO core.students (student_code, full_name) VALUES ('SV001', 'Another')"),
        '23505',
        'students_student_code_unique',
      );
    });

    it('stores users.email lower-cased, so uniqueness is case-insensitive', async () => {
      await expectViolation(
        client.query("INSERT INTO core.users (email, role) VALUES ('Center@Uni.edu.vn', 'CENTER')"),
        '23514',
        'users_email_lowercase_check',
      );
    });

    it('accepts only CENTER, STUDENT, HR, ADMIN as users.role', async () => {
      await expectViolation(
        client.query("INSERT INTO core.users (email, role) VALUES ('x@uni.edu.vn', 'GUEST')"),
        '23514',
        'users_role_check',
      );
    });

    it('requires company_id for HR and only for HR', async () => {
      await expectViolation(
        client.query("INSERT INTO core.users (email, role) VALUES ('hr@acme.vn', 'HR')"),
        '23514',
        'users_hr_company_check',
      );
      await expectViolation(
        client.query("INSERT INTO core.users (email, role, company_id) VALUES ('c2@uni.edu.vn', 'CENTER', $1)", [
          companyId,
        ]),
        '23514',
        'users_hr_company_check',
      );
      await client.query("INSERT INTO core.users (email, role, company_id) VALUES ('hr@acme.vn', 'HR', $1)", [
        companyId,
      ]);
    });

    it('requires student_id for STUDENT and only for STUDENT', async () => {
      await expectViolation(
        client.query("INSERT INTO core.users (email, role) VALUES ('sv@uni.edu.vn', 'STUDENT')"),
        '23514',
        'users_student_link_check',
      );
      await client.query("INSERT INTO core.users (email, role, student_id) VALUES ('sv@uni.edu.vn', 'STUDENT', $1)", [
        studentId,
      ]);
    });

    it('rejects a status outside the shared state table', async () => {
      await expectViolation(
        client.query("INSERT INTO core.campaigns (name, status) VALUES ('Đợt 1', 'ARCHIVED')"),
        '23514',
        'campaigns_status_check',
      );
      const { rows } = await client.query<{ status: string; row_version: number }>(
        "INSERT INTO core.campaigns (name) VALUES ('Đợt 1') RETURNING status, row_version",
      );
      expect(rows[0]).toEqual({ status: 'DRAFT', row_version: 0 });
    });

    it('FR-4: accepts only ONSITE, HYBRID, REMOTE as job_descriptions.work_mode, and a file key with its name (US-1.5)', async () => {
      const campaignId = (
        await client.query<{ id: number }>("INSERT INTO core.campaigns (name) VALUES ('Đợt JD') RETURNING id")
      ).rows[0]!.id;
      const insertJd = (columns: string, values: string) =>
        client.query(
          `INSERT INTO core.job_descriptions (campaign_id, company_id, title, quota${columns}) VALUES ($1, $2, 'Backend', 1${values})`,
          [campaignId, companyId],
        );
      await expectViolation(insertJd(', work_mode', ", 'ANYWHERE'"), '23514', 'job_descriptions_work_mode_check');
      await expectViolation(insertJd(', file_key', ", 'jd/1/a.pdf'"), '23514', 'job_descriptions_file_pair_check');
      await expectViolation(insertJd(', file_name', ", 'a.pdf'"), '23514', 'job_descriptions_file_pair_check');
      await insertJd(', work_mode, file_key, file_name', ", 'REMOTE', 'jd/1/a.pdf', 'a.pdf'");
      // Drafts may still lack the FR-4 fields at the database level; the API requires them.
      await insertJd('', '');
    });

    it('requires a SYSTEM audit actor to have no actor_id and a USER actor to have one', async () => {
      await expectViolation(
        client.query(
          "INSERT INTO core.audit_logs (actor_kind, action, entity, entity_id) VALUES ('USER', 'TRANSITION', 'campaign', 1)",
        ),
        '23514',
        'audit_logs_actor_id_check',
      );
      await expectViolation(
        client.query(
          "INSERT INTO core.audit_logs (actor_kind, actor_id, action, entity, entity_id) VALUES ('SYSTEM', 1, 'TRANSITION', 'campaign', 1)",
        ),
        '23514',
        'audit_logs_actor_id_check',
      );
    });
  });
});
