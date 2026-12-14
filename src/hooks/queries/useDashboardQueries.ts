import { useQuery } from '@tanstack/react-query';
import {
  deploymentApi,
  incidentApi,
  kpiApi,
  performanceApi,
  roadmapApi,
  taskCoreApi,
  ticketApi,
} from '@/services/api';
import { getPovMeta, type DashboardPovId } from '@/lib/dashboardPov';
import { MARKETING_TASK_STATUSES } from '@/lib/status';
import { queryKeys } from '@/lib/queryKeys';
import { useProductsQuery, useUsersQuery } from './useWorkspaceQueries';

export function useKpiDashboardQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.kpi.dashboard(),
    queryFn: () => kpiApi.getDashboard(),
    enabled,
  });
}

export function useDashboardData(
  quarter: number,
  year: number,
  pov: DashboardPovId,
  enabled = true,
  options?: { userId?: number; userRole?: string; isCurrentPeriod?: boolean }
) {
  const isLead = getPovMeta(pov).category === 'lead';
  const isCurrentPeriod = options?.isCurrentPeriod ?? true;
  const userId = options?.userId;
  const isQaRole =
    (options?.userRole || '').toLowerCase().includes('quality') ||
    (options?.userRole || '').toLowerCase() === 'qa';
  const needTechOps = enabled && pov === 'lead_tech';
  const needPmData = enabled && pov === 'lead_pm';

  const kpiQuery = useKpiDashboardQuery(enabled);
  const performanceQuery = useQuery({
    queryKey: queryKeys.performance.list({ quarter, year, limit: 50 }),
    queryFn: () => performanceApi.list({ quarter, year, limit: 50 }),
    enabled: enabled && isLead,
  });

  const needMyQuarterDetail =
    enabled && !isLead && Boolean(userId) && (!isCurrentPeriod || !kpiQuery.data?.my_performance);
  const myPerformanceDetailQuery = useQuery({
    queryKey: queryKeys.performance.detail(userId ?? 0, quarter, year),
    queryFn: () => performanceApi.detail(userId!, quarter, year),
    enabled: needMyQuarterDetail,
  });

  const needMyQuarterTasks = enabled && !isLead && Boolean(userId) && !isCurrentPeriod;
  const quarterTaskParams = { quarter, year, status_filter: 'ALL', limit: 100 };
  const myQuarterTasksQuery = useQuery({
    queryKey: isQaRole
      ? queryKeys.performance.qaTasks(userId ?? 0, quarterTaskParams)
      : queryKeys.performance.tasks(userId ?? 0, quarterTaskParams),
    queryFn: () =>
      isQaRole
        ? performanceApi.qaTasks(userId!, quarterTaskParams)
        : performanceApi.tasks(userId!, quarterTaskParams),
    enabled: needMyQuarterTasks,
  });

  const isMarketingPov = Boolean(getPovMeta(pov).isMarketingRoom);
  const taskListParams = isMarketingPov
    ? { status: MARKETING_TASK_STATUSES.join(','), limit: 200 }
    : { limit: 120 };
  const tasksQuery = useQuery({
    queryKey: queryKeys.tasks.list(taskListParams),
    queryFn: () => taskCoreApi.list(taskListParams),
    enabled,
  });
  const productsQuery = useProductsQuery(enabled);
  const usersQuery = useUsersQuery(undefined, enabled);
  const deploymentsQuery = useQuery({
    queryKey: queryKeys.deployments.list({ limit: 30 }),
    queryFn: () => deploymentApi.list({ limit: 30 }),
    enabled: needTechOps,
  });
  const incidentsQuery = useQuery({
    queryKey: queryKeys.incidents.list({ limit: 20 }),
    queryFn: () => incidentApi.list({ limit: 20 }),
    enabled: needTechOps,
  });
  const ticketsQuery = useQuery({
    queryKey: queryKeys.tickets.list({ limit: 30 }),
    queryFn: () => ticketApi.list({ limit: 30 }),
    enabled: needPmData,
  });
  const roadmapsQuery = useQuery({
    queryKey: queryKeys.roadmap.list({ year }),
    queryFn: () => roadmapApi.list({ year }),
    enabled: needPmData,
  });

  const isLoading =
    kpiQuery.isLoading &&
    tasksQuery.isLoading &&
    productsQuery.isLoading;

  const quarterTasks = (myQuarterTasksQuery.data?.groups ?? []).flatMap((g) => g.tasks);
  const periodLoading =
    (needMyQuarterDetail && myPerformanceDetailQuery.isFetching) ||
    (needMyQuarterTasks && myQuarterTasksQuery.isFetching) ||
    (isLead && !isCurrentPeriod && performanceQuery.isFetching);

  return {
    dashboard: kpiQuery.data ?? null,
    quarterPerformances: performanceQuery.data?.performances ?? [],
    myQuarterPerformance: myPerformanceDetailQuery.data ?? null,
    quarterTasks,
    tasks: tasksQuery.data?.tasks ?? [],
    products: productsQuery.data ?? [],
    users: usersQuery.data ?? [],
    deployments: deploymentsQuery.data?.deployments ?? [],
    incidents: incidentsQuery.data?.items ?? [],
    tickets: ticketsQuery.data?.items ?? [],
    roadmaps: roadmapsQuery.data ?? [],
    loading: isLoading,
    periodLoading,
    error: kpiQuery.error instanceof Error ? kpiQuery.error.message : null,
    refetchDashboard: kpiQuery.refetch,
  };
}
