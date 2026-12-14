import type {
  DailyLogFeedResponse,
  DailyLogResponse,
  MyActiveSprintResponse,
} from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray } from './normalizers';

export const dailyLogApi = {
  myTasks: async (signal?: AbortSignal): Promise<MyActiveSprintResponse[]> => {
    const res = await request<MyActiveSprintResponse[] | null>('/daily-log/my-tasks', { signal });
    return asArray(res).map((sprint) => ({
      ...sprint,
      tasks: asArray(sprint.tasks),
    }));
  },

  getByDate: async (date: string, signal?: AbortSignal): Promise<DailyLogResponse | null> => {
    const res = await request<DailyLogResponse | null>(`/daily-log${buildQuery({ date })}`, {
      signal,
    });
    if (!res) return null;
    return {
      ...res,
      items: asArray(res.items),
    };
  },

  submit: async (payload: {
    log_date: string;
    items: { sprint_id: number; task_ids: (number | string)[] }[];
    notes: string;
  }): Promise<DailyLogResponse> =>
    request<DailyLogResponse>('/daily-log', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  feed: async (
    params?: {
      date?: string;
      role?: string;
      search?: string;
      offset?: number;
      limit?: number;
      created_by_user_id?: number;
    },
    signal?: AbortSignal
  ): Promise<DailyLogFeedResponse> => {
    const res = await request<DailyLogFeedResponse>(`/daily-log/feed${buildQuery({ ...params })}`, {
      signal,
    });
    return {
      ...res,
      feed: asArray(res?.feed),
    };
  },

  history: async (
    params?: { start_date?: string; end_date?: string; page?: number; limit?: number },
    signal?: AbortSignal
  ): Promise<DailyLogResponse[]> => {
    const res = await request<DailyLogResponse[] | { logs?: DailyLogResponse[] } | null>(
      `/daily-log/history${buildQuery({ ...params })}`,
      { signal }
    );
    if (Array.isArray(res)) return res;
    return asArray(res?.logs);
  },

  userHistory: async (
    params: { user_id: number; start_date?: string; end_date?: string; page?: number; limit?: number },
    signal?: AbortSignal
  ): Promise<DailyLogResponse[]> => {
    const res = await request<DailyLogResponse[] | { logs?: DailyLogResponse[] } | null>(
      `/daily-log/user-history${buildQuery({ ...params })}`,
      { signal }
    );
    if (Array.isArray(res)) return res;
    return asArray(res?.logs);
  },
};
