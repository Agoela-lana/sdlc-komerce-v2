import { useQuery } from '@tanstack/react-query';
import { inboxApi, productApi, roleApi, userApi } from '@/services/api';
import { APP_CONFIG } from '@/config';
import { queryKeys } from '@/lib/queryKeys';

export function useProductsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.products.all,
    queryFn: () => productApi.list(),
    enabled,
    staleTime: APP_CONFIG.queryStaleMs.default,
  });
}

export function usePublicProductsQuery() {
  return useQuery({
    queryKey: queryKeys.products.public,
    queryFn: () => productApi.listPublic(),
    staleTime: APP_CONFIG.queryStaleMs.long,
  });
}

export function useProductStatusesQuery(productId: number | null | undefined) {
  return useQuery({
    queryKey: queryKeys.products.statuses(productId ?? 0),
    queryFn: () => productApi.getStatuses(productId!),
    enabled: Boolean(productId),
    staleTime: APP_CONFIG.queryStaleMs.default,
  });
}

export function useUsersQuery(role?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.users.all(role),
    queryFn: () => userApi.list(role),
    enabled,
    staleTime: APP_CONFIG.queryStaleMs.default,
  });
}

export function useRolesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.roles.all,
    queryFn: () => roleApi.list(),
    enabled,
    staleTime: APP_CONFIG.queryStaleMs.long,
  });
}

export function useInboxUnreadQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.inbox.unreadCounts,
    queryFn: () => inboxApi.unreadCounts(),
    enabled,
    refetchInterval: APP_CONFIG.queryStaleMs.inboxRefetch,
  });
}
