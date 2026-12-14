import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  calendarApi,
  dailyLogApi,
  inboxApi,
  incidentApi,
  mongologApi,
  monitApi,
  ticketApi,
  xenditApi,
} from '@/services/api';
import { queryKeys } from '@/lib/queryKeys';

export function useIncidentStatsQuery() {
  return useQuery({
    queryKey: queryKeys.incidents.stats,
    queryFn: ({ signal }) => incidentApi.stats(signal),
  });
}

export function useIncidentsQuery(
  params?: {
    severity?: string;
    status?: string;
    search?: string;
    limit?: number;
  },
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.incidents.list(params),
    queryFn: ({ signal }) => incidentApi.list(params, signal),
    enabled,
  });
}

export function useTicketsQuery(params?: {
  status?: string;
  priority?: string;
  department?: string;
  category?: string;
  product_id?: string | number;
  search?: string;
  limit?: number;
}) {
  return useQuery({
    queryKey: queryKeys.tickets.list(params),
    queryFn: ({ signal }) => ticketApi.list(params, signal),
  });
}

export function useDailyLogMyTasksQuery() {
  return useQuery({
    queryKey: queryKeys.dailyLog.myTasks,
    queryFn: ({ signal }) => dailyLogApi.myTasks(signal),
  });
}

export function useDailyLogByDateQuery(date: string) {
  return useQuery({
    queryKey: queryKeys.dailyLog.byDate(date),
    queryFn: ({ signal }) => dailyLogApi.getByDate(date, signal),
  });
}

export function useDailyLogFeedQuery(
  date: string,
  extra?: { role?: string; search?: string; created_by_user_id?: number }
) {
  const params = { date, ...extra };
  return useQuery({
    queryKey: queryKeys.dailyLog.feed(params),
    queryFn: ({ signal }) => dailyLogApi.feed(params, signal),
  });
}

export function useInboxListQuery(
  params?: { type?: 'primary' | 'other'; is_cleared?: boolean; page?: number; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.inbox.list(params),
    queryFn: () => inboxApi.list(params),
    enabled,
  });
}

export function useInfiniteInboxQuery(
  params: { type?: 'primary' | 'other'; is_cleared?: boolean; limit?: number },
  enabled = true
) {
  const limit = params.limit ?? 20;
  return useInfiniteQuery({
    queryKey: [...queryKeys.inbox.list(params), 'infinite'] as const,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      inboxApi.list({ ...params, page: pageParam, limit }, signal),
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, p) => sum + (p.inboxes?.length ?? 0), 0);
      const total = lastPage.total ?? loaded;
      return loaded < total && (lastPage.inboxes?.length ?? 0) >= limit
        ? allPages.length + 1
        : undefined;
    },
    enabled,
  });
}

export function useCalendarEventsQuery(calendars?: string[], enabled = true) {
  return useQuery({
    queryKey: queryKeys.calendar.events(calendars),
    queryFn: ({ signal }) => calendarApi.list(calendars, signal),
    enabled,
  });
}

export function useMongoCollectionsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.ops.mongoCollections,
    queryFn: ({ signal }) => mongologApi.collections(signal),
    enabled,
    staleTime: 5 * 60_000,
  });
}

export function useMongoLogsQuery(
  params: { collection: string; search?: string; level?: string; page?: number; limit?: number },
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.ops.mongoLogs(params),
    queryFn: ({ signal }) => mongologApi.logs(params, signal),
    enabled: enabled && Boolean(params.collection),
  });
}

export function useXenditInvoicesQuery(search?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.ops.xenditInvoices({ search }),
    queryFn: ({ signal }) => xenditApi.invoices(search ? { search } : undefined, signal),
    enabled,
  });
}

export function useMonitTransactionsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.ops.monitTransactions(),
    queryFn: ({ signal }) => monitApi.transactions(undefined, signal),
    enabled,
  });
}
