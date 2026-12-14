import type {
  PaginatedTeamPerformanceResponse,
  PaginatedUserPerformanceTasksResponse,
  UserPerformanceDetailResponse,
} from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray, normalizeTask } from './normalizers';
import { isMarketingPreviewMode, marketingPreviewStore } from './marketingPreviewStore';

export interface PerformanceListParams {
  quarter: number;
  year: number;
  role?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PerformanceTasksParams {
  quarter: number;
  year: number;
  status_filter?: string;
  status?: string;
  status_not?: string;
  priority?: string;
  tags?: string;
  tc?: 'without_tc' | 'has_tc' | string;
  product_id?: number | string;
  search?: string;
  page?: number;
  limit?: number;
}

export const performanceApi = {
  list: async (
    params: PerformanceListParams,
    signal?: AbortSignal
  ): Promise<PaginatedTeamPerformanceResponse> => {
    if (isMarketingPreviewMode()) return marketingPreviewStore.listPerformance();
    const res = await request<PaginatedTeamPerformanceResponse>(
      `/team-performance${buildQuery({ ...params })}`,
      { signal }
    );
    return {
      ...res,
      performances: asArray(res?.performances),
    };
  },

  detail: async (
    userId: number,
    quarter: number,
    year: number,
    signal?: AbortSignal
  ): Promise<UserPerformanceDetailResponse> => {
    if (isMarketingPreviewMode()) return marketingPreviewStore.getPerformanceDetail(userId);
    const res = await request<UserPerformanceDetailResponse>(
      `/team-performance/${userId}${buildQuery({ quarter, year })}`,
      { signal }
    );
    return {
      ...res,
      sprints: asArray(res?.sprints).map((s) => ({
        ...s,
        details: asArray(s.details),
      })),
    };
  },

  tasks: async (
    userId: number,
    params: PerformanceTasksParams,
    signal?: AbortSignal
  ): Promise<PaginatedUserPerformanceTasksResponse> => {
    const res = await request<PaginatedUserPerformanceTasksResponse>(
      `/team-performance/${userId}/tasks${buildQuery({ ...params })}`,
      { signal }
    );
    return {
      ...res,
      groups: asArray(res?.groups).map((g) => ({
        ...g,
        tasks: asArray(g.tasks).map(normalizeTask),
      })),
    };
  },

  qaTasks: async (
    userId: number,
    params: PerformanceTasksParams,
    signal?: AbortSignal
  ): Promise<PaginatedUserPerformanceTasksResponse> => {
    const res = await request<PaginatedUserPerformanceTasksResponse>(
      `/team-performance/${userId}/qa-tasks${buildQuery({ ...params })}`,
      { signal }
    );
    return {
      ...res,
      groups: asArray(res?.groups).map((g) => ({
        ...g,
        tasks: asArray(g.tasks).map(normalizeTask),
      })),
    };
  },

  sync: async (userId: number) =>
    request<null>(`/team-performance/${userId}/sync`, { method: 'POST' }),
};
