import type {
  BoardColumnResponse,
  CreateTaskPayload,
  TaskFilterParams,
  TaskJumpItem,
  TaskListResponse,
  TaskResponse,
  UpdateTaskPayload,
} from '@/types';
import { API_BASE_URL, buildQuery, downloadBlob, request } from '@/services/http';
import { asArray, normalizeDueDateForApi, normalizeTask } from './normalizers';
import { taskRelationsApi } from './taskRelations.api';

export const taskCoreApi = {
  list: async (params?: TaskFilterParams, signal?: AbortSignal): Promise<TaskListResponse> => {
    const res = await request<TaskListResponse>(`/tasks${buildQuery({ ...params })}`, { signal });
    return {
      ...res,
      tasks: asArray(res?.tasks).map(normalizeTask),
    };
  },

  board: async (
    params?: TaskFilterParams,
    signal?: AbortSignal
  ): Promise<Record<string, BoardColumnResponse>> => {
    const res = await request<Record<string, BoardColumnResponse> | null>(
      `/tasks/board${buildQuery({ ...params })}`,
      { signal }
    );
    const normalized: Record<string, BoardColumnResponse> = {};
    if (res) {
      Object.entries(res).forEach(([status, col]) => {
        const key = status.toLowerCase().trim();
        const tasks = asArray(col?.tasks).map(normalizeTask);
        if (normalized[key]) {
          normalized[key] = {
            ...normalized[key],
            tasks: [...normalized[key].tasks, ...tasks],
            total: (normalized[key].total || 0) + (col?.total ?? tasks.length),
          };
        } else {
          normalized[key] = {
            ...col,
            tasks,
          };
        }
      });
    }
    return normalized;
  },

  jumpList: async (
    search?: string,
    product_id?: number | string,
    signal?: AbortSignal,
    opts?: { status?: string; page?: number; limit?: number }
  ): Promise<{ tasks: TaskJumpItem[]; total?: number }> => {
    const statusParam = opts?.status && opts.status !== 'all' ? opts.status : undefined;
    const res = await request<{ tasks?: TaskJumpItem[]; total?: number } | TaskJumpItem[] | null>(
      `/tasks/jump-list${buildQuery({
        search,
        product_id,
        status: statusParam,
        page: opts?.page ?? 1,
        limit: opts?.limit ?? 100,
      })}`,
      { signal }
    );
    if (Array.isArray(res)) return { tasks: res, total: res.length };
    const tasks = asArray(res?.tasks);
    return { tasks, total: res?.total ?? tasks.length };
  },

  get: async (id: number, signal?: AbortSignal): Promise<TaskResponse> => {
    return normalizeTask(await request<TaskResponse>(`/tasks/${id}`, { signal }));
  },

  create: async (payload: CreateTaskPayload): Promise<TaskResponse> => {
    const { prds, due_date, ...rest } = payload;
    const normalizedDate = normalizeDueDateForApi(due_date);
    const bePayload = {
      ...rest,
      ...(normalizedDate ? { due_date: normalizedDate } : {}),
    };
    const created = normalizeTask(
      await request<TaskResponse>('/tasks', { method: 'POST', body: JSON.stringify(bePayload) })
    );

    if (prds && prds.length > 0) {
      await Promise.allSettled(prds.map((p) => taskRelationsApi.linkPrd(created.id, p.id)));
    }
    return created;
  },

  updateStatus: async (id: number, status: string) =>
    request<null>(`/tasks/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  reorder: async (orders: { id: number; order_index: number }[]) =>
    request<null>('/tasks/reorder', {
      method: 'PUT',
      body: JSON.stringify({ orders }),
    }),

  update: async (
    id: number,
    payload: Omit<UpdateTaskPayload, 'assignees'> &
      Partial<Omit<TaskResponse, 'assignees'>> & {
        assignees?: (TaskResponse['assignees'] extends (infer U)[] | undefined
          ? U | { user_id: number; points: number }
          : { user_id: number; points: number })[];
      }
  ) => {
    const beBody: Record<string, unknown> = {};
    if (payload.product_id !== undefined) beBody.product_id = payload.product_id;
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

    return normalizeTask(
      await request<TaskResponse>(`/tasks/${id}`, {
        method: 'PUT',
        body: JSON.stringify(beBody),
      })
    );
  },

  delete: async (id: number) => request<null>(`/tasks/${id}`, { method: 'DELETE' }),

  exportExcel: async (params?: Record<string, string | number | undefined>) => {
    await downloadBlob(`/tasks/export${buildQuery(params)}`, 'tasks-export.xlsx');
  },

  /** @deprecated Prefer `exportExcel()` which sends Bearer JWT */
  exportUrl: (params?: Record<string, string | number | undefined>) =>
    `${API_BASE_URL}/tasks/export${buildQuery(params)}`,

  linkPreview: async (
    url: string,
    signal?: AbortSignal
  ): Promise<{ url: string; title: string }> =>
    request<{ url: string; title: string }>(`/link-preview${buildQuery({ url })}`, { signal }),
};
