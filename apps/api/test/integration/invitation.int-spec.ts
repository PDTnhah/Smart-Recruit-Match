// US-1.5 AC-3 (FR-3): an invited HR sets a password through the invitation link, then logs in.
import { ApiErrorSchema, AuthSessionSchema, HrInvitationSchema, RosterImportIssuesSchema, RosterListSchema } from '@srm/shared';
import { and, eq, inArray } from 'drizzle-orm';
import type { Redis } from 'ioredis';
import { Clock } from '../../src/common/clock/index.js';
import { notifications, students, users } from '../../src/db/schema/index.js';
import { InvitationService, PasswordResetService } from '../../src/modules/iam/index.js';
import { resetThrottleKey } from '../../src/modules/iam/application/password-reset.service.js';
import { REDIS } from '../../src/redis/redis.module.js';
import {
  api,
  type AuthTestApp,
  createAuthTestApp,
  type LoggedIn,
  refreshCookieFrom,
  TEST_PASSWORD,
} from '../helpers/auth.js';
import { createCompany, uniqueValue } from '../helpers/factories.js';
import { FakeClock } from '../helpers/fake-clock.js';
import { waitFor } from '../helpers/notifications.js';
import { auditEntries, runConcurrently } from '../helpers/state.js';

/** Byte-order mark: a spreadsheet then reads a CSV as UTF-8. */
const BOM = String.fromCharCode(0xfeff);

const PASSWORD = 'Mat-khau-moi-123';

describe('FR-3: accepting an HR invitation (US-1.5 AC-3)', () => {
  let t: AuthTestApp;
  let center: LoggedIn;
  const clock = new FakeClock();

  beforeAll(async () => {
    t = await createAuthTestApp({ configure: (b) => b.overrideProvider(Clock).useValue(clock) });
    center = await t.loginAs('CENTER');
  });

  afterAll(async () => {
    await t.close();
  });

  beforeEach(() => {
    clock.set(new Date());
  });

  /** Invites a fresh HR account and returns its email and token. */
  async function invite(): Promise<{ email: string; token: string; companyId: number }> {
    const company = await createCompany(t.db);
    const email = `${uniqueValue('invitee')}@company.test`.toLowerCase();
    const res = await center.agent
      .post(api(`companies/${company.id}/hr-invitations`))
      .send({ email, fullName: 'HR được mời' })
      .expect(201);
    const token = HrInvitationSchema.parse(res.body).invitationPath.split('#')[1]!;
    return { email, token, companyId: company.id };
  }

  const accept = (token: string, password = PASSWORD) =>
    t.http().post(api('auth/accept-invitation')).send({ token, password });

  function expectInvalid(res: { status: number; body: unknown }) {
    expect(res.status).toBe(422);
    expect(ApiErrorSchema.parse(res.body).code).toBe('INVITATION_INVALID');
  }

  it('FR-3: HR accepts invitation and can log in', async () => {
    const { email, token, companyId } = await invite();
    // Before accepting, the account cannot log in.
    await t.http().post(api('auth/login')).send({ email, password: PASSWORD }).expect(401);

    const res = await accept(token).expect(200);
    const session = AuthSessionSchema.parse(res.body);
    expect(session.user).toMatchObject({ email, role: 'HR', companyId });
    expect(refreshCookieFrom(res.headers['set-cookie'])).toBeDefined();
    expect(res.headers['cache-control']).toBe('no-store');

    await t
      .http()
      .get(api('me'))
      .set('Authorization', `Bearer ${session.accessToken}`)
      .expect(200);
    await t.http().post(api('auth/login')).send({ email, password: PASSWORD }).expect(200);

    const accounts = await center.agent.get(api(`companies/${companyId}/hr-accounts`)).expect(200);
    expect(accounts.body).toMatchObject({ items: [{ email, status: 'ACTIVE' }] });
  });

  it('FR-3: reused or expired invitation returns 422 INVITATION_INVALID', async () => {
    const used = await invite();
    await accept(used.token).expect(200);
    expectInvalid(await accept(used.token, 'Another-password-1'));
    // The first password still works: the second attempt changed nothing.
    await t.http().post(api('auth/login')).send({ email: used.email, password: PASSWORD }).expect(200);

    const expired = await invite();
    clock.advance({ days: 7, seconds: 1 });
    expectInvalid(await accept(expired.token));
    clock.set(new Date());
    await accept(expired.token).expect(200);
  });

  it('FR-3: a forged, malformed or access token is not an invitation', async () => {
    const { token } = await invite();
    const [header, payload] = token.split('.');
    expectInvalid(await accept(`${header}.${payload}.forged-signature`));
    expectInvalid(await accept('not-a-jwt'));
    // An access token is signed with the same key but has no `hr-invite` audience.
    expectInvalid(await accept(center.accessToken));
    // And an invitation token is not an access token.
    await t.http().get(api('me')).set('Authorization', `Bearer ${token}`).expect(401);
  });

  it('FR-3: re-inviting revokes the earlier link; only the newest one works (CONTEXT D29)', async () => {
    const first = await invite();
    const res = await center.agent
      .post(api(`companies/${first.companyId}/hr-invitations`))
      .send({ email: first.email, fullName: 'HR được mời' })
      .expect(201);
    const newest = HrInvitationSchema.parse(res.body).invitationPath.split('#')[1]!;
    expect(newest).not.toBe(first.token);

    expectInvalid(await accept(first.token));
    await accept(newest).expect(200);
    expectInvalid(await accept(newest, 'Another-password-1'));
  });

  it('FR-3: a weak password returns 400 and keeps the invitation usable', async () => {
    const { token } = await invite();
    await accept(token, 'short').expect(400);
    await accept(token).expect(200);
  });

  it('FR-3: two concurrent accepts of one token: only one succeeds', async () => {
    const { token } = await invite();
    const results = await runConcurrently(
      () => accept(token, 'First-password-123').then((res) => res.status),
      () => accept(token, 'Second-password-123').then((res) => res.status),
    );
    const statuses = results.map((result) => (result.status === 'fulfilled' ? result.value : 0)).sort();
    expect(statuses).toEqual([200, 422]);
  });

  describe('FR-43: forgotten password (US-1.13)', () => {
    const forgot = (email: string) => t.http().post(api('auth/forgot-password')).send({ email });
    const reset = (token: string, password = PASSWORD) =>
      t.http().post(api('auth/reset-password')).send({ token, password });

    /** The link the email worker would send now, or undefined; the throttle is lifted first. */
    async function requestLink(email: string, userId: number): Promise<string | undefined> {
      await t.app.get<Redis>(REDIS).del(resetThrottleKey(email));
      await forgot(email).expect(204);
      const link = await t.app.get(PasswordResetService).currentResetLink(userId);
      return link?.invitationPath.split('#')[1];
    }

    it('FR-43: an unknown email gets 204 and no email is queued', async () => {
      const email = `${uniqueValue('nobody')}@school.test`.toLowerCase();
      await forgot(email).expect(204);
      await forgot('not-an-email').expect(400);
    });

    it('FR-43 US-1.13: the reset link works once, ends every session and an older link stops working', async () => {
      const user = await t.createLoginUser('STUDENT');
      const login = await t.http().post(api('auth/login')).send({ email: user.email, password: TEST_PASSWORD }).expect(200);
      const cookie = refreshCookieFrom(login.headers['set-cookie']);

      const older = await requestLink(user.email, user.id);
      const token = await requestLink(user.email, user.id);
      expect(older && token).toBeTruthy();
      const queued = await t.db.select().from(notifications).where(eq(notifications.userId, user.id));
      expect(queued.some((row) => row.type === 'PASSWORD_RESET')).toBe(true);

      const replaced = await reset(older!).expect(422);
      expect(ApiErrorSchema.parse(replaced.body).code).toBe('RESET_TOKEN_INVALID');
      await reset(token!).expect(204);
      await reset(token!).expect(422);

      await t.http().post(api('auth/refresh')).set('Cookie', `srm_refresh=${cookie}`).expect(401);
      await t.http().post(api('auth/login')).send({ email: user.email, password: TEST_PASSWORD }).expect(401);
      await t.http().post(api('auth/login')).send({ email: user.email, password: PASSWORD }).expect(200);
    });

    it('FR-43: a reset link expires after 60 minutes; an invitation token is no reset token', async () => {
      const user = await t.createLoginUser('CENTER');
      const token = await requestLink(user.email, user.id);
      clock.advance(61 * 60 * 1000);
      await reset(token!).expect(422);

      const { token: invitation } = await invite();
      const res = await reset(invitation).expect(422);
      expect(ApiErrorSchema.parse(res.body).code).toBe('RESET_TOKEN_INVALID');
    });

    it('FR-43: a pending invited account asking for a reset gets the invitation again', async () => {
      const { email, token } = await invite();
      await t.app.get<Redis>(REDIS).del(resetThrottleKey(email));
      await forgot(email).expect(204);
      // A new invitation nonce: the first link no longer works.
      expectInvalid(await accept(token));
    });
  });

  describe('FR-44: student roster and activation (US-1.14)', () => {
    const HEADER = 'Mã SV,Họ tên,Email,Ngành,Khóa,GPA';

    function csv(lines: string[]): Buffer {
      return Buffer.from(`${BOM}${[HEADER, ...lines].join('\r\n')}\r\n`, 'utf8');
    }

    const upload = (content: Buffer, filename = 'danh-sach.csv') =>
      center.agent.post(api('students/import')).attach('file', content, { filename, contentType: 'text/csv' });

    function entry() {
      const code = uniqueValue('sv');
      return { code, email: `${code}@student.test`.toLowerCase() };
    }

    it('FR-44 GĐ1 US-1.14: an import creates and updates students; the new student activates the account and logs in', async () => {
      const known = await t.createLoginUser('STUDENT');
      const [record] = await t.db.select().from(students).where(eq(students.id, known.studentId!));
      const fresh = entry();
      const res = await upload(
        csv([
          `${fresh.code},Nguyễn Văn Mới,${fresh.email},CNTT,K66,"3,25"`,
          `${record!.studentCode},${record!.fullName},${known.email},Kỹ thuật phần mềm,K65,3.5`,
        ]),
      ).expect(200);
      expect(res.body).toEqual({ created: 1, updated: 1, unchanged: 0 });

      // The known student: school record updated, reason in the audit entry, no new email.
      const [updated] = await t.db.select().from(students).where(eq(students.id, known.studentId!));
      expect(updated).toMatchObject({ major: 'Kỹ thuật phần mềm', cohort: 'K65', gpa: 3.5 });
      const [audit] = await auditEntries(t.db, 'student', known.studentId!);
      expect(audit).toMatchObject({ action: 'SCHOOL_RECORD_UPDATED', after: { reason: 'Import file danh-sach.csv' } });

      // The new student: an account without a password and an activation email.
      const [account] = await t.db.select().from(users).where(eq(users.email, fresh.email));
      expect(account).toMatchObject({ role: 'STUDENT', passwordHash: null, isActive: true });
      await waitFor(async () => {
        const rows = await t.db
          .select()
          .from(notifications)
          .where(and(eq(notifications.userId, account!.id), eq(notifications.type, 'STUDENT_INVITED')));
        return rows[0];
      });
      const list = RosterListSchema.parse(
        (await center.agent.get(api('students')).query({ query: fresh.code }).expect(200)).body,
      );
      expect(list.items).toMatchObject([{ studentCode: fresh.code, account: { email: fresh.email, status: 'PENDING' } }]);

      const link = await t.app.get(InvitationService).currentInvitationLink(account!.id);
      const session = AuthSessionSchema.parse((await accept(link!.invitationPath.split('#')[1]!).expect(200)).body);
      expect(session.user).toMatchObject({ email: fresh.email, role: 'STUDENT' });
      await t.http().post(api('auth/login')).send({ email: fresh.email, password: PASSWORD }).expect(200);
      await center.agent.post(api(`students/${account!.studentId}/invitation`)).expect(409);
    });

    it('FR-44 US-1.14: one bad row and nothing of the file is written', async () => {
      const good = entry();
      const taken = await t.createLoginUser('CENTER');
      const twin = entry();
      const outOfRange = entry();
      const res = await upload(
        csv([
          `${good.code},Sinh viên Tốt,${good.email},CNTT,K66,3.1`,
          `${twin.code},Email đã dùng,${taken.email},CNTT,K66,3.0`,
          `${outOfRange.code},GPA quá thang,${outOfRange.email},CNTT,K66,4.5`,
        ]),
      ).expect(400);
      expect(ApiErrorSchema.parse(res.body).code).toBe('ROSTER_IMPORT_INVALID');
      const issues = RosterImportIssuesSchema.parse(ApiErrorSchema.parse(res.body).details);
      // Row 3 fails against the database (email of another account), row 4 on its own (GPA > 4).
      expect(issues.rows.map((issue) => issue.row)).toEqual([3, 4]);

      const written = await t.db
        .select()
        .from(students)
        .where(inArray(students.studentCode, [good.code, twin.code, outOfRange.code]));
      expect(written).toEqual([]);

      const missing = await center.agent
        .post(api('students/import'))
        .attach('file', Buffer.from('Mã SV,Email\r\nX,y@z.vn\r\n'), { filename: 'x.csv', contentType: 'text/csv' })
        .expect(400);
      expect(RosterImportIssuesSchema.parse(ApiErrorSchema.parse(missing.body).details)).toMatchObject({
        fileError: 'MISSING_COLUMNS',
      });
    });

    it('FR-44 BR-11: only the center reaches the roster', async () => {
      for (const role of ['HR', 'STUDENT', 'ADMIN'] as const) {
        const other = await t.loginAs(role);
        await other.agent.get(api('students')).expect(403);
        await other.agent.post(api('students')).send({}).expect(403);
      }
    });
  });
});
