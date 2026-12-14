export interface UploadFileResponse {
  path: string;
  url: string;
  object_name?: string;
  file_name?: string;
  content_type?: string;
  file_size?: number;
}

export interface GitLabProject {
  id: number;
  name: string;
  path_with_namespace: string;
  web_url: string;
  default_branch?: string;
}

export interface GitLabBranch {
  name: string;
  web_url?: string;
  default?: boolean;
  merged?: boolean;
}

export interface ClickUpHierarchyItem {
  id: string;
  name: string;
  type?: string;
  children?: ClickUpHierarchyItem[];
  folders?: ClickUpHierarchyItem[];
  lists?: ClickUpHierarchyItem[];
}

export interface QaTestStatsResponse {
  total: number;
  passed: number;
  failed: number;
  untested: number;
  blocked?: number;
  retest?: number;
  task_groups?: unknown[];
  by_environment?: Record<string, { passed: number; failed: number; untested: number }>;
}

export interface BugStatsResponse {
  total: number;
  open: number;
  fixing?: number;
  fixed?: number;
  resolved: number;
  closed?: number;
  notes?: number;
  task_groups?: unknown[];
  by_severity?: Record<string, number>;
  by_category?: Record<string, number>;
}
