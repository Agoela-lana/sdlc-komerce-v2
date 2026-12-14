import { buildQuery, request } from '@/services/http';

export interface XenditListParams {
  search?: string;
  status?: string;
  user_id?: string | number;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
}

export interface XenditQrListParams {
  search?: string;
  status_active?: string;
  status_payment?: string;
  user_id?: string | number;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
}

export const xenditApi = {
  invoices: async (
    params?: XenditListParams,
    signal?: AbortSignal
  ): Promise<Record<string, unknown>> =>
    request<Record<string, unknown>>(`/xendit/invoices${buildQuery({ ...params })}`, {
      rawJson: true,
      signal,
    }),

  invoiceDetail: async (id: string | number, signal?: AbortSignal) =>
    request<Record<string, unknown>>(`/xendit/invoices/${id}`, { rawJson: true, signal }),

  invoiceXenditDetail: async (xenditId: string, signal?: AbortSignal) =>
    request<Record<string, unknown>>(`/xendit/invoices/xendit-detail/${xenditId}`, {
      rawJson: true,
      signal,
    }),

  disbursements: async (
    params?: XenditListParams,
    signal?: AbortSignal
  ): Promise<Record<string, unknown>> =>
    request<Record<string, unknown>>(`/xendit/disbursements${buildQuery({ ...params })}`, {
      rawJson: true,
      signal,
    }),

  disbursementDetail: async (id: string | number, signal?: AbortSignal) =>
    request<Record<string, unknown>>(`/xendit/disbursements/${id}`, {
      rawJson: true,
      signal,
    }),

  disbursementXenditDetail: async (xenditId: string, signal?: AbortSignal) =>
    request<Record<string, unknown>>(`/xendit/disbursements/xendit-detail/${xenditId}`, {
      rawJson: true,
      signal,
    }),

  qrcodes: async (
    params?: XenditQrListParams,
    signal?: AbortSignal
  ): Promise<Record<string, unknown>> =>
    request<Record<string, unknown>>(`/xendit/qrcodes${buildQuery({ ...params })}`, {
      rawJson: true,
      signal,
    }),

  qrcodeDetail: async (id: string | number, signal?: AbortSignal) =>
    request<Record<string, unknown>>(`/xendit/qrcodes/${id}`, { rawJson: true, signal }),

  qrcodeXenditDetail: async (xenditId: string, signal?: AbortSignal) =>
    request<Record<string, unknown>>(`/xendit/qrcodes/xendit-detail/${xenditId}`, {
      rawJson: true,
      signal,
    }),
};
