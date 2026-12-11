import {
  HrInterviewListSchema,
  type InterviewResultRequest,
  InterviewResultResponseSchema,
  JdInterviewListSchema,
  type RescheduleInterviewRequest,
  type ScheduleInterviewRequest,
  StaffInterviewViewSchema,
} from '@srm/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';
import { nominationKeys } from '@/features/hr/nominations/api';

// API hooks of "Phỏng vấn" in the HR portal (US-5.4). Responses are parsed with the shared schemas.

export const interviewKeys = {
  all: ['interviews'] as const,
  jd: (jdId: number) => ['interviews', 'jd', jdId] as const,
  campaign: (campaignId: number) => ['interviews', 'campaign', campaignId] as const,
};

/** AC-12: the JD's invited nominations with interview and offer, and its places (BR-14). */
export function useJdInterviews(jdId: number) {
  return useQuery({
    queryKey: interviewKeys.jd(jdId),
    queryFn: async () =>
      JdInterviewListSchema.parse(unwrap(await api.GET('/api/jds/{id}/interviews', { params: { path: { id: jdId } } }))),
  });
}

/** US-5.8 AC-2: the invited nominations of every JD of the company in the campaign. */
export function useHrInterviews(campaignId: number) {
  return useQuery({
    queryKey: interviewKeys.campaign(campaignId),
    queryFn: async () =>
      HrInterviewListSchema.parse(unwrap(await api.GET('/api/hr/interviews', { params: { query: { campaignId } } }))),
  });
}

/**
 * Every write reloads the interviews and nominations, of the JD's tabs and of the campaign overview
 * (US-5.8) alike: an interview result changes the states both show.
 */
function useReload() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: interviewKeys.all }),
      queryClient.invalidateQueries({ queryKey: nominationKeys.all }),
    ]);
}

/** AC-1: one interview for a nomination HR invited. */
export function useScheduleInterview() {
  const reload = useReload();
  return useMutation({
    mutationFn: async (body: ScheduleInterviewRequest) =>
      StaffInterviewViewSchema.parse(unwrap(await api.POST('/api/interviews', { body }))),
    onSettled: reload,
  });
}

/** AC-2: a new time, at the row version the dialog was opened with (LESSONS §25). */
export function useRescheduleInterview(interviewId: number) {
  const reload = useReload();
  return useMutation({
    mutationFn: async (body: RescheduleInterviewRequest) =>
      StaffInterviewViewSchema.parse(unwrap(await api.PUT('/api/interviews/{id}', { params: { path: { id: interviewId } }, body }))),
    onSettled: reload,
  });
}

/** AC-3, AC-4: HR's result; the response says whether PASSED became RESERVE for lack of a place. */
export function useRecordInterviewResult(interviewId: number) {
  const reload = useReload();
  return useMutation({
    mutationFn: async (body: InterviewResultRequest) =>
      InterviewResultResponseSchema.parse(
        unwrap(await api.PUT('/api/interviews/{id}/result', { params: { path: { id: interviewId } }, body })),
      ),
    onSettled: reload,
  });
}
