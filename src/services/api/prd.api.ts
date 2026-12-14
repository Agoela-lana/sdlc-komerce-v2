import type { PrdListResponse, PrdResponse, TagResponse } from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray } from './normalizers';

export interface PrdModuleResponse {
  id: number;
  name: string;
  color?: string;
}

export const prdApi = {
  list: async (
    params?: { product_id?: string | number; search?: string; page?: number; limit?: number },
    signal?: AbortSignal
  ): Promise<PrdListResponse> => {
    const res = await request<PrdListResponse>(`/prds${buildQuery({ ...params })}`, { signal });
    return {
      ...res,
      items: asArray(res?.items).map((p) => ({
        ...p,
        tags: asArray(p.tags),
        gherkins: asArray(p.gherkins),
        linked_tasks: asArray(p.linked_tasks),
      })),
    };
  },

  get: async (id: number, signal?: AbortSignal): Promise<PrdResponse> => {
    const p = await request<PrdResponse>(`/prds/${id}`, { signal });
    return {
      ...p,
      tags: asArray(p.tags),
      gherkins: asArray(p.gherkins),
      linked_tasks: asArray(p.linked_tasks),
    };
  },

  create: async (payload: {
    product_id: number;
    feature: string;
    description?: string;
    module_id?: number | null;
  }) => request<PrdResponse>('/prds', { method: 'POST', body: JSON.stringify(payload) }),

  update: async (
    id: number,
    payload: { feature?: string; description?: string; module_id?: number | null }
  ) => {
    const beBody: Record<string, unknown> = { ...payload };
    if (payload.module_id === null) {
      beBody.module_id = 0;
    }
    return request<PrdResponse>(`/prds/${id}`, { method: 'PUT', body: JSON.stringify(beBody) });
  },

  delete: async (id: number) => request<null>(`/prds/${id}`, { method: 'DELETE' }),

  getGherkin: async (
    prdId: number,
    gherkinId: number,
    signal?: AbortSignal
  ): Promise<{ id?: number; scenario: string; type?: string; content: string }> =>
    request<{ id?: number; scenario: string; type?: string; content: string }>(
      `/prds/${prdId}/gherkins/${gherkinId}`,
      { signal }
    ),

  addGherkin: async (prdId: number, payload: { scenario: string; type?: string; content: string }) =>
    request(`/prds/${prdId}/gherkins`, { method: 'POST', body: JSON.stringify(payload) }),

  updateGherkin: async (
    prdId: number,
    gherkinId: number,
    payload: { scenario?: string; type?: string; content?: string }
  ) =>
    request(`/prds/${prdId}/gherkins/${gherkinId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteGherkin: async (prdId: number, gherkinId: number) =>
    request<null>(`/prds/${prdId}/gherkins/${gherkinId}`, { method: 'DELETE' }),

  listModules: async (search?: string, signal?: AbortSignal) =>
    asArray(
      await request<PrdModuleResponse[] | null>(`/prd-modules${buildQuery({ search })}`, { signal })
    ),

  createModule: async (payload: { name: string }) =>
    request<PrdModuleResponse>('/prd-modules', {
      method: 'POST',
      body: JSON.stringify({ name: payload.name }),
    }),

  updateModule: async (id: number, payload: { name: string; color?: string }) =>
    request<PrdModuleResponse>(`/prd-modules/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name: payload.name, color: payload.color || 'primary' }),
    }),

  deleteModule: async (id: number) => request<null>(`/prd-modules/${id}`, { method: 'DELETE' }),

  listTags: async (search?: string, signal?: AbortSignal) =>
    asArray(
      await request<TagResponse[] | null>(`/prd-tags${buildQuery({ search })}`, { signal })
    ),

  updateTag: async (id: number, payload: { name: string; color: string }) =>
    request<TagResponse>(`/prd-tags/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  deleteTag: async (id: number) => request<null>(`/prd-tags/${id}`, { method: 'DELETE' }),

  attachTag: async (prdId: number, payload: { tag_id?: number; name?: string; color?: string }) =>
    request(`/prds/${prdId}/tags`, { method: 'POST', body: JSON.stringify(payload) }),

  detachTag: async (prdId: number, tagId: number) =>
    request<null>(`/prds/${prdId}/tags/${tagId}`, { method: 'DELETE' }),
};
