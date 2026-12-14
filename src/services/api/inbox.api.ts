import type { InboxListResponse } from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray, normalizeActivity } from './normalizers';
import { isMarketingPreviewMode } from './marketingPreviewStore';

export const inboxApi = {
  list: async (
    params?: { type?: 'primary' | 'other'; is_cleared?: boolean; page?: number; limit?: number },
    signal?: AbortSignal
  ): Promise<InboxListResponse> => {
    const res = await request<InboxListResponse>(`/inboxes${buildQuery({ ...params })}`, {
      signal,
    });
    return {
      ...res,
      inboxes: asArray(res?.inboxes).map((item) => ({
        ...item,
        activity: item.activity ? normalizeActivity(item.activity) : undefined,
      })),
    };
  },

  unreadCounts: async (
    signal?: AbortSignal
  ): Promise<{ total_unread: number; primary_unread: number; other_unread: number }> =>
    isMarketingPreviewMode()
      ? { total_unread: 0, primary_unread: 0, other_unread: 0 }
      : request<{ total_unread: number; primary_unread: number; other_unread: number }>(
          '/inboxes/unread-counts',
          { signal }
        ),

  markRead: async (id: number) => request<null>(`/inboxes/${id}/read`, { method: 'PUT' }),

  markAllRead: async (type?: 'primary' | 'other') =>
    request<null>(`/inboxes/read-all${buildQuery({ type })}`, { method: 'PUT' }),

  clear: async (id: number) => request<null>(`/inboxes/${id}/clear`, { method: 'PUT' }),

  clearAll: async (type?: 'primary' | 'other') =>
    request<null>(`/inboxes/clear-all${buildQuery({ type })}`, { method: 'PUT' }),
};
