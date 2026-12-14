import type { TaskResponse } from './task.types';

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
