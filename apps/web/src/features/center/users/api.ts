import {
  type CreateUserRequest,
  type ListUsersQuery,
  UserListSchema,
  UserSummarySchema,
} from '@srm/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '@/shared/api/client';

// Account administration hooks of the ADMIN portal (US-1.3 AC-7, US-1.15).

const usersKey = ['admin-users'] as const;

export function useUsers(query: ListUsersQuery) {
  return useQuery({
    queryKey: [...usersKey, query],
    queryFn: async () => UserListSchema.parse(unwrap(await api.GET('/api/admin/users', { params: { query } }))),
    placeholderData: keepPreviousData,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateUserRequest) =>
      UserSummarySchema.parse(unwrap(await api.POST('/api/admin/users', { body }))),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersKey }),
  });
}

export function useSetUserStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, isActive, reason }: { id: number; isActive: boolean; reason: string }) =>
      UserSummarySchema.parse(
        unwrap(await api.PATCH('/api/admin/users/{id}/status', { params: { path: { id } }, body: { isActive, reason } })),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersKey }),
  });
}
