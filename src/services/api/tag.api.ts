import type { TagResponse } from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray } from './normalizers';

export const tagApi = {
  listTags: async (search?: string, signal?: AbortSignal): Promise<TagResponse[]> =>
    asArray(await request<TagResponse[] | null>(`/tags${buildQuery({ search })}`, { signal })),

  createTag: async (payload: { name: string; color?: string }): Promise<TagResponse> =>
    request<TagResponse>('/tags', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateTag: async (id: number, payload: { name: string; color: string }): Promise<TagResponse> =>
    request<TagResponse>(`/tags/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteTag: async (id: number): Promise<null> =>
    request<null>(`/tags/${id}`, { method: 'DELETE' }),

  addTaskTag: async (
    taskId: number,
    payload: { tag_id?: number; name?: string; color?: string }
  ): Promise<TagResponse> =>
    request<TagResponse>(`/tasks/${taskId}/tags`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  removeTaskTag: async (taskId: number, tagId: number): Promise<null> =>
    request<null>(`/tasks/${taskId}/tags/${tagId}`, { method: 'DELETE' }),

  addSubtaskTag: async (
    taskId: number,
    subtaskId: number,
    payload: { tag_id?: number; name?: string; color?: string }
  ): Promise<TagResponse> =>
    request<TagResponse>(`/tasks/${taskId}/subtasks/${subtaskId}/tags`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  removeSubtaskTag: async (taskId: number, subtaskId: number, tagId: number): Promise<null> =>
    request<null>(`/tasks/${taskId}/subtasks/${subtaskId}/tags/${tagId}`, {
      method: 'DELETE',
    }),
};
