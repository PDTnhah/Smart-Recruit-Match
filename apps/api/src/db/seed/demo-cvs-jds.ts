// Fake CVs and JDs for one campaign, on top of demo-people: JDs of the demo companies with
// requirements written in catalogue skill names, and for every demo student a CV as the CV Parser
// would have left it (PDF file in MinIO, profile, masked profile, encrypted personal data, masked
// text), with consent to the current terms. Rows are inserted directly in their state, as dev-seed
// does for its JD: dev data only, never a path production code takes (AD-8). No LLM is involved;
// the analysis is labelled model "seed" (AGENTS › Invariant 12).
// Idempotent: a JD that exists (company + title) and a student with an active CV are skipped.
// Usage: DATABASE_URL=… PII_ENCRYPTION_KEY=… MINIO_ENDPOINT=… MINIO_ACCESS_KEY=… MINIO_SECRET_KEY=…
//        SEED_CAMPAIGN_ID=… pnpm --filter @srm/api db:seed:cvs-jds
import { randomUUID } from 'node:crypto';
import { PutObjectCommand, type S3Client } from '@aws-sdk/client-s3';
import {
  CURRENT_TERMS,
  type CvPii,
  CvPiiSchema,
  type CvProfile,
  CvProfileSchema,
  HrJdRequirementsSchema,
  type JdRequirements,
  type PositionGroup,
  skillMatchKey,
  type WorkMode,
} from '@srm/shared';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import PdfPrinter from 'pdfmake';
import vfs from 'pdfmake/build/vfs_fonts';
import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { BUCKETS, createS3Client } from '../../common/storage/index.js';
import { maskProfile, maskText } from '../../modules/student/domain/mask-profile.js';
import { termsSha256 } from '../../modules/student/domain/terms.js';
import * as schema from '../schema/index.js';
import { campaigns, companies, consents, cvs, jobDescriptions, skills, students } from '../schema/index.js';
import type { Database } from '../types.js';
import { DEMO_COMPANIES, demoStudents, seedDemoPeople } from './demo-people.js';
import { DEFAULT_SEED_PASSWORD, SEED_COMPANIES, SEED_STUDENTS } from './dev-seed.js';

export const SEED_ANALYSIS_MODEL = 'seed';
export const SEED_ANALYSIS_PROMPT = 'seed/v1';

const [MINH_PHAT, BAC_HA] = SEED_COMPANIES;
const [AN_PHU, CHO_PHO, HUNG_THINH, TRI_THUC_MOI, THANH_DO, MAY_HONG] = DEMO_COMPANIES.map((c) => c.name) as [
  string, string, string, string, string, string,
];

// ---------------------------------------------------------------------------------------------
// JDs

type Skill = [skill: string, level: 'BASIC' | 'INTERMEDIATE' | 'ADVANCED', weight: number];

interface DemoJd {
  company: string;
  title: string;
  positionGroup: PositionGroup;
  quota: number;
  location: string;
  workMode: WorkMode;
  allowance: string | null;
  description: string;
  mustHave: Skill[];
  niceToHave: Skill[];
  majors?: string[];
  minStudyYear?: number;
  minGpa?: number;
  requiredLanguages?: string[];
  preferredLanguages?: string[];
  status: 'APPROVED' | 'PENDING_APPROVAL';
}

const IT_MAJORS = ['Công nghệ thông tin', 'Khoa học máy tính', 'Kỹ thuật phần mềm'];
const PERIOD = '02/2027 – 05/2027';

export const DEMO_JDS: readonly DemoJd[] = [
  {
    company: MINH_PHAT, title: 'Thực tập sinh Backend Java', positionGroup: 'BACKEND', quota: 3,
    location: 'Cầu Giấy, Hà Nội', workMode: 'HYBRID', allowance: '4 triệu đồng/tháng',
    description: 'Tham gia phát triển các dịch vụ backend cho hệ thống quản lý bán hàng: viết API REST bằng Spring Boot, thiết kế bảng dữ liệu, viết unit test. Có mentor kèm 1-1 và review code hằng ngày.',
    mustHave: [['Java', 'INTERMEDIATE', 3], ['Spring Boot', 'BASIC', 3], ['SQL', 'BASIC', 2]],
    niceToHave: [['Docker', 'BASIC', 1], ['Redis', 'BASIC', 1], ['Git', 'BASIC', 1]],
    majors: IT_MAJORS, minStudyYear: 3, preferredLanguages: ['Tiếng Anh (TOEIC 550)'], status: 'APPROVED',
  },
  {
    company: MINH_PHAT, title: 'Thực tập sinh Frontend ReactJS', positionGroup: 'FRONTEND', quota: 2,
    location: 'Cầu Giấy, Hà Nội', workMode: 'HYBRID', allowance: '4 triệu đồng/tháng',
    description: 'Xây dựng giao diện quản trị bằng React và TypeScript theo thiết kế Figma; kết nối API, tối ưu hiệu năng hiển thị bảng dữ liệu lớn.',
    mustHave: [['JavaScript', 'INTERMEDIATE', 3], ['React', 'BASIC', 3], ['HTML', 'BASIC', 1], ['CSS', 'BASIC', 1]],
    niceToHave: [['TypeScript', 'BASIC', 2], ['Tailwind CSS', 'BASIC', 1], ['Figma', 'BASIC', 1]],
    minStudyYear: 3, status: 'APPROVED',
  },
  {
    company: BAC_HA, title: 'Thực tập sinh Kiểm thử phần mềm', positionGroup: 'TESTER_QA', quota: 3,
    location: 'Hai Bà Trưng, Hà Nội', workMode: 'ONSITE', allowance: '3 triệu đồng/tháng',
    description: 'Đọc tài liệu yêu cầu, viết test case, thực hiện kiểm thử chức năng và báo lỗi trên Jira cho các sản phẩm phần mềm kế toán. Được đào tạo kiểm thử tự động với Selenium.',
    mustHave: [['Manual Testing', 'BASIC', 3], ['Test Case Design', 'BASIC', 3]],
    niceToHave: [['Selenium', 'BASIC', 2], ['Postman', 'BASIC', 1], ['SQL', 'BASIC', 1], ['Jira', 'BASIC', 1]],
    status: 'APPROVED',
  },
  {
    company: BAC_HA, title: 'Thực tập sinh Lập trình .NET', positionGroup: 'BACKEND', quota: 2,
    location: 'Hai Bà Trưng, Hà Nội', workMode: 'ONSITE', allowance: '3,5 triệu đồng/tháng',
    description: 'Bảo trì và phát triển module báo cáo của phần mềm kế toán viết bằng ASP.NET Core và SQL Server.',
    mustHave: [['C#', 'INTERMEDIATE', 3], ['ASP.NET Core', 'BASIC', 2], ['SQL Server', 'BASIC', 2]],
    niceToHave: [['Object-Oriented Programming', 'BASIC', 1], ['Git', 'BASIC', 1]],
    majors: IT_MAJORS, status: 'APPROVED',
  },
  {
    company: AN_PHU, title: 'Thực tập sinh Backend Node.js (mảng thanh toán)', positionGroup: 'BACKEND', quota: 3,
    location: 'Đống Đa, Hà Nội', workMode: 'HYBRID', allowance: '5 triệu đồng/tháng',
    description: 'Phát triển dịch vụ xử lý giao dịch thanh toán bằng NestJS, PostgreSQL và Redis; viết test, theo dõi log và tham gia xử lý sự cố cùng nhóm.',
    mustHave: [['Node.js', 'INTERMEDIATE', 3], ['TypeScript', 'BASIC', 2], ['PostgreSQL', 'BASIC', 2]],
    niceToHave: [['NestJS', 'BASIC', 2], ['Redis', 'BASIC', 1], ['Docker', 'BASIC', 1]],
    majors: IT_MAJORS, minGpa: 2.8, requiredLanguages: ['Tiếng Anh (TOEIC 500)'], status: 'APPROVED',
  },
  {
    company: AN_PHU, title: 'Thực tập sinh Phân tích nghiệp vụ (BA)', positionGroup: 'BA', quota: 2,
    location: 'Đống Đa, Hà Nội', workMode: 'ONSITE', allowance: '4 triệu đồng/tháng',
    description: 'Làm việc với khách hàng ngân hàng để thu thập yêu cầu, viết user story, vẽ quy trình nghiệp vụ và hỗ trợ nhóm kiểm thử nghiệm thu.',
    mustHave: [['Requirements Analysis', 'BASIC', 3], ['UML', 'BASIC', 2], ['SQL', 'BASIC', 1]],
    niceToHave: [['BPMN', 'BASIC', 1], ['User Stories', 'BASIC', 1], ['Jira', 'BASIC', 1], ['Communication', 'BASIC', 1]],
    preferredLanguages: ['Tiếng Anh (IELTS 6.0)'], status: 'PENDING_APPROVAL',
  },
  {
    company: CHO_PHO, title: 'Thực tập sinh Frontend Vue.js', positionGroup: 'FRONTEND', quota: 2,
    location: 'Thanh Xuân, Hà Nội', workMode: 'REMOTE', allowance: '3,5 triệu đồng/tháng',
    description: 'Phát triển trang bán hàng và trang quản lý đơn hàng bằng Vue.js; tối ưu tốc độ tải trang trên điện thoại.',
    mustHave: [['JavaScript', 'BASIC', 3], ['Vue.js', 'BASIC', 3], ['HTML', 'BASIC', 1], ['CSS', 'BASIC', 1]],
    niceToHave: [['TypeScript', 'BASIC', 1], ['Tailwind CSS', 'BASIC', 1], ['Git', 'BASIC', 1]],
    status: 'APPROVED',
  },
  {
    company: CHO_PHO, title: 'Thực tập sinh Lập trình Mobile Flutter', positionGroup: 'MOBILE', quota: 2,
    location: 'Thanh Xuân, Hà Nội', workMode: 'HYBRID', allowance: '4 triệu đồng/tháng',
    description: 'Tham gia phát triển ứng dụng mua sắm trên Android và iOS bằng Flutter: màn hình giỏ hàng, thanh toán, thông báo đẩy.',
    mustHave: [['Flutter', 'BASIC', 3], ['Dart', 'BASIC', 2]],
    niceToHave: [['Firebase', 'BASIC', 1], ['REST API', 'BASIC', 1], ['Git', 'BASIC', 1]],
    status: 'APPROVED',
  },
  {
    company: HUNG_THINH, title: 'Thực tập sinh Phân tích dữ liệu', positionGroup: 'DATA_AI', quota: 3,
    location: 'Nam Từ Liêm, Hà Nội', workMode: 'HYBRID', allowance: '4 triệu đồng/tháng',
    description: 'Làm sạch và phân tích dữ liệu bán hàng, kho của khách hàng ERP; xây dựng dashboard Power BI và viết báo cáo định kỳ.',
    mustHave: [['SQL', 'INTERMEDIATE', 3], ['Python', 'BASIC', 2], ['Data Analysis', 'BASIC', 2]],
    niceToHave: [['Power BI', 'BASIC', 2], ['Pandas', 'BASIC', 1], ['Microsoft Excel', 'BASIC', 1]],
    status: 'APPROVED',
  },
  {
    company: HUNG_THINH, title: 'Thực tập sinh Lập trình viên Java (ERP)', positionGroup: 'BACKEND', quota: 2,
    location: 'Nam Từ Liêm, Hà Nội', workMode: 'ONSITE', allowance: '4 triệu đồng/tháng',
    description: 'Phát triển tính năng cho phân hệ kho và mua hàng của sản phẩm ERP viết bằng Spring Framework và Oracle Database.',
    mustHave: [['Java', 'BASIC', 3], ['Object-Oriented Programming', 'BASIC', 2], ['SQL', 'BASIC', 2]],
    niceToHave: [['Spring Framework', 'BASIC', 1], ['Oracle Database', 'BASIC', 1], ['Hibernate', 'BASIC', 1]],
    majors: IT_MAJORS, status: 'APPROVED',
  },
  {
    company: TRI_THUC_MOI, title: 'Thực tập sinh AI/Machine Learning', positionGroup: 'DATA_AI', quota: 2,
    location: 'Cầu Giấy, Hà Nội', workMode: 'HYBRID', allowance: '6 triệu đồng/tháng',
    description: 'Thử nghiệm và huấn luyện mô hình xử lý ngôn ngữ tự nhiên tiếng Việt cho bài toán phân loại văn bản; đánh giá mô hình và viết báo cáo thí nghiệm.',
    mustHave: [['Python', 'INTERMEDIATE', 3], ['Machine Learning', 'BASIC', 3], ['PyTorch', 'BASIC', 2]],
    niceToHave: [['Natural Language Processing', 'BASIC', 2], ['Pandas', 'BASIC', 1], ['Docker', 'BASIC', 1]],
    majors: ['Khoa học máy tính', 'Công nghệ thông tin'], minGpa: 3.0, preferredLanguages: ['Tiếng Anh (TOEIC 650)'],
    status: 'APPROVED',
  },
  {
    company: TRI_THUC_MOI, title: 'Thực tập sinh Kỹ sư dữ liệu', positionGroup: 'DATA_AI', quota: 2,
    location: 'Cầu Giấy, Hà Nội', workMode: 'HYBRID', allowance: '5 triệu đồng/tháng',
    description: 'Xây dựng pipeline thu thập và xử lý dữ liệu bằng Python, Airflow và Spark; quản lý kho dữ liệu phục vụ nhóm phân tích.',
    mustHave: [['Python', 'BASIC', 3], ['SQL', 'BASIC', 3], ['ETL', 'BASIC', 2]],
    niceToHave: [['Apache Airflow', 'BASIC', 1], ['Apache Spark', 'BASIC', 1], ['Linux', 'BASIC', 1]],
    status: 'PENDING_APPROVAL',
  },
  {
    company: THANH_DO, title: 'Thực tập sinh An toàn thông tin', positionGroup: 'OTHER', quota: 2,
    location: 'Hoàng Mai, Hà Nội', workMode: 'ONSITE', allowance: '4,5 triệu đồng/tháng',
    description: 'Hỗ trợ đánh giá lỗ hổng ứng dụng web, giám sát cảnh báo an ninh và viết báo cáo kỹ thuật cho khách hàng doanh nghiệp.',
    mustHave: [['Information Security', 'BASIC', 3], ['Linux', 'BASIC', 2], ['Computer Networks', 'BASIC', 2]],
    niceToHave: [['Python', 'BASIC', 1], ['Bash', 'BASIC', 1]],
    majors: ['An toàn thông tin', 'Công nghệ thông tin'], status: 'APPROVED',
  },
  {
    company: THANH_DO, title: 'Thực tập sinh DevOps', positionGroup: 'DEVOPS', quota: 2,
    location: 'Hoàng Mai, Hà Nội', workMode: 'HYBRID', allowance: '5 triệu đồng/tháng',
    description: 'Vận hành hạ tầng giám sát an ninh: đóng gói dịch vụ bằng Docker, viết pipeline CI/CD và script tự động hóa trên Linux.',
    mustHave: [['Linux', 'BASIC', 3], ['Docker', 'BASIC', 3], ['CI/CD', 'BASIC', 2]],
    niceToHave: [['Kubernetes', 'BASIC', 1], ['AWS', 'BASIC', 1], ['Bash', 'BASIC', 1]],
    minStudyYear: 3, status: 'APPROVED',
  },
  {
    company: MAY_HONG, title: 'Thực tập sinh Lập trình game Unity', positionGroup: 'OTHER', quota: 2,
    location: 'Hai Bà Trưng, Hà Nội', workMode: 'ONSITE', allowance: '3,5 triệu đồng/tháng',
    description: 'Lập trình gameplay và giao diện cho game giải đố trên di động bằng Unity; phối hợp với họa sĩ và game designer.',
    mustHave: [['Unity', 'BASIC', 3], ['C#', 'BASIC', 3]],
    niceToHave: [['Object-Oriented Programming', 'BASIC', 1], ['Git', 'BASIC', 1]],
    status: 'APPROVED',
  },
  {
    company: MAY_HONG, title: 'Thực tập sinh Lập trình Android', positionGroup: 'MOBILE', quota: 2,
    location: 'Hai Bà Trưng, Hà Nội', workMode: 'HYBRID', allowance: '4 triệu đồng/tháng',
    description: 'Phát triển ứng dụng Android bằng Kotlin và Jetpack Compose cho các sản phẩm giải trí của công ty.',
    mustHave: [['Kotlin', 'BASIC', 3], ['Android', 'BASIC', 3]],
    niceToHave: [['Jetpack Compose', 'BASIC', 1], ['Firebase', 'BASIC', 1], ['Git', 'BASIC', 1]],
    status: 'APPROVED',
  },
];

function requirementsOf(jd: DemoJd): JdRequirements {
  const toReq = ([skill, level, weight]: Skill) => ({ skill, level, weight });
  return HrJdRequirementsSchema.parse({
    must_have: jd.mustHave.map(toReq),
    nice_to_have: jd.niceToHave.map(toReq),
    hard_conditions: {
      majors: jd.majors ?? [],
      min_study_year: jd.minStudyYear ?? null,
      min_gpa: jd.minGpa ?? null,
      required_languages: jd.requiredLanguages ?? [],
    },
    preferred_languages: jd.preferredLanguages ?? [],
  });
}

// ---------------------------------------------------------------------------------------------
// CVs

interface ProjectTemplate {
  name: string;
  role: string;
  description: string;
  technologies: string[];
}

interface Track {
  summary: string;
  skills: string[];
  extras: string[];
  projects: ProjectTemplate[];
  job: { position: string; description: string };
  certificates?: { name: string; issuer: string }[];
}

const TRACKS = {
  BACKEND_JAVA: {
    summary: 'Sinh viên định hướng lập trình backend với Java và Spring Boot, mong muốn được làm việc trong môi trường chuyên nghiệp để nâng cao kỹ năng thiết kế hệ thống.',
    skills: ['Java', 'Spring Boot', 'SQL', 'MySQL', 'Git'],
    extras: ['Docker', 'Redis', 'Hibernate', 'REST API', 'Postman', 'Object-Oriented Programming', 'JUnit'],
    projects: [
      { name: 'Website đặt vé xem phim', role: 'Backend developer', description: 'Xây dựng API đặt vé, chọn ghế và thanh toán; thiết kế cơ sở dữ liệu cho rạp, suất chiếu và vé.', technologies: ['Java', 'Spring Boot', 'MySQL', 'REST API'] },
      { name: 'Hệ thống quản lý thư viện', role: 'Trưởng nhóm', description: 'Phân chia công việc cho nhóm 4 người, viết module mượn trả sách và thống kê; viết unit test cho service.', technologies: ['Java', 'Spring Boot', 'Hibernate', 'JUnit', 'Git'] },
      { name: 'Ứng dụng chat thời gian thực', role: 'Backend developer', description: 'Viết server chat dùng WebSocket, lưu lịch sử tin nhắn và trạng thái trực tuyến bằng Redis.', technologies: ['Java', 'Spring Boot', 'Redis', 'Docker'] },
    ],
    job: { position: 'Thực tập sinh Java', description: 'Viết API cho hệ thống quản lý kho, sửa lỗi theo ticket và viết unit test.' },
    certificates: [{ name: 'Oracle Certified Associate, Java SE 8 Programmer', issuer: 'Oracle' }],
  },
  BACKEND_NODE: {
    summary: 'Yêu thích xây dựng dịch vụ web với Node.js và TypeScript; đang tìm vị trí thực tập backend để học cách vận hành hệ thống thực tế.',
    skills: ['JavaScript', 'TypeScript', 'Node.js', 'Express.js', 'PostgreSQL', 'Git'],
    extras: ['NestJS', 'MongoDB', 'Redis', 'Docker', 'REST API', 'Jest', 'Postman'],
    projects: [
      { name: 'API cho ứng dụng ghi chú', role: 'Backend developer', description: 'Thiết kế API REST có xác thực JWT, phân quyền và tìm kiếm ghi chú theo thẻ.', technologies: ['Node.js', 'Express.js', 'MongoDB', 'JavaScript'] },
      { name: 'Hệ thống đặt lịch khám bệnh', role: 'Backend developer', description: 'Xây dựng dịch vụ đặt lịch, gửi email nhắc lịch và trang quản trị cho phòng khám.', technologies: ['TypeScript', 'NestJS', 'PostgreSQL', 'Docker'] },
      { name: 'Website thương mại điện tử mini', role: 'Fullstack developer', description: 'Làm giỏ hàng, đơn hàng và tích hợp cổng thanh toán thử nghiệm; viết test cho phần tính giá.', technologies: ['Node.js', 'TypeScript', 'PostgreSQL', 'Redis', 'Jest'] },
    ],
    job: { position: 'Cộng tác viên lập trình Node.js', description: 'Phát triển API cho ứng dụng đặt đồ ăn, tối ưu truy vấn cơ sở dữ liệu.' },
  },
  BACKEND_DOTNET: {
    summary: 'Sinh viên kỹ thuật phần mềm, có nền tảng C# và .NET, mong muốn phát triển theo hướng lập trình viên backend doanh nghiệp.',
    skills: ['C#', 'ASP.NET Core', 'SQL Server', 'Object-Oriented Programming', 'Git'],
    extras: ['.NET', 'SQL', 'REST API', 'Design Patterns', 'Unit Testing', 'Docker'],
    projects: [
      { name: 'Phần mềm quản lý quán cà phê', role: 'Lập trình viên', description: 'Viết chức năng gọi món, in hóa đơn và báo cáo doanh thu theo ngày.', technologies: ['C#', '.NET', 'SQL Server'] },
      { name: 'Cổng thông tin việc làm sinh viên', role: 'Backend developer', description: 'Xây dựng API đăng tin, ứng tuyển và tìm kiếm việc làm theo kỹ năng.', technologies: ['C#', 'ASP.NET Core', 'SQL Server', 'REST API'] },
    ],
    job: { position: 'Thực tập sinh .NET', description: 'Tham gia bảo trì phần mềm quản lý nhân sự, viết báo cáo bằng SQL.' },
  },
  FRONTEND_REACT: {
    summary: 'Đam mê xây dựng giao diện web đẹp, dễ dùng; có kinh nghiệm làm dự án với React và TypeScript.',
    skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Git'],
    extras: ['TypeScript', 'Redux', 'Tailwind CSS', 'Next.js', 'Figma', 'Vite', 'Jest'],
    projects: [
      { name: 'Trang web portfolio cá nhân', role: 'Frontend developer', description: 'Thiết kế và dựng trang giới thiệu dự án, tương thích điện thoại, điểm Lighthouse trên 90.', technologies: ['HTML', 'CSS', 'JavaScript'] },
      { name: 'Ứng dụng quản lý công việc nhóm', role: 'Frontend developer', description: 'Làm bảng Kanban kéo thả, lọc công việc và thông báo thời gian thực.', technologies: ['React', 'TypeScript', 'Redux', 'Tailwind CSS'] },
      { name: 'Website tra cứu thời tiết', role: 'Frontend developer', description: 'Gọi API thời tiết, hiển thị biểu đồ nhiệt độ và lưu thành phố yêu thích.', technologies: ['React', 'JavaScript', 'Vite'] },
    ],
    job: { position: 'Thực tập sinh Frontend', description: 'Dựng giao diện trang quản trị theo thiết kế Figma, sửa lỗi hiển thị trên các trình duyệt.' },
  },
  FRONTEND_VUE: {
    summary: 'Sinh viên năm cuối định hướng frontend, thích làm việc với Vue.js và quan tâm tới trải nghiệm người dùng trên di động.',
    skills: ['HTML', 'CSS', 'JavaScript', 'Vue.js', 'Git'],
    extras: ['TypeScript', 'Nuxt.js', 'Tailwind CSS', 'Bootstrap', 'Figma', 'REST API'],
    projects: [
      { name: 'Website bán sách trực tuyến', role: 'Frontend developer', description: 'Làm trang danh mục, chi tiết sách, giỏ hàng; tối ưu hiển thị trên điện thoại.', technologies: ['Vue.js', 'JavaScript', 'Bootstrap'] },
      { name: 'Trang quản lý câu lạc bộ', role: 'Frontend developer', description: 'Xây dựng trang quản lý thành viên, sự kiện và điểm danh cho câu lạc bộ sinh viên.', technologies: ['Vue.js', 'TypeScript', 'Tailwind CSS'] },
    ],
    job: { position: 'Cộng tác viên Frontend', description: 'Cắt giao diện landing page và tích hợp form đăng ký cho các chiến dịch marketing.' },
  },
  MOBILE_FLUTTER: {
    summary: 'Quan tâm tới phát triển ứng dụng di động đa nền tảng; đã phát hành một ứng dụng Flutter cá nhân.',
    skills: ['Dart', 'Flutter', 'Firebase', 'Git'],
    extras: ['REST API', 'SQLite', 'Figma', 'Android', 'Kotlin'],
    projects: [
      { name: 'Ứng dụng quản lý chi tiêu', role: 'Mobile developer', description: 'Ghi chép thu chi, biểu đồ thống kê theo tháng, đồng bộ dữ liệu qua Firebase.', technologies: ['Flutter', 'Dart', 'Firebase'] },
      { name: 'Ứng dụng học từ vựng tiếng Anh', role: 'Mobile developer', description: 'Thẻ ghi nhớ, nhắc lịch ôn tập và lưu dữ liệu ngoại tuyến bằng SQLite.', technologies: ['Flutter', 'Dart', 'SQLite'] },
    ],
    job: { position: 'Thực tập sinh Mobile', description: 'Phát triển màn hình và sửa lỗi cho ứng dụng giao hàng viết bằng Flutter.' },
  },
  MOBILE_ANDROID: {
    summary: 'Sinh viên yêu thích lập trình Android, mong muốn tham gia phát triển ứng dụng có nhiều người dùng.',
    skills: ['Kotlin', 'Android', 'Java', 'Git'],
    extras: ['Jetpack Compose', 'Firebase', 'SQLite', 'REST API'],
    projects: [
      { name: 'Ứng dụng nghe nhạc ngoại tuyến', role: 'Android developer', description: 'Phát nhạc nền, danh sách phát, thông báo điều khiển trên màn hình khóa.', technologies: ['Kotlin', 'Android', 'SQLite'] },
      { name: 'Ứng dụng đặt sân bóng', role: 'Android developer', description: 'Tìm sân theo vị trí, đặt lịch và thanh toán; giao diện viết bằng Jetpack Compose.', technologies: ['Kotlin', 'Jetpack Compose', 'Firebase'] },
    ],
    job: { position: 'Thực tập sinh Android', description: 'Viết màn hình mới và sửa lỗi crash cho ứng dụng đọc truyện.' },
  },
  DATA_AI: {
    summary: 'Sinh viên khoa học máy tính quan tâm tới học máy và xử lý ngôn ngữ tự nhiên; đã tham gia nghiên cứu khoa học sinh viên.',
    skills: ['Python', 'Machine Learning', 'NumPy', 'Pandas', 'Scikit-learn'],
    extras: ['PyTorch', 'TensorFlow', 'Deep Learning', 'Natural Language Processing', 'Computer Vision', 'Jupyter Notebook', 'SQL', 'Docker', 'Statistics'],
    projects: [
      { name: 'Phân loại cảm xúc bình luận sản phẩm', role: 'Thành viên nhóm nghiên cứu', description: 'Thu thập 20.000 bình luận, tiền xử lý tiếng Việt và huấn luyện mô hình phân loại, đạt F1 0,86.', technologies: ['Python', 'PyTorch', 'Natural Language Processing', 'Pandas'] },
      { name: 'Dự đoán giá nhà Hà Nội', role: 'Cá nhân', description: 'Làm sạch dữ liệu, chọn đặc trưng và so sánh các mô hình hồi quy.', technologies: ['Python', 'Scikit-learn', 'Pandas', 'NumPy'] },
      { name: 'Nhận diện biển số xe', role: 'Thành viên nhóm', description: 'Huấn luyện mô hình phát hiện biển số và nhận dạng ký tự từ ảnh camera.', technologies: ['Python', 'Deep Learning', 'Computer Vision', 'TensorFlow'] },
    ],
    job: { position: 'Trợ lý nghiên cứu', description: 'Hỗ trợ gán nhãn dữ liệu và chạy thí nghiệm mô hình tại phòng thí nghiệm của khoa.' },
    certificates: [{ name: 'Machine Learning Specialization', issuer: 'Coursera' }],
  },
  DATA_ANALYST: {
    summary: 'Thích làm việc với số liệu, có kinh nghiệm phân tích dữ liệu và trực quan hóa bằng Power BI.',
    skills: ['SQL', 'Python', 'Data Analysis', 'Microsoft Excel'],
    extras: ['Power BI', 'Pandas', 'Data Visualization', 'Tableau', 'Statistics', 'MySQL'],
    projects: [
      { name: 'Phân tích doanh số chuỗi cửa hàng', role: 'Cá nhân', description: 'Phân tích dữ liệu bán hàng 2 năm, tìm sản phẩm chủ lực và đề xuất lịch nhập hàng.', technologies: ['SQL', 'Power BI', 'Microsoft Excel'] },
      { name: 'Dashboard tuyển sinh của khoa', role: 'Thành viên nhóm', description: 'Tổng hợp dữ liệu tuyển sinh 5 năm và dựng dashboard theo ngành, khu vực.', technologies: ['Python', 'Pandas', 'Data Visualization'] },
    ],
    job: { position: 'Cộng tác viên phân tích dữ liệu', description: 'Làm báo cáo tuần về doanh thu và khách hàng cho phòng kinh doanh.' },
  },
  TESTER: {
    summary: 'Cẩn thận, tỉ mỉ, định hướng trở thành kỹ sư kiểm thử; đã học kiểm thử thủ công và bắt đầu tìm hiểu kiểm thử tự động.',
    skills: ['Manual Testing', 'Test Case Design', 'SQL', 'Jira'],
    extras: ['Selenium', 'Postman', 'API Testing', 'Automation Testing', 'Java', 'Attention to Detail'],
    projects: [
      { name: 'Kiểm thử website đặt phòng khách sạn', role: 'Tester', description: 'Viết 120 test case cho luồng tìm phòng, đặt phòng và hủy phòng; báo 35 lỗi trên Jira.', technologies: ['Manual Testing', 'Test Case Design', 'Jira'] },
      { name: 'Tự động hóa kiểm thử trang đăng nhập', role: 'Cá nhân', description: 'Viết kịch bản kiểm thử tự động cho đăng nhập, đăng ký và quên mật khẩu.', technologies: ['Selenium', 'Java', 'Automation Testing'] },
    ],
    job: { position: 'Thực tập sinh Tester', description: 'Kiểm thử chức năng ứng dụng ngân hàng số trên web và di động.' },
    certificates: [{ name: 'ISTQB Foundation Level', issuer: 'ISTQB' }],
  },
  DEVOPS: {
    summary: 'Quan tâm tới hạ tầng và tự động hóa; thường xuyên tự dựng server Linux và pipeline CI/CD cho dự án cá nhân.',
    skills: ['Linux', 'Docker', 'Bash', 'Git'],
    extras: ['CI/CD', 'GitHub Actions', 'Kubernetes', 'AWS', 'Nginx', 'Python', 'Prometheus', 'Grafana'],
    projects: [
      { name: 'Hạ tầng triển khai cho đồ án nhóm', role: 'DevOps', description: 'Đóng gói dịch vụ bằng Docker, viết pipeline kiểm thử và triển khai tự động lên VPS.', technologies: ['Docker', 'GitHub Actions', 'Nginx', 'Linux'] },
      { name: 'Hệ thống giám sát máy chủ', role: 'Cá nhân', description: 'Thu thập số liệu CPU, RAM của các máy chủ và cảnh báo qua Telegram.', technologies: ['Prometheus', 'Grafana', 'Docker', 'Bash'] },
    ],
    job: { position: 'Thực tập sinh vận hành hệ thống', description: 'Hỗ trợ cài đặt, sao lưu và giám sát các máy chủ Linux của công ty.' },
    certificates: [{ name: 'AWS Certified Cloud Practitioner', issuer: 'Amazon Web Services' }],
  },
  BA: {
    summary: 'Sinh viên hệ thống thông tin, có khả năng giao tiếp tốt, mong muốn làm phân tích nghiệp vụ trong các dự án phần mềm.',
    skills: ['Requirements Analysis', 'UML', 'SQL', 'Communication'],
    extras: ['BPMN', 'User Stories', 'Jira', 'Confluence', 'Figma', 'Agile', 'Presentation'],
    projects: [
      { name: 'Phân tích hệ thống quản lý ký túc xá', role: 'Business Analyst', description: 'Phỏng vấn người dùng, viết tài liệu đặc tả, vẽ sơ đồ use case và quy trình đăng ký phòng.', technologies: ['UML', 'BPMN', 'Requirements Analysis'] },
      { name: 'Ứng dụng đặt món cho căng tin', role: 'Business Analyst', description: 'Viết user story, dựng wireframe và cùng nhóm phát triển nghiệm thu theo từng sprint.', technologies: ['User Stories', 'Figma', 'Jira'] },
    ],
    job: { position: 'Thực tập sinh BA', description: 'Hỗ trợ viết tài liệu yêu cầu và kiểm thử nghiệm thu cho dự án phần mềm bệnh viện.' },
  },
  SECURITY: {
    summary: 'Sinh viên an toàn thông tin, thường xuyên tham gia các cuộc thi CTF; định hướng kiểm thử xâm nhập ứng dụng web.',
    skills: ['Information Security', 'Linux', 'Computer Networks', 'Python'],
    extras: ['Bash', 'C', 'Docker', 'SQL', 'Problem Solving'],
    projects: [
      { name: 'Đánh giá bảo mật website của câu lạc bộ', role: 'Cá nhân', description: 'Rà soát lỗ hổng theo OWASP Top 10, viết báo cáo và đề xuất cách khắc phục.', technologies: ['Information Security', 'Linux', 'Python'] },
      { name: 'Hệ thống phát hiện xâm nhập mạng nội bộ', role: 'Thành viên nhóm', description: 'Phân tích lưu lượng mạng, viết luật phát hiện quét cổng và tấn công dò mật khẩu.', technologies: ['Computer Networks', 'Python', 'Bash'] },
    ],
    job: { position: 'Thực tập sinh SOC', description: 'Theo dõi cảnh báo an ninh và lập báo cáo sự cố hằng ngày.' },
    certificates: [{ name: 'Top 10 cuộc thi Sinh viên với An toàn thông tin', issuer: 'Ban tổ chức cuộc thi' }],
  },
  GAME: {
    summary: 'Yêu thích phát triển game, đã làm hai game nhỏ bằng Unity trong các game jam.',
    skills: ['C#', 'Unity', 'Object-Oriented Programming', 'Git'],
    extras: ['C++', 'Design Patterns', 'Adobe Photoshop'],
    projects: [
      { name: 'Game giải đố "Mê cung ánh sáng"', role: 'Lập trình viên', description: 'Lập trình gameplay, hệ thống màn chơi và lưu tiến trình; phát hành bản thử trên Android.', technologies: ['Unity', 'C#'] },
      { name: 'Game bắn súng 2D cho game jam', role: 'Lập trình viên', description: 'Làm trong 48 giờ cùng nhóm 3 người; phụ trách AI kẻ địch và hiệu ứng.', technologies: ['Unity', 'C#', 'Design Patterns'] },
    ],
    job: { position: 'Cộng tác viên lập trình game', description: 'Sửa lỗi và thêm màn chơi cho game di động của studio nhỏ.' },
  },
} satisfies Record<string, Track>;

type TrackId = keyof typeof TRACKS;

const TRACKS_BY_MAJOR: Record<string, TrackId[]> = {
  'Công nghệ thông tin': ['BACKEND_JAVA', 'FRONTEND_REACT', 'BACKEND_NODE', 'MOBILE_FLUTTER', 'DEVOPS', 'FRONTEND_VUE', 'GAME', 'MOBILE_ANDROID'],
  'Khoa học máy tính': ['DATA_AI', 'BACKEND_NODE', 'DATA_AI', 'BACKEND_JAVA', 'DATA_ANALYST'],
  'Kỹ thuật phần mềm': ['BACKEND_DOTNET', 'TESTER', 'FRONTEND_REACT', 'MOBILE_ANDROID'],
  'Hệ thống thông tin': ['BA', 'DATA_ANALYST', 'TESTER'],
  'An toàn thông tin': ['SECURITY', 'DEVOPS', 'SECURITY'],
};

const SCHOOL = 'Trường Đại học Kỹ thuật Số Hà Nội';
const PAST_EMPLOYERS = [
  'Công ty TNHH Phần mềm Sông Hồng', 'Công ty Cổ phần Công nghệ Bình Minh', 'Công ty TNHH Giải pháp Số Tây Hồ',
  'Phòng thí nghiệm Hệ thống thông minh của khoa', 'Công ty Cổ phần Dịch vụ Trực tuyến Phương Đông',
];
const STREETS = ['Xuân Thủy', 'Trần Duy Hưng', 'Nguyễn Trãi', 'Giải Phóng', 'Lê Văn Lương', 'Hoàng Quốc Việt', 'Phạm Văn Đồng'];
const DISTRICTS = ['Cầu Giấy', 'Thanh Xuân', 'Đống Đa', 'Hai Bà Trưng', 'Hoàng Mai', 'Nam Từ Liêm', 'Bắc Từ Liêm'];

interface Person {
  index: number;
  studentCode: string;
  fullName: string;
  major: string;
  cohort: string;
  gpa: number;
}

/** "Nguyễn Minh Anh" → "minhanh.nguyen": personal email and GitHub handle of the fake CV. */
function slugOf(fullName: string): string {
  const ascii = fullName.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const parts = ascii.split(/\s+/);
  return `${parts.slice(-2).join('')}.${parts[0]}`;
}

const pick = <T>(items: readonly T[], n: number): T => items[((n % items.length) + items.length) % items.length]!;

export interface FakeCv {
  pii: CvPii;
  extracted: Omit<CvProfile, 'skills'> & { skills: string[] };
  status: 'CONFIRMED' | 'PENDING_CONFIRMATION';
  fileName: string;
}

export function fakeCv(person: Person): FakeCv {
  const i = person.index;
  const trackIds: readonly TrackId[] = TRACKS_BY_MAJOR[person.major] ?? ['BACKEND_JAVA'];
  const track: Track = TRACKS[pick(trackIds, i)];
  // 0 = few projects, 2 = strong CV; GPA and position mix so CV strength is not just GPA.
  const strength = Math.min(2, Math.floor((person.gpa - 2) / 0.8) + (i % 3 === 0 ? 1 : 0));
  const enrolled = 1955 + Number(person.cohort.replace(/\D/g, '') || 66);
  const slug = slugOf(person.fullName);

  const projectCount = Math.min(track.projects.length, 1 + strength);
  const projects = Array.from({ length: projectCount }, (_, k) => {
    const template = pick(track.projects, i + k);
    const startMonth = 2 + ((i + k * 4) % 8);
    const year = 2024 + (k % 2);
    return {
      name: template.name,
      role: template.role,
      description: template.description,
      technologies: template.technologies,
      start: `${String(startMonth).padStart(2, '0')}/${year}`,
      end: `${String(startMonth + 3).padStart(2, '0')}/${year}`,
    };
  });

  const experience =
    strength === 2 || i % 5 === 0
      ? [{
          organization: pick(PAST_EMPLOYERS, i),
          position: track.job.position,
          description: track.job.description,
          // Strong CVs carry 6+ months: the ADVANCED evidence of PRD › Khung quy đổi mức bằng chứng.
          start: strength === 2 ? '01/2025' : '06/2025',
          end: '08/2025',
        }]
      : [];

  const extraCount = 2 + strength * 2;
  const extras = Array.from({ length: Math.min(extraCount, track.extras.length) }, (_, k) => pick(track.extras, i + k));
  const projectTech = projects.flatMap((p) => p.technologies);
  const soft = [pick(['Teamwork', 'Communication', 'Problem Solving', 'Self-learning'], i), pick(['Time Management', 'Presentation', 'Responsibility'], i + 1)];
  const skillNames = [...new Set([...track.skills, ...extras, ...projectTech, ...soft])];

  const toeic = 450 + ((i * 53) % 9) * 50;
  const languages = [
    i % 6 === 1 ? { language: 'Tiếng Anh', level: `IELTS ${pick(['5.5', '6.0', '6.5', '7.0'], i)}` } : { language: 'Tiếng Anh', level: `TOEIC ${toeic}` },
    ...(i % 7 === 2 ? [{ language: 'Tiếng Nhật', level: pick(['JLPT N4', 'JLPT N3'], i) }] : []),
  ];
  const certificates = strength >= 1 && track.certificates ? track.certificates.map((c) => ({ ...c, year: String(2025 - (i % 2)) })) : [];

  const female = /\bThị\b/.test(person.fullName) || /(Anh|Linh|Trang|My|Thảo|Vy|Hà|Ngọc|Mai|Dương|Ánh|Châu|Yến|Hương|Oanh|Hân|Quỳnh|Tâm|Phương|Thủy|Nhung)$/.test(person.fullName);
  const pii = CvPiiSchema.parse({
    full_name: person.fullName,
    emails: [`${slug}${String(i).padStart(2, '0')}@example.com`],
    phones: [`09${String(12_345_678 + i * 7_919_113).slice(-8)}`],
    links: i % 2 === 0 ? [`https://github.com/${slug.replace('.', '-')}`] : [],
    address: `Số ${3 + (i % 90)} ${pick(STREETS, i)}, ${pick(DISTRICTS, i * 3)}, Hà Nội`,
    date_of_birth: `${String(1 + (i * 7) % 28).padStart(2, '0')}/${String(1 + (i % 12)).padStart(2, '0')}/${enrolled - 18}`,
    gender: female ? 'FEMALE' : 'MALE',
    hometown: null,
    religion: null,
    marital_status: null,
    has_photo: false,
  });

  return {
    pii,
    extracted: {
      summary: track.summary,
      education: [{
        institution: SCHOOL,
        degree: 'Kỹ sư',
        major: person.major,
        start: `09/${enrolled}`,
        end: 'hiện tại',
        gpa: `${person.gpa.toFixed(2)}/4`,
      }],
      skills: skillNames,
      projects,
      experience,
      languages,
      certificates,
    },
    // About one CV in seven still waits for the student's review (US-2.6).
    status: i % 7 === 3 ? 'PENDING_CONFIRMATION' : 'CONFIRMED',
    fileName: `CV_${slug.split('.').reverse().join('_')}.pdf`,
  };
}

/** The visible text of the CV, in the order the PDF prints it. */
function cvLines(cv: FakeCv): { heading?: string; lines: string[] }[] {
  const { pii, extracted: p } = cv;
  return [
    { lines: [pii.full_name ?? '', [pii.date_of_birth, pii.phones[0], pii.emails[0]].filter(Boolean).join(' | '), [pii.address, ...pii.links].filter(Boolean).join(' | ')] },
    { heading: 'MỤC TIÊU NGHỀ NGHIỆP', lines: [p.summary ?? ''] },
    { heading: 'HỌC VẤN', lines: p.education.map((e) => `${e.institution} (${e.start} – ${e.end}). ${e.degree} ngành ${e.major}. GPA: ${e.gpa}`) },
    { heading: 'KỸ NĂNG', lines: [p.skills.join(', ')] },
    {
      heading: 'DỰ ÁN',
      lines: p.projects.flatMap((x) => [`${x.name} (${x.start} – ${x.end}). Vai trò: ${x.role}`, x.description ?? '', `Công nghệ: ${x.technologies.join(', ')}`]),
    },
    ...(p.experience.length > 0
      ? [{ heading: 'KINH NGHIỆM LÀM VIỆC', lines: p.experience.flatMap((x) => [`${x.position} – ${x.organization} (${x.start} – ${x.end})`, x.description ?? '']) }]
      : []),
    { heading: 'NGOẠI NGỮ', lines: p.languages.map((l) => `${l.language}: ${l.level}`) },
    ...(p.certificates.length > 0
      ? [{ heading: 'CHỨNG CHỈ', lines: p.certificates.map((c) => `${c.name} – ${c.issuer} (${c.year})`) }]
      : []),
  ];
}

const printer = new PdfPrinter({
  Roboto: {
    normal: Buffer.from(vfs['Roboto-Regular.ttf']!, 'base64'),
    bold: Buffer.from(vfs['Roboto-Medium.ttf']!, 'base64'),
    italics: Buffer.from(vfs['Roboto-Italic.ttf']!, 'base64'),
    bolditalics: Buffer.from(vfs['Roboto-MediumItalic.ttf']!, 'base64'),
  },
});

function renderPdf(cv: FakeCv): Promise<Buffer> {
  const sections = cvLines(cv);
  const [header, ...rest] = sections;
  const content: Content[] = [
    { text: header!.lines[0]!, fontSize: 20, bold: true, color: '#1f3a5f' },
    { text: header!.lines.slice(1).join('\n'), fontSize: 9, color: '#555555', margin: [0, 2, 0, 10] },
    ...rest.flatMap((section): Content[] => [
      { text: section.heading!, fontSize: 11, bold: true, color: '#1f3a5f', margin: [0, 8, 0, 2] },
      { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 523, y2: 0, lineWidth: 0.5, lineColor: '#1f3a5f' }], margin: [0, 0, 0, 4] },
      ...section.lines.map((line): Content => ({ text: line, margin: [0, 1, 0, 1] })),
    ]),
  ];
  const definition: TDocumentDefinitions = {
    pageSize: 'A4',
    pageMargins: [36, 36, 36, 36],
    info: { title: `CV – ${cv.pii.full_name ?? ''}` },
    defaultStyle: { font: 'Roboto', fontSize: 10, lineHeight: 1.2 },
    content,
  };
  return new Promise((resolve, reject) => {
    const doc = printer.createPdfKitDocument(definition);
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
}

// ---------------------------------------------------------------------------------------------
// Seeding

export interface SeedCvsJdsOptions {
  campaignId: number;
  piiKey: string;
  s3: S3Client;
  password?: string;
}

export interface SeedCvsJdsSummary {
  jdsCreated: number;
  cvsCreated: number;
  cvsSkipped: number;
}

/** Catalogue lookup by match key (US-2.5): an exact name or alias key is an ALIAS match. */
async function catalogue(db: Database): Promise<Map<string, string>> {
  const rows = await db
    .select({ canonicalName: skills.canonicalName, nameKey: skills.nameKey, aliasKeys: skills.aliasKeys })
    .from(skills)
    .where(eq(skills.status, 'APPROVED'));
  const byKey = new Map<string, string>();
  for (const row of rows) {
    byKey.set(row.nameKey, row.canonicalName);
    for (const key of row.aliasKeys) byKey.set(key, row.canonicalName);
  }
  return byKey;
}

export async function seedCvsJds(db: Database, options: SeedCvsJdsOptions): Promise<SeedCvsJdsSummary> {
  const { campaignId, piiKey, s3 } = options;
  await seedDemoPeople(db, options.password ?? DEFAULT_SEED_PASSWORD);
  const [campaign] = await db.select({ id: campaigns.id }).from(campaigns).where(eq(campaigns.id, campaignId));
  if (!campaign) throw new Error(`seed: campaign ${campaignId} does not exist`);

  const skillByKey = await catalogue(db);
  const canonicalOf = (name: string): string => {
    const canonical = skillByKey.get(skillMatchKey(name));
    if (!canonical) throw new Error(`seed: skill "${name}" is not in the approved catalogue`);
    return canonical;
  };
  // Every JD skill must be a catalogue skill, or matching would never find it in a CV.
  for (const jd of DEMO_JDS) for (const [skill] of [...jd.mustHave, ...jd.niceToHave]) canonicalOf(skill);

  const companyRows = await db.select({ id: companies.id, name: companies.name }).from(companies);
  const companyIds = new Map(companyRows.map((row) => [row.name, row.id]));

  let jdsCreated = 0;
  for (const jd of DEMO_JDS) {
    const companyId = companyIds.get(jd.company);
    if (companyId === undefined) throw new Error(`seed: company ${jd.company} missing`);
    const [existing] = await db
      .select({ id: jobDescriptions.id })
      .from(jobDescriptions)
      .where(and(eq(jobDescriptions.campaignId, campaignId), eq(jobDescriptions.companyId, companyId), eq(jobDescriptions.title, jd.title)));
    if (existing) continue;
    await db.insert(jobDescriptions).values({
      campaignId,
      companyId,
      title: jd.title,
      positionGroup: jd.positionGroup,
      quota: jd.quota,
      location: jd.location,
      workMode: jd.workMode,
      internshipPeriod: PERIOD,
      allowance: jd.allowance,
      rawText: jd.description,
      requirements: requirementsOf(jd),
      status: jd.status,
    });
    jdsCreated += 1;
  }

  const people: Person[] = [
    ...SEED_STUDENTS.map((s, k) => ({ index: k, studentCode: s.studentCode, fullName: s.fullName, major: s.major, cohort: s.cohort, gpa: s.gpa })),
    ...demoStudents().map((s, k) => ({ index: k + SEED_STUDENTS.length, ...s })),
  ];
  const studentRows = await db
    .select({ id: students.id, studentCode: students.studentCode, major: students.major, cohort: students.cohort, gpa: students.gpa })
    .from(students)
    .where(inArray(students.studentCode, people.map((p) => p.studentCode)));
  const studentByCode = new Map(studentRows.map((row) => [row.studentCode, row]));
  const sha = termsSha256(CURRENT_TERMS);

  let cvsCreated = 0;
  let cvsSkipped = 0;
  for (const person of people) {
    const student = studentByCode.get(person.studentCode);
    if (!student) throw new Error(`seed: student ${person.studentCode} missing`);
    // The school record is what eligibility reads: keep the CV in step with it.
    const record: Person = { ...person, major: student.major ?? person.major, cohort: student.cohort ?? person.cohort, gpa: student.gpa ?? person.gpa };
    const [active] = await db
      .select({ id: cvs.id })
      .from(cvs)
      .where(and(eq(cvs.studentId, student.id), eq(cvs.campaignId, campaignId), eq(cvs.active, true)));
    if (active) {
      cvsSkipped += 1;
      continue;
    }

    const cv = fakeCv(record);
    const profile: CvProfile = CvProfileSchema.parse({
      ...cv.extracted,
      skills: cv.extracted.skills.map((name) => ({ name, canonical_name: canonicalOf(name), match: 'ALIAS' })),
    });
    const text = cvLines(cv).flatMap((s) => [...(s.heading ? [s.heading] : []), ...s.lines]).join('\n');
    const pdf = await renderPdf(cv);
    const key = `cv/${student.id}/${campaignId}/${randomUUID()}.pdf`;
    await s3.send(
      new PutObjectCommand({ Bucket: BUCKETS.CV_FILES, Key: key, Body: pdf, ContentType: 'application/pdf', ServerSideEncryption: 'AES256' }),
    );

    await db.transaction(async (tx) => {
      await tx
        .insert(consents)
        .values({ studentId: student.id, campaignId, termsVersion: CURRENT_TERMS.version, termsSha256: sha, acceptedAt: new Date() })
        .onConflictDoNothing();
      const [last] = await tx
        .select({ version: sql<number>`coalesce(max(${cvs.version}), 0)::int` })
        .from(cvs)
        .where(and(eq(cvs.studentId, student.id), eq(cvs.campaignId, campaignId)));
      await tx.insert(cvs).values({
        studentId: student.id,
        campaignId,
        fileKey: key,
        fileName: cv.fileName,
        profile,
        profileMasked: maskProfile(profile, cv.pii),
        pii: sql`pgp_sym_encrypt(${JSON.stringify(cv.pii)}::text, ${piiKey}::text)`,
        maskedText: maskText(text, cv.pii),
        analysisSource: 'TEXT_PDF',
        analysisModel: SEED_ANALYSIS_MODEL,
        analysisPromptVersion: SEED_ANALYSIS_PROMPT,
        version: (last?.version ?? 0) + 1,
        status: cv.status,
        active: true,
      });
    });
    cvsCreated += 1;
  }
  return { jdsCreated, cvsCreated, cvsSkipped };
}

if (require.main === module) {
  const env = process.env;
  if (env.NODE_ENV === 'production') {
    console.error('seed: refusing to run with NODE_ENV=production (dev/test data only)');
    process.exit(1);
  }
  const missing = ['DATABASE_URL', 'PII_ENCRYPTION_KEY', 'MINIO_ENDPOINT', 'MINIO_ACCESS_KEY', 'MINIO_SECRET_KEY', 'SEED_CAMPAIGN_ID'].filter(
    (name) => !env[name],
  );
  if (missing.length > 0) {
    console.error(`seed: set ${missing.join(', ')}`);
    process.exit(1);
  }
  const pool = new Pool({ connectionString: env.DATABASE_URL, max: 1 });
  const s3 = createS3Client({
    endpoint: env.MINIO_ENDPOINT!,
    publicEndpoint: env.MINIO_ENDPOINT!,
    accessKey: env.MINIO_ACCESS_KEY!,
    secretKey: env.MINIO_SECRET_KEY!,
  });
  seedCvsJds(drizzle({ client: pool, schema }), {
    campaignId: Number(env.SEED_CAMPAIGN_ID),
    piiKey: env.PII_ENCRYPTION_KEY!,
    s3,
    password: env.SEED_PASSWORD || DEFAULT_SEED_PASSWORD,
  })
    .then((summary) => {
      console.log(
        `seed: campaign ${env.SEED_CAMPAIGN_ID}: ${summary.jdsCreated} JDs created, ${summary.cvsCreated} CVs created, ${summary.cvsSkipped} students already had an active CV`,
      );
    })
    .catch((error: unknown) => {
      console.error('seed: failed', error);
      process.exitCode = 1;
    })
    .finally(() => {
      s3.destroy();
      void pool.end();
    });
}
