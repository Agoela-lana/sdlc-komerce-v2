import type { TagResponse, UserBrief } from './common.types';
import type { AssigneeResponse, TaskGitLinkResponse, TaskMergeRequestResponse } from './task.types';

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

export interface PrdModuleResponse {
  id: number;
  product_id?: number | null;
  name: string;
  color: string;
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
