import type {
  BugStatsResponse,
  DeploymentDetailResponse,
  PaginatedDeploymentResponse,
  QaTestStatsResponse,
} from '@/types';
import { API_BASE_URL, buildQuery, downloadBlob, request } from '@/services/http';
import { asArray, normalizeBugStats, normalizeTestStats, parseJsonOrArray } from './normalizers';

export const deploymentApi = {
  list: async (
    params?: {
      search?: string;
      status?: string;
      product_id?: string | number;
      deploy_date?: string;
      staging_date?: string;
      page?: number;
      limit?: number;
    },
    signal?: AbortSignal
  ): Promise<PaginatedDeploymentResponse> => {
    const res = await request<PaginatedDeploymentResponse>(
      `/deployments${buildQuery({ ...params })}`,
      { signal }
    );
    return { ...res, deployments: asArray(res?.deployments) };
  },

  get: async (id: number, signal?: AbortSignal): Promise<DeploymentDetailResponse> => {
    const res = await request<DeploymentDetailResponse>(`/deployments/${id}`, { signal });
    const tasks = asArray(res?.tasks).map((t) => ({
      ...t,
      assignees: parseJsonOrArray(
        (t as unknown as { assignees?: unknown }).assignees as string | never[]
      ),
      subtasks: asArray(t.subtasks).map((sub) => ({
        ...sub,
        assignees: parseJsonOrArray(
          (sub as unknown as { assignees?: unknown }).assignees as string | never[]
        ),
      })),
    }));
    return {
      ...res,
      tasks,
      reviewers: asArray(res?.reviewers),
      pics: asArray(res?.pics),
      mergeRequests: asArray(res?.mergeRequests),
    };
  },

  create: async (payload: {
    title: string;
    product_id: number;
    description?: string;
    finance?: number | null;
    staging_date: string;
    deployment_date: string;
    estimated_downtime?: number;
    reviewer_ids?: number[];
    tasks?: {
      task_id: string | number;
      name?: string;
      status?: string;
      points?: number;
      assignees?: unknown[];
      url?: string;
      source?: 'internal' | 'clickup';
      subtasks?: unknown[];
    }[];
  }): Promise<DeploymentDetailResponse> => {
    const beBody = {
      ...payload,
      tasks: payload.tasks?.map((t) => ({
        ...t,
        task_id: String(t.task_id),
      })),
    };
    return request<DeploymentDetailResponse>('/deployments', {
      method: 'POST',
      body: JSON.stringify(beBody),
    });
  },

  update: async (id: number, payload: Record<string, unknown>) =>
    request<DeploymentDetailResponse>(`/deployments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  updateTechnicalDetails: async (
    id: number,
    payload: {
      affected_services?: string;
      affected_databases?: string;
      env_changes?: string;
      merge_requests?: { title: string; url: string }[];
    }
  ) =>
    request<DeploymentDetailResponse>(`/deployments/${id}/technical-details`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  sync: async (id: number) =>
    request<DeploymentDetailResponse>(`/deployments/${id}/sync`, { method: 'POST' }),

  review: async (id: number, action: 'ACCEPT' | 'REJECT') =>
    request<null>(`/deployments/${id}/review`, {
      method: 'PUT',
      body: JSON.stringify({ action }),
    }),

  close: async (
    id: number,
    payload: { has_understandable_bugs: boolean; understandable_bugs_notes: string }
  ) =>
    request<null>(`/deployments/${id}/close`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  exportExcel: async (params?: {
    product_id?: string | number;
    search?: string;
    deploy_date?: string;
    staging_date?: string;
  }) => {
    await downloadBlob(`/deployments/export${buildQuery({ ...params })}`, 'deployments.xlsx');
  },

  exportDocx: async (id: number) => {
    await downloadBlob(`/deployments/${id}/export`, `deployment-${id}.docx`);
  },

  testStats: async (
    id: number,
    signalOrEnv?: AbortSignal | string,
    maybeSignal?: AbortSignal
  ): Promise<QaTestStatsResponse> => {
    const environment = typeof signalOrEnv === 'string' ? signalOrEnv : 'staging';
    const signal = typeof signalOrEnv === 'string' ? maybeSignal : signalOrEnv;
    const raw = await request<unknown>(
      `/deployments/${id}/test-stats${buildQuery({ environment })}`,
      { signal }
    );
    return normalizeTestStats(raw);
  },

  bugStats: async (id: number, signal?: AbortSignal): Promise<BugStatsResponse> => {
    const raw = await request<unknown>(`/deployments/${id}/bug-stats`, { signal });
    return normalizeBugStats(raw);
  },

  /** @deprecated Prefer `exportDocx(id)` which sends Bearer JWT */
  exportDocxUrl: (id: number) => `${API_BASE_URL}/deployments/${id}/export`,
};
