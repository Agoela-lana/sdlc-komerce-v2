import type {
  BugStatsResponse,
  InternalSprintResponse,
  PaginatedInternalSprintResponse,
  QaTestStatsResponse,
} from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray, normalizeBugStats, normalizeTestStats } from './normalizers';

export const internalSprintApi = {
  listInternal: async (
    params?: {
      product_id?: string | number;
      status?: string;
      search?: string;
      start_date?: string;
      end_date?: string;
      page?: number;
      limit?: number;
    },
    signal?: AbortSignal
  ): Promise<PaginatedInternalSprintResponse> => {
    const res = await request<PaginatedInternalSprintResponse>(
      `/internal-sprints${buildQuery({ ...params })}`,
      { signal }
    );
    return { ...res, sprints: asArray(res?.sprints) };
  },

  getInternal: async (id: number, signal?: AbortSignal): Promise<InternalSprintResponse> => {
    const res = await request<InternalSprintResponse>(`/internal-sprints/${id}`, { signal });
    return { ...res, tasks: asArray(res?.tasks), documentations: asArray(res?.documentations) };
  },

  createInternal: async (payload: {
    title: string;
    product_id: number;
    start_date: string;
    end_date: string;
    notes?: string;
    status?: string;
    require_docs_backend?: boolean;
    require_docs_frontend?: boolean;
    require_docs_mobile?: boolean;
    require_docs_erd?: boolean;
    require_docs_swagger?: boolean;
    require_docs_qa?: boolean;
    require_docs_tc?: boolean;
    require_docs_bugs?: boolean;
    tasks?: { task_id: number; subtask_ids?: number[] }[];
  }): Promise<InternalSprintResponse> =>
    request<InternalSprintResponse>('/internal-sprints', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateInternal: async (
    id: number,
    payload: Partial<{
      title: string;
      start_date: string;
      end_date: string;
      status: string;
      notes: string;
      require_docs_backend: boolean;
      require_docs_frontend: boolean;
      require_docs_mobile: boolean;
      require_docs_erd: boolean;
      require_docs_swagger: boolean;
      require_docs_qa: boolean;
      require_docs_tc: boolean;
      require_docs_bugs: boolean;
      tasks: { task_id: number; subtask_ids?: number[] }[];
    }>
  ): Promise<InternalSprintResponse> =>
    request<InternalSprintResponse>(`/internal-sprints/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteInternal: async (id: number): Promise<null> =>
    request<null>(`/internal-sprints/${id}`, { method: 'DELETE' }),

  addTasks: async (id: number, tasks: { task_id: number; subtask_ids?: number[] }[]) =>
    request<null>(`/internal-sprints/${id}/tasks`, {
      method: 'POST',
      body: JSON.stringify({ tasks }),
    }),

  addDocumentation: async (
    id: number,
    payload: {
      user_id?: number;
      doc_type?: string;
      links?: string;
      notes?: string;
      type?: string;
      url?: string;
      title?: string;
    }
  ) =>
    request(`/internal-sprints/${id}/documentations`, {
      method: 'POST',
      body: JSON.stringify({
        ...(payload.user_id !== undefined ? { user_id: payload.user_id } : {}),
        doc_type: payload.doc_type ?? payload.type ?? 'Dokumentasi',
        links: payload.links ?? payload.url ?? '',
        notes: payload.notes ?? payload.title ?? '',
      }),
    }),

  updateDocumentation: async (
    _id: number,
    docId: number,
    payload: { links?: string; notes?: string; url?: string; title?: string }
  ) =>
    request(`/internal-sprints/documentations/${docId}`, {
      method: 'PUT',
      body: JSON.stringify({
        links: payload.links ?? payload.url ?? '',
        notes: payload.notes ?? payload.title ?? '',
      }),
    }),

  deleteDocumentation: async (_id: number, docId: number) =>
    request<null>(`/internal-sprints/documentations/${docId}`, { method: 'DELETE' }),

  closeInternal: async (id: number, notes: string) =>
    request<null>(`/internal-sprints/${id}/close`, {
      method: 'POST',
      body: JSON.stringify({ notes }),
    }),

  syncInternal: async (id: number) =>
    request<InternalSprintResponse>(`/internal-sprints/${id}/sync`, { method: 'POST' }),

  testStats: async (
    id: number,
    signalOrEnv?: AbortSignal | string,
    maybeSignal?: AbortSignal
  ): Promise<QaTestStatsResponse> => {
    const environment = typeof signalOrEnv === 'string' ? signalOrEnv : undefined;
    const signal = typeof signalOrEnv === 'string' ? maybeSignal : signalOrEnv;
    const raw = await request<unknown>(
      `/internal-sprints/${id}/test-stats${buildQuery({ environment })}`,
      { signal }
    );
    return normalizeTestStats(raw);
  },

  bugStats: async (id: number, signal?: AbortSignal): Promise<BugStatsResponse> => {
    const raw = await request<unknown>(`/internal-sprints/${id}/bug-stats`, { signal });
    return normalizeBugStats(raw);
  },
};
