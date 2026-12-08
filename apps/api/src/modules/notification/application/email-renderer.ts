import { Injectable } from '@nestjs/common';
import {
  CAMPAIGN_NOTICE_DEADLINE_NAMES,
  type CampaignDeadlineKey,
  type CampaignNoticeAudience,
  type EmailNotificationType,
  isEmailNotificationType,
  type NotificationContent,
} from '@srm/shared';
import Handlebars from 'handlebars';
import { loadEnv } from '../../../common/config/env.js';
import type { UserContact } from '../../iam/index.js';
import type { MailMessage } from '../infrastructure/mailer.js';
import { EMAIL_TEMPLATES, HTML_LAYOUT } from '../templates/templates.js';

/** What the student still has to do before each deadline, and the page where they do it. */
const DEADLINE_TASKS: Record<CampaignDeadlineKey, { task: string; path: string }> = {
  intake_end: { task: 'nộp CV', path: '/sv/cv' },
  preference_end: { task: 'chọn nguyện vọng', path: '/sv/preferences' },
  testing_end: { task: 'làm bài test', path: '/sv/exams' },
};

/** "Hồ sơ" of the campaign named: without `?campaign=` it opens the one holding the CV (US-1.8). */
const profilePath = (campaignId: number) => `${DEADLINE_TASKS.intake_end.path}?campaign=${campaignId}`;

/** The campaign dashboard, home of the center portal (apps/web router, US-6.1); `?campaign=` names the campaign (LESSONS §46). */
const centerDashboardPath = (campaignId: number) => `/admin?campaign=${campaignId}`;

/** Home of each portal, and the JD list of the HR portal (apps/web router). */
const STUDENT_HOME_PATH = '/sv';
const HR_HOME_PATH = '/hr';
const HR_JDS_PATH = '/hr/job-descriptions';

/** What a cancelled campaign means for the reader (US-1.10 AC-8). */
const CANCELLED_CONSEQUENCES: Record<CampaignNoticeAudience, string> = {
  STUDENT: 'Đợt không còn hiện trên hệ thống và bạn không cần làm thêm gì cho đợt này. CV, nguyện vọng và bài test bạn đã nộp vẫn được lưu.',
  HR: 'Đợt không còn hiện trên hệ thống và không nhận thêm thao tác nào. Các JD của doanh nghiệp trong đợt vẫn được lưu.',
};

/** The result page of an exam session in the student portal (apps/web router, US-4.4). */
const examResultPath = (sessionId: number) => `/sv/exams/${sessionId}/result`;

/** Emails show Vietnam time, the time zone of the school, whatever the server runs in. */
const DATE_TIME = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Line breaks in a header value; a name typed with one must not start a new header. */
const LINE_BREAKS = /[\r\n]+/g;

/** 08/10/2026 14:05, as the web shows dates (DESIGN.md §10). */
export function formatVietnamTime(iso: string): string {
  const parts = Object.fromEntries(DATE_TIME.formatToParts(new Date(iso)).map((part) => [part.type, part.value]));
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`;
}

/** Values a template reads: text, or a list of rows for `{{#each}}`. */
type EmailContext = Record<string, string | Record<string, string>[]>;

type Template = Handlebars.TemplateDelegate<EmailContext>;

/** A link to an HR's current invitation, issued by iam when the email is sent (CONTEXT D31). */
export interface InvitationLink {
  invitationPath: string;
  expiresAt: string;
}

interface Compiled {
  subject: Template;
  html: Template;
  text: Template;
}

/**
 * Turns a notification into an email (US-1.7 AC-4). Links are absolute, built from WEB_ORIGIN.
 * The worker parses the stored row first: a damaged row fails (retried, then FAILED) rather than
 * sending a broken email.
 */
@Injectable()
export class EmailRenderer {
  private readonly webOrigin = loadEnv().WEB_ORIGIN;
  private readonly handlebars = Handlebars.create();
  private readonly layout = this.handlebars.compile(HTML_LAYOUT, { strict: true });
  private readonly compiled = new Map<EmailNotificationType, Compiled>();

  render(
    content: NotificationContent,
    /** Who the email goes to; the role plays no part in it. */
    recipient: Omit<UserContact, 'role'>,
    links: { invitation?: InvitationLink } = {},
  ): Omit<MailMessage, 'to'> {
    const { type } = content;
    // Unreachable for rows written through notify, which refuses EMAIL for these types.
    if (!isEmailNotificationType(type)) throw new Error(`${type} is shown in the app only, never emailed`);
    const context = { recipientName: recipient.fullName ?? recipient.email, ...this.contextOf(content, links) };
    const template = this.templateOf(type);
    const subject = template.subject(context).replace(LINE_BREAKS, ' ');
    return {
      subject,
      html: this.layout({ subject, body: template.html(context) }),
      text: template.text(context),
    };
  }

  private contextOf(content: NotificationContent, links: { invitation?: InvitationLink }): EmailContext {
    switch (content.type) {
      case 'CAMPAIGN_OPENED':
        return {
          campaignName: content.payload.campaignName,
          intakeEnd: formatVietnamTime(content.payload.intakeEnd),
          link: `${this.webOrigin}${profilePath(content.payload.campaignId)}`,
        };
      case 'HR_INVITED':
      case 'STUDENT_INVITED':
      case 'PASSWORD_RESET':
        if (!links.invitation) throw new Error(`a ${content.type} email needs its current link`);
        return {
          expiresAt: formatVietnamTime(links.invitation.expiresAt),
          link: `${this.webOrigin}${links.invitation.invitationPath}`,
        };
      case 'DEADLINE_REMINDER': {
        const { campaignId, deadlineKey } = content.payload;
        const { task, path } = DEADLINE_TASKS[deadlineKey];
        return {
          task,
          campaignName: content.payload.campaignName,
          deadline: formatVietnamTime(content.payload.deadline),
          link: `${this.webOrigin}${deadlineKey === 'intake_end' ? profilePath(campaignId) : path}`,
        };
      }
      case 'CV_ANALYSIS_FAILED':
        return {
          campaignName: content.payload.campaignName,
          link: `${this.webOrigin}${profilePath(content.payload.campaignId)}`,
        };
      case 'PREFERENCES_AUTO_ASSIGNED':
        return {
          campaignName: content.payload.campaignName,
          count: String(content.payload.count),
          link: `${this.webOrigin}${DEADLINE_TASKS.preference_end.path}`,
        };
      case 'JD_LOW_PREFERENCES':
        return {
          campaignName: content.payload.campaignName,
          jdCount: String(content.payload.jds.length),
          jds: content.payload.jds.map((jd) => ({
            title: jd.title,
            companyName: jd.companyName,
            nvCount: String(jd.nvCount),
            quota: String(jd.quota),
          })),
          link: `${this.webOrigin}${centerDashboardPath(content.payload.campaignId)}`,
        };
      case 'EXAM_NOT_TAKEN':
        return {
          campaignName: content.payload.campaignName,
          rank: String(content.payload.rank),
          jdTitle: content.payload.jdTitle,
          companyName: content.payload.companyName,
          link: `${this.webOrigin}${DEADLINE_TASKS.testing_end.path}`,
        };
      case 'EXAM_RESULT_PUBLISHED':
        return {
          campaignName: content.payload.campaignName,
          rank: String(content.payload.rank),
          jdTitle: content.payload.jdTitle,
          companyName: content.payload.companyName,
          link: `${this.webOrigin}${examResultPath(content.payload.sessionId)}`,
        };
      case 'CAMPAIGN_DEADLINES_CHANGED': {
        const { campaignId, audience } = content.payload;
        return {
          campaignName: content.payload.campaignName,
          deadlines: content.payload.deadlines.map((move) => ({
            label: CAMPAIGN_NOTICE_DEADLINE_NAMES[audience][move.key],
            before: formatVietnamTime(move.before),
            after: formatVietnamTime(move.after),
          })),
          reason: content.payload.reason,
          link: `${this.webOrigin}${audience === 'STUDENT' ? profilePath(campaignId) : HR_JDS_PATH}`,
        };
      }
      case 'CAMPAIGN_CANCELLED': {
        const { audience } = content.payload;
        return {
          campaignName: content.payload.campaignName,
          consequence: CANCELLED_CONSEQUENCES[audience],
          reason: content.payload.reason,
          // The campaign is hidden now: its pages answer 404 (US-1.10 AC-7).
          link: `${this.webOrigin}${audience === 'STUDENT' ? STUDENT_HOME_PATH : HR_HOME_PATH}`,
        };
      }
      case 'JD_REQUIREMENTS_READY':
      case 'JD_ANALYSIS_FAILED':
      case 'JD_REQUIREMENTS_VERSIONED':
      case 'CV_PROFILE_READY':
      case 'CV_NEEDS_ATTENTION':
      case 'NOMINATIONS_PUBLISHED':
      case 'HR_REVIEW_DUE_SOON':
      case 'HR_REVIEW_OVERDUE':
      case 'SUPPLEMENT_REQUESTED':
      case 'INTERVIEW_SCHEDULED':
      case 'INTERVIEW_RESCHEDULED':
      case 'INTERVIEW_RESCHEDULE_REQUESTED':
      case 'INTERVIEW_RESULT':
      case 'RESERVE_CLOSED':
      case 'OFFER_ANSWERED':
      case 'SUPPLEMENTARY_ROUND_OPENED':
      case 'APPEAL_RESOLVED':
      case 'QUESTION_REPORT_RESOLVED':
      case 'EXAM_REGRADED':
        throw new Error(`${content.type} is shown in the app only, never emailed`);
    }
  }

  private templateOf(type: EmailNotificationType): Compiled {
    let compiled = this.compiled.get(type);
    if (!compiled) {
      const source = EMAIL_TEMPLATES[type];
      compiled = {
        // Subject and plain text are not HTML: no escaping, so "&" stays "&".
        subject: this.handlebars.compile(source.subject, { strict: true, noEscape: true }),
        html: this.handlebars.compile(source.html, { strict: true }),
        text: this.handlebars.compile(source.text, { strict: true, noEscape: true }),
      };
      this.compiled.set(type, compiled);
    }
    return compiled;
  }
}
