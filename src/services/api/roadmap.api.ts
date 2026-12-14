import type { RoadmapItemResponse, RoadmapQuarterGroup, TagResponse } from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray } from './normalizers';

export const roadmapApi = {
  list: async (
    params?: {
      product_id?: string | number;
      year?: string | number;
      status?: string;
      /** @deprecated Legacy alias normalized to `status` */
      release_status?: string;
      phase?: string;
      search?: string;
      not_product_id?: string;
      not_status?: string;
      not_phase?: string;
      not_year?: string;
    },
    signal?: AbortSignal
  ): Promise<RoadmapQuarterGroup[]> => {
    const queryObj = {
      search: params?.search,
      product_id: params?.product_id,
      status: params?.status ?? params?.release_status,
      phase: params?.phase,
      year: params?.year,
      not_product_id: params?.not_product_id,
      not_status: params?.not_status,
      not_phase: params?.not_phase,
      not_year: params?.not_year,
    };
    const res = await request<RoadmapQuarterGroup[] | null>(
      `/roadmap-items${buildQuery(queryObj)}`,
      { signal }
    );
    return asArray(res).map((g) => ({
      ...g,
      items: asArray(g.items).map((item) => ({
        ...item,
        linked_tasks: asArray(item.linked_tasks),
        tags: asArray(item.tags),
      })),
    }));
  },

  get: async (id: number, signal?: AbortSignal): Promise<RoadmapItemResponse> =>
    request<RoadmapItemResponse>(`/roadmap-items/${id}`, { signal }),

  create: async (payload: {
    product_id: number;
    feature: string;
    user_story?: string;
    quarter: number;
    year: number;
    task_level?: string | null;
    estimated_points?: number;
    release_status?: string;
    phase?: string;
    progress?: number;
    start_date?: string;
    end_date?: string;
    task_ids?: number[];
  }) => request('/roadmap-items', { method: 'POST', body: JSON.stringify(payload) }),

  update: async (
    id: number,
    payload: Partial<{
      product_id: number;
      feature: string;
      user_story: string;
      quarter: number;
      year: number;
      task_level: string | null;
      estimated_points: number;
      release_status: string;
      phase: string;
      progress: number;
      start_date: string;
      end_date: string;
    }>
  ) => request(`/roadmap-items/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  delete: async (id: number) => request<null>(`/roadmap-items/${id}`, { method: 'DELETE' }),

  linkTask: async (roadmapId: number, taskId: number) =>
    request(`/roadmap-items/${roadmapId}/tasks`, {
      method: 'POST',
      body: JSON.stringify({ task_id: taskId }),
    }),

  unlinkTask: async (roadmapId: number, taskId: number) =>
    request<null>(`/roadmap-items/${roadmapId}/tasks/${taskId}`, { method: 'DELETE' }),

  listTags: async (search?: string, signal?: AbortSignal) =>
    asArray(
      await request<TagResponse[] | null>(`/roadmap-tags${buildQuery({ search })}`, { signal })
    ),

  createTag: async (payload: { name: string; color?: string }) =>
    request<TagResponse>('/roadmap-tags', { method: 'POST', body: JSON.stringify(payload) }),

  updateTag: async (id: number, payload: { name: string; color: string }) =>
    request<TagResponse>(`/roadmap-tags/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  deleteTag: async (id: number) => request<null>(`/roadmap-tags/${id}`, { method: 'DELETE' }),

  attachTag: async (roadmapId: number, payload: { tag_id: number }) =>
    request(`/roadmap-items/${roadmapId}/tags`, {
      method: 'POST',
      body: JSON.stringify({ tag_id: payload.tag_id }),
    }),

  detachTag: async (roadmapId: number, tagId: number) =>
    request<null>(`/roadmap-items/${roadmapId}/tags/${tagId}`, { method: 'DELETE' }),
};
