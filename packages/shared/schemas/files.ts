import { z } from 'zod';

// Uploaded files (CV, JD) and their temporary download URLs (ARCHITECTURE › Lưu trữ file, CONTEXT D28).

/** Largest file the API accepts (ARCHITECTURE › Security architecture › Tải file). */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** Lifetime of a presigned download URL: 5 minutes. */
export const FILE_URL_TTL_SECONDS = 5 * 60;

/**
 * Owners of stored files: JD originals (US-1.5), CV versions (US-1.6), the CV of a nomination,
 * which the HR of the nominated JD may open (US-5.3, BR-11), and the original of a published JD,
 * which the students of its campaign may open (US-3.7, CONTEXT D73).
 */
export const FILE_OWNER_TYPES = ['jd', 'cv', 'nomination', 'student-jd'] as const;

export type FileOwnerType = (typeof FILE_OWNER_TYPES)[number];

/** `{id}` of `GET /api/files/{id}/url`: `<owner>:<record id>`, e.g. `jd:12` (CONTEXT D28). */
export const FileIdSchema = z
  .string()
  .regex(/^(jd|cv|nomination|student-jd):[1-9]\d{0,9}$/, { error: 'Mã file không hợp lệ' });

export function fileId(owner: FileOwnerType, id: number): string {
  return `${owner}:${id}`;
}

export const FileIdParamSchema = z.object({ id: FileIdSchema });

export const FileUrlSchema = z.object({
  url: z.url(),
  expiresAt: z.iso.datetime(),
});

export type FileUrl = z.output<typeof FileUrlSchema>;
