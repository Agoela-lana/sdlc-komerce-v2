import type { MongoLogListResponse } from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray } from './normalizers';

export const mongologApi = {
  collections: async (signal?: AbortSignal): Promise<string[]> =>
    asArray(await request<string[] | null>('/mongologs/collections', { signal })),

  logs: async (
    params: {
      collection: string;
      search?: string;
      search_field?: string;
      level?: string;
      start_date?: string;
      end_date?: string;
      page?: number;
      limit?: number;
    },
    signal?: AbortSignal
  ): Promise<MongoLogListResponse> => {
    const res = await request<MongoLogListResponse>(`/mongologs/logs${buildQuery({ ...params })}`, {
      signal,
    });
    return {
      ...res,
      items: asArray(res?.items),
    };
  },
};
