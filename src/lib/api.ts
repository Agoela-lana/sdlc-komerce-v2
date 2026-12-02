import type {
  APIResponse,
  BoardColumnResponse,
  BugResponse,
  CalendarEventResponse,
  ClickUpSprintResponse,
  DailyLogFeedResponse,
  DailyLogResponse,
  DeploymentDetailResponse,
  InboxListResponse,
  IncidentResponse,
  IncidentStatsResponse,
  InternalSprintResponse,
  KPIDashboardResponse,
  LoginResponse,
  MasterTestCaseModule,
  MasterTestCaseResponse,
  MongoLogListResponse,
  MyActiveSprintResponse,
  PaginatedDeploymentResponse,
  PaginatedInternalSprintResponse,
  PaginatedTeamPerformanceResponse,
  PaginatedUserPerformanceTasksResponse,
  PrdListResponse,
  PrdResponse,
  ProductResponse,
  ProductStatusResponse,
  RoadmapQuarterGroup,
  RoleResponse,
  TagResponse,
  TaskActivityResponse,
  TaskJumpItem,
  TaskListResponse,
  TaskResponse,
  TestCaseResponse,
  TicketResponse,
  TrackTicketResponse,
  UserPerformanceDetailResponse,
  UserResponse,
} from '../types/api';
import {
  DEMO_ACTIVITIES,
  DEMO_CALENDAR_EVENTS,
  DEMO_CLICKUP_SPRINTS,
  DEMO_DAILY_LOG_FEED,
  DEMO_DAILY_LOG_TODAY,
  DEMO_DASHBOARD,
  DEMO_DEPLOYMENTS,
  DEMO_INBOX,
  DEMO_INCIDENTS,
  DEMO_INCIDENT_STATS,
  DEMO_INTERNAL_SPRINTS,
  DEMO_MASTER_TEST_CASES,
  DEMO_MONGOLOGS,
  DEMO_MY_ACTIVE_SPRINTS,
  DEMO_PERFORMANCE_DETAIL,
  DEMO_PERFORMANCE_LIST,
  DEMO_PRDS,
  DEMO_PRODUCTS,
  DEMO_PRODUCT_STATUSES,
  DEMO_ROADMAP,
  DEMO_ROLES,
  DEMO_TAGS,
  DEMO_TASKS,
  DEMO_TASK_BUGS,
  DEMO_TASK_TEST_CASES,
  DEMO_TC_MODULES,
  DEMO_TICKETS,
  DEMO_USERS,
} from './demoData';
import { DEFAULT_TASK_STATUSES } from './status';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string) || '/api/v1';

export const TOKEN_KEY = 'kpi_auth_token';
export const DEMO_MODE_KEY = 'kpi_demo_mode';
export const DEMO_ROLE_KEY = 'kpi_demo_role';

export function isDemoMode(): boolean {
  return localStorage.getItem(DEMO_MODE_KEY) === 'true';
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

// Mutable in-memory demo store for interactive preview mode
const demoStore = {
  tasks: structuredClone(DEMO_TASKS),
  activities: structuredClone(DEMO_ACTIVITIES),
  deployments: structuredClone(DEMO_DEPLOYMENTS),
  incidents: structuredClone(DEMO_INCIDENTS),
  tickets: structuredClone(DEMO_TICKETS),
  prds: structuredClone(DEMO_PRDS),
  roadmap: structuredClone(DEMO_ROADMAP),
  sprints: structuredClone(DEMO_INTERNAL_SPRINTS),
  calendar: structuredClone(DEMO_CALENDAR_EVENTS),
  inbox: structuredClone(DEMO_INBOX),
  dailyLog: structuredClone(DEMO_DAILY_LOG_TODAY),
  products: structuredClone(DEMO_PRODUCTS),
  users: structuredClone(DEMO_USERS),
  roles: structuredClone(DEMO_ROLES),
  masterTCs: structuredClone(DEMO_MASTER_TEST_CASES),
  taskTCs: structuredClone(DEMO_TASK_TEST_CASES),
  taskBugs: structuredClone(DEMO_TASK_BUGS),
  productStatuses: structuredClone(DEMO_PRODUCT_STATUSES),
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

function buildQuery(params?: Record<string, string | number | boolean | undefined | null>): string {
  if (!params) return '';
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.set(k, String(v));
    }
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
}

async function request<T>(
  path: string,
  options: RequestInit & { rawJson?: boolean; skipAuth?: boolean } = {}
): Promise<T> {
  const { rawJson, skipAuth, headers: customHeaders, ...rest } = options;
  const headers: Record<string, string> = {
    ...(customHeaders as Record<string, string>),
  };
  if (!(rest.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (!skipAuth) {
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
  });

  if (res.status === 401 && !skipAuth) {
    localStorage.removeItem(TOKEN_KEY);
    if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/public')) {
      window.location.href = '/login';
    }
  }

  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    if (!res.ok) throw new ApiError(text || `Request failed (${res.status})`, res.status);
    return text as unknown as T;
  }

  if (!res.ok) {
    const env = parsed as APIResponse<unknown> | null;
    throw new ApiError(env?.meta?.message || `Request failed (${res.status})`, res.status);
  }

  if (rawJson) {
    return parsed as T;
  }

  const envelope = parsed as APIResponse<T>;
  return envelope.data;
}

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password }),
    }),
  me: async (): Promise<UserResponse> => {
    if (isDemoMode()) {
      const rolePref = localStorage.getItem(DEMO_ROLE_KEY) || 'Lead';
      const matched = demoStore.users.find((u) => u.role_name === rolePref) || demoStore.users[0];
      return matched;
    }
    return request<UserResponse>('/auth/me');
  },
  googleLoginUrl: `${API_BASE_URL}/auth/google/login`,
  clickupLoginUrl: `${API_BASE_URL}/auth/clickup/login`,
};

// ── KPI Dashboard ────────────────────────────────────────────────────────────
export const kpiApi = {
  getDashboard: async (): Promise<KPIDashboardResponse> => {
    if (isDemoMode()) {
      const role = localStorage.getItem(DEMO_ROLE_KEY) || 'Lead';
      const user = demoStore.users.find((u) => u.role_name === role) || demoStore.users[0];
      const base = structuredClone(DEMO_DASHBOARD);
      base.user_name = user.name;
      base.user_role = user.role_name;
      if (['Backend', 'Frontend', 'Mobile', 'Quality Assurance'].includes(role)) {
        const eng = base.engineers.find((e) => e.id === user.id) || base.engineers[0];
        base.my_performance = {
          sprint_count: 4,
          active_sprint_count: 1,
          total_tasks: eng.total_tasks,
          completed_tasks: Math.max(1, eng.total_tasks - 3),
          total_points: eng.total_points,
          active_points: eng.active_points,
          completed_points: eng.completed_points,
          target_point: eng.target_point,
          average_sprint_score: eng.average_sprint_score,
          capaian_point_pct: eng.capaian_point_pct,
          result_score: eng.result_score,
        };
        base.engineers = [];
        base.product_stats = [];
        base.daily_log_feed = [];
        base.pm_metrics = null;
      } else if (role === 'Product Manager') {
        base.engineers = [];
        base.product_stats = [];
      } else {
        base.pm_metrics = null;
      }
      return base;
    }
    return request<KPIDashboardResponse>('/kpi/dashboard');
  },
};

// ── Performance ──────────────────────────────────────────────────────────────
export const performanceApi = {
  list: async (params: { quarter: number; year: number; role?: string; search?: string; page?: number; limit?: number }): Promise<PaginatedTeamPerformanceResponse> => {
    if (isDemoMode()) {
      let rows = [...DEMO_PERFORMANCE_LIST];
      if (params.role) rows = rows.filter((r) => r.role.toLowerCase().includes(params.role!.toLowerCase()));
      if (params.search) rows = rows.filter((r) => r.username.toLowerCase().includes(params.search!.toLowerCase()));
      return { performances: rows, total: rows.length, page: 1, limit: 20, total_pages: 1 };
    }
    return request<PaginatedTeamPerformanceResponse>(`/team-performance${buildQuery(params)}`);
  },
  detail: async (userId: number, quarter: number, year: number): Promise<UserPerformanceDetailResponse> => {
    if (isDemoMode()) return DEMO_PERFORMANCE_DETAIL(userId);
    return request<UserPerformanceDetailResponse>(`/team-performance/${userId}${buildQuery({ quarter, year })}`);
  },
  tasks: async (userId: number, params: { quarter: number; year: number; status_filter?: string; search?: string }): Promise<PaginatedUserPerformanceTasksResponse> => {
    if (isDemoMode()) {
      const assigned = demoStore.tasks.filter((t) => t.assignees?.some((a) => a.user_id === userId));
      const grouped = new Map<string, TaskResponse[]>();
      assigned.forEach((t) => {
        const list = grouped.get(t.status) || [];
        list.push(t);
        grouped.set(t.status, list);
      });
      return {
        groups: Array.from(grouped.entries()).map(([status, tasks]) => ({
          status,
          total: tasks.length,
          page: 1,
          limit: 50,
          total_pages: 1,
          tasks,
        })),
        total: assigned.length,
        page: 1,
        limit: 50,
        total_pages: 1,
      };
    }
    return request<PaginatedUserPerformanceTasksResponse>(`/team-performance/${userId}/tasks${buildQuery(params)}`);
  },
  sync: async (userId: number) => {
    if (isDemoMode()) return null;
    return request<null>(`/team-performance/${userId}/sync`, { method: 'POST' });
  },
};

// ── Products & Statuses ──────────────────────────────────────────────────────
export const productApi = {
  list: async (): Promise<ProductResponse[]> => {
    if (isDemoMode()) return demoStore.products;
    return request<ProductResponse[]>('/products');
  },
  listPublic: async (): Promise<ProductResponse[]> => {
    if (isDemoMode()) return demoStore.products;
    return request<ProductResponse[]>('/public/products', { skipAuth: true });
  },
  create: async (payload: { name: string; logo?: string }) => {
    if (isDemoMode()) {
      demoStore.products.push({ id: Date.now(), name: payload.name, logo: payload.logo || '' });
      return null;
    }
    return request<null>('/products', { method: 'POST', body: JSON.stringify(payload) });
  },
  update: async (id: number, payload: { name: string; logo?: string }) => {
    if (isDemoMode()) {
      const p = demoStore.products.find((x) => x.id === id);
      if (p) p.name = payload.name;
      return null;
    }
    return request<null>(`/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
  },
  delete: async (id: number) => {
    if (isDemoMode()) {
      demoStore.products = demoStore.products.filter((x) => x.id !== id);
      return null;
    }
    return request<null>(`/products/${id}`, { method: 'DELETE' });
  },
  getStatuses: async (productId: number): Promise<ProductStatusResponse[]> => {
    if (isDemoMode()) {
      return (
        demoStore.productStatuses[productId] ||
        DEFAULT_TASK_STATUSES.map((name, idx) => ({
          id: idx + 1,
          product_id: productId,
          name,
          color: '#007AFF',
          icon: 'circle',
          order_index: idx,
          is_default: idx === 0,
        }))
      );
    }
    return request<ProductStatusResponse[]>(`/products/${productId}/statuses`);
  },
  replaceStatuses: async (productId: number, statuses: { id?: number | null; name: string; color: string; icon: string; is_default: boolean }[]) => {
    if (isDemoMode()) {
      demoStore.productStatuses[productId] = statuses.map((s, idx) => ({
        id: s.id || idx + 100,
        product_id: productId,
        name: s.name.toLowerCase().trim(),
        color: s.color,
        icon: s.icon,
        order_index: idx,
        is_default: s.is_default,
      }));
      return null;
    }
    return request<null>(`/products/${productId}/statuses`, { method: 'PUT', body: JSON.stringify({ statuses }) });
  },
};

// ── Users & Roles ────────────────────────────────────────────────────────────
export const userApi = {
  list: async (role?: string): Promise<UserResponse[]> => {
    if (isDemoMode()) {
      return role ? demoStore.users.filter((u) => u.role_name.toLowerCase() === role.toLowerCase()) : demoStore.users;
    }
    return request<UserResponse[]>(`/users${buildQuery({ role })}`);
  },
  create: async (payload: { name: string; email: string; role_id?: number | null }) => {
    if (isDemoMode()) {
      const roleObj = demoStore.roles.find((r) => r.id === payload.role_id);
      const u: UserResponse = {
        id: Date.now(),
        name: payload.name,
        email: payload.email,
        profile_picture: '',
        role_id: payload.role_id || null,
        role_name: roleObj?.name || 'Backend',
        target_point: 60,
        joined_at: new Date().toISOString(),
      };
      demoStore.users.push(u);
      return u;
    }
    return request<UserResponse>('/users', { method: 'POST', body: JSON.stringify(payload) });
  },
  updateRole: async (id: number, role_id: number | null) => {
    if (isDemoMode()) {
      const u = demoStore.users.find((x) => x.id === id);
      const r = demoStore.roles.find((x) => x.id === role_id);
      if (u) {
        u.role_id = role_id;
        u.role_name = r?.name || '';
      }
      return null;
    }
    return request<null>(`/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role_id }) });
  },
  updateTargetPoint: async (id: number, target_point: number) => {
    if (isDemoMode()) {
      const u = demoStore.users.find((x) => x.id === id);
      if (u) u.target_point = target_point;
      return null;
    }
    return request<null>(`/users/${id}/target-point`, { method: 'PUT', body: JSON.stringify({ target_point }) });
  },
  generateApiKey: async (id: number): Promise<{ api_key: string }> => {
    if (isDemoMode()) return { api_key: `kpi-mcp-demo-${Math.random().toString(36).slice(2, 12)}` };
    return request<{ api_key: string }>(`/users/${id}/api-key`, { method: 'PUT' });
  },
  updateGitlabToken: async (id: number, gitlab_token: string) => {
    if (isDemoMode()) {
      const u = demoStore.users.find((x) => x.id === id);
      if (u) u.has_gitlab_token = Boolean(gitlab_token);
      return null;
    }
    return request<null>(`/users/${id}/gitlab-token`, { method: 'PUT', body: JSON.stringify({ gitlab_token }) });
  },
  delete: async (id: number) => {
    if (isDemoMode()) {
      demoStore.users = demoStore.users.filter((x) => x.id !== id);
      return null;
    }
    return request<null>(`/users/${id}`, { method: 'DELETE' });
  },
};

export const roleApi = {
  list: async (): Promise<RoleResponse[]> => {
    if (isDemoMode()) return demoStore.roles;
    return request<RoleResponse[]>('/roles');
  },
  create: async (payload: { name: string; description: string }) => {
    if (isDemoMode()) {
      demoStore.roles.push({ id: Date.now(), ...payload });
      return null;
    }
    return request<null>('/roles', { method: 'POST', body: JSON.stringify(payload) });
  },
};

// ── Tasks, Board, Subtasks, Tags, Activities ─────────────────────────────────
export const taskApi = {
  list: async (params?: {
    product_id?: number | string;
    status?: string;
    priority?: string;
    assignee_id?: number | string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<TaskListResponse> => {
    if (isDemoMode()) {
      let rows = [...demoStore.tasks];
      if (params?.product_id) rows = rows.filter((t) => String(t.product_id) === String(params.product_id));
      if (params?.status) rows = rows.filter((t) => t.status.toLowerCase() === params.status!.toLowerCase());
      if (params?.priority) rows = rows.filter((t) => (t.priority || '').toLowerCase() === params.priority!.toLowerCase());
      if (params?.assignee_id) rows = rows.filter((t) => t.assignees?.some((a) => String(a.user_id) === String(params.assignee_id)));
      if (params?.search) {
        const q = params.search.toLowerCase();
        rows = rows.filter((t) => t.title.toLowerCase().includes(q) || t.task_code.toLowerCase().includes(q));
      }
      return { tasks: rows, total: rows.length, page: params?.page || 1, total_pages: 1 };
    }
    return request<TaskListResponse>(`/tasks${buildQuery(params)}`);
  },
  board: async (params?: { product_id?: number | string; priority?: string; assignee_id?: number | string; search?: string; limit?: number }): Promise<Record<string, BoardColumnResponse>> => {
    if (isDemoMode()) {
      const { tasks } = await taskApi.list(params);
      const board: Record<string, BoardColumnResponse> = {};
      DEFAULT_TASK_STATUSES.forEach((st) => {
        const colTasks = tasks.filter((t) => t.status.toLowerCase() === st);
        board[st] = { tasks: colTasks, total: colTasks.length, page: 1, limit: 20 };
      });
      return board;
    }
    return request<Record<string, BoardColumnResponse>>(`/tasks/board${buildQuery(params)}`);
  },
  jumpList: async (search?: string): Promise<{ tasks: TaskJumpItem[] }> => {
    if (isDemoMode()) {
      const q = (search || '').toLowerCase();
      const tasks = demoStore.tasks
        .filter((t) => !q || t.title.toLowerCase().includes(q) || t.task_code.toLowerCase().includes(q))
        .map((t) => ({ id: t.id, task_code: t.task_code, title: t.title, status: t.status, product_id: t.product_id }));
      return { tasks };
    }
    return request<{ tasks: TaskJumpItem[] }>(`/tasks/jump-list${buildQuery({ search, limit: 50 })}`);
  },
  get: async (id: number): Promise<TaskResponse> => {
    if (isDemoMode()) {
      const found = demoStore.tasks.find((t) => t.id === id);
      if (!found) throw new ApiError('Task not found', 404);
      return found;
    }
    return request<TaskResponse>(`/tasks/${id}`);
  },
  create: async (payload: {
    product_id: number;
    title: string;
    description?: string;
    status?: string;
    priority?: string;
    due_date?: string;
    assignees?: { user_id: number; points: number }[];
    prds?: { id: number; feature: string; product_name?: string }[];
  }): Promise<TaskResponse> => {
    if (isDemoMode()) {
      const prod = demoStore.products.find((p) => p.id === payload.product_id);
      const id = Math.max(100, ...demoStore.tasks.map((t) => t.id)) + 1;
      const assignees = (payload.assignees || []).map((a, idx) => {
        const u = demoStore.users.find((x) => x.id === a.user_id);
        return { id: idx + 1, user_id: a.user_id, user_name: u?.name || 'Member', role_name: u?.role_name, points: a.points };
      });
      const created: TaskResponse = {
        id,
        task_code: `${(prod?.name || 'TK').slice(0, 2).toUpperCase()}-${id}`,
        product_id: payload.product_id,
        product_name: prod?.name || 'Product',
        title: payload.title,
        description: payload.description || '',
        status: payload.status || 'backlog',
        priority: payload.priority || 'normal',
        due_date: payload.due_date || null,
        total_points: assignees.reduce((acc, a) => acc + a.points, 0),
        assignees,
        prds: (payload.prds || []).map((p) => ({
          id: p.id,
          prd_id: p.id,
          feature: p.feature,
          product_name: p.product_name,
        })),
        tags: [],
        subtasks: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      demoStore.tasks.unshift(created);
      return created;
    }
    const { prds: _prds, ...bePayload } = payload;
    return request<TaskResponse>('/tasks', { method: 'POST', body: JSON.stringify(bePayload) });
  },
  updateStatus: async (id: number, status: string) => {
    if (isDemoMode()) {
      const t = demoStore.tasks.find((x) => x.id === id);
      if (t) {
        const prev = t.status;
        t.status = status;
        t.updated_at = new Date().toISOString();
        const acts = demoStore.activities[id] || [];
        acts.unshift({
          id: Date.now(),
          task_id: id,
          user_id: 1,
          user_name: 'Alya Pratama',
          activity_type: 'status_changed',
          content: `Changed status from ${prev} to ${status}`,
          old_value: prev,
          new_value: status,
          created_at: new Date().toISOString(),
        });
        demoStore.activities[id] = acts;
      }
      return null;
    }
    return request<null>(`/tasks/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
  },
  reorder: async (orders: { id: number; order_index: number }[]) => {
    if (isDemoMode()) {
      orders.forEach(({ id, order_index }) => {
        const t = demoStore.tasks.find((x) => x.id === id);
        if (t) t.order_index = order_index;
      });
      demoStore.tasks.sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
      return null;
    }
    return request<null>('/tasks/reorder', { method: 'PUT', body: JSON.stringify({ orders }) });
  },
  update: async (id: number, payload: Partial<TaskResponse>) => {
    if (isDemoMode()) {
      const t = demoStore.tasks.find((x) => x.id === id);
      if (t) Object.assign(t, payload, { updated_at: new Date().toISOString() });
      return t!;
    }
    return request<TaskResponse>(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
  },
  delete: async (id: number) => {
    if (isDemoMode()) {
      demoStore.tasks = demoStore.tasks.filter((x) => x.id !== id);
      return null;
    }
    return request<null>(`/tasks/${id}`, { method: 'DELETE' });
  },
  createSubtask: async (taskId: number, payload: { title: string; status?: string; priority?: string }) => {
    if (isDemoMode()) {
      const t = demoStore.tasks.find((x) => x.id === taskId);
      const sub = {
        id: Date.now(),
        task_id: taskId,
        subtask_code: `${t?.task_code || 'TK'}-${(t?.subtasks?.length || 0) + 1}`,
        title: payload.title,
        status: payload.status || 'backlog',
        priority: payload.priority || 'normal',
        total_points: 0,
        assignees: [],
      };
      if (t) {
        t.subtasks = [...(t.subtasks || []), sub];
      }
      return sub;
    }
    return request(`/tasks/${taskId}/subtasks`, { method: 'POST', body: JSON.stringify(payload) });
  },
  updateSubtask: async (
    taskId: number,
    subtaskId: number,
    payload: {
      title?: string;
      description?: string;
      status?: string;
      priority?: string;
      due_date?: string | null;
      total_points?: number;
      assignees?: { id: number; user_id: number; user_name: string; profile_picture?: string; points: number }[];
    }
  ) => {
    if (isDemoMode()) {
      const t = demoStore.tasks.find((x) => x.id === taskId);
      const sub = t?.subtasks?.find((s) => s.id === subtaskId);
      if (sub) Object.assign(sub, payload);
      return sub;
    }
    return request(`/tasks/${taskId}/subtasks/${subtaskId}`, { method: 'PUT', body: JSON.stringify(payload) });
  },
  deleteSubtask: async (taskId: number, subtaskId: number) => {
    if (isDemoMode()) {
      const t = demoStore.tasks.find((x) => x.id === taskId);
      if (t) t.subtasks = (t.subtasks || []).filter((s) => s.id !== subtaskId);
      return null;
    }
    return request(`/tasks/${taskId}/subtasks/${subtaskId}`, { method: 'DELETE' });
  },
  listActivities: async (taskId: number): Promise<TaskActivityResponse[]> => {
    if (isDemoMode()) return demoStore.activities[taskId] || [];
    return request<TaskActivityResponse[]>(`/tasks/${taskId}/activities`);
  },
  addActivity: async (taskId: number, content: string): Promise<TaskActivityResponse> => {
    if (isDemoMode()) {
      const act: TaskActivityResponse = {
        id: Date.now(),
        task_id: taskId,
        user_id: 1,
        user_name: 'Alya Pratama',
        activity_type: 'comment',
        content,
        created_at: new Date().toISOString(),
      };
      demoStore.activities[taskId] = [act, ...(demoStore.activities[taskId] || [])];
      return act;
    }
    return request<TaskActivityResponse>(`/tasks/${taskId}/activities`, {
      method: 'POST',
      body: JSON.stringify({ content, activity_type: 'comment' }),
    });
  },
  listTestCases: async (taskId: number): Promise<{ items: TestCaseResponse[]; total: number }> => {
    if (isDemoMode()) {
      const items = demoStore.taskTCs[taskId] || [];
      return { items, total: items.length };
    }
    return request<{ items: TestCaseResponse[]; total: number }>(`/tasks/${taskId}/test-cases?limit=100`);
  },
  createTestCase: async (
    taskId: number,
    payload: { title: string; behavior?: string; type?: string; priority?: string }
  ): Promise<TestCaseResponse> => {
    if (isDemoMode()) {
      const created: TestCaseResponse = {
        id: Date.now(),
        task_id: taskId,
        title: payload.title,
        preconditions: '',
        type: payload.type || 'functional',
        priority: payload.priority || 'normal',
        estimate: '',
        steps_content: '',
        description: '',
        expected_result: '',
        behavior: payload.behavior || 'positive',
        created_by: 1,
        created_by_name: 'Alya Pratama',
        latest_results: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      demoStore.taskTCs[taskId] = [created, ...(demoStore.taskTCs[taskId] || [])];
      return created;
    }
    return request<TestCaseResponse>(`/tasks/${taskId}/test-cases`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  addTestResult: async (tcId: number, payload: { environment: string; status: string; comment?: string }) => {
    if (isDemoMode()) {
      Object.values(demoStore.taskTCs).forEach((list) => {
        const tc = list.find((x) => x.id === tcId);
        if (tc) tc.latest_results[payload.environment] = payload.status;
      });
      return null;
    }
    return request(`/test-cases/${tcId}/results`, { method: 'POST', body: JSON.stringify(payload) });
  },
  listBugs: async (taskId: number): Promise<BugResponse[]> => {
    if (isDemoMode()) return demoStore.taskBugs[taskId] || [];
    return request<BugResponse[]>(`/bugs/task/${taskId}`);
  },
  createBug: async (payload: {
    task_id: number;
    title: string;
    severity?: string;
    description?: string;
  }): Promise<BugResponse> => {
    if (isDemoMode()) {
      const created: BugResponse = {
        id: Date.now(),
        task_id: payload.task_id,
        subtasks: [],
        title: payload.title,
        description: payload.description || '',
        category: 'functional',
        severity: payload.severity || 'normal',
        environment: 'development',
        status: 'open',
        reported_by: 1,
        reported_by_name: 'Alya Pratama',
        documentation_links: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      demoStore.taskBugs[payload.task_id] = [created, ...(demoStore.taskBugs[payload.task_id] || [])];
      return created;
    }
    return request<BugResponse>('/bugs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateBug: async (bugId: number, payload: { status?: string }) => {
    if (isDemoMode()) {
      Object.values(demoStore.taskBugs).forEach((list) => {
        const b = list.find((x) => x.id === bugId);
        if (b && payload.status) b.status = payload.status;
      });
      return null;
    }
    return request(`/bugs/${bugId}`, { method: 'PUT', body: JSON.stringify(payload) });
  },
  exportUrl: (params?: Record<string, string | number | undefined>) =>
    `${API_BASE_URL}/tasks/export${buildQuery(params)}`,
  listTags: async (): Promise<TagResponse[]> => {
    if (isDemoMode()) return DEMO_TAGS;
    return request<TagResponse[]>('/tags');
  },
  linkPreview: async (url: string): Promise<{ url: string; title: string }> => {
    if (isDemoMode()) return { url, title: '' };
    return request<{ url: string; title: string }>(`/link-preview${buildQuery({ url })}`);
  },
};

// ── Sprints ──────────────────────────────────────────────────────────────────
export const sprintApi = {
  listInternal: async (params?: { product_id?: string | number; status?: string; search?: string; page?: number; limit?: number }): Promise<PaginatedInternalSprintResponse> => {
    if (isDemoMode()) {
      let rows = [...demoStore.sprints];
      if (params?.product_id) rows = rows.filter((s) => String(s.product_id) === String(params.product_id));
      if (params?.status) rows = rows.filter((s) => s.status === params.status);
      if (params?.search) rows = rows.filter((s) => s.title.toLowerCase().includes(params.search!.toLowerCase()));
      return { sprints: rows, total: rows.length, page: 1, limit: 20, total_pages: 1 };
    }
    return request<PaginatedInternalSprintResponse>(`/internal-sprints${buildQuery(params)}`);
  },
  getInternal: async (id: number): Promise<InternalSprintResponse> => {
    if (isDemoMode()) {
      const s = demoStore.sprints.find((x) => x.id === id);
      if (!s) throw new ApiError('Sprint not found', 404);
      return s;
    }
    return request<InternalSprintResponse>(`/internal-sprints/${id}`);
  },
  createInternal: async (payload: {
    title: string;
    product_id: number;
    start_date: string;
    end_date: string;
    notes?: string;
    status?: string;
    require_docs_backend?: boolean;
    require_docs_frontend?: boolean;
    require_docs_qa?: boolean;
    tasks?: { task_id: number; subtask_ids?: number[] }[];
  }): Promise<InternalSprintResponse> => {
    if (isDemoMode()) {
      const prod = demoStore.products.find((p) => p.id === payload.product_id);
      const created: InternalSprintResponse = {
        id: Date.now(),
        title: payload.title,
        product_id: payload.product_id,
        product_name: prod?.name || 'Product',
        product_logo: '',
        start_date: payload.start_date,
        end_date: payload.end_date,
        status: (payload.status as 'PLANNING' | 'ACTIVE' | 'COMPLETED') || 'PLANNING',
        notes: payload.notes || '',
        require_docs_backend: Boolean(payload.require_docs_backend),
        require_docs_frontend: Boolean(payload.require_docs_frontend),
        require_docs_mobile: false,
        require_docs_erd: Boolean(payload.require_docs_backend),
        require_docs_swagger: Boolean(payload.require_docs_backend),
        require_docs_qa: Boolean(payload.require_docs_qa),
        require_docs_tc: Boolean(payload.require_docs_qa),
        require_docs_bugs: Boolean(payload.require_docs_qa),
        total_tasks: payload.tasks?.length || 0,
        total_subtasks: 0,
        tasks: [],
        documentations: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      demoStore.sprints.unshift(created);
      return created;
    }
    return request<InternalSprintResponse>('/internal-sprints', { method: 'POST', body: JSON.stringify(payload) });
  },
  closeInternal: async (id: number, notes: string) => {
    if (isDemoMode()) {
      const s = demoStore.sprints.find((x) => x.id === id);
      if (s) {
        s.status = 'COMPLETED';
        s.close_notes = notes;
      }
      return null;
    }
    return request<null>(`/internal-sprints/${id}/close`, { method: 'POST', body: JSON.stringify({ notes }) });
  },
  syncInternal: async (id: number) => {
    if (isDemoMode()) return demoStore.sprints.find((x) => x.id === id)!;
    return request<InternalSprintResponse>(`/internal-sprints/${id}/sync`, { method: 'POST' });
  },
  listClickUp: async (params?: { search?: string; status?: string; page?: number; limit?: number }): Promise<{ sprints: ClickUpSprintResponse[]; total: number }> => {
    if (isDemoMode()) return { sprints: DEMO_CLICKUP_SPRINTS, total: DEMO_CLICKUP_SPRINTS.length };
    return request(`/sprints${buildQuery(params)}`);
  },
};

// ── Roadmap ──────────────────────────────────────────────────────────────────
export const roadmapApi = {
  list: async (params?: { product_id?: string | number; year?: string | number; search?: string }): Promise<RoadmapQuarterGroup[]> => {
    if (isDemoMode()) {
      return demoStore.roadmap
        .map((g) => ({
          ...g,
          items: g.items.filter((i) => {
            if (params?.product_id && String(i.product_id) !== String(params.product_id)) return false;
            if (params?.year && String(i.year) !== String(params.year)) return false;
            if (params?.search && !i.feature.toLowerCase().includes(params.search.toLowerCase())) return false;
            return true;
          }),
        }))
        .filter((g) => g.items.length > 0);
    }
    return request<RoadmapQuarterGroup[]>(`/roadmap-items${buildQuery(params)}`);
  },
  create: async (payload: {
    product_id: number;
    feature: string;
    user_story?: string;
    quarter: number;
    year: number;
    task_level?: string;
    estimated_points?: number;
    release_status?: string;
    phase?: string;
    progress?: number;
  }) => {
    if (isDemoMode()) {
      const prod = demoStore.products.find((p) => p.id === payload.product_id);
      const item = {
        id: Date.now(),
        product_id: payload.product_id,
        product_name: prod?.name || 'Product',
        product_logo: '',
        feature: payload.feature,
        user_story: payload.user_story || '',
        quarter: payload.quarter,
        year: payload.year,
        task_level: payload.task_level || 'M',
        estimated_points: payload.estimated_points || 8,
        release_status: payload.release_status || 'planned',
        phase: payload.phase || 'drafting',
        progress: payload.progress || 0,
        order_index: 0,
        created_by: 1,
        created_by_name: 'Alya Pratama',
        linked_tasks: [],
        linked_task_count: 0,
        tags: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      const existing = demoStore.roadmap.find((g) => g.quarter === payload.quarter && g.year === payload.year);
      if (existing) {
        existing.items.push(item);
        existing.count = existing.items.length;
      } else {
        demoStore.roadmap.push({ quarter: payload.quarter, year: payload.year, count: 1, items: [item] });
      }
      return item;
    }
    return request('/roadmap-items', { method: 'POST', body: JSON.stringify(payload) });
  },
  delete: async (id: number) => {
    if (isDemoMode()) {
      demoStore.roadmap.forEach((g) => {
        g.items = g.items.filter((i) => i.id !== id);
        g.count = g.items.length;
      });
      return null;
    }
    return request(`/roadmap-items/${id}`, { method: 'DELETE' });
  },
};

// ── PRDs & Gherkins ──────────────────────────────────────────────────────────
export const prdApi = {
  list: async (params?: { product_id?: string | number; search?: string; page?: number; limit?: number }): Promise<PrdListResponse> => {
    if (isDemoMode()) {
      let items = [...demoStore.prds];
      if (params?.product_id) items = items.filter((p) => String(p.product_id) === String(params.product_id));
      if (params?.search) items = items.filter((p) => p.feature.toLowerCase().includes(params.search!.toLowerCase()));
      return { items, total: items.length, page: 1, total_pages: 1 };
    }
    return request<PrdListResponse>(`/prds${buildQuery(params)}`);
  },
  create: async (payload: { product_id: number; feature: string; description?: string; module_id?: number | null }) => {
    if (isDemoMode()) {
      const prod = demoStore.products.find((p) => p.id === payload.product_id);
      const created: PrdResponse = {
        id: Date.now(),
        product_id: payload.product_id,
        product_name: prod?.name || 'Product',
        product_logo: '',
        module_id: payload.module_id || null,
        feature: payload.feature,
        description: payload.description || '',
        created_by: { id: 1, name: 'Alya Pratama' },
        tags: [],
        gherkins: [],
        linked_tasks: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      demoStore.prds.unshift(created);
      return created;
    }
    return request<PrdResponse>('/prds', { method: 'POST', body: JSON.stringify(payload) });
  },
  addGherkin: async (prdId: number, payload: { scenario: string; type: string; content: string }) => {
    if (isDemoMode()) {
      const prd = demoStore.prds.find((p) => p.id === prdId);
      const gh = { id: Date.now(), prd_id: prdId, ...payload, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      if (prd) prd.gherkins.push(gh);
      return gh;
    }
    return request(`/prds/${prdId}/gherkins`, { method: 'POST', body: JSON.stringify(payload) });
  },
  deleteGherkin: async (prdId: number, gherkinId: number) => {
    if (isDemoMode()) {
      const prd = demoStore.prds.find((p) => p.id === prdId);
      if (prd) prd.gherkins = prd.gherkins.filter((g) => g.id !== gherkinId);
      return null;
    }
    return request(`/prds/${prdId}/gherkins/${gherkinId}`, { method: 'DELETE' });
  },
};

// ── Master Test Cases & Modules ──────────────────────────────────────────────
export const qaApi = {
  listModules: async (product_id?: string | number): Promise<MasterTestCaseModule[]> => {
    if (isDemoMode()) {
      return product_id ? DEMO_TC_MODULES.filter((m) => String(m.product_id) === String(product_id)) : DEMO_TC_MODULES;
    }
    return request<MasterTestCaseModule[]>(`/master-test-case-modules${buildQuery({ product_id })}`);
  },
  listMaster: async (params?: { search?: string; module?: string; priority?: string; behavior?: string; product_id?: string | number; page?: number; limit?: number }): Promise<{ items: MasterTestCaseResponse[]; total: number; page: number; total_pages: number }> => {
    if (isDemoMode()) {
      let items = [...demoStore.masterTCs];
      if (params?.product_id) items = items.filter((t) => String(t.product_id) === String(params.product_id));
      if (params?.priority) items = items.filter((t) => t.priority === params.priority);
      if (params?.behavior) items = items.filter((t) => t.behavior === params.behavior);
      if (params?.search) items = items.filter((t) => t.title.toLowerCase().includes(params.search!.toLowerCase()));
      return { items, total: items.length, page: 1, total_pages: 1 };
    }
    return request(`/master-test-cases${buildQuery(params)}`);
  },
  createMaster: async (payload: {
    module_id: number;
    product_id?: number | null;
    title: string;
    preconditions?: string;
    type?: string;
    priority?: string;
    behavior?: string;
    steps_content?: string;
    expected_result?: string;
  }) => {
    if (isDemoMode()) {
      const mod = DEMO_TC_MODULES.find((m) => m.id === payload.module_id);
      const created: MasterTestCaseResponse = {
        id: Date.now(),
        module_id: payload.module_id,
        module: mod,
        product_id: payload.product_id || mod?.product_id || null,
        title: payload.title,
        preconditions: payload.preconditions || '',
        type: payload.type || 'functional',
        priority: payload.priority || 'medium',
        estimate: '5m',
        steps_content: payload.steps_content || '',
        description: '',
        expected_result: payload.expected_result || '',
        behavior: payload.behavior || 'positive',
        created_by: 4,
        created_by_name: 'Dimas Nugroho',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      demoStore.masterTCs.unshift(created);
      return created;
    }
    return request('/master-test-cases', { method: 'POST', body: JSON.stringify(payload) });
  },
  exportUrl: `${API_BASE_URL}/master-test-cases/export`,
  templateUrl: `${API_BASE_URL}/master-test-cases/template`,
};

// ── Deployments ──────────────────────────────────────────────────────────────
export const deploymentApi = {
  list: async (params?: { search?: string; status?: string; product_id?: string | number; page?: number; limit?: number }): Promise<PaginatedDeploymentResponse> => {
    if (isDemoMode()) {
      let rows = [...demoStore.deployments];
      if (params?.product_id) rows = rows.filter((d) => String(d.productId) === String(params.product_id));
      if (params?.status) rows = rows.filter((d) => d.status === params.status);
      if (params?.search) rows = rows.filter((d) => d.title.toLowerCase().includes(params.search!.toLowerCase()));
      return { deployments: rows, total: rows.length, page: 1, limit: 10, total_pages: 1 };
    }
    return request<PaginatedDeploymentResponse>(`/deployments${buildQuery(params)}`);
  },
  get: async (id: number): Promise<DeploymentDetailResponse> => {
    if (isDemoMode()) {
      const d = demoStore.deployments.find((x) => x.id === id);
      if (!d) throw new ApiError('Deployment not found', 404);
      return d;
    }
    return request<DeploymentDetailResponse>(`/deployments/${id}`);
  },
  review: async (id: number, action: 'ACCEPT' | 'REJECT') => {
    if (isDemoMode()) {
      const d = demoStore.deployments.find((x) => x.id === id);
      if (d) {
        d.reviewers.forEach((r) => {
          if (r.status === 'PENDING') r.status = action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED';
        });
        if (action === 'REJECT') d.status = 'REJECTED';
        else if (d.reviewers.every((r) => r.status === 'ACCEPTED')) d.status = 'ACTIVE';
      }
      return null;
    }
    return request<null>(`/deployments/${id}/review`, { method: 'PUT', body: JSON.stringify({ action }) });
  },
  close: async (id: number, payload: { has_understandable_bugs: boolean; understandable_bugs_notes: string }) => {
    if (isDemoMode()) {
      const d = demoStore.deployments.find((x) => x.id === id);
      if (d) {
        const nonLive = d.tasks.filter((t) => t.status.toLowerCase() !== 'live');
        if (nonLive.length > 0) {
          throw new ApiError(`Cannot close deployment: ${nonLive.length} internal task(s) are not yet 'live'.`, 400);
        }
        d.status = 'COMPLETED';
        d.hasUnderstandableBugs = payload.has_understandable_bugs;
        d.understandableBugsNotes = payload.understandable_bugs_notes;
      }
      return null;
    }
    return request<null>(`/deployments/${id}/close`, { method: 'PUT', body: JSON.stringify(payload) });
  },
  exportDocxUrl: (id: number) => `${API_BASE_URL}/deployments/${id}/export`,
};

// ── Incidents ────────────────────────────────────────────────────────────────
export const incidentApi = {
  stats: async (): Promise<IncidentStatsResponse> => {
    if (isDemoMode()) return DEMO_INCIDENT_STATS;
    return request<IncidentStatsResponse>('/incidents/stats');
  },
  list: async (params?: { search?: string; severity?: string; status?: string; product_id?: string | number; page?: number; limit?: number }): Promise<{ items: IncidentResponse[]; total: number; page: number; total_pages: number }> => {
    if (isDemoMode()) {
      let items = [...demoStore.incidents];
      if (params?.severity) items = items.filter((i) => i.severity === params.severity);
      if (params?.status) items = items.filter((i) => i.status === params.status);
      if (params?.search) items = items.filter((i) => i.title.toLowerCase().includes(params.search!.toLowerCase()) || i.code.toLowerCase().includes(params.search!.toLowerCase()));
      return { items, total: items.length, page: 1, total_pages: 1 };
    }
    return request(`/incidents${buildQuery(params)}`);
  },
  create: async (payload: { title: string; product_id?: number | null; type: string; severity: string; summary?: string; root_cause?: string; resolution_steps?: string }) => {
    if (isDemoMode()) {
      const prod = demoStore.products.find((p) => p.id === payload.product_id) || null;
      const created: IncidentResponse = {
        id: Date.now(),
        code: `INC-0${demoStore.incidents.length + 16}`,
        title: payload.title,
        product_id: payload.product_id,
        product: prod,
        type: payload.type,
        severity: payload.severity,
        status: payload.type === 'RECURRING_ISSUE' ? 'ACTIVE_SOP' : 'INVESTIGATING',
        summary: payload.summary || '',
        root_cause: payload.root_cause || '',
        resolution_steps: payload.resolution_steps || '',
        occurrence_count: 1,
        occurred_at: new Date().toISOString(),
        occurrences: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      demoStore.incidents.unshift(created);
      return created;
    }
    return request<IncidentResponse>('/incidents', { method: 'POST', body: JSON.stringify(payload) });
  },
  logOccurrence: async (id: number, notes: string): Promise<IncidentResponse> => {
    if (isDemoMode()) {
      const inc = demoStore.incidents.find((x) => x.id === id)!;
      inc.occurrence_count += 1;
      inc.last_occurred_at = new Date().toISOString();
      inc.occurrences = [
        { id: Date.now(), incident_id: id, logged_by_user_id: 1, logged_by_user: { id: 1, name: 'Alya Pratama' }, notes, occurred_at: new Date().toISOString(), created_at: new Date().toISOString() },
        ...(inc.occurrences || []),
      ];
      return inc;
    }
    return request<IncidentResponse>(`/incidents/${id}/occurrences`, { method: 'POST', body: JSON.stringify({ notes }) });
  },
  updateStatus: async (id: number, status: string) => {
    if (isDemoMode()) {
      const inc = demoStore.incidents.find((x) => x.id === id);
      if (inc) inc.status = status;
      return inc;
    }
    return request<IncidentResponse>(`/incidents/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
  },
};

// ── Support Tickets (Internal & Public) ──────────────────────────────────────
export const ticketApi = {
  list: async (params?: { search?: string; status?: string; priority?: string; page?: number; limit?: number }): Promise<{ items: TicketResponse[]; total: number; page: number; limit: number }> => {
    if (isDemoMode()) {
      let items = [...demoStore.tickets];
      if (params?.status) items = items.filter((t) => t.status === params.status);
      if (params?.search) items = items.filter((t) => t.title.toLowerCase().includes(params.search!.toLowerCase()) || t.ticket_code.toLowerCase().includes(params.search!.toLowerCase()));
      return { items, total: items.length, page: 1, limit: 20 };
    }
    return request(`/tickets${buildQuery(params)}`);
  },
  convertToTask: async (id: number) => {
    if (isDemoMode()) {
      const tkt = demoStore.tickets.find((x) => x.id === id);
      if (tkt) {
        const created = await taskApi.create({
          product_id: tkt.product_id || 1,
          title: `[${tkt.ticket_code}] ${tkt.title}`,
          description: `Reporter: ${tkt.reporter_name} (${tkt.reporter_department})\n\n${tkt.description}`,
          status: 'backlog',
          priority: tkt.priority,
        });
        tkt.converted_task_id = created.id;
        tkt.status = 'in_progress';
      }
      return null;
    }
    return request(`/tickets/${id}/convert-to-task`, { method: 'POST', body: JSON.stringify({}) });
  },
  update: async (id: number, payload: { status?: string; resolution_notes?: string }) => {
    if (isDemoMode()) {
      const tkt = demoStore.tickets.find((x) => x.id === id);
      if (tkt) Object.assign(tkt, payload);
      return tkt;
    }
    return request(`/tickets/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
  },
  submitPublic: async (payload: {
    reporter_name: string;
    reporter_email: string;
    reporter_department: string;
    product_id?: number | null;
    category: string;
    priority: string;
    title: string;
    description: string;
  }): Promise<TicketResponse> => {
    if (isDemoMode()) {
      const created: TicketResponse = {
        id: Date.now(),
        ticket_code: `TKT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-00${demoStore.tickets.length + 1}`,
        ...payload,
        attachments: [],
        status: 'open',
        resolution_notes: '',
        converted_task_id: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      demoStore.tickets.unshift(created);
      return created;
    }
    return request<TicketResponse>('/public/tickets', { method: 'POST', skipAuth: true, body: JSON.stringify(payload) });
  },
  trackPublic: async (code: string): Promise<TrackTicketResponse> => {
    if (isDemoMode()) {
      const found = demoStore.tickets.find((t) => t.ticket_code.toLowerCase() === code.toLowerCase());
      if (!found) throw new ApiError('Ticket code not found', 404);
      return {
        ticket_code: found.ticket_code,
        reporter_name: found.reporter_name,
        reporter_department: found.reporter_department,
        category: found.category,
        priority: found.priority,
        title: found.title,
        status: found.status,
        resolution_notes: found.resolution_notes,
        created_at: found.created_at,
        updated_at: found.updated_at,
      };
    }
    return request<TrackTicketResponse>(`/public/tickets/track${buildQuery({ code })}`, { skipAuth: true });
  },
};

// ── Daily Log ────────────────────────────────────────────────────────────────
export const dailyLogApi = {
  myTasks: async (): Promise<MyActiveSprintResponse[]> => {
    if (isDemoMode()) return DEMO_MY_ACTIVE_SPRINTS;
    return request<MyActiveSprintResponse[]>('/daily-log/my-tasks');
  },
  getByDate: async (date: string): Promise<DailyLogResponse | null> => {
    if (isDemoMode()) return demoStore.dailyLog;
    return request<DailyLogResponse | null>(`/daily-log${buildQuery({ date })}`);
  },
  submit: async (payload: { log_date: string; items: { sprint_id: number; task_ids: number[] }[]; notes: string }): Promise<DailyLogResponse> => {
    if (isDemoMode()) {
      demoStore.dailyLog = {
        ...demoStore.dailyLog,
        log_date: payload.log_date,
        notes: payload.notes,
        updated_at: new Date().toISOString(),
      };
      return demoStore.dailyLog;
    }
    return request<DailyLogResponse>('/daily-log', { method: 'POST', body: JSON.stringify(payload) });
  },
  feed: async (params?: { date?: string; role?: string; search?: string }): Promise<DailyLogFeedResponse> => {
    if (isDemoMode()) {
      const f = structuredClone(DEMO_DAILY_LOG_FEED);
      if (params?.search) {
        f.feed = f.feed.filter((x) => x.user_name.toLowerCase().includes(params.search!.toLowerCase()));
      }
      return f;
    }
    return request<DailyLogFeedResponse>(`/daily-log/feed${buildQuery(params)}`);
  },
};

// ── Inbox ────────────────────────────────────────────────────────────────────
export const inboxApi = {
  list: async (params?: { type?: 'primary' | 'other'; is_cleared?: boolean; page?: number; limit?: number }): Promise<InboxListResponse> => {
    if (isDemoMode()) {
      const list = structuredClone(demoStore.inbox);
      if (params?.type) list.inboxes = list.inboxes.filter((i) => i.type === params.type);
      return list;
    }
    return request<InboxListResponse>(`/inboxes${buildQuery(params)}`);
  },
  unreadCounts: async (): Promise<{ total_unread: number; primary_unread: number; other_unread: number }> => {
    if (isDemoMode()) {
      const p = demoStore.inbox.inboxes.filter((i) => i.type === 'primary' && !i.is_read).length;
      const o = demoStore.inbox.inboxes.filter((i) => i.type === 'other' && !i.is_read).length;
      return { total_unread: p + o, primary_unread: p, other_unread: o };
    }
    return request('/inboxes/unread-counts');
  },
  markRead: async (id: number) => {
    if (isDemoMode()) {
      const item = demoStore.inbox.inboxes.find((i) => i.id === id);
      if (item) item.is_read = true;
      return null;
    }
    return request<null>(`/inboxes/${id}/read`, { method: 'PUT' });
  },
  markAllRead: async (type?: 'primary' | 'other') => {
    if (isDemoMode()) {
      demoStore.inbox.inboxes.forEach((i) => {
        if (!type || i.type === type) i.is_read = true;
      });
      return null;
    }
    return request<null>(`/inboxes/read-all${buildQuery({ type })}`, { method: 'PUT' });
  },
  clear: async (id: number) => {
    if (isDemoMode()) {
      demoStore.inbox.inboxes = demoStore.inbox.inboxes.filter((i) => i.id !== id);
      return null;
    }
    return request<null>(`/inboxes/${id}/clear`, { method: 'PUT' });
  },
};

// ── Calendar Events (RAW JSON on GET/POST/PUT — NO {meta, data}!) ───────────
export const calendarApi = {
  list: async (calendars?: string[]): Promise<CalendarEventResponse[]> => {
    if (isDemoMode()) {
      if (calendars && calendars.length > 0) {
        return demoStore.calendar.filter((e) => calendars.includes(e.extendedProps.calendar));
      }
      return demoStore.calendar;
    }
    return request<CalendarEventResponse[]>(
      `/calendar-events${buildQuery({ calendars: calendars?.join(',') })}`,
      { rawJson: true }
    );
  },
  create: async (payload: {
    title: string;
    event_type: string;
    start_date: string;
    end_date: string;
    all_day?: boolean;
    event_url?: string;
    location?: string;
    description?: string;
    guests?: number[];
  }): Promise<CalendarEventResponse> => {
    if (isDemoMode()) {
      const labelMap: Record<string, string> = {
        GROOMING: 'Grooming',
        SPRINT_PLANNING: 'Sprint Planning',
        DEPLOYMENT: 'Deployment',
        DISCUSSION: 'Discussion',
      };
      const ev: CalendarEventResponse = {
        id: Date.now(),
        title: payload.title,
        start: payload.start_date,
        end: payload.end_date,
        allDay: Boolean(payload.all_day),
        url: payload.event_url || '',
        extendedProps: {
          calendar: labelMap[payload.event_type] || 'Discussion',
          guests: payload.guests || [],
          guest_users: demoStore.users.filter((u) => (payload.guests || []).includes(u.id)),
          location: payload.location,
          description: payload.description,
        },
      };
      demoStore.calendar.push(ev);
      return ev;
    }
    return request<CalendarEventResponse>('/calendar-events', {
      method: 'POST',
      rawJson: true,
      body: JSON.stringify(payload),
    });
  },
  update: async (
    id: number,
    payload: {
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
  ): Promise<CalendarEventResponse> => {
    if (isDemoMode()) {
      const labelMap: Record<string, string> = {
        GROOMING: 'Grooming',
        SPRINT_PLANNING: 'Sprint Planning',
        DEPLOYMENT: 'Deployment',
        DISCUSSION: 'Discussion',
      };
      const idx = demoStore.calendar.findIndex((e) => e.id === id);
      const updated: CalendarEventResponse = {
        id,
        title: payload.title,
        start: payload.start_date,
        end: payload.end_date,
        allDay: Boolean(payload.all_day),
        url: payload.event_url || '',
        extendedProps: {
          calendar: labelMap[payload.event_type] || 'Discussion',
          guests: payload.guests || [],
          guest_users: demoStore.users.filter((u) => (payload.guests || []).includes(u.id)),
          location: payload.location,
          description: payload.description,
        },
      };
      if (idx >= 0) demoStore.calendar[idx] = updated;
      return updated;
    }
    return request<CalendarEventResponse>(`/calendar-events/${id}`, {
      method: 'PUT',
      rawJson: true,
      body: JSON.stringify(payload),
    });
  },
  delete: async (id: number) => {
    if (isDemoMode()) {
      demoStore.calendar = demoStore.calendar.filter((e) => e.id !== id);
      return null;
    }
    return request<null>(`/calendar-events/${id}`, { method: 'DELETE' });
  },
};

// ── Ops Tools (MongoLog, Xendit, Monit) ──────────────────────────────────────
export const opsApi = {
  mongoCollections: async (): Promise<string[]> => {
    if (isDemoMode()) return ['komcards_webhook_logs', 'xendit_callback_logs', 'auth_audit_logs'];
    return request<string[]>('/mongologs/collections');
  },
  mongoLogs: async (params: { collection: string; search?: string; level?: string; page?: number; limit?: number }): Promise<MongoLogListResponse> => {
    if (isDemoMode()) return { ...DEMO_MONGOLOGS, collection: params.collection };
    return request<MongoLogListResponse>(`/mongologs/logs${buildQuery(params)}`);
  },
  xenditInvoices: async (search?: string) => {
    if (isDemoMode()) {
      return {
        data: [
          { id: 'inv_001', external_id: 'TOPUP-88210', status: 'PAID', amount: 15000000, created: '2026-11-30T06:00:00Z' },
          { id: 'inv_002', external_id: 'TOPUP-88211', status: 'PENDING', amount: 5000000, created: '2026-11-30T07:10:00Z' },
        ],
      };
    }
    return request<Record<string, unknown>>(`/xendit/invoices${buildQuery({ search })}`, { rawJson: true });
  },
  monitTransactions: async () => {
    if (isDemoMode()) {
      return {
        data: [
          { id: 'mtx_9012', card_id: 'crd_441', merchant: 'FACEBK *ADS', amount: 2500000, type: 'AUTHORIZATION', status: 'SETTLED' },
          { id: 'mtx_9013', card_id: 'crd_441', merchant: 'GOOGLE *ADS', amount: 1200000, type: 'AUTHORIZATION', status: 'DECLINED' },
        ],
      };
    }
    return request<Record<string, unknown>>('/monit/transactions', { rawJson: true });
  },
};
