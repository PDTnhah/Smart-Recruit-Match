import { ACCEPT_INVITATION_PATH, FORGOT_PASSWORD_PATH, type Portal, RESET_PASSWORD_PATH } from '@srm/shared';
import type { ReactNode } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { RequirePortal, RootRedirect } from '@/app/guards/require-portal';
import { RequireRole } from '@/app/guards/require-role';
import { PortalSidebarLayout } from '@/app/layouts/portal-sidebar-layout';
import { StudentLayout } from '@/app/layouts/student-layout';
import { ComingSoonPage, PortalHomePage } from '@/app/pages/portal-pages';
import { AccountPage } from '@/features/account/account-page';
import { AcceptInvitationPage } from '@/features/auth/accept-invitation-page';
import { ForgotPasswordPage } from '@/features/auth/forgot-password-page';
import { LoginPage } from '@/features/auth/login-page';
import { ResetPasswordPage } from '@/features/auth/reset-password-page';
import { AllocationPage } from '@/features/center/allocation/allocation-page';
import { AppealsPage } from '@/features/center/appeals/appeals-page';
import { CampaignListPage } from '@/features/center/campaigns/campaign-list-page';
import { CampaignCreatePage, CampaignEditPage } from '@/features/center/campaigns/campaign-pages';
import { CompanyListPage } from '@/features/center/companies/company-list-page';
import { StudentsPage } from '@/features/center/students/students-page';
import { UsersPage } from '@/features/center/users/users-page';
import { CompanyCreatePage, CompanyDetailPage } from '@/features/center/companies/company-pages';
import { CvAttentionPage } from '@/features/center/cvs/cv-attention-page';
import { CenterHomePage } from '@/features/center/dashboard/dashboard-page';
import { GradingQueuePage } from '@/features/center/grading/grading-queue-page';
import { JdApprovalDetailPage } from '@/features/center/jd-approval/jd-approval-detail-page';
import { JdApprovalListPage } from '@/features/center/jd-approval/jd-approval-list-page';
import { SkillReviewPage } from '@/features/center/skills/skill-review-page';
import { ExamResultPage } from '@/features/exam/exam-result-page';
import { ExamRoomPage } from '@/features/exam/exam-room-page';
import { ExamsPage } from '@/features/exam/exams-page';
import { CompanyProfilePage } from '@/features/hr/company/company-profile-page';
import { HrInterviewsPage } from '@/features/hr/interviews/interviews-page';
import { HrJdListPage } from '@/features/hr/jds/hr-jd-list-page';
import { HrJdCreatePage, HrJdDetailPage } from '@/features/hr/jds/hr-jd-pages';
import { HrNominationsPage } from '@/features/hr/nominations/nominations-page';
import { StudentHomePage } from '@/features/student/home/student-home-page';
import { PreferencesPage } from '@/features/student/preferences/preferences-page';
import { ResultsPage } from '@/features/student/results/results-page';
import { CvPage } from '@/features/student/profile/cv-page';

// Routes by portal (DESIGN.md §12). A story that ships a screen adds its route next to the
// `:section` placeholder of its portal.

function portalRoute(
  portal: Portal,
  layout: ReactNode,
  pages: RouteObject[] = [],
  home: ReactNode = <PortalHomePage portal={portal} />,
): RouteObject {
  return {
    path: portal,
    element: <RequirePortal portal={portal}>{layout}</RequirePortal>,
    children: [
      { index: true, element: home },
      // Static segments outrank `:section`, so a shipped screen replaces its placeholder.
      ...pages,
      { path: ':section', element: <ComingSoonPage portal={portal} /> },
      { path: '*', element: <Navigate to={portal} replace /> },
    ],
  };
}

function centerOnly(page: ReactNode): ReactNode {
  return <RequireRole roles={['CENTER']}>{page}</RequireRole>;
}

function adminOnly(page: ReactNode): ReactNode {
  return <RequireRole roles={['ADMIN']}>{page}</RequireRole>;
}

export const router = createBrowserRouter([
  { path: '/', element: <RootRedirect /> },
  { path: '/login', element: <LoginPage /> },
  // US-1.5: invited HR sets a password; public, outside the portals (DESIGN.md §12).
  { path: ACCEPT_INVITATION_PATH, element: <AcceptInvitationPage /> },
  // US-1.13: forgotten password; public, outside the portals.
  { path: FORGOT_PASSWORD_PATH, element: <ForgotPasswordPage /> },
  { path: RESET_PASSWORD_PATH, element: <ResetPasswordPage /> },
  // US-4.3: the exam room, under /sv (a login midway returns to it) but outside StudentLayout.
  // A static segment, so it outranks the portal's `:section` and `*` routes.
  {
    path: '/sv/exam/:sessionId',
    element: (
      <RequirePortal portal="/sv">
        <ExamRoomPage />
      </RequirePortal>
    ),
  },
  portalRoute(
    '/sv',
    <StudentLayout />,
    [
      // US-1.6: "Hồ sơ": consent to the terms, CV upload and versions (the /sv portal is STUDENT-only).
      // Two columns from `lg` (CV | profile), as "Nguyện vọng" below (DESIGN.md §4).
      { path: 'cv', element: <CvPage /> },
      // US-3.3: "Nguyện vọng": the shortlist with its explanations and the preference list.
      { path: 'preferences', element: <PreferencesPage /> },
      // US-4.3: "Bài test": the test of every preference, started from here.
      { path: 'exams', element: <ExamsPage /> },
      // US-4.4: the results of a closed session.
      { path: 'exams/:sessionId/result', element: <ExamResultPage /> },
      // US-5.2: "Kết quả": where the student is nominated after each published allocation round.
      { path: 'results', element: <ResultsPage /> },
      // US-1.12: the signed-in user's own account, opened from the account menu.
      { path: 'account', element: <AccountPage /> },
    ],
    // US-1.6 AC-1: the home lists what to do now, starting with consent and CV for open campaigns.
    <StudentHomePage />,
  ),
  portalRoute('/hr', <PortalSidebarLayout portal="/hr" />, [
    // US-1.5: "JD của tôi" (the /hr portal is HR-only).
    { path: 'job-descriptions', element: <HrJdListPage /> },
    { path: 'job-descriptions/new', element: <HrJdCreatePage /> },
    { path: 'job-descriptions/:id', element: <HrJdDetailPage /> },
    // US-5.8: every JD of the company in one campaign, picked in `?campaign=`.
    { path: 'nominations', element: <HrNominationsPage /> },
    { path: 'interviews', element: <HrInterviewsPage /> },
    // US-1.12: own account and the company profile.
    { path: 'account', element: <AccountPage /> },
    { path: 'company', element: <CompanyProfilePage /> },
  ]),
  portalRoute('/admin', <PortalSidebarLayout portal="/admin" />, [
    // US-1.4: campaign setup belongs to CENTER only (ADMIN reads campaigns through the API).
    { path: 'campaigns', element: centerOnly(<CampaignListPage />) },
    { path: 'campaigns/new', element: centerOnly(<CampaignCreatePage />) },
    { path: 'campaigns/:id', element: centerOnly(<CampaignEditPage />) },
    // US-1.5: companies and HR invitations, JD approval.
    { path: 'companies', element: centerOnly(<CompanyListPage />) },
    { path: 'companies/new', element: centerOnly(<CompanyCreatePage />) },
    { path: 'companies/:id', element: centerOnly(<CompanyDetailPage />) },
    // US-1.14: the student roster and its accounts.
    { path: 'students', element: centerOnly(<StudentsPage />) },
    { path: 'job-descriptions', element: centerOnly(<JdApprovalListPage />) },
    { path: 'job-descriptions/:id', element: centerOnly(<JdApprovalDetailPage />) },
    // US-2.4: CVs whose analysis failed or whose file hid text.
    { path: 'cvs', element: centerOnly(<CvAttentionPage />) },
    { path: 'grading', element: centerOnly(<GradingQueuePage />) },
    // US-4.6: appeals, reports of wrong questions, papers to score by one part.
    { path: 'appeals', element: centerOnly(<AppealsPage />) },
    // US-5.2: allocation rounds: run, draft, adjustments, publish.
    { path: 'allocation', element: centerOnly(<AllocationPage />) },
    // US-2.5: review of the new skills the AI found.
    { path: 'skills', element: adminOnly(<SkillReviewPage />) },
    // US-1.15: account administration.
    { path: 'users', element: adminOnly(<UsersPage />) },
    // US-1.12: own account of CENTER and ADMIN.
    { path: 'account', element: <AccountPage /> },
    // US-6.1: the campaign dashboard is the home of CENTER; ADMIN keeps the welcome page.
  ], <CenterHomePage />),
  { path: '*', element: <Navigate to="/" replace /> },
]);
