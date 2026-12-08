import {
  AuthSessionSchema,
  type ChangePasswordRequest,
  CompanySchema,
  type Me,
  MyProfileSchema,
  type UpdateMyCompanyRequest,
  type UpdateMyProfileRequest,
} from '@srm/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SESSION_KEY, useSessionActions } from '@/app/session';
import { api, unwrap } from '@/shared/api/client';

// The signed-in user's own account and, for HR, its company profile (US-1.12, CONTEXT D74).

export const accountKeys = {
  profile: ['me', 'profile'] as const,
  company: ['me', 'company'] as const,
};

export function useMyProfile() {
  return useQuery({
    queryKey: accountKeys.profile,
    queryFn: async () => MyProfileSchema.parse(unwrap(await api.GET('/api/me/profile'))),
  });
}

export function useUpdateMyProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: UpdateMyProfileRequest) =>
      MyProfileSchema.parse(unwrap(await api.PATCH('/api/me/profile', { body }))),
    onSuccess: (profile) => {
      queryClient.setQueryData(accountKeys.profile, profile);
      // The header shows the display name kept in the session.
      queryClient.setQueryData<Me | null>(SESSION_KEY, (me) => (me ? { ...me, fullName: profile.fullName } : me));
    },
  });
}

/** Every other session of the account ends; this tab gets the fresh one the API returns. */
export function useChangePassword() {
  const { signIn } = useSessionActions();
  return useMutation({
    mutationFn: async (body: ChangePasswordRequest) =>
      AuthSessionSchema.parse(unwrap(await api.POST('/api/me/password', { body }))),
    onSuccess: signIn,
  });
}

export function useMyCompany() {
  return useQuery({
    queryKey: accountKeys.company,
    queryFn: async () => CompanySchema.parse(unwrap(await api.GET('/api/me/company'))),
  });
}

export function useUpdateMyCompany() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: UpdateMyCompanyRequest) =>
      CompanySchema.parse(unwrap(await api.PATCH('/api/me/company', { body }))),
    onSuccess: (company) => queryClient.setQueryData(accountKeys.company, company),
  });
}
