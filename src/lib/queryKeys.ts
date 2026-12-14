import type { TaskFilterParams } from '@/types';
import type { PerformanceListParams, PerformanceTasksParams } from '@/services/api/performance.api';

export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  kpi: {
    all: ['kpi'] as const,
    dashboard: () => ['kpi', 'dashboard'] as const,
  },
  products: {
    all: ['products'] as const,
    public: ['products', 'public'] as const,
    detail: (id: number) => ['products', id] as const,
    statuses: (id: number) => ['products', id, 'statuses'] as const,
    defaultWatchers: (id: number) => ['products', id, 'default-watchers'] as const,
  },
  users: {
    all: (role?: string) => (role ? (['users', { role }] as const) : (['users'] as const)),
    detail: (id: number) => ['users', id] as const,
    komerce: ['users', 'komerce'] as const,
  },
  roles: {
    all: ['roles'] as const,
  },
  marketing: {
    categories: ['marketing', 'categories'] as const,
  },
  tags: {
    all: (search?: string) => (search ? (['tags', { search }] as const) : (['tags'] as const)),
  },
  tasks: {
    all: ['tasks'] as const,
    list: (filters?: TaskFilterParams) => ['tasks', 'list', filters ?? {}] as const,
    board: (filters?: TaskFilterParams) => ['tasks', 'board', filters ?? {}] as const,
    jumpList: (search?: string, productId?: number | string) =>
      ['tasks', 'jump-list', { search: search ?? '', productId: productId ?? '' }] as const,
    detail: (id: number) => ['tasks', 'detail', id] as const,
    activities: (id: number) => ['tasks', 'detail', id, 'activities'] as const,
    subtaskActivities: (taskId: number, subtaskId: number) =>
      ['tasks', 'detail', taskId, 'subtasks', subtaskId, 'activities'] as const,
    scenarios: (id: number) => ['tasks', 'detail', id, 'scenarios'] as const,
    testCases: (id: number, params?: Record<string, unknown>) =>
      ['tasks', 'detail', id, 'test-cases', params ?? {}] as const,
    bugs: (id: number) => ['tasks', 'detail', id, 'bugs'] as const,
  },
  sprints: {
    all: ['sprints'] as const,
    internalList: (params?: Record<string, unknown>) =>
      ['sprints', 'internal', 'list', params ?? {}] as const,
    internalDetail: (id: number) => ['sprints', 'internal', 'detail', id] as const,
    clickupList: (params?: Record<string, unknown>) =>
      ['sprints', 'clickup', 'list', params ?? {}] as const,
    clickupDetail: (id: number) => ['sprints', 'clickup', 'detail', id] as const,
    gitlabSummary: (kind: 'internal' | 'clickup', id: number) =>
      ['sprints', kind, 'detail', id, 'gitlab-summary'] as const,
    testStats: (scope: 'sprints' | 'internal-sprints' | 'deployments', id: number) =>
      ['stats', 'test', scope, id] as const,
    bugStats: (scope: 'sprints' | 'internal-sprints' | 'deployments', id: number) =>
      ['stats', 'bug', scope, id] as const,
  },
  roadmap: {
    all: ['roadmap'] as const,
    list: (params?: Record<string, unknown>) => ['roadmap', 'list', params ?? {}] as const,
    detail: (id: number) => ['roadmap', 'detail', id] as const,
    tags: ['roadmap', 'tags'] as const,
  },
  prds: {
    all: ['prds'] as const,
    list: (params?: Record<string, unknown>) => ['prds', 'list', params ?? {}] as const,
    detail: (id: number) => ['prds', 'detail', id] as const,
    modules: (productId?: number | string) => ['prds', 'modules', productId ?? 'all'] as const,
    tags: ['prds', 'tags'] as const,
  },
  qa: {
    all: ['qa'] as const,
    modules: (productId?: string | number) => ['qa', 'modules', productId ?? 'all'] as const,
    masterList: (params?: Record<string, unknown>) => ['qa', 'master', 'list', params ?? {}] as const,
    masterDetail: (id: number) => ['qa', 'master', 'detail', id] as const,
  },
  deployments: {
    all: ['deployments'] as const,
    list: (params?: Record<string, unknown>) => ['deployments', 'list', params ?? {}] as const,
    detail: (id: number) => ['deployments', 'detail', id] as const,
    gitlabSummary: (id: number) => ['deployments', 'detail', id, 'gitlab-summary'] as const,
  },
  performance: {
    all: ['performance'] as const,
    list: (params: PerformanceListParams) => ['performance', 'list', params] as const,
    detail: (userId: number, quarter: number, year: number) =>
      ['performance', 'detail', userId, quarter, year] as const,
    tasks: (userId: number, params: PerformanceTasksParams) =>
      ['performance', 'tasks', userId, params] as const,
    qaTasks: (userId: number, params?: Record<string, unknown>) =>
      ['performance', 'qa-tasks', userId, params ?? {}] as const,
  },
  incidents: {
    all: ['incidents'] as const,
    stats: ['incidents', 'stats'] as const,
    list: (params?: Record<string, unknown>) => ['incidents', 'list', params ?? {}] as const,
    detail: (id: number) => ['incidents', 'detail', id] as const,
  },
  tickets: {
    all: ['tickets'] as const,
    list: (params?: Record<string, unknown>) => ['tickets', 'list', params ?? {}] as const,
    detail: (id: number) => ['tickets', 'detail', id] as const,
    track: (code: string) => ['tickets', 'track', code] as const,
  },
  dailyLog: {
    all: ['daily-log'] as const,
    myTasks: ['daily-log', 'my-tasks'] as const,
    byDate: (date: string) => ['daily-log', 'by-date', date] as const,
    feed: (params?: Record<string, unknown>) => ['daily-log', 'feed', params ?? {}] as const,
    history: (params?: Record<string, unknown>) => ['daily-log', 'history', params ?? {}] as const,
    userHistory: (userId: number, params?: Record<string, unknown>) =>
      ['daily-log', 'user-history', userId, params ?? {}] as const,
  },
  inbox: {
    all: ['inbox'] as const,
    list: (params?: Record<string, unknown>) => ['inbox', 'list', params ?? {}] as const,
    unreadCounts: ['inbox', 'unread-counts'] as const,
  },
  calendar: {
    all: ['calendar'] as const,
    events: (calendars?: string[]) => ['calendar', 'events', calendars ?? []] as const,
  },
  gitlab: {
    projects: (search?: string) => ['gitlab', 'projects', search ?? ''] as const,
    branches: (projectId: number | string, search?: string) =>
      ['gitlab', 'branches', projectId, search ?? ''] as const,
  },
  clickup: {
    hierarchy: ['clickup', 'hierarchy'] as const,
    tasks: (params?: Record<string, unknown>) => ['clickup', 'tasks', params ?? {}] as const,
  },
  ops: {
    mongoCollections: ['ops', 'mongolog', 'collections'] as const,
    mongoLogs: (params: Record<string, unknown>) => ['ops', 'mongolog', 'logs', params] as const,
    xenditInvoices: (params?: Record<string, unknown>) =>
      ['ops', 'xendit', 'invoices', params ?? {}] as const,
    xenditDisbursements: (params?: Record<string, unknown>) =>
      ['ops', 'xendit', 'disbursements', params ?? {}] as const,
    xenditQrcodes: (params?: Record<string, unknown>) =>
      ['ops', 'xendit', 'qrcodes', params ?? {}] as const,
    monitCards: (params?: Record<string, unknown>) =>
      ['ops', 'monit', 'cards', params ?? {}] as const,
    monitCardDetail: (cardId: string) => ['ops', 'monit', 'cards', cardId] as const,
    monitTransactions: (params?: Record<string, unknown>) =>
      ['ops', 'monit', 'transactions', params ?? {}] as const,
  },
};
