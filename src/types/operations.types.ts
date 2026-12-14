import type { ProductResponse, UserBrief } from './common.types';
import type { TaskActivityResponse } from './task.types';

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
  resolution_notes: string | null;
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
  description?: string;
  product?: { id: number; name: string; logo?: string } | null;
  attachments?: string[];
  status: string;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MyTaskOption {
  task_id: number;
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

export interface InboxResponse {
  id: number;
  user_id: number;
  task_id: number | null;
  task_title?: string;
  subtask_id?: number | null;
  subtask_title?: string;
  task_status?: string;
  subtask_status?: string;
  activity?: TaskActivityResponse;
  type: 'primary' | 'other';
  is_read: boolean;
  is_cleared?: boolean;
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
