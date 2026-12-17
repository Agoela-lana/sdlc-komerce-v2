import type { TagResponse, UserBrief } from './common.types';

export interface AssigneeResponse {
  id: number;
  user_id: number;
  user_name: string;
  profile_picture?: string;
  role_name?: string;
  points: number;
}

export interface TaskAssigneeInput {
  user_id: number;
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
  project_id?: number;
  mr_iid?: number;
  title: string;
  source_branch: string;
  target_branch: string;
  /** Backend field name is `status` */
  status: string;
  /** @deprecated Transitional alias populated from `status` until Wave 2 UI update */
  state?: string;
  web_url: string;
  created_at?: string;
}

export interface TaskPrdResponse {
  id: number;
  prd_id: number;
  product_id?: number;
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

export interface TaskSprintResponse {
  id: number;
  title: string;
  name?: string;
  type: 'internal' | 'clickup' | string;
  status: string;
  start_date?: string | null;
  end_date?: string | null;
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
  sprints?: TaskSprintResponse[];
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
  /** Backend returns nested UserBrief object */
  created_by?: UserBrief | number | null;
  /** @deprecated Populated via normalizer from created_by.name during transition */
  created_by_name?: string;
  assignees?: AssigneeResponse[];
  watchers?: UserBrief[];
  tags?: TagResponse[];
  subtasks?: SubtaskResponse[];
  sprints?: TaskSprintResponse[];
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
  /** Backend returns nested `user` object */
  user?: UserBrief | null;
  /** @deprecated Transitional fields normalized from `user` until Wave 2/4 UI update */
  user_id?: number;
  user_name?: string;
  profile_picture?: string;
  activity_type: string;
  content?: string | null;
  old_value?: string;
  new_value?: string;
  created_at: string;
}

export interface TaskFilterParams {
  product_id?: number | string;
  status?: string;
  status_not?: string;
  exclude_status?: string;
  priority?: string;
  assignee_id?: number | string;
  created_by?: number | string;
  created_by_not?: number | string;
  tag_id?: number | string;
  created_at_start?: string;
  created_at_end?: string;
  updated_at_start?: string;
  updated_at_end?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateTaskPayload {
  product_id: number;
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  due_date?: string;
  assignees?: TaskAssigneeInput[];
  assignee_ids?: number[];
  watcher_ids?: number[];
  prds?: { id: number; feature: string; product_name?: string }[];
}

export interface UpdateTaskPayload {
  product_id?: number;
  title?: string;
  description?: string;
  status?: string;
  priority?: string | null;
  due_date?: string | null;
  assignees?: TaskAssigneeInput[];
  watcher_ids?: number[];
}

export interface UpdateSubtaskPayload {
  title?: string;
  description?: string;
  status?: string;
  priority?: string | null;
  due_date?: string | null;
  assignees?: TaskAssigneeInput[];
  watcher_ids?: number[];
}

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

export interface CreateBugPayload {
  task_id?: number;
  clickup_task_id?: string;
  test_case_id?: number | null;
  test_result_id?: number | null;
  subtask_ids?: number[];
  title: string;
  description?: string;
  category: string;
  severity: string;
  environment?: string;
  documentation_links?: string[];
}
