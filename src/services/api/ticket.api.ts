import type { TicketResponse, TrackTicketResponse } from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray } from './normalizers';

export const ticketApi = {
  list: async (
    params?: {
      search?: string;
      status?: string;
      priority?: string;
      department?: string;
      category?: string;
      product_id?: string | number;
      page?: number;
      limit?: number;
    },
    signal?: AbortSignal
  ): Promise<{ items: TicketResponse[]; total: number; page: number; limit: number }> => {
    const res = await request<{
      items: TicketResponse[];
      total: number;
      page: number;
      limit: number;
    }>(`/tickets${buildQuery({ ...params })}`, { signal });
    return {
      ...res,
      items: asArray(res?.items).map((t) => ({
        ...t,
        attachments: asArray(t.attachments),
        resolution_notes: t.resolution_notes ?? '',
      })),
    };
  },

  convertToTask: async (id: number) =>
    request<null>(`/tickets/${id}/convert-to-task`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  update: async (
    id: number,
    payload: {
      status?: string;
      severity?: string;
      category?: string;
      priority?: string;
      product_id?: number | null;
      resolution_notes?: string;
    }
  ) =>
    request<TicketResponse>(`/tickets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  get: async (id: number, signal?: AbortSignal): Promise<TicketResponse> =>
    request<TicketResponse>(`/tickets/${id}`, { signal }),

  delete: async (id: number) => request<null>(`/tickets/${id}`, { method: 'DELETE' }),

  submitPublic: async (payload: {
    reporter_name: string;
    reporter_email: string;
    reporter_department: string;
    product_id?: number | null;
    category: string;
    priority: string;
    title: string;
    description: string;
    attachments?: string[];
    trap_website?: string;
  }): Promise<TicketResponse> =>
    request<TicketResponse>('/public/tickets', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ ...payload, trap_website: payload.trap_website ?? '' }),
    }),

  trackPublic: async (code: string, signal?: AbortSignal): Promise<TrackTicketResponse> => {
    const normalizedCode = code.trim().toUpperCase();
    return request<TrackTicketResponse>(
      `/public/tickets/track${buildQuery({ code: normalizedCode })}`,
      {
        skipAuth: true,
        signal,
      }
    );
  },
};
