import type { CalendarEventResponse } from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray } from './normalizers';

export interface CalendarEventPayload {
  title: string;
  event_type: string;
  start_date: string;
  end_date: string;
  all_day?: boolean;
  event_url?: string;
  location?: string;
  description?: string;
  guests?: number[];
}

function normalizeCalendarEvent(ev: CalendarEventResponse): CalendarEventResponse {
  return {
    ...ev,
    extendedProps: {
      ...ev.extendedProps,
      guests: asArray(ev.extendedProps?.guests),
      guest_users: asArray(ev.extendedProps?.guest_users),
    },
  };
}

export const calendarApi = {
  list: async (calendars?: string[], signal?: AbortSignal): Promise<CalendarEventResponse[]> => {
    const res = await request<CalendarEventResponse[] | null>(
      `/calendar-events${buildQuery({ calendars: calendars?.join(',') })}`,
      { rawJson: true, signal }
    );
    return asArray(res).map(normalizeCalendarEvent);
  },

  create: async (payload: CalendarEventPayload): Promise<CalendarEventResponse> =>
    normalizeCalendarEvent(
      await request<CalendarEventResponse>('/calendar-events', {
        method: 'POST',
        rawJson: true,
        body: JSON.stringify(payload),
      })
    ),

  update: async (id: number, payload: CalendarEventPayload): Promise<CalendarEventResponse> =>
    normalizeCalendarEvent(
      await request<CalendarEventResponse>(`/calendar-events/${id}`, {
        method: 'PUT',
        rawJson: true,
        body: JSON.stringify(payload),
      })
    ),

  delete: async (id: number) => request<null>(`/calendar-events/${id}`, { method: 'DELETE' }),
};
