import type { BugStatsResponse, ClickUpSprintResponse, QaTestStatsResponse } from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray, normalizeBugStats, normalizeTestStats } from './normalizers';

export const clickupSprintApi = {
  listClickUp: async (
    params?: {
      search?: string;
      status?: string;
      product_id?: string | number;
      start_date?: string;
      page?: number;
      limit?: number;
    },
    signal?: AbortSignal
  ): Promise<{ sprints: ClickUpSprintResponse[]; total: number; total_pages?: number }> => {
    const res = await request<{
      sprints: ClickUpSprintResponse[];
      total: number;
      total_pages?: number;
    }>(`/sprints${buildQuery({ ...params })}`, { signal });
    return {
      sprints: asArray(res?.sprints),
      total: res?.total ?? 0,
      total_pages: res?.total_pages ?? 1,
    };
  },

  getClickUp: async (id: number, signal?: AbortSignal): Promise<ClickUpSprintResponse> => {
    const res = await request<ClickUpSprintResponse | { sprint?: ClickUpSprintResponse }>(
      `/sprints/${id}`,
      { signal }
    );
    return res && typeof res === 'object' && 'sprint' in res && res.sprint
      ? res.sprint
      : (res as ClickUpSprintResponse);
  },

  createClickUp: async (payload: Record<string, unknown>): Promise<ClickUpSprintResponse> =>
    request<ClickUpSprintResponse>('/sprints', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateClickUp: async (id: number, payload: Record<string, unknown>) =>
    request<ClickUpSprintResponse>(`/sprints/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteClickUp: async (id: number): Promise<null> =>
    request<null>(`/sprints/${id}`, { method: 'DELETE' }),

  syncClickUp: async (id: number) =>
    request<ClickUpSprintResponse>(`/sprints/${id}/sync`, { method: 'POST' }),

  closeClickUp: async (id: number, notes: string) =>
    request<null>(`/sprints/${id}/close`, {
      method: 'POST',
      body: JSON.stringify({ notes }),
    }),

  addClickUpDoc: async (
    id: number,
    payload: {
      clickup_id?: string;
      doc_type?: string;
      links?: string;
      notes?: string;
      type?: string;
      url?: string;
      title?: string;
    }
  ) =>
    request(`/sprints/${id}/documentations`, {
      method: 'POST',
      body: JSON.stringify({
        clickup_id: payload.clickup_id ?? '',
        doc_type: payload.doc_type ?? payload.type ?? 'Dokumentasi',
        links: payload.links ?? payload.url ?? '',
        notes: payload.notes ?? payload.title ?? '',
      }),
    }),

  updateClickUpDoc: async (
    _id: number,
    docId: number,
    payload: { links?: string; notes?: string; url?: string; title?: string }
  ) =>
    request(`/sprints/documentations/${docId}`, {
      method: 'PUT',
      body: JSON.stringify({
        links: payload.links ?? payload.url ?? '',
        notes: payload.notes ?? payload.title ?? '',
      }),
    }),

  deleteClickUpDoc: async (_id: number, docId: number) =>
    request<null>(`/sprints/documentations/${docId}`, { method: 'DELETE' }),

  clickUpTestStats: async (
    id: number,
    signalOrEnv?: AbortSignal | string,
    maybeSignal?: AbortSignal
  ): Promise<QaTestStatsResponse> => {
    const environment = typeof signalOrEnv === 'string' ? signalOrEnv : undefined;
    const signal = typeof signalOrEnv === 'string' ? maybeSignal : signalOrEnv;
    const raw = await request<unknown>(
      `/sprints/${id}/test-stats${buildQuery({ environment })}`,
      { signal }
    );
    return normalizeTestStats(raw);
  },

  clickUpBugStats: async (id: number, signal?: AbortSignal): Promise<BugStatsResponse> => {
    const raw = await request<unknown>(`/sprints/${id}/bug-stats`, { signal });
    return normalizeBugStats(raw);
  },
};
