// Larger dev/demo population on top of dev-seed: more companies with HR accounts and more students
// with varied majors, cohorts and GPAs, so lists, filters and allocation have something to show.
// Deterministic and idempotent: running it again creates nothing new and leaves passwords alone.
// Usage: DATABASE_URL=… [SEED_PASSWORD=…] pnpm --filter @srm/api db:seed:people
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, inArray } from 'drizzle-orm';
import { Pool } from 'pg';
import { hashPassword } from '../../modules/iam/index.js';
import * as schema from '../schema/index.js';
import { companies, students, users, type CompanyContact } from '../schema/index.js';
import type { Database } from '../types.js';
import { DEFAULT_SEED_PASSWORD, SEED_COMPANIES, seedDev } from './dev-seed.js';

interface DemoCompany {
  name: string;
  field: string;
  address: string;
  contact: CompanyContact;
  /** Local part of the HR emails: hr.<slug>@srm.local, hr2.<slug>@srm.local… */
  slug: string;
  hrNames: readonly string[];
}

/** Fictional companies; the domain srm.local keeps every address inside the dev environment. */
export const DEMO_COMPANIES: readonly DemoCompany[] = [
  {
    name: 'Công ty Cổ phần Thanh toán Số An Phú',
    field: 'Fintech, thanh toán điện tử',
    address: 'Đống Đa, Hà Nội',
    contact: { name: 'Phòng Nhân sự', email: 'tuyendung@anphu.srm.local', phone: '0243 555 0103' },
    slug: 'anphu',
    hrNames: ['Nguyễn Thu Hằng', 'Trần Quốc Việt'],
  },
  {
    name: 'Công ty TNHH Thương mại Điện tử Chợ Phố',
    field: 'Thương mại điện tử',
    address: 'Thanh Xuân, Hà Nội',
    contact: { name: 'Phòng Nhân sự', email: 'tuyendung@chopho.srm.local', phone: '0243 555 0104' },
    slug: 'chopho',
    hrNames: ['Lê Thị Minh Châu'],
  },
  {
    name: 'Công ty Cổ phần Giải pháp Doanh nghiệp Hưng Thịnh',
    field: 'Phần mềm quản trị doanh nghiệp (ERP)',
    address: 'Nam Từ Liêm, Hà Nội',
    contact: { name: 'Phòng Nhân sự', email: 'tuyendung@hungthinh.srm.local', phone: '0243 555 0105' },
    slug: 'hungthinh',
    hrNames: ['Phạm Ngọc Anh', 'Đỗ Hải Nam'],
  },
  {
    name: 'Công ty TNHH Công nghệ Dữ liệu Tri Thức Mới',
    field: 'Trí tuệ nhân tạo, phân tích dữ liệu',
    address: 'Cầu Giấy, Hà Nội',
    contact: { name: 'Phòng Nhân sự', email: 'tuyendung@trithucmoi.srm.local', phone: '0243 555 0106' },
    slug: 'trithucmoi',
    hrNames: ['Vũ Thanh Tâm'],
  },
  {
    name: 'Công ty Cổ phần An ninh Mạng Thành Đô',
    field: 'An toàn thông tin',
    address: 'Hoàng Mai, Hà Nội',
    contact: { name: 'Phòng Nhân sự', email: 'tuyendung@thanhdo.srm.local', phone: '0243 555 0107' },
    slug: 'thanhdo',
    hrNames: ['Bùi Đức Long'],
  },
  {
    name: 'Công ty TNHH Trò chơi và Ứng dụng Mây Hồng',
    field: 'Phát triển game và ứng dụng di động',
    address: 'Hai Bà Trưng, Hà Nội',
    contact: { name: 'Phòng Nhân sự', email: 'tuyendung@mayhong.srm.local', phone: '0243 555 0108' },
    slug: 'mayhong',
    hrNames: ['Hoàng Thị Gia Linh', 'Ngô Bảo Khánh'],
  },
];

/** A second HR for each dev-seed company, to show several HR seeing the same company's data. */
export const EXTRA_HR_OF_SEED_COMPANIES: readonly { email: string; fullName: string; company: (typeof SEED_COMPANIES)[number] }[] = [
  { email: 'hr2.alpha@srm.local', fullName: 'Đặng Thu Trang', company: 'Công ty Cổ phần Công nghệ Minh Phát' },
  { email: 'hr2.beta@srm.local', fullName: 'Dương Quang Huy', company: 'Công ty TNHH Phần mềm Bắc Hà' },
];

/** Full names of SV-DEMO-003 … SV-DEMO-050, in order. */
const STUDENT_NAMES = [
  'Nguyễn Minh Anh', 'Trần Đức Huy', 'Lê Thị Thu Trang', 'Phạm Quang Minh', 'Hoàng Ngọc Linh',
  'Vũ Tuấn Kiệt', 'Đặng Thị Hà My', 'Bùi Văn Long', 'Đỗ Phương Thảo', 'Ngô Gia Bảo',
  'Dương Thị Lan Anh', 'Lý Hoàng Phúc', 'Nguyễn Thị Hồng Nhung', 'Trần Minh Quân', 'Lê Khánh Vy',
  'Phạm Văn Hiếu', 'Hoàng Thu Hà', 'Vũ Đình Khoa', 'Đặng Bảo Ngọc', 'Bùi Thanh Tùng',
  'Đỗ Thị Mai', 'Ngô Đức Thắng', 'Nguyễn Thùy Dương', 'Trần Quốc Bảo', 'Lê Thị Ngọc Ánh',
  'Phạm Hải Đăng', 'Hoàng Minh Châu', 'Vũ Thị Yến', 'Đinh Văn Sơn', 'Trịnh Thu Hương',
  'Nguyễn Tiến Dũng', 'Trần Thị Kim Oanh', 'Lê Hoàng Long', 'Phan Thị Diệu Linh', 'Mai Xuân Trường',
  'Nguyễn Ngọc Hân', 'Cao Minh Tuấn', 'Tạ Thị Quỳnh', 'Hồ Đức Anh', 'Lương Thị Thanh Tâm',
  'Nguyễn Văn Nam', 'Trần Hà Phương', 'Kiều Minh Đức', 'Đoàn Thị Hải Yến', 'Chu Quang Vinh',
  'Võ Thị Thanh Thủy', 'Lâm Gia Huy', 'Tô Thị Bích Ngọc',
] as const;
// Mostly the seed campaign's target (CNTT, KHMT, K66); the rest are out of target on purpose.
const MAJORS = [
  'Công nghệ thông tin', 'Công nghệ thông tin', 'Khoa học máy tính', 'Khoa học máy tính',
  'Kỹ thuật phần mềm', 'Hệ thống thông tin', 'An toàn thông tin',
];
const COHORTS = ['K66', 'K66', 'K66', 'K65', 'K67'];

/** Students SV-DEMO-003 … SV-DEMO-050 (dev-seed owns 001 and 002). */
export const DEMO_STUDENT_COUNT = STUDENT_NAMES.length;

export interface DemoStudent {
  studentCode: string;
  email: string;
  fullName: string;
  major: string;
  cohort: string;
  gpa: number;
}

export function demoStudents(): DemoStudent[] {
  return Array.from({ length: DEMO_STUDENT_COUNT }, (_, i) => {
    const n = i + 3;
    const code = String(n).padStart(3, '0');
    // Spread GPAs over 2.00–3.95 in 0.05 steps without a visible pattern (37 is coprime with 40).
    const gpa = 2 + ((i * 37) % 40) * 0.05;
    return {
      studentCode: `SV-DEMO-${code}`,
      email: `sv${code}@srm.local`,
      fullName: STUDENT_NAMES[i]!,
      major: MAJORS[i % MAJORS.length]!,
      cohort: COHORTS[(i * 2) % COHORTS.length]!,
      gpa: Math.round(gpa * 100) / 100,
    };
  });
}

export function demoHrAccounts(): { email: string; fullName: string; company: string }[] {
  return [
    ...EXTRA_HR_OF_SEED_COMPANIES,
    ...DEMO_COMPANIES.flatMap((company) =>
      company.hrNames.map((fullName, k) => ({
        email: `${k === 0 ? 'hr' : `hr${k + 1}`}.${company.slug}@srm.local`,
        fullName,
        company: company.name,
      })),
    ),
  ];
}

export async function seedDemoPeople(db: Database, password: string = DEFAULT_SEED_PASSWORD): Promise<void> {
  await seedDev(db, password);
  const passwordHash = await hashPassword(password);
  const people = demoStudents();
  const hrAccounts = demoHrAccounts();

  await db.transaction(async (tx) => {
    // companies.name has no unique constraint, so look the companies up by name.
    const companyIds = new Map<string, number>();
    const allCompanies = [...SEED_COMPANIES.map((name) => ({ name })), ...DEMO_COMPANIES];
    for (const company of allCompanies) {
      const [existing] = await tx.select({ id: companies.id }).from(companies).where(eq(companies.name, company.name));
      const id =
        existing?.id ??
        (
          await tx
            .insert(companies)
            .values({
              name: company.name,
              field: 'field' in company ? company.field : undefined,
              address: 'address' in company ? company.address : undefined,
              contact: 'contact' in company ? company.contact : undefined,
            })
            .returning({ id: companies.id })
        )[0]?.id;
      if (id === undefined) throw new Error(`seed: could not create company ${company.name}`);
      companyIds.set(company.name, id);
    }

    await tx
      .insert(students)
      .values(people.map(({ studentCode, fullName, major, cohort, gpa }) => ({ studentCode, fullName, major, cohort, gpa })))
      .onConflictDoNothing({ target: students.studentCode });
    const studentRows = await tx
      .select({ id: students.id, studentCode: students.studentCode })
      .from(students)
      .where(inArray(students.studentCode, people.map((p) => p.studentCode)));
    const studentIds = new Map(studentRows.map((row) => [row.studentCode, row.id]));

    await tx
      .insert(users)
      .values([
        ...hrAccounts.map((account) => ({
          email: account.email,
          fullName: account.fullName,
          role: 'HR' as const,
          passwordHash,
          companyId: companyIds.get(account.company),
        })),
        ...people.map((person) => ({
          email: person.email,
          fullName: person.fullName,
          role: 'STUDENT' as const,
          passwordHash,
          studentId: studentIds.get(person.studentCode),
        })),
      ])
      .onConflictDoNothing({ target: users.email });
  });
}

if (require.main === module) {
  const url = process.env.DATABASE_URL;
  if (process.env.NODE_ENV === 'production') {
    console.error('seed: refusing to run with NODE_ENV=production (dev/test data only)');
    process.exit(1);
  }
  if (!url) {
    console.error('seed: DATABASE_URL is not set');
    process.exit(1);
  }
  const pool = new Pool({ connectionString: url, max: 1 });
  const password = process.env.SEED_PASSWORD || DEFAULT_SEED_PASSWORD;
  seedDemoPeople(drizzle({ client: pool, schema }), password)
    .then(() => {
      const hr = demoHrAccounts();
      console.log(`seed: ${hr.length} more HR accounts, ${DEMO_STUDENT_COUNT} more students (password from SEED_PASSWORD):`);
      for (const account of hr) console.log(`  HR       ${account.email.padEnd(26)} ${account.company}`);
      console.log(`  STUDENT  sv003@srm.local … sv${String(DEMO_STUDENT_COUNT + 2).padStart(3, '0')}@srm.local`);
    })
    .catch((error: unknown) => {
      console.error('seed: failed', error);
      process.exitCode = 1;
    })
    .finally(() => void pool.end());
}
