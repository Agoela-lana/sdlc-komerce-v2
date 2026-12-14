import { useQuery } from '@tanstack/react-query';
import { inboxApi, productApi, roleApi, userApi } from '@/services/api';
import { queryKeys } from '@/lib/queryKeys';

export function useProductsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.products.all,
    queryFn: () => productApi.list(),
    enabled,
    staleTime: 60_000,
  });
}

export function usePublicProductsQuery() {
  return useQuery({
    queryKey: queryKeys.products.public,
    queryFn: () => productApi.listPublic(),
    staleTime: 5 * 60_000,
  });
}

export function useProductStatusesQuery(productId: number | null | undefined) {
  return useQuery({
    queryKey: queryKeys.products.statuses(productId ?? 0),
    queryFn: () => productApi.getStatuses(productId!),
    enabled: Boolean(productId),
    staleTime: 60_000,
  });
}

export function useUsersQuery(role?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.users.all(role),
    queryFn: () => userApi.list(role),
    enabled,
    staleTime: 60_000,
  });
}

export function useRolesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.roles.all,
    queryFn: () => roleApi.list(),
    enabled,
    staleTime: 5 * 60_000,
  });
}

export function useInboxUnreadQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.inbox.unreadCounts,
    queryFn: () => inboxApi.unreadCounts(),
    enabled,
    refetchInterval: 60_000,
  });
}
