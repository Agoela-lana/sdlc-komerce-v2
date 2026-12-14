import { useQuery } from '@tanstack/react-query';
import {
  clickupSprintApi,
  deploymentApi,
  internalSprintApi,
  performanceApi,
  prdApi,
  qaApi,
  roadmapApi,
} from '@/services/api';
import type { PerformanceListParams } from '@/services/api/performance.api';
import { queryKeys } from '@/lib/queryKeys';

export function useInternalSprintsQuery(
  params?: Parameters<typeof internalSprintApi.listInternal>[0],
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.sprints.internalList(params),
    queryFn: ({ signal }) => internalSprintApi.listInternal(params, signal),
    enabled,
  });
}

export function useInternalSprintDetailQuery(id: number | null) {
  return useQuery({
    queryKey: queryKeys.sprints.internalDetail(id ?? 0),
    queryFn: ({ signal }) => internalSprintApi.getInternal(id!, signal),
    enabled: Boolean(id),
  });
}

export function useClickUpSprintsQuery(
  params?: Parameters<typeof clickupSprintApi.listClickUp>[0],
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.sprints.clickupList(params),
    queryFn: ({ signal }) => clickupSprintApi.listClickUp(params, signal),
    enabled,
  });
}

export function useRoadmapQuery(params?: Parameters<typeof roadmapApi.list>[0], enabled = true) {
  return useQuery({
    queryKey: queryKeys.roadmap.list(params),
    queryFn: ({ signal }) => roadmapApi.list(params, signal),
    enabled,
  });
}

export function usePrdsQuery(params?: {
  product_id?: string | number;
  search?: string;
  limit?: number;
}) {
  return useQuery({
    queryKey: queryKeys.prds.list(params),
    queryFn: ({ signal }) => prdApi.list(params, signal),
  });
}

export function useQaModulesQuery(productId?: string | number) {
  return useQuery({
    queryKey: queryKeys.qa.modules(productId),
    queryFn: ({ signal }) => qaApi.listModules(productId, signal),
    staleTime: 60_000,
  });
}

export function useMasterTestCasesQuery(params?: {
  product_id?: string | number;
  priority?: string;
  behavior?: string;
  search?: string;
  limit?: number;
}) {
  return useQuery({
    queryKey: queryKeys.qa.masterList(params),
    queryFn: ({ signal }) => qaApi.listMaster(params, signal),
  });
}

export function useDeploymentsQuery(
  params?: {
    status?: string;
    search?: string;
    product_id?: string | number;
    deploy_date?: string;
    staging_date?: string;
    limit?: number;
  },
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.deployments.list(params),
    queryFn: ({ signal }) => deploymentApi.list(params, signal),
    enabled,
  });
}

export function useDeploymentDetailQuery(id: number | null) {
  return useQuery({
    queryKey: queryKeys.deployments.detail(id ?? 0),
    queryFn: ({ signal }) => deploymentApi.get(id!, signal),
    enabled: Boolean(id),
  });
}

export function useTeamPerformanceQuery(params: PerformanceListParams) {
  return useQuery({
    queryKey: queryKeys.performance.list(params),
    queryFn: ({ signal }) => performanceApi.list(params, signal),
  });
}

export function usePerformanceDetailQuery(
  userId: number | null,
  quarter: number,
  year: number
) {
  return useQuery({
    queryKey: queryKeys.performance.detail(userId ?? 0, quarter, year),
    queryFn: ({ signal }) => performanceApi.detail(userId!, quarter, year, signal),
    enabled: Boolean(userId),
  });
}
