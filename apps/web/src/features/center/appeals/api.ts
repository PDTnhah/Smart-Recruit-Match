import {
  type AcceptQuestionReportRequest,
  AppealDetailSchema,
  type AppealQueue,
  AppealQueueSchema,
  type AppealResolutionRequest,
  AppealResolutionResultSchema,
  QuestionReportDecisionSchema,
  QuestionReportQueueSchema,
  type RejectQuestionReportRequest,
  ScoreRemainingPartResultSchema,
} from '@srm/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';

// API hooks of "Phúc khảo" in the center portal (US-4.6, CONTEXT D69): appeals to grade again,
// reports of wrong questions, papers waiting to be scored by one part. Parsed with the shared schemas.

/** Appeals per page of the queue. */
export const APPEAL_QUEUE_PAGE_SIZE = 20;

export type AppealFilter = 'REQUESTED' | 'ALL';
export type ReportFilter = 'OPEN' | 'ALL';

export const appealKeys = {
  all: ['appeals'] as const,
  queue: (campaignId: number, status: AppealFilter, offset: number) => ['appeals', 'queue', campaignId, status, offset] as const,
  detail: (answerId: number) => ['appeals', 'answer', answerId] as const,
  reports: (campaignId: number, status: ReportFilter) => ['appeals', 'reports', campaignId, status] as const,
};

/** A page of the queue with the offset it was loaded at, which may lag the URL while the next loads. */
export type AppealQueuePage = AppealQueue & { offset: number };

/** The campaign's appeals, and its papers waiting to be scored by one part. */
export function useAppealQueue(campaignId: number | null, status: AppealFilter, offset: number) {
  const key = appealKeys.queue(campaignId ?? 0, status, offset);
  return useQuery({
    queryKey: key,
    enabled: campaignId !== null,
    // The page stays while the next loads; another campaign or filter starts from the loading state.
    placeholderData: (previous, previousQuery) => {
      const previousKey = previousQuery?.queryKey;
      return previousKey?.[2] === key[2] && previousKey[3] === key[3] ? previous : undefined;
    },
    queryFn: async (): Promise<AppealQueuePage> => ({
      ...AppealQueueSchema.parse(
        unwrap(
          await api.GET('/api/campaigns/{id}/appeals', {
            params: { path: { id: campaignId! }, query: { status, limit: APPEAL_QUEUE_PAGE_SIZE, offset } },
          }),
        ),
      ),
      offset,
    }),
  });
}

export function useAppealDetail(answerId: number) {
  return useQuery({
    queryKey: appealKeys.detail(answerId),
    queryFn: async () =>
      AppealDetailSchema.parse(unwrap(await api.GET('/api/exam-answers/{id}/appeal', { params: { path: { id: answerId } } }))),
  });
}

/** Grades an appeal again; the pane shows the resolution, the lists reload (not awaited). */
export function useResolveAppeal(answerId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: AppealResolutionRequest) =>
      AppealResolutionResultSchema.parse(
        unwrap(await api.POST('/api/exam-answers/{id}/appeal/resolution', { params: { path: { id: answerId } }, body })),
      ),
    onSuccess: (result) => {
      queryClient.setQueryData(appealKeys.detail(answerId), result.detail);
      void queryClient.invalidateQueries({ queryKey: ['appeals', 'queue'] });
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: appealKeys.all }),
  });
}

export function useQuestionReports(campaignId: number | null, status: ReportFilter) {
  return useQuery({
    queryKey: appealKeys.reports(campaignId ?? 0, status),
    enabled: campaignId !== null,
    queryFn: async () =>
      QuestionReportQueueSchema.parse(
        unwrap(await api.GET('/api/campaigns/{id}/question-reports', { params: { path: { id: campaignId! }, query: { status } } })),
      ),
  });
}

/** Rejects a report, or accepts it (the question retired, its papers graded again); every list reloads. */
export function useDecideReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      decision:
        | { kind: 'REJECT'; reportId: number; body: RejectQuestionReportRequest }
        | { kind: 'ACCEPT'; reportId: number; body: AcceptQuestionReportRequest },
    ) => {
      const params = { params: { path: { id: decision.reportId } } };
      return QuestionReportDecisionSchema.parse(
        unwrap(
          decision.kind === 'REJECT'
            ? await api.POST('/api/question-reports/{id}/reject', { ...params, body: decision.body })
            : await api.POST('/api/question-reports/{id}/accept', { ...params, body: decision.body }),
        ),
      );
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: appealKeys.all }),
  });
}

/** Scores a paper whose part lost every question by its other part alone (AC-6). */
export function useScoreRemainingPart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ sessionId, rowVersion }: { sessionId: number; rowVersion: number }) =>
      ScoreRemainingPartResultSchema.parse(
        unwrap(
          await api.POST('/api/exam-sessions/{id}/score-remaining-part', {
            params: { path: { id: sessionId } },
            body: { rowVersion },
          }),
        ),
      ),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: appealKeys.all }),
  });
}
