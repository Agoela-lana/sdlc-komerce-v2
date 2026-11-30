// Exact TypeScript models mirroring kpi-management-backend DTOs

export interface APIMeta {
  message: string;
  code: number;
  status: string;
}

export interface APIResponse<T> {
  meta: APIMeta;
  data: T;
}

// ── Auth, Role & User ────────────────────────────────────────────────────────
export interface RoleResponse {
  id: number;
  name: string;
  description: string;
}

export interface UserBrief {
  id: number;
  name: string;
  email?: string;
  profile_picture?: string;
}

export interface UserResponse {
  id: number;
  komerce_id?: number | null;
  name: string;
  email: string;
  profile_picture: string;
  clickup_id?: string;
  gitlab_token?: string;
  has_gitlab_token?: boolean;
  role_id?: number | null;
  role_name: string;
  target_point: number;
  has_api_key?: boolean;
  joined_at?: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: number;
    komerce_id?: number | null;
    name: string;
    email: string;
    role_id?: number | null;
    role_name: string;
  };
}

// ── Product & Product Status ─────────────────────────────────────────────────
export interface ProductResponse {
  id: number;
  name: string;
  logo: string;
}

export interface ProductStatusResponse {
  id: number;
  product_id: number;
  name: string;
  color: string;
  icon: string;
  order_index: number;
  is_default: boolean;
}

// ── KPI Dashboard ────────────────────────────────────────────────────────────
export interface DashboardActiveSprint {
  id: number;
  title: string;
  type: 'clickup' | 'internal';
  total_tasks: number;
  completed_tasks: number;
  progress: number;
  start_date: string;
  end_date: string;
  product_name: string;
  product_logo: string;
}

export interface DashboardEngineer {
  id: number;
  name: string;
  role: string;
  profile_picture: string;
  total_tasks: number;
  total_points: number;
  active_points: number;
  completed_points: number;
  target_point: number;
  average_sprint_score: number;
  capaian_point_pct: number;
  result_score: number;
}

export interface DashboardProductStat {
  id: number;
  name: string;
  logo: string;
  total_sprints: number;
  total_tasks: number;
  has_active: boolean;
}

export interface DashboardDailyLogFeedItem {
  user_id: number;
  user_name: string;
  role: string;
  profile_picture: string;
  has_submitted: boolean;
  task_count: number;
}

export interface DashboardTaskAlert {
  task_name: string;
  status: string;
  points: number;
  assignees: { user_id: number; name: string; profile_picture: string }[];
  sprint_title: string;
  sprint_type: 'clickup' | 'internal';
  days_stale?: number;
  url?: string;
  task_id: number;
  is_subtask: boolean;
  parent_task_id: number;
}

export interface DashboardMyPerformance {
  sprint_count: number;
  active_sprint_count: number;
  total_tasks: number;
  completed_tasks: number;
  total_points: number;
  active_points: number;
  completed_points: number;
  target_point: number;
  average_sprint_score: number;
  capaian_point_pct: number;
  result_score: number;
}

export interface DashboardPMMetrics {
  total_sprints: number;
  active_sprints: number;
  completed_sprints: number;
  total_deployments: number;
  active_deployments: number;
  completed_deployments: number;
  total_sprinted_tasks: number;
  live_sprinted_tasks: number;
  not_live_sprinted_tasks: number;
}

export interface KPIDashboardResponse {
  user_name: string;
  user_role: string;
  my_daily_log: boolean;
  total_engineers: number;
  total_products: number;
  daily_log_submitted: number;
  daily_log_total: number;
  active_sprints: DashboardActiveSprint[];
  engineers: DashboardEngineer[];
  product_stats: DashboardProductStat[];
  daily_log_feed: DashboardDailyLogFeedItem[];
  urgent_tasks: DashboardTaskAlert[];
  stale_tasks: DashboardTaskAlert[];
  my_performance?: DashboardMyPerformance | null;
  pm_metrics?: DashboardPMMetrics | null;
}

// ── Team Performance ─────────────────────────────────────────────────────────
export interface TeamPerformanceResponse {
  user_id: number;
  clickup_user_id?: string;
  username: string;
  role: string;
  profile_picture: string;
  target_point: number;
  total_points: number;
  capaian_point_pct: number;
  sprint_count: number;
  active_sprint_count: number;
  active_points: number;
}

export interface PaginatedTeamPerformanceResponse {
  performances: TeamPerformanceResponse[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface UserSprintPerformanceDetail {
  type: string;
  label: string;
  unit: string;
  weight: number;
  target: number;
  actual: number;
  score: number;
}

export interface UserSprintPerformance {
  sprint_id: number;
  sprint_title: string;
  sprint_date: string;
  sprint_score: number;
  total_tasks: number;
  completed_tasks: number;
  total_points: number;
  is_active: boolean;
  is_internal: boolean;
  product_id?: number;
  status: string;
  details: UserSprintPerformanceDetail[];
}

export interface UserPerformanceDetailResponse {
  user_id: number;
  clickup_user_id?: string;
  username: string;
  role: string;
  profile_picture: string;
  target_point: number;
  total_points: number;
  average_sprint_score: number;
  capaian_point_pct: number;
  result_score: number;
  sprint_count: number;
  active_sprint_count: number;
  active_points: number;
  sprints: UserSprintPerformance[];
}

export interface PerformanceTaskGroup {
  status: string;
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  tasks: TaskResponse[];
}

export interface PaginatedUserPerformanceTasksResponse {
  groups: PerformanceTaskGroup[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

// ── Tasks, Subtasks, Tags, Activities, Git ───────────────────────────────────
export interface TagResponse {
  id: number;
  tag_id?: number;
  name: string;
  color: string;
}

export interface AssigneeResponse {
  id: number;
  user_id: number;
  user_name: string;
  profile_picture?: string;
  role_name?: string;
  points: number;
}

export interface TaskGitLinkResponse {
  id: number;
  task_id: number;
  subtask_id?: number | null;
  service_name: string;
  repo_url: string;
  branch_name: string;
  created_at?: string;
}

export interface TaskMergeRequestResponse {
  id: number;
  task_id: number;
  subtask_id?: number | null;
  title: string;
  source_branch: string;
  target_branch: string;
  state: string;
  web_url: string;
  created_at?: string;
}

export interface TaskPrdResponse {
  id: number;
  prd_id: number;
  feature: string;
  product_name?: string;
}

export interface TaskScenarioResponse {
  id: number;
  gherkin_id: number;
  prd_id: number;
  scenario: string;
  type: string;
  content: string;
  is_verified: boolean;
}

export interface SubtaskResponse {
  id: number;
  task_id: number;
  subtask_code?: string;
  title: string;
  description?: string;
  status: string;
  priority?: string | null;
  due_date?: string | null;
  order_index?: number;
  total_points?: number;
  assignees?: AssigneeResponse[];
  watchers?: UserBrief[];
  tags?: TagResponse[];
  created_at?: string;
  updated_at?: string;
}

export interface TaskResponse {
  id: number;
  task_code: string;
  product_id: number;
  product_name?: string;
  product_logo?: string;
  title: string;
  description?: string;
  status: string;
  priority?: string | null;
  due_date?: string | null;
  order_index?: number;
  total_points: number;
  created_by?: number;
  created_by_name?: string;
  assignees?: AssigneeResponse[];
  watchers?: UserBrief[];
  tags?: TagResponse[];
  subtasks?: SubtaskResponse[];
  prds?: TaskPrdResponse[];
  git_links?: TaskGitLinkResponse[];
  merge_requests?: TaskMergeRequestResponse[];
  test_cases_count?: number;
  bugs_count?: number;
  created_at: string;
  updated_at: string;
}

export interface TaskListResponse {
  tasks: TaskResponse[];
  total: number;
  page: number;
  total_pages: number;
}

export interface BoardColumnResponse {
  tasks: TaskResponse[];
  total: number;
  page: number;
  limit: number;
}

export interface TaskJumpItem {
  id: number;
  task_code: string;
  title: string;
  status: string;
  product_id: number;
}

export interface TaskActivityResponse {
  id: number;
  task_id: number;
  subtask_id?: number | null;
  user_id: number;
  user_name: string;
  profile_picture?: string;
  activity_type: string;
  content: string;
  old_value?: string;
  new_value?: string;
  created_at: string;
}

// ── Internal Sprint & ClickUp Sprint ─────────────────────────────────────────
export interface SprintDocResponse {
  id: number;
  user_id?: number;
  user_name?: string;
  clickup_id?: string;
  doc_type: string;
  links: string;
  notes: string;
  created_at?: string;
}

export interface InternalSprintTaskResponse {
  id: number;
  task_id: number;
  task_code: string;
  title: string;
  status: string;
  priority?: string | null;
  total_points: number;
  is_revision: boolean;
  assignees: AssigneeResponse[];
  subtasks: {
    id: number;
    subtask_id: number;
    subtask_code?: string;
    title: string;
    status: string;
    total_points: number;
    is_revision: boolean;
    assignees: AssigneeResponse[];
  }[];
  git_links?: TaskGitLinkResponse[];
  merge_requests?: TaskMergeRequestResponse[];
}

export interface InternalSprintResponse {
  id: number;
  title: string;
  product_id: number;
  product_name: string;
  product_logo: string;
  start_date: string;
  end_date: string;
  status: 'PLANNING' | 'ACTIVE' | 'COMPLETED';
  notes: string;
  close_notes?: string;
  require_docs_backend: boolean;
  require_docs_frontend: boolean;
  require_docs_mobile: boolean;
  require_docs_erd: boolean;
  require_docs_swagger: boolean;
  require_docs_qa: boolean;
  require_docs_tc: boolean;
  require_docs_bugs: boolean;
  total_tasks: number;
  total_subtasks: number;
  tasks?: InternalSprintTaskResponse[];
  documentations?: SprintDocResponse[];
  assignee_roles?: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface PaginatedInternalSprintResponse {
  sprints: InternalSprintResponse[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface ClickUpSprintResponse {
  id: number;
  title: string;
  product_id?: number | null;
  product_name?: string;
  product_logo?: string;
  start_date: string;
  end_date: string;
  status: 'PLANNING' | 'ACTIVE' | 'COMPLETED';
  notes: string;
  close_notes?: string;
  total_tasks?: number;
  tasks?: {
    id: number;
    clickup_task_id: string;
    name: string;
    status: string;
    points: number;
    is_revised: boolean;
    url?: string;
  }[];
  documentations?: SprintDocResponse[];
  created_at: string;
}

// ── Roadmap ──────────────────────────────────────────────────────────────────
export interface RoadmapItemResponse {
  id: number;
  product_id: number;
  product_name: string;
  product_logo: string;
  feature: string;
  user_story: string;
  quarter: number;
  year: number;
  task_level: string;
  estimated_points: number;
  release_status: string;
  phase: string;
  progress: number;
  start_date?: string | null;
  end_date?: string | null;
  order_index: number;
  created_by: number;
  created_by_name: string;
  linked_tasks: {
    id: number;
    task_id: number;
    task_code: string;
    task_title: string;
    task_status: string;
    product_name: string;
  }[];
  linked_task_count: number;
  tags: TagResponse[];
  created_at: string;
  updated_at: string;
}

export interface RoadmapQuarterGroup {
  quarter: number;
  year: number;
  count: number;
  items: RoadmapItemResponse[];
}

// ── PRD & Gherkins ───────────────────────────────────────────────────────────
export interface PrdGherkinResponse {
  id: number;
  prd_id: number;
  scenario: string;
  type: 'positive' | 'negative' | 'edge' | string;
  content: string;
  created_by?: UserBrief;
  created_at: string;
  updated_at: string;
}

export interface PrdResponse {
  id: number;
  product_id: number;
  product_name: string;
  product_logo: string;
  module_id?: number | null;
  module?: { id: number; name: string; color: string } | null;
  feature: string;
  description: string;
  created_by?: UserBrief;
  tags: TagResponse[];
  gherkins: PrdGherkinResponse[];
  linked_tasks: {
    id: number;
    task_id: number;
    task_code: string;
    title: string;
    status: string;
    assignees: AssigneeResponse[];
    created_at: string;
  }[];
  created_at: string;
  updated_at: string;
}

export interface PrdListResponse {
  items: PrdResponse[];
  total: number;
  page: number;
  total_pages: number;
}

// ── QA Test Cases & Bugs ─────────────────────────────────────────────────────
export interface TestCaseResponse {
  id: number;
  task_id?: number | null;
  clickup_task_id?: string | null;
  title: string;
  preconditions: string;
  type: string;
  priority: string;
  estimate: string;
  display_order?: number;
  steps_content: string;
  description: string;
  expected_result: string;
  behavior: 'positive' | 'negative' | string;
  created_by: number;
  created_by_name: string;
  latest_results: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface MasterTestCaseModule {
  id: number;
  name: string;
  product_id?: number | null;
}

export interface MasterTestCaseResponse {
  id: number;
  module_id: number;
  module?: MasterTestCaseModule;
  product_id?: number | null;
  title: string;
  preconditions: string;
  type: string;
  priority: string;
  estimate: string;
  steps_content: string;
  description: string;
  expected_result: string;
  behavior: string;
  created_by: number;
  created_by_name: string;
  created_at: string;
  updated_at: string;
}

export interface BugResponse {
  id: number;
  task_id?: number | null;
  clickup_task_id?: string | null;
  test_case_id?: number | null;
  test_result_id?: number | null;
  subtasks: { id: number; title: string }[];
  title: string;
  description: string;
  category: string;
  severity: string;
  environment: string;
  status: string;
  reported_by: number;
  reported_by_name: string;
  test_case_title?: string;
  documentation_links: string[];
  created_at: string;
  updated_at: string;
}

// ── Deployment (Note: Backend returns camelCase on list/detail!) ─────────────
export interface DeploymentListResponse {
  id: number;
  title: string;
  productId: number;
  productName: string;
  productLogo: string;
  stagingDate: string;
  deploymentDate: string;
  status: string;
  totalTasks: number;
  totalSubtasks: number;
  inProgressTasks: number;
  completedTasks: number;
  estimatedDowntime: number;
  createdAt: string;
}

export interface DeploymentDetailResponse extends DeploymentListResponse {
  createdByUserId: number;
  createdByUserName: string;
  description: string;
  finance?: number | null;
  envChanges: string;
  affectedDatabases: string;
  affectedServices: string;
  mergeRequests: { title: string; url: string }[];
  hasUnderstandableBugs: boolean;
  understandableBugsNotes: string;
  tasks: {
    id: number;
    taskId: string;
    task_code: string;
    name: string;
    status: string;
    points: number;
    url: string;
    source: string;
    subtasks: {
      id: number;
      taskId: string;
      subtask_code: string;
      name: string;
      status: string;
      points: number;
    }[];
  }[];
  reviewers: {
    id: number;
    userId: number;
    name: string;
    role: string;
    avatar: string;
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | string;
  }[];
  pics: { id: number; name: string; role: string; avatar: string }[];
  updatedAt: string;
}

export interface PaginatedDeploymentResponse {
  deployments: DeploymentListResponse[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

// ── Incidents ────────────────────────────────────────────────────────────────
export interface IncidentOccurrence {
  id: number;
  incident_id: number;
  logged_by_user_id: number;
  logged_by_user?: UserBrief;
  notes: string;
  occurred_at: string;
  created_at: string;
}

export interface IncidentResponse {
  id: number;
  code: string;
  title: string;
  product_id?: number | null;
  product?: ProductResponse | null;
  reported_by_user_id?: number | null;
  reported_by_user?: UserBrief | null;
  resolved_by_user_id?: number | null;
  resolved_by_user?: UserBrief | null;
  type: 'SYSTEM_BUG' | 'CRITICAL_HOTFIX' | 'RECURRING_ISSUE' | string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | string;
  status: 'INVESTIGATING' | 'ACTIVE_SOP' | 'RESOLVED' | 'CLOSED' | 'PERMANENTLY_FIXED' | string;
  summary: string;
  root_cause: string;
  resolution_steps: string;
  occurrence_count: number;
  last_occurred_at?: string | null;
  occurred_at: string;
  resolved_at?: string | null;
  task_id?: number | null;
  deployment_id?: number | null;
  occurrences?: IncidentOccurrence[];
  created_at: string;
  updated_at: string;
}

export interface IncidentStatsResponse {
  total_incidents: number;
  critical_hotfixes: number;
  recurring_issues: number;
  active_sops: number;
  resolved_incidents: number;
}

// ── Support Tickets ──────────────────────────────────────────────────────────
export interface TicketResponse {
  id: number;
  ticket_code: string;
  reporter_name: string;
  reporter_email: string;
  reporter_department: string;
  product_id?: number | null;
  product?: { id: number; name: string } | null;
  category: string;
  priority: string;
  title: string;
  description: string;
  attachments: string[];
  status: string;
  resolution_notes: string;
  converted_task_id?: number | null;
  created_at: string;
  updated_at: string;
}

export interface TrackTicketResponse {
  ticket_code: string;
  reporter_name: string;
  reporter_department: string;
  category: string;
  priority: string;
  title: string;
  status: string;
  resolution_notes: string;
  created_at: string;
  updated_at: string;
}

// ── Daily Log ────────────────────────────────────────────────────────────────
export interface MyTaskOption {
  task_id: number; // Negative for subtasks!
  task_name: string;
  status: string;
  is_subtask?: boolean;
  parent_id?: number;
}

export interface MyActiveSprintResponse {
  sprint_id: number;
  sprint_title: string;
  tasks: MyTaskOption[];
}

export interface DailyLogItem {
  sprint_id: number;
  sprint_name: string;
  product_name?: string;
  product_logo?: string;
  task_ids: number[];
  tasks: MyTaskOption[];
}

export interface DailyLogResponse {
  id: number;
  user_id: number;
  log_date: string;
  items: DailyLogItem[];
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface DailyLogFeedEntry {
  user_id: number;
  user_name: string;
  profile_picture: string;
  role_name: string;
  has_submitted: boolean;
  log: DailyLogResponse | null;
}

export interface DailyLogFeedResponse {
  date: string;
  total_engineers: number;
  submitted: number;
  has_more: boolean;
  feed: DailyLogFeedEntry[];
}

// ── Inbox ────────────────────────────────────────────────────────────────────
export interface InboxResponse {
  id: number;
  user_id: number;
  task_id: number;
  task_title?: string;
  subtask_id?: number | null;
  subtask_title?: string;
  task_status?: string;
  subtask_status?: string;
  activity?: TaskActivityResponse;
  type: 'primary' | 'other';
  is_read: boolean;
  created_at: string;
}

export interface InboxListResponse {
  inboxes: InboxResponse[];
  total: number;
  page: number;
  total_pages: number;
  primary_unread_count: number;
  other_unread_count: number;
}

// ── Calendar Events (Raw JSON, no {meta, data} on GET/POST/PUT!) ─────────────
export type CalendarLabel = 'Grooming' | 'Sprint Planning' | 'Deployment' | 'Discussion';
export type CalendarEventType = 'GROOMING' | 'SPRINT_PLANNING' | 'DEPLOYMENT' | 'DISCUSSION';

export interface CalendarEventResponse {
  id: number;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  url?: string;
  extendedProps: {
    calendar: CalendarLabel | string;
    guests: number[];
    guest_users: UserBrief[];
    location?: string;
    description?: string;
  };
}

// ── Ops (MongoLog) ───────────────────────────────────────────────────────────
export interface MongoLogItem {
  id: string;
  body: Record<string, unknown>;
  created_at: string;
  feature: string;
  level: string;
  message: string;
  source: string;
  raw?: Record<string, unknown>;
}

export interface MongoLogListResponse {
  collection: string;
  items: MongoLogItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}
