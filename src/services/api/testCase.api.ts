import type { TestCaseResponse } from '@/types';
import { buildQuery, downloadBlob, request, uploadFile } from '@/services/http';
import { asArray } from './normalizers';

export interface TestCaseResultEntry {
  id: number;
  test_case_id: number;
  environment: string;
  status: string;
  elapsed?: string;
  comment?: string;
  tested_by_name?: string;
  created_at: string;
}

export interface CreateTestCasePayload {
  title: string;
  description?: string;
  preconditions?: string;
  behavior?: string;
  type?: string;
  priority?: string;
  estimate?: string;
  steps_content?: string;
  expected_result?: string;
}

export const testCaseApi = {
  listTestCases: async (
    taskId: number,
    params?: {
      status?: string;
      environment?: string;
      type?: string;
      priority?: string;
      search?: string;
      behavior?: string;
      page?: number;
      limit?: number;
    },
    signal?: AbortSignal
  ): Promise<{ items: TestCaseResponse[]; total: number }> => {
    const res = await request<
      | { items?: TestCaseResponse[]; test_cases?: TestCaseResponse[]; total?: number }
      | TestCaseResponse[]
      | null
    >(`/tasks/${taskId}/test-cases${buildQuery({ limit: 100, ...params })}`, { signal });
    if (Array.isArray(res)) return { items: res, total: res.length };
    const items = asArray(res?.items ?? res?.test_cases);
    return { items, total: res?.total ?? items.length };
  },

  listClickUpTestCases: async (
    clickupTaskId: string,
    signal?: AbortSignal
  ): Promise<{ items: TestCaseResponse[]; total: number }> => {
    const res = await request<
      | { items?: TestCaseResponse[]; test_cases?: TestCaseResponse[]; total?: number }
      | TestCaseResponse[]
      | null
    >(`/test-cases${buildQuery({ clickup_task_id: clickupTaskId })}`, { signal });
    if (Array.isArray(res)) return { items: res, total: res.length };
    const items = asArray(res?.items ?? res?.test_cases);
    return { items, total: res?.total ?? items.length };
  },

  getTestCase: async (id: number, signal?: AbortSignal): Promise<TestCaseResponse> =>
    request<TestCaseResponse>(`/test-cases/${id}`, { signal }),

  createTestCase: async (
    taskId: number,
    payload: CreateTestCasePayload
  ): Promise<TestCaseResponse> =>
    request<TestCaseResponse>(`/tasks/${taskId}/test-cases`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createClickUpTestCase: async (
    payload: CreateTestCasePayload & { clickup_task_id: string }
  ): Promise<TestCaseResponse> =>
    request<TestCaseResponse>('/test-cases', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateTestCase: async (id: number, payload: Partial<TestCaseResponse>) =>
    request<TestCaseResponse>(`/test-cases/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteTestCase: async (id: number) => request<null>(`/test-cases/${id}`, { method: 'DELETE' }),

  batchDeleteTestCases: async (
    ids: number[]
  ): Promise<{ deleted_count: number; skipped_count: number }> => {
    const res = await request<{ deleted_count?: number; skipped_count?: number } | null>(
      '/test-cases/batch-delete',
      {
        method: 'POST',
        body: JSON.stringify({ ids }),
      }
    );
    return {
      deleted_count: res?.deleted_count ?? ids.length,
      skipped_count: res?.skipped_count ?? 0,
    };
  },

  importTaskTestCases: async (taskId: number, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return uploadFile<{ imported?: number }>(`/tasks/${taskId}/test-cases/import`, fd);
  },

  importClickUpTestCases: async (clickupTaskId: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('clickup_task_id', clickupTaskId);
    return uploadFile<{ imported?: number }>('/test-cases/import', fd);
  },

  downloadTaskTestCaseTemplate: async () => {
    await downloadBlob('/test-cases/template', 'test-cases-template.xlsx');
  },

  listTestResults: async (
    tcId: number,
    signalOrEnv?: AbortSignal | string,
    maybeSignal?: AbortSignal
  ): Promise<TestCaseResultEntry[]> => {
    const environment = typeof signalOrEnv === 'string' ? signalOrEnv : undefined;
    const signal = typeof signalOrEnv === 'string' ? maybeSignal : signalOrEnv;
    return asArray(
      await request<TestCaseResultEntry[] | null>(
        `/test-cases/${tcId}/results${buildQuery({ environment })}`,
        { signal }
      )
    );
  },

  addTestResult: async (
    tcId: number,
    payload: { environment: string; status: string; elapsed?: string; comment?: string }
  ): Promise<TestCaseResultEntry | null> =>
    request<TestCaseResultEntry | null>(`/test-cases/${tcId}/results`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
