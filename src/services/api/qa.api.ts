import type { MasterTestCaseModule, MasterTestCaseResponse } from '@/types';
import { API_BASE_URL, buildQuery, downloadBlob, request, uploadFile } from '@/services/http';
import { asArray } from './normalizers';

export const qaApi = {
  listModules: async (
    product_id?: string | number,
    signal?: AbortSignal
  ): Promise<MasterTestCaseModule[]> =>
    asArray(
      await request<MasterTestCaseModule[] | null>(
        `/master-test-case-modules${buildQuery({ product_id })}`,
        { signal }
      )
    ),

  createModule: async (payload: { name: string; product_id?: number | null }) =>
    request<MasterTestCaseModule>('/master-test-case-modules', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateModule: async (id: number, payload: { name: string; product_id?: number | null }) =>
    request<MasterTestCaseModule>(`/master-test-case-modules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteModule: async (id: number) =>
    request<null>(`/master-test-case-modules/${id}`, { method: 'DELETE' }),

  listMaster: async (
    params?: {
      search?: string;
      module?: string;
      priority?: string;
      behavior?: string;
      product_id?: string | number;
      page?: number;
      limit?: number;
    },
    signal?: AbortSignal
  ): Promise<{ items: MasterTestCaseResponse[]; total: number; page: number; total_pages: number }> => {
    const res = await request<{
      items: MasterTestCaseResponse[];
      total: number;
      page: number;
      total_pages: number;
    }>(`/master-test-cases${buildQuery({ ...params })}`, { signal });
    return { ...res, items: asArray(res?.items) };
  },

  getMaster: async (id: number, signal?: AbortSignal): Promise<MasterTestCaseResponse> =>
    request<MasterTestCaseResponse>(`/master-test-cases/${id}`, { signal }),

  createMaster: async (payload: {
    module_id: number;
    module_name?: string;
    product_id?: number | null;
    title: string;
    description?: string;
    preconditions?: string;
    type?: string;
    priority?: string;
    behavior?: string;
    estimate?: string;
    steps_content?: string;
    expected_result?: string;
  }) =>
    request<MasterTestCaseResponse>('/master-test-cases', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateMaster: async (
    id: number,
    payload: Partial<{
      module_id: number;
      module_name: string;
      product_id: number | null;
      title: string;
      description: string;
      preconditions: string;
      type: string;
      priority: string;
      behavior: string;
      estimate: string;
      steps_content: string;
      expected_result: string;
    }>
  ) =>
    request<MasterTestCaseResponse>(`/master-test-cases/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteMaster: async (id: number) =>
    request<null>(`/master-test-cases/${id}`, { method: 'DELETE' }),

  importMasterExcel: async (file: File, productId?: number) => {
    const fd = new FormData();
    fd.append('file', file);
    if (productId) fd.append('product_id', String(productId));
    return uploadFile<{ imported?: number }>('/master-test-cases/import', fd);
  },

  exportExcel: async (params?: { product_id?: string | number; search?: string }) => {
    await downloadBlob(
      `/master-test-cases/export${buildQuery({ ...params })}`,
      'master-test-cases.xlsx'
    );
  },

  downloadTemplate: async () => {
    await downloadBlob('/master-test-cases/template', 'master-test-cases-template.xlsx');
  },

  /** @deprecated Prefer `exportExcel()` which sends Bearer JWT */
  exportUrl: `${API_BASE_URL}/master-test-cases/export`,
  /** @deprecated Prefer `downloadTemplate()` which sends Bearer JWT */
  templateUrl: `${API_BASE_URL}/master-test-cases/template`,
};
