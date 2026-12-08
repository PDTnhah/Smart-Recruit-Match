import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  type CampaignStatus,
  type CenterCv,
  type CenterCvList,
  type CenterCvListQuery,
  CURRENT_TERMS,
  type Cv,
  type CvList,
  type CvListQuery,
  cvMachine,
  type CvProfile,
  type CvStatus,
  type ReusableCvList,
  type ReusableCvQuery,
  type ReuseCvRequest,
} from '@srm/shared';
import { assertRecordAccess, type AuthUser } from '../../../common/auth/index.js';
import { ConsentRequiredError, CvNotReusableError, EntityNotFoundError } from '../../../common/errors/index.js';
import { emitSafely } from '../../../common/events/index.js';
import { StateTransitionService } from '../../../common/state/index.js';
import {
  BUCKETS,
  detectDocument,
  displayFileName,
  FileAccessRegistry,
  type StoredFile,
  StorageService,
  type UploadedFileLike,
} from '../../../common/storage/index.js';
import { cvLifecycle } from '../../../db/lifecycles.js';
import { DRIZZLE } from '../../../db/tokens.js';
import type { Database, DbTx } from '../../../db/types.js';
import { AuditService, userActor } from '../../audit/index.js';
import { CampaignService } from '../../campaign/index.js';
import { STUDENT_AUDIT_ACTIONS } from '../domain/audit-actions.js';
import { CV_SUBMITTED, type CvSubmittedEvent } from '../domain/events.js';
import {
  type ActiveCv,
  type CenterCvRecord,
  type ConfirmedCv,
  type ConfirmedCvKey,
  type CvRecord,
  CvRepository,
} from '../infrastructure/cv.repository.js';
import { ConsentService } from './consent.service.js';
import { studentIdOf } from './current-student.js';

/** A student's active CV in a campaign, as HR reads it for a nomination (US-5.3). */
export interface ReviewCv {
  cvId: number;
  fileName: string;
  /** Null until the analysis succeeds. */
  profile: CvProfile | null;
}

/** Audit and error entity, shared with transitionTo (the machine name). */
const ENTITY = cvMachine.name;

/** Students submit and update CVs while the campaign takes them (PRD GĐ2, CONTEXT D27). */
const SUBMIT_PHASES: readonly CampaignStatus[] = ['INTAKE'];

/**
 * CV submission (FR-6, US-1.6, CONTEXT D30). Every upload is a new `cvs` row with the next version;
 * the previous one loses `active` in the same transaction, so one CV per student and campaign
 * counts (BR-01, backed by a partial unique index). The student always comes from the token. No
 * LLM here and no reading of the CV: analysis starts in US-2.4 from `cv.submitted`.
 */
@Injectable()
export class CvService implements OnModuleInit {
  private readonly logger = new Logger(CvService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly repository: CvRepository,
    private readonly consents: ConsentService,
    private readonly campaigns: CampaignService,
    private readonly audit: AuditService,
    private readonly storage: StorageService,
    private readonly files: FileAccessRegistry,
    private readonly events: EventEmitter2,
    private readonly transitions: StateTransitionService,
  ) {}

  onModuleInit(): void {
    this.files.register('cv', (user, id) => this.fileOf(user, id));
  }

  /**
   * AC-3…AC-7. Checked before anything is stored, in this order: the campaign is visible to the
   * student (404, a DRAFT one too), in INTAKE before `intake_end` (409), consent to the current
   * terms (403), real PDF/DOCX content (415); multer has already refused anything over 5 MB (413).
   * The phase is checked again in the transaction. A failed transaction deletes the new object;
   * files of older versions stay (AC-5).
   */
  async submit(user: AuthUser, campaignId: number, file: UploadedFileLike): Promise<Cv> {
    const studentId = studentIdOf(user);
    await this.campaigns.get(user, campaignId);
    await this.campaigns.assertPhase(campaignId, SUBMIT_PHASES);
    if (!(await this.consents.hasConsent(studentId, campaignId))) {
      throw new ConsentRequiredError(campaignId, CURRENT_TERMS.version);
    }
    const document = await detectDocument(file.buffer);
    const fileName = displayFileName(file.originalname, document.ext);
    const key = `cv/${studentId}/${campaignId}/${randomUUID()}.${document.ext}`;
    await this.storage.put(BUCKETS.CV_FILES, key, file.buffer, document.mime);

    let created: CvRecord;
    try {
      created = await this.db.transaction(async (tx) => {
        await this.campaigns.assertPhase(campaignId, SUBMIT_PHASES, { tx });
        const version = await this.supersedeActive(tx, user, studentId, campaignId);
        const row = await this.repository.insert(tx, { studentId, campaignId, fileKey: key, fileName, version });
        await this.audit.record(tx, {
          actor: userActor(user),
          action: STUDENT_AUDIT_ACTIONS.CV_SUBMITTED,
          entity: ENTITY,
          entityId: row.id,
          // No file name: students often put their full name in it, and audit_logs is append-only
          // while personal data must be deletable after the retention period (NFR-2, CONTEXT D30).
          after: { campaignId, version, size: file.size, type: document.ext, status: row.status, active: true },
        });
        return row;
      });
    } catch (error) {
      await this.storage.deleteQuietly(BUCKETS.CV_FILES, key);
      throw error;
    }

    emitSafely(this.events, this.logger, CV_SUBMITTED, {
      cvId: created.id,
      cvVersion: created.version,
      campaignId,
      studentId,
    } satisfies CvSubmittedEvent);
    return toCv(created);
  }

  /**
   * US-1.11 AC-1, AC-3, AC-4 (CONTEXT D72): a new version in the campaign copies a CV the student
   * confirmed in another campaign, file and analysis included, so no AI job runs and no
   * `cv.submitted` is sent. It replaces the active version like an upload (BR-01) and awaits the
   * student's confirmation here. The campaign is checked as for an upload, before the source CV:
   * 404 for another student's CV (Invariant 7), 409 CV_NOT_REUSABLE unless CONFIRMED elsewhere.
   * CONFIRMED has no way out (`cvMachine`), so the source needs no lock.
   */
  async reuse(user: AuthUser, body: ReuseCvRequest): Promise<Cv> {
    const studentId = studentIdOf(user);
    const { campaignId, sourceCvId } = body;
    await this.campaigns.get(user, campaignId);
    await this.campaigns.assertPhase(campaignId, SUBMIT_PHASES);
    if (!(await this.consents.hasConsent(studentId, campaignId))) {
      throw new ConsentRequiredError(campaignId, CURRENT_TERMS.version);
    }

    const created = await this.db.transaction(async (tx) => {
      await this.campaigns.assertPhase(campaignId, SUBMIT_PHASES, { tx });
      const source = await this.repository.findById(sourceCvId, tx);
      if (!source || source.studentId !== studentId) throw new EntityNotFoundError(ENTITY, sourceCvId);
      if (source.status !== 'CONFIRMED' || source.campaignId === campaignId) {
        throw new CvNotReusableError(source.id, source.status, campaignId);
      }
      const version = await this.supersedeActive(tx, user, studentId, campaignId);
      const row = await this.repository.insertCopy(tx, source.id, { campaignId, version });
      const status: CvStatus = 'PENDING_CONFIRMATION';
      await this.transitions.transitionTo<CvStatus>({
        lifecycle: cvLifecycle,
        id: row.id,
        to: status,
        actor: userActor(user),
        reason: `Reused from version ${source.version} of campaign ${source.campaignId}`,
        expectedRowVersion: row.rowVersion,
        tx,
      });
      // No file name or profile text (NFR-2), as for CV_SUBMITTED.
      await this.audit.record(tx, {
        actor: userActor(user),
        action: STUDENT_AUDIT_ACTIONS.CV_REUSED,
        entity: ENTITY,
        entityId: row.id,
        after: {
          campaignId,
          version,
          fromCvId: source.id,
          fromCampaignId: source.campaignId,
          fromVersion: source.version,
          status,
          active: true,
        },
      });
      return { ...row, status };
    });
    return toCv(created);
  }

  /**
   * US-1.11 AC-2: the CVs the student may reuse in the campaign, the newest version they confirmed
   * in each other campaign, with the campaign's name read through the campaign module (Invariant 13).
   */
  async listReusable(user: AuthUser, query: ReusableCvQuery): Promise<ReusableCvList> {
    const rows = await this.repository.listReusable(studentIdOf(user), query.campaignId);
    const campaignIds = [...new Set(rows.map((row) => row.campaignId))];
    const names = new Map(
      await Promise.all(
        campaignIds.map(async (id) => [id, (await this.campaigns.getSettings(id)).name] as const),
      ),
    );
    return {
      items: rows.map((row) => ({
        cvId: row.cvId,
        campaignId: row.campaignId,
        campaignName: names.get(row.campaignId) ?? '',
        version: row.version,
        fileName: row.fileName,
        createdAt: row.createdAt.toISOString(),
      })),
    };
  }

  /**
   * Students who have a CV that counts in the campaign, for other modules; the CV deadline
   * reminder skips them (US-1.7 AC-6).
   */
  async studentIdsWithActiveCv(campaignId: number): Promise<number[]> {
    return this.repository.studentIdsWithActive(campaignId);
  }

  /**
   * BR-01: the CVs of a campaign the Matching Agent scores (US-3.2 AC-3), the active version each
   * student confirmed, with its masked profile only (BR-03); by CV id.
   */
  async listConfirmedForMatching(campaignId: number): Promise<ConfirmedCv[]> {
    return this.repository.listConfirmedActive(campaignId);
  }

  /**
   * The same CVs as `listConfirmedForMatching`, without the profile: whose shortlist to read, for
   * the auto-assignment of Q6 and the preference reminder (US-3.3).
   */
  async listConfirmedKeys(campaignId: number): Promise<ConfirmedCvKey[]> {
    return this.repository.listConfirmedActiveKeys(campaignId);
  }

  /**
   * The first two stages of the campaign dashboard's funnel (US-6.1): students with a CV, and with
   * a version they confirmed. With `tx`, read in it.
   */
  funnelCounts(campaignId: number, options: { tx?: DbTx } = {}): Promise<{ submitted: number; confirmed: number }> {
    return this.repository.funnelCounts(campaignId, options.tx);
  }

  /**
   * The student's active CV in each campaign, newest first, with its status: the shortlist of
   * US-3.3 picks its campaign from them. Student id from the caller's token only (Invariant 7).
   */
  async activeCvsOf(studentId: number): Promise<ActiveCv[]> {
    return this.repository.listActiveOf(studentId);
  }

  /**
   * The student's active CV in the campaign as HR reads it for a nomination (US-5.3 AC-2): the file
   * name and the competence profile `cvs.profile`, which has no personal section (CONTEXT D65). The
   * caller checks BR-11; undefined without an active CV.
   */
  async reviewCvOf(studentId: number, campaignId: number): Promise<ReviewCv | undefined> {
    const row = await this.repository.findActiveProfile(studentId, campaignId);
    return row && { cvId: row.id, fileName: row.fileName, profile: row.profile };
  }

  /** The original file of that CV, for `GET /api/files/nomination:{id}/url`; the caller checks BR-11. */
  async reviewFileOf(studentId: number, campaignId: number): Promise<StoredFile | undefined> {
    const active = await this.repository.findActiveProfile(studentId, campaignId);
    const record = active && (await this.repository.findById(active.id));
    return record && { bucket: BUCKETS.CV_FILES, key: record.fileKey, fileName: record.fileName };
  }

  /** AC-8: the caller's own versions, newest first. */
  async listMine(user: AuthUser, query: CvListQuery): Promise<CvList> {
    const rows = await this.repository.listByStudent(studentIdOf(user), query.campaignId);
    return { items: rows.map(toCv) };
  }

  /** US-2.4 AC-11: center staff's list; the route allows CENTER and ADMIN only. */
  async listForCenter(query: CenterCvListQuery): Promise<CenterCvList> {
    const rows = await this.repository.listForCenter(query);
    return { items: rows.map(toCenterCv) };
  }

  /**
   * BR-01: the student's active version in the campaign, if any, loses `active` (audited) to the
   * version about to be inserted, whose number this returns. The active row is locked first, so a
   * concurrent submission waits, then loses on the partial unique index (409 CV_SUBMISSION_CONFLICT).
   */
  private async supersedeActive(tx: DbTx, user: AuthUser, studentId: number, campaignId: number): Promise<number> {
    const previous = await this.repository.lockActive(tx, studentId, campaignId);
    const version = (await this.repository.latestVersion(tx, studentId, campaignId)) + 1;
    if (previous) {
      await this.repository.deactivate(tx, previous.id);
      await this.audit.record(tx, {
        actor: userActor(user),
        action: STUDENT_AUDIT_ACTIONS.CV_SUPERSEDED,
        entity: ENTITY,
        entityId: previous.id,
        before: { active: true, version: previous.version },
        after: { active: false, supersededByVersion: version },
      });
    }
    return version;
  }

  /**
   * The file of a CV version the caller may see, for `GET /api/files/cv:{id}/url` (AC-8): its
   * student, CENTER and ADMIN. HR gets 404 (a CV has no company); HR opens the CV of a nomination
   * of its own JD as `nomination:{id}` instead (US-5.3, BR-11).
   */
  private async fileOf(user: AuthUser, id: number): Promise<StoredFile> {
    const record = assertRecordAccess(user, await this.repository.findById(id), ENTITY, id);
    return { bucket: BUCKETS.CV_FILES, key: record.fileKey, fileName: record.fileName };
  }
}

function toCenterCv(record: CenterCvRecord): CenterCv {
  return {
    ...toCv(record),
    studentId: record.studentId,
    studentCode: record.studentCode,
    studentName: record.studentName,
    hiddenTextDetected: record.hiddenTextFlag,
    // A code stays on the row after a later success (the CHECKs allow no other order); only a
    // failed CV shows it.
    analysisErrorCode: record.status === 'ANALYSIS_FAILED' ? record.analysisErrorCode : null,
  };
}

function toCv(record: CvRecord): Cv {
  return {
    id: record.id,
    campaignId: record.campaignId,
    version: record.version,
    status: record.status,
    active: record.active,
    fileName: record.fileName,
    createdAt: record.createdAt.toISOString(),
  };
}
