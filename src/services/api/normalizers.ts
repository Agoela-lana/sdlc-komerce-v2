import type {
  BugStatsResponse,
  QaTestStatsResponse,
  TaskActivityResponse,
  TaskMergeRequestResponse,
  TaskResponse,
  UserBrief,
} from '@/types';

export function asArray<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

export function parseJsonOrArray<T>(value: T[] | string | null | undefined): T[] {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function normalizeTestStats(raw: unknown): QaTestStatsResponse {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as {
    stats?: Partial<QaTestStatsResponse>;
    task_groups?: unknown[];
  } & Partial<QaTestStatsResponse>;
  const s = obj.stats ?? obj;
  return {
    total: Number(s.total ?? 0),
    passed: Number(s.passed ?? 0),
    failed: Number(s.failed ?? 0),
    untested: Number(s.untested ?? 0),
    blocked: Number(s.blocked ?? 0),
    retest: Number(s.retest ?? 0),
    task_groups: asArray(obj.task_groups),
    by_environment: obj.by_environment,
  };
}

export function normalizeBugStats(raw: unknown): BugStatsResponse {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as {
    stats?: Partial<BugStatsResponse>;
    task_groups?: unknown[];
  } & Partial<BugStatsResponse>;
  const s = obj.stats ?? obj;
  const fixed = Number(s.fixed ?? 0);
  const closed = Number(s.closed ?? 0);
  return {
    total: Number(s.total ?? 0),
    open: Number(s.open ?? 0),
    fixing: Number(s.fixing ?? 0),
    fixed,
    closed,
    notes: Number(s.notes ?? 0),
    resolved: Number(s.resolved ?? fixed + closed),
    task_groups: asArray(obj.task_groups),
    by_severity: obj.by_severity,
    by_category: obj.by_category,
  };
}

/**
 * Backend Go parses due_date strictly as "2006-01-02" and clears it when "".
 * Sending `null` leaves Go's `*string` nil (no-op), and RFC3339 fails parsing.
 */
export function normalizeDueDateForApi(value: string | null | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (value === null || value.trim() === '') return '';
  const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : value.trim();
}

export function normalizeActivity(raw: TaskActivityResponse): TaskActivityResponse {
  const userObj: UserBrief | null =
    raw.user ??
    (raw.user_name
      ? { id: raw.user_id ?? 0, name: raw.user_name, profile_picture: raw.profile_picture }
      : null);

  return {
    ...raw,
    user: userObj,
    user_id: userObj?.id ?? raw.user_id ?? 0,
    user_name: userObj?.name ?? raw.user_name ?? 'System',
    profile_picture: userObj?.profile_picture ?? raw.profile_picture,
    content: raw.content ?? '',
  };
}

export function normalizeMergeRequest(mr: TaskMergeRequestResponse): TaskMergeRequestResponse {
  const status = mr.status || mr.state || 'opened';
  return {
    ...mr,
    status,
    state: status,
  };
}

export function normalizeTask(raw: TaskResponse): TaskResponse {
  const creatorObj =
    raw.created_by && typeof raw.created_by === 'object' ? (raw.created_by as UserBrief) : null;

  return {
    ...raw,
    created_by_name: creatorObj?.name ?? raw.created_by_name,
    assignees: asArray(raw.assignees),
    watchers: asArray(raw.watchers),
    tags: asArray(raw.tags),
    subtasks: asArray(raw.subtasks).map((sub) => ({
      ...sub,
      assignees: asArray(sub.assignees),
      watchers: asArray(sub.watchers),
      tags: asArray(sub.tags),
      sprints: asArray(sub.sprints),
    })),
    sprints: asArray(raw.sprints),
    prds: asArray(raw.prds),
    git_links: asArray(raw.git_links),
    merge_requests: asArray(raw.merge_requests).map(normalizeMergeRequest),
  };
}
