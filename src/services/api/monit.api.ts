import { buildQuery, request } from '@/services/http';

export interface MonitCardsParams {
  page?: number;
  data_per_page?: number;
  search?: string;
  card_status?: string;
  /** @deprecated Legacy alias mapped to `card_status` */
  status?: string;
  start_date?: string;
  end_date?: string;
}

export interface MonitTransactionsParams {
  card_id?: string;
  page?: number;
  data_per_page?: number;
  type?: string;
  status?: string;
  reference_id?: string;
  amount_specific?: string | number;
  start_date?: string;
  end_date?: string;
}

export const monitApi = {
  cards: async (
    params?: MonitCardsParams,
    signal?: AbortSignal
  ): Promise<Record<string, unknown>> => {
    const queryObj = {
      page: params?.page,
      data_per_page: params?.data_per_page,
      search: params?.search,
      card_status: params?.card_status ?? params?.status,
      start_date: params?.start_date,
      end_date: params?.end_date,
    };
    return request<Record<string, unknown>>(`/monit/cards${buildQuery(queryObj)}`, {
      rawJson: true,
      signal,
    });
  },

  cardDetail: async (cardId: string, signal?: AbortSignal): Promise<Record<string, unknown>> =>
    request<Record<string, unknown>>(`/monit/cards/${cardId}`, {
      rawJson: true,
      signal,
    }),

  transactions: async (
    params?: MonitTransactionsParams,
    signal?: AbortSignal
  ): Promise<Record<string, unknown>> =>
    request<Record<string, unknown>>(`/monit/transactions${buildQuery({ ...params })}`, {
      rawJson: true,
      signal,
    }),

  resendCallback: async (transactionData: Record<string, unknown>): Promise<unknown> =>
    request<unknown>('/monit/transactions/resend-callback', {
      method: 'POST',
      body: JSON.stringify(transactionData),
    }),
};
