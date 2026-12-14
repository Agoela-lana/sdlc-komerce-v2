import type { IncidentResponse, IncidentStatsResponse } from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray } from './normalizers';

export const incidentApi = {
  stats: async (signal?: AbortSignal): Promise<IncidentStatsResponse> =>
    request<IncidentStatsResponse>('/incidents/stats', { signal }),

  list: async (
    params?: {
      search?: string;
      type?: string;
      type_not?: string;
      severity?: string;
      severity_not?: string;
      status?: string;
      status_not?: string;
      product_id?: string | number;
      product_not_id?: string | number;
      reported_by_user_id?: string | number;
      reported_by_not_id?: string | number;
      page?: number;
      limit?: number;
    },
    signal?: AbortSignal
  ): Promise<{ items: IncidentResponse[]; total: number; page: number; total_pages: number }> => {
    const res = await request<{
      items: IncidentResponse[];
      total: number;
      page: number;
      total_pages: number;
    }>(`/incidents${buildQuery({ ...params })}`, { signal });
    return {
      ...res,
      items: asArray(res?.items).map((inc) => ({
        ...inc,
        occurrences: asArray(inc.occurrences),
      })),
    };
  },

  get: async (id: number, signal?: AbortSignal): Promise<IncidentResponse> => {
    const inc = await request<IncidentResponse>(`/incidents/${id}`, { signal });
    return { ...inc, occurrences: asArray(inc?.occurrences) };
  },

  update: async (
    id: number,
    payload: Partial<{
      title: string;
      product_id: number | null;
      reported_by_user_id: number | null;
      resolved_by_user_id: number | null;
      type: string;
      severity: string;
      status: string;
      summary: string;
      root_cause: string;
      resolution_steps: string;
    }>
  ) =>
    request<IncidentResponse>(`/incidents/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  delete: async (id: number) => request<null>(`/incidents/${id}`, { method: 'DELETE' }),

  create: async (payload: {
    title: string;
    product_id?: number | null;
    reported_by_user_id?: number | null;
    resolved_by_user_id?: number | null;
    type: string;
    severity: string;
    status?: string;
    summary?: string;
    root_cause?: string;
    resolution_steps?: string;
  }) =>
    request<IncidentResponse>('/incidents', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logOccurrence: async (id: number, notes: string): Promise<IncidentResponse> =>
    request<IncidentResponse>(`/incidents/${id}/occurrences`, {
      method: 'POST',
      body: JSON.stringify({ notes }),
    }),

  updateStatus: async (id: number, status: string) =>
    request<IncidentResponse>(`/incidents/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),
};
