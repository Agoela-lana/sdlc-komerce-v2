import type {
  CreateTaskPayload,
  KPIDashboardResponse,
  PaginatedTeamPerformanceResponse,
  ProductResponse,
  TaskActivityResponse,
  TaskFilterParams,
  TaskListResponse,
  TaskResponse,
  UpdateTaskPayload,
  UserPerformanceDetailResponse,
  UserResponse,
} from '@/types';
import { calculateMarketingPoints, parseMarketingMeta } from '@/lib/marketing';
import {
  buildSeedMarketingTasks,
  PREVIEW_MARKETING_USERS,
  PREVIEW_PRODUCTS,
} from './marketingPreviewSeeds';

export type MarketingPreviewRole = 'Marketing Lead' | 'Marketing';

const PREVIEW_ROLE_KEY = 'kpi_marketing_preview_role_v1';
const PREVIEW_TASKS_KEY = 'kpi_marketing_preview_tasks_v1';
const PREVIEW_ACTIVITIES_KEY = 'kpi_marketing_preview_activities_v1';

export function getMarketingPreviewRole(): MarketingPreviewRole | null {
  if (typeof window === 'undefined') return null;
  const val = window.sessionStorage.getItem(PREVIEW_ROLE_KEY);
  return val === 'Marketing Lead' || val === 'Marketing' ? val : null;
}

export function isMarketingPreviewMode(): boolean {
  return getMarketingPreviewRole() !== null;
}

export function setMarketingPreviewRole(role: MarketingPreviewRole | null): void {
  if (typeof window === 'undefined') return;
  if (!role) {
    window.sessionStorage.removeItem(PREVIEW_ROLE_KEY);
    return;
  }
  window.sessionStorage.setItem(PREVIEW_ROLE_KEY, role);
}

function readTasks(): TaskResponse[] {
  if (typeof window === 'undefined') return buildSeedMarketingTasks();
  try {
    const raw = window.sessionStorage.getItem(PREVIEW_TASKS_KEY);
    if (!raw) {
      const seeded = buildSeedMarketingTasks();
      window.sessionStorage.setItem(PREVIEW_TASKS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as TaskResponse[];
  } catch {
    return buildSeedMarketingTasks();
  }
}

function writeTasks(tasks: TaskResponse[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(PREVIEW_TASKS_KEY, JSON.stringify(tasks));
  } catch {
    // ignore
  }
}

function readActivities(): Record<number, TaskActivityResponse[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(PREVIEW_ACTIVITIES_KEY);
    return raw ? (JSON.parse(raw) as Record<number, TaskActivityResponse[]>) : {};
  } catch {
    return {};
  }
}

function writeActivities(map: Record<number, TaskActivityResponse[]>): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(PREVIEW_ACTIVITIES_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export const marketingPreviewStore = {
  getMe(): UserResponse {
    const role = getMarketingPreviewRole() || 'Marketing Lead';
    return role === 'Marketing Lead' ? PREVIEW_MARKETING_USERS[0] : PREVIEW_MARKETING_USERS[1];
  },

  listUsers(): UserResponse[] {
    return PREVIEW_MARKETING_USERS;
  },

  listProducts(): ProductResponse[] {
    return PREVIEW_PRODUCTS;
  },

  listTasks(params?: TaskFilterParams): TaskListResponse {
    let items = readTasks();
    if (params?.status) {
      const allowed = new Set(params.status.split(',').map((s) => s.trim().toLowerCase()));
      items = items.filter((t) => allowed.has(t.status.toLowerCase()));
    }
    if (params?.priority) {
      items = items.filter((t) => (t.priority || '').toLowerCase() === params.priority?.toLowerCase());
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      items = items.filter(
        (t) => t.title.toLowerCase().includes(q) || t.task_code.toLowerCase().includes(q)
      );
    }
    return { tasks: items, total: items.length, page: 1, total_pages: 1 };
  },

  getTask(id: number): TaskResponse {
    const found = readTasks().find((t) => t.id === id);
    if (!found) throw new Error('Task tidak ditemukan');
    return found;
  },

  createTask(payload: CreateTaskPayload): TaskResponse {
    const tasks = readTasks();
    const nextId = Math.max(9100, ...tasks.map((t) => t.id)) + 1;
    const me = this.getMe();
    const { meta } = parseMarketingMeta(payload.description);
    const pts = meta ? calculateMarketingPoints(meta.categories) : 0;
    const assignees = (payload.assignees || []).slice(0, 1).map((a) => {
      const u = PREVIEW_MARKETING_USERS.find((m) => m.id === a.user_id) || me;
      return {
        id: nextId * 10,
        user_id: u.id,
        user_name: u.name,
        role_name: u.role_name,
        points: a.points || pts,
      };
    });
    const now = new Date().toISOString();
    const created: TaskResponse = {
      id: nextId,
      task_code: `MKT-${nextId - 9000}`,
      product_id: payload.product_id || 1,
      product_name: 'Marketing Content & Ads',
      title: payload.title,
      description: payload.description || '',
      status: payload.status || 'to do',
      priority: payload.priority || 'normal',
      due_date: payload.due_date || null,
      total_points: pts || assignees.reduce((s, a) => s + a.points, 0),
      created_by: { id: me.id, name: me.name },
      created_by_name: me.name,
      assignees,
      created_at: now,
      updated_at: now,
    };
    writeTasks([created, ...tasks]);
    return created;
  },

  updateTask(id: number, payload: UpdateTaskPayload): TaskResponse {
    const tasks = readTasks();
    const updatedList = tasks.map((t) => {
      if (t.id !== id) return t;
      const nextDesc = payload.description !== undefined ? payload.description : t.description;
      const { meta } = parseMarketingMeta(nextDesc);
      const nextPts = meta ? calculateMarketingPoints(meta.categories) : t.total_points;
      const nextAssignees =
        payload.assignees !== undefined
          ? payload.assignees.slice(0, 1).map((a) => {
              const u = PREVIEW_MARKETING_USERS.find((m) => m.id === a.user_id);
              return {
                id: id * 10 + a.user_id,
                user_id: a.user_id,
                user_name: u?.name || 'Marketing Member',
                role_name: u?.role_name || 'Marketing',
                points: a.points,
              };
            })
          : t.assignees;
      return {
        ...t,
        title: payload.title !== undefined ? payload.title : t.title,
        description: nextDesc,
        status: payload.status !== undefined ? payload.status : t.status,
        priority: payload.priority !== undefined ? payload.priority : t.priority,
        due_date: payload.due_date !== undefined ? payload.due_date : t.due_date,
        assignees: nextAssignees,
        total_points: nextPts,
        updated_at: new Date().toISOString(),
      };
    });
    writeTasks(updatedList);
    return this.getTask(id);
  },

  updateStatus(id: number, status: string): TaskResponse {
    return this.updateTask(id, { status });
  },

  deleteTask(id: number): void {
    writeTasks(readTasks().filter((t) => t.id !== id));
  },

  getActivities(taskId: number): TaskActivityResponse[] {
    return readActivities()[taskId] || [];
  },

  addActivity(taskId: number, content: string): TaskActivityResponse {
    const me = this.getMe();
    const act: TaskActivityResponse = {
      id: Date.now(),
      task_id: taskId,
      user: { id: me.id, name: me.name },
      user_id: me.id,
      user_name: me.name,
      activity_type: 'comment',
      content,
      created_at: new Date().toISOString(),
    };
    const map = readActivities();
    map[taskId] = [act, ...(map[taskId] || [])];
    writeActivities(map);
    return act;
  },

  getDashboard(): KPIDashboardResponse {
    const me = this.getMe();
    const tasks = readTasks();
    const engineers = PREVIEW_MARKETING_USERS.map((u) => {
      const mine = tasks.filter((t) => t.assignees?.some((a) => a.user_id === u.id));
      const totalPts = mine.reduce((s, t) => s + (t.total_points || 0), 0);
      const donePts = mine
        .filter((t) => t.status.toLowerCase() === 'done')
        .reduce((s, t) => s + (t.total_points || 0), 0);
      const target = 40;
      const pct = Math.min(100, Math.round((totalPts / target) * 100));
      return {
        id: u.id,
        name: u.name,
        role: u.role_name,
        profile_picture: '',
        total_tasks: mine.length,
        total_points: totalPts,
        active_points: totalPts - donePts,
        completed_points: donePts,
        target_point: target,
        average_sprint_score: 84,
        capaian_point_pct: pct,
        result_score: Math.round(84 * 0.75 + pct * 0.25),
      };
    });
    const myStat = engineers.find((e) => e.id === me.id) || engineers[0];
    return {
      user_name: me.name,
      user_role: me.role_name,
      my_daily_log: true,
      total_engineers: engineers.length,
      total_products: 1,
      daily_log_submitted: engineers.length,
      daily_log_total: engineers.length,
      active_sprints: [],
      engineers,
      product_stats: [],
      daily_log_feed: [],
      urgent_tasks: [],
      stale_tasks: [],
      my_performance: {
        sprint_count: 1,
        active_sprint_count: 1,
        total_tasks: myStat.total_tasks,
        completed_tasks: tasks.filter(
          (t) => t.assignees?.some((a) => a.user_id === me.id) && t.status.toLowerCase() === 'done'
        ).length,
        total_points: myStat.total_points,
        active_points: myStat.active_points,
        completed_points: myStat.completed_points,
        target_point: myStat.target_point,
        average_sprint_score: myStat.average_sprint_score,
        capaian_point_pct: myStat.capaian_point_pct,
        result_score: myStat.result_score,
      },
    };
  },

  listPerformance(): PaginatedTeamPerformanceResponse {
    const dash = this.getDashboard();
    const performances = dash.engineers.map((e) => ({
      user_id: e.id,
      username: e.name,
      role: e.role,
      profile_picture: '',
      target_point: e.target_point,
      total_points: e.total_points,
      capaian_point_pct: e.capaian_point_pct,
      sprint_count: 1,
      active_sprint_count: 1,
      active_points: e.active_points,
    }));
    return { performances, total: performances.length, page: 1, limit: 50, total_pages: 1 };
  },

  getPerformanceDetail(userId: number): UserPerformanceDetailResponse {
    const dash = this.getDashboard();
    const e = dash.engineers.find((m) => m.id === userId) || dash.engineers[0];
    return {
      user_id: e.id,
      username: e.name,
      role: e.role,
      profile_picture: '',
      target_point: e.target_point,
      total_points: e.total_points,
      average_sprint_score: e.average_sprint_score,
      capaian_point_pct: e.capaian_point_pct,
      result_score: e.result_score,
      sprint_count: 1,
      active_sprint_count: 1,
      active_points: e.active_points,
      sprints: [],
    };
  },
};
