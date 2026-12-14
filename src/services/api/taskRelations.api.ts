import type { TaskActivityResponse, TaskResponse, TaskScenarioResponse } from '@/types';
import { request } from '@/services/http';
import { asArray, normalizeActivity, normalizeTask } from './normalizers';
import { isMarketingPreviewMode, marketingPreviewStore } from './marketingPreviewStore';

export const taskRelationsApi = {
  listActivities: async (
    taskId: number,
    signal?: AbortSignal
  ): Promise<TaskActivityResponse[]> => {
    if (isMarketingPreviewMode()) return marketingPreviewStore.getActivities(taskId);
    const res = await request<TaskActivityResponse[] | null>(`/tasks/${taskId}/activities`, {
      signal,
    });
    return asArray(res).map(normalizeActivity);
  },

  addActivity: async (
    taskId: number,
    content: string,
    opts?: { activity_type?: string; new_value?: string }
  ): Promise<TaskActivityResponse> => {
    if (isMarketingPreviewMode()) return marketingPreviewStore.addActivity(taskId, content);
    const body: Record<string, unknown> = { content };
    if (opts?.activity_type) body.activity_type = opts.activity_type;
    if (opts?.new_value !== undefined) body.new_value = opts.new_value;
    const res = await request<TaskActivityResponse>(`/tasks/${taskId}/activities`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return normalizeActivity(res);
  },

  duplicateTask: async (
    taskId: number,
    payload: {
      product_id: number;
      status?: string;
      subtask_ids?: number[];
      include_assignees?: boolean;
      include_tags?: boolean;
      include_prds?: boolean;
    }
  ): Promise<TaskResponse> =>
    normalizeTask(
      await request<TaskResponse>(`/tasks/${taskId}/duplicate`, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    ),

  updateTaskWatchers: async (taskId: number, watcher_ids: number[]): Promise<null> =>
    request<null>(`/tasks/${taskId}/watchers`, {
      method: 'PUT',
      body: JSON.stringify({ watcher_ids }),
    }),

  updateSubtaskWatchers: async (
    taskId: number,
    subtaskId: number,
    watcher_ids: number[]
  ): Promise<null> =>
    request<null>(`/tasks/${taskId}/subtasks/${subtaskId}/watchers`, {
      method: 'PUT',
      body: JSON.stringify({ watcher_ids }),
    }),

  addAssignee: async (taskId: number, user_id: number, points = 0) =>
    request<null>(`/tasks/${taskId}/assignees`, {
      method: 'POST',
      body: JSON.stringify({ user_id, points }),
    }),

  updateAssignee: async (taskId: number, assigneeId: number, points: number | null) =>
    request<null>(`/tasks/${taskId}/assignees/${assigneeId}`, {
      method: 'PUT',
      body: JSON.stringify({ points }),
    }),

  removeAssignee: async (taskId: number, assigneeId: number) =>
    request<null>(`/tasks/${taskId}/assignees/${assigneeId}`, { method: 'DELETE' }),

  reorderSubtasks: async (taskId: number, orders: { id: number; order_index: number }[]) =>
    request<null>(`/tasks/${taskId}/subtasks/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ orders }),
    }),

  linkPrd: async (taskId: number, prdId: number) =>
    request<null>(`/tasks/${taskId}/prds`, {
      method: 'POST',
      body: JSON.stringify({ prd_id: prdId }),
    }),

  unlinkPrd: async (taskId: number, prdId: number) =>
    request<null>(`/tasks/${taskId}/prds/${prdId}`, { method: 'DELETE' }),

  listScenarios: async (taskId: number, signal?: AbortSignal): Promise<TaskScenarioResponse[]> =>
    asArray(
      await request<TaskScenarioResponse[] | null>(`/tasks/${taskId}/scenarios`, { signal })
    ),

  linkScenario: async (taskId: number, gherkin_id: number): Promise<TaskScenarioResponse> =>
    request<TaskScenarioResponse>(`/tasks/${taskId}/scenarios`, {
      method: 'POST',
      body: JSON.stringify({ gherkin_id }),
    }),

  unlinkScenario: async (taskId: number, gherkinId: number): Promise<null> =>
    request<null>(`/tasks/${taskId}/scenarios/${gherkinId}`, { method: 'DELETE' }),

  toggleScenarioVerified: async (taskId: number, linkId: number): Promise<null> =>
    request<null>(`/tasks/${taskId}/scenarios/${linkId}/verify`, { method: 'PUT' }),
};
