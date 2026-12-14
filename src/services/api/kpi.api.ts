import type { KPIDashboardResponse } from '@/types';
import { request } from '@/services/http';
import { asArray } from './normalizers';
import { isMarketingPreviewMode, marketingPreviewStore } from './marketingPreviewStore';

export const kpiApi = {
  getDashboard: async (signal?: AbortSignal): Promise<KPIDashboardResponse> => {
    if (isMarketingPreviewMode()) return marketingPreviewStore.getDashboard();
    const res = await request<KPIDashboardResponse>('/kpi/dashboard', { signal });
    return {
      ...res,
      active_sprints: asArray(res.active_sprints),
      engineers: asArray(res.engineers),
      product_stats: asArray(res.product_stats),
      daily_log_feed: asArray(res.daily_log_feed),
      urgent_tasks: asArray(res.urgent_tasks).map((t) => ({
        ...t,
        task_id: t.task_id ?? 0,
        is_subtask: Boolean(t.is_subtask),
        parent_task_id: t.parent_task_id ?? 0,
      })),
      stale_tasks: asArray(res.stale_tasks).map((t) => ({
        ...t,
        task_id: t.task_id ?? 0,
        is_subtask: Boolean(t.is_subtask),
        parent_task_id: t.parent_task_id ?? 0,
      })),
    };
  },
};
