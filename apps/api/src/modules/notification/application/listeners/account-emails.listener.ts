import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import type { NotificationType } from '@srm/shared';
import { errorMessage } from '../../../../common/errors/index.js';
import { DRIZZLE } from '../../../../db/tokens.js';
import type { Database } from '../../../../db/types.js';
import {
  PASSWORD_RESET_REQUESTED,
  type PasswordResetRequestedEvent,
  STUDENT_INVITED,
  type StudentInvitedEvent,
} from '../../../iam/index.js';
import { NotificationRepository } from '../../infrastructure/notification.repository.js';
import { NotificationService } from '../notification.service.js';

/**
 * Queues the account emails of US-1.13 and US-1.14 (CONTEXT D74): a student's activation link and
 * a password reset link. Email only, and like the HR invitation (HrInvitedListener) the row holds
 * no link: the worker asks iam for the current one when sending. A newer request withdraws an
 * older email still waiting, so the user gets the newest link only.
 */
@Injectable()
export class AccountEmailsListener {
  private readonly logger = new Logger(AccountEmailsListener.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly repository: NotificationRepository,
    private readonly notifications: NotificationService,
  ) {}

  @OnEvent(STUDENT_INVITED, { async: true })
  async studentInvited(event: StudentInvitedEvent): Promise<void> {
    await this.queueSafely(event.userId, 'STUDENT_INVITED');
  }

  @OnEvent(PASSWORD_RESET_REQUESTED, { async: true })
  async passwordResetRequested(event: PasswordResetRequestedEvent): Promise<void> {
    await this.queueSafely(event.userId, 'PASSWORD_RESET');
  }

  private async queueSafely(userId: number, type: 'STUDENT_INVITED' | 'PASSWORD_RESET'): Promise<void> {
    try {
      await this.queue(userId, type);
    } catch (error) {
      this.logger.error(`user ${userId}: ${type} email failed: ${errorMessage(error)}`);
    }
  }

  async queue(userId: number, type: Extract<NotificationType, 'STUDENT_INVITED' | 'PASSWORD_RESET'>): Promise<void> {
    const pending = await this.db.transaction(async (tx) => {
      // Two quick requests run their listeners concurrently; the lock lets the second see the first.
      await this.repository.lockInvitationEmails(tx, userId);
      await this.notifications.cancelPendingEmails(tx, userId, type);
      return this.notifications.notify({ type, payload: {}, userIds: [userId], channels: ['EMAIL'] }, { tx });
    });
    await this.notifications.push(pending);
  }
}
