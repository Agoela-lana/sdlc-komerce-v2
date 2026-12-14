import type { SubtaskResponse, TaskActivityResponse, UpdateSubtaskPayload } from '@/types';
import { request } from '@/services/http';
import { asArray, normalizeActivity, normalizeDueDateForApi } from './normalizers';

export const taskSubtasksApi = {
  createSubtask: async (
    taskId: number,
    payload: {
      task_id?: number;
      title: string;
      status?: string;
      priority?: string | null;
      assignee_ids?: number[];
    }
  ): Promise<SubtaskResponse> =>
    request<SubtaskResponse>(`/tasks/${taskId}/subtasks`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateSubtask: async (
    taskId: number,
    subtaskId: number,
    payload: Omit<UpdateSubtaskPayload, 'assignees'> & {
      total_points?: number;
      assignees?: {
        id?: number;
        user_id: number;
        user_name?: string;
        profile_picture?: string;
        points: number;
      }[];
    }
  ) => {
    const beBody: Record<string, unknown> = {};
    if (payload.title !== undefined) beBody.title = payload.title;
    if (payload.description !== undefined) beBody.description = payload.description;
    if (payload.status !== undefined) beBody.status = payload.status;
    if (payload.priority !== undefined) beBody.priority = payload.priority;
    if (payload.due_date !== undefined) {
      beBody.due_date = normalizeDueDateForApi(payload.due_date);
    }
    if (payload.assignees !== undefined) {
      beBody.assignees = payload.assignees.map((a) => ({
        user_id: a.user_id,
        points: a.points,
      }));
    }
    if (payload.watcher_ids !== undefined) {
      beBody.watcher_ids = payload.watcher_ids;
    }

    return request<SubtaskResponse>(`/tasks/${taskId}/subtasks/${subtaskId}`, {
      method: 'PUT',
      body: JSON.stringify(beBody),
    });
  },

  deleteSubtask: async (taskId: number, subtaskId: number) =>
    request<null>(`/tasks/${taskId}/subtasks/${subtaskId}`, { method: 'DELETE' }),

  listSubtaskActivities: async (
    taskId: number,
    subtaskId: number,
    signal?: AbortSignal
  ): Promise<TaskActivityResponse[]> => {
    const res = await request<TaskActivityResponse[] | null>(
      `/tasks/${taskId}/subtasks/${subtaskId}/activities`,
      { signal }
    );
    return asArray(res).map(normalizeActivity);
  },

  addSubtaskActivity: async (
    taskId: number,
    subtaskId: number,
    content: string,
    opts?: { activity_type?: string; new_value?: string }
  ): Promise<TaskActivityResponse> => {
    const body: Record<string, unknown> = { content };
    if (opts?.activity_type) body.activity_type = opts.activity_type;
    if (opts?.new_value !== undefined) body.new_value = opts.new_value;
    const res = await request<TaskActivityResponse>(
      `/tasks/${taskId}/subtasks/${subtaskId}/activities`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      }
    );
    return normalizeActivity(res);
  },
};
