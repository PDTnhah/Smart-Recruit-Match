import {
  type RosterImportIssues,
  RosterImportIssuesSchema,
  RosterImportResultSchema,
  type RosterListQuery,
  RosterListSchema,
  type RosterStudentInput,
  RosterStudentSchema,
  type StudentRosterFormat,
  type UpdateRosterStudentRequest,
} from '@srm/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { ApiRequestError } from '@/shared/api/errors';
import { postFormWithProgress } from '@/shared/api/upload';

// Student roster hooks of the center portal (US-1.14, CONTEXT D74).

export const rosterKeys = {
  all: ['students-roster'] as const,
  list: (query: RosterListQuery) => ['students-roster', query] as const,
};

export function useRoster(query: RosterListQuery) {
  return useQuery({
    queryKey: rosterKeys.list(query),
    queryFn: async () => RosterListSchema.parse(unwrap(await api.GET('/api/students', { params: { query } }))),
    placeholderData: keepPreviousData,
  });
}

function useInvalidateRoster() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: rosterKeys.all });
}

export function useCreateRosterStudent() {
  const invalidate = useInvalidateRoster();
  return useMutation({
    mutationFn: async (body: RosterStudentInput) =>
      RosterStudentSchema.parse(unwrap(await api.POST('/api/students', { body }))),
    onSuccess: invalidate,
  });
}

export function useUpdateRosterStudent(studentId: number) {
  const invalidate = useInvalidateRoster();
  return useMutation({
    mutationFn: async (body: UpdateRosterStudentRequest) =>
      RosterStudentSchema.parse(
        unwrap(await api.PATCH('/api/students/{id}', { params: { path: { id: studentId } }, body })),
      ),
    onSuccess: invalidate,
  });
}

export function useResendActivation() {
  return useMutation({
    mutationFn: async (studentId: number) => {
      unwrap(await api.POST('/api/students/{id}/invitation', { params: { path: { id: studentId } } }));
    },
  });
}

/** AC-1, AC-2: the whole file or nothing; with upload progress. */
export function useImportRoster() {
  const invalidate = useInvalidateRoster();
  return useMutation({
    mutationFn: async ({ file, onProgress }: { file: File; onProgress: (fraction: number) => void }) => {
      const form = new FormData();
      form.append('file', file);
      return RosterImportResultSchema.parse(await postFormWithProgress('/api/students/import', form, onProgress));
    },
    onSuccess: invalidate,
  });
}

/** AC-1: downloads the roster template. */
export async function downloadRosterTemplate(format: StudentRosterFormat): Promise<void> {
  const blob: Blob = unwrap(
    await api.GET('/api/students/import-template', { params: { query: { format } }, parseAs: 'blob' }),
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `mau-danh-sach-sinh-vien.${format}`;
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers start the download after `click()` returns: the URL has to outlive it.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** The problems of a `400 ROSTER_IMPORT_INVALID` answer; null for any other error. */
export function rosterImportIssues(error: unknown): RosterImportIssues | null {
  if (!(error instanceof ApiRequestError) || error.body?.code !== 'ROSTER_IMPORT_INVALID') return null;
  return RosterImportIssuesSchema.safeParse(error.body.details).data ?? null;
}

/** Why a file was refused as a whole, in Vietnamese. */
export function rosterFileErrorMessage(issues: RosterImportIssues): string | null {
  switch (issues.fileError) {
    case undefined:
      return null;
    case 'UNSUPPORTED_TYPE':
      return 'Chỉ nhận file .xlsx hoặc .csv (UTF-8). Lưu file theo một trong hai định dạng rồi tải lên lại.';
    case 'MISSING_COLUMNS':
      return `File thiếu cột của mẫu: ${(issues.columns ?? []).join(', ')}. Tải file mẫu và giữ nguyên dòng tiêu đề.`;
    case 'EMPTY':
      return 'File chưa có sinh viên nào. Thêm sinh viên từ dòng 2 của sheet "Sinh viên".';
    case 'TOO_MANY_ROWS':
      return 'File có quá nhiều dòng. Chia thành nhiều file rồi import lần lượt.';
    case 'UNREADABLE':
      return 'Không đọc được file. Mở lại bằng Excel, lưu thành .xlsx rồi tải lên lại.';
  }
}
