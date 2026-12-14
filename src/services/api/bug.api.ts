import type { BugResponse, CreateBugPayload } from '@/types';
import { request } from '@/services/http';
import { asArray } from './normalizers';

const VALID_BUG_CATEGORIES = new Set(['frontend', 'backend', 'all', 'other']);
const VALID_BUG_SEVERITIES = new Set(['critical', 'major', 'minor', 'trivial']);

function normalizeBugCategory(raw?: string | null): string {
  const lower = (raw || '').trim().toLowerCase();
  return VALID_BUG_CATEGORIES.has(lower) ? lower : 'other';
}

function normalizeBugSeverity(raw?: string | null): string {
  const lower = (raw || '').trim().toLowerCase();
  if (lower === 'normal' || lower === 'medium') return 'minor';
  if (lower === 'high' || lower === 'urgent') return 'major';
  if (lower === 'low') return 'trivial';
  return VALID_BUG_SEVERITIES.has(lower) ? lower : 'minor';
}

export const bugApi = {
  listBugs: async (taskId: number, signal?: AbortSignal): Promise<BugResponse[]> =>
    asArray(await request<BugResponse[] | null>(`/bugs/task/${taskId}`, { signal })),

  createBug: async (
    payload: Omit<CreateBugPayload, 'category' | 'severity'> & {
      task_id?: number;
      clickup_task_id?: string;
      category?: string | null;
      severity?: string | null;
    }
  ): Promise<BugResponse> => {
    const normalizedPayload: CreateBugPayload = {
      ...payload,
      category: normalizeBugCategory(payload.category),
      severity: normalizeBugSeverity(payload.severity),
      environment: payload.environment || 'development',
      documentation_links: payload.documentation_links ?? [],
    };
    return request<BugResponse>('/bugs', {
      method: 'POST',
      body: JSON.stringify(normalizedPayload),
    });
  },

  updateBug: async (
    bugId: number,
    payload: {
      title?: string;
      description?: string;
      status?: string;
      category?: string;
      severity?: string;
      environment?: string;
      subtask_ids?: number[];
      test_case_id?: number | null;
      documentation_links?: string[];
    }
  ) => {
    const beBody: Record<string, unknown> = { ...payload };
    if (payload.category !== undefined) {
      beBody.category = normalizeBugCategory(payload.category);
    }
    if (payload.severity !== undefined) {
      beBody.severity = normalizeBugSeverity(payload.severity);
    }
    if (payload.test_case_id === null) {
      beBody.test_case_id = 0;
    }
    return request<null>(`/bugs/${bugId}`, { method: 'PUT', body: JSON.stringify(beBody) });
  },

  deleteBug: async (bugId: number) => request<null>(`/bugs/${bugId}`, { method: 'DELETE' }),
};
