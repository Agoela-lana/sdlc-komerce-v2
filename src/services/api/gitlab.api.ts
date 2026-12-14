import type {
  GitLabBranch,
  GitLabProject,
  TaskGitLinkResponse,
  TaskMergeRequestResponse,
} from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray } from './normalizers';

export interface GitlabSummaryResponse {
  total_mrs: number;
  merged_mrs: number;
  open_mrs: number;
  git_links: TaskGitLinkResponse[];
  branches: TaskGitLinkResponse[];
  merge_requests: TaskMergeRequestResponse[];
}

function normalizeGitlabSummary(
  res: Partial<GitlabSummaryResponse> | null | undefined
): GitlabSummaryResponse {
  const mrs = asArray(res?.merge_requests);
  const links = asArray(res?.git_links ?? res?.branches);
  const mergedCount =
    res?.merged_mrs ??
    mrs.filter((m) => (m.status || m.state || '').toLowerCase() === 'merged').length;
  const openCount =
    res?.open_mrs ??
    mrs.filter((m) => {
      const s = (m.status || m.state || '').toLowerCase();
      return s === 'opened' || s === 'open';
    }).length;
  return {
    total_mrs: res?.total_mrs ?? mrs.length,
    merged_mrs: mergedCount,
    open_mrs: openCount,
    git_links: links,
    branches: links,
    merge_requests: mrs,
  };
}

export const gitlabApi = {
  listProjects: async (search?: string, signal?: AbortSignal): Promise<GitLabProject[]> =>
    asArray(
      await request<GitLabProject[] | null>(`/gitlab/projects${buildQuery({ search })}`, { signal })
    ),

  listBranches: async (
    projectId: number,
    search?: string,
    signal?: AbortSignal
  ): Promise<GitLabBranch[]> =>
    asArray(
      await request<GitLabBranch[] | null>(
        `/gitlab/projects/${projectId}/branches${buildQuery({ search })}`,
        { signal }
      )
    ),

  createBranch: async (
    projectId: number,
    payload: {
      task_id?: number;
      subtask_id?: number;
      branch_name: string;
      ref_branch: string;
    }
  ): Promise<TaskGitLinkResponse> =>
    request<TaskGitLinkResponse>(`/gitlab/projects/${projectId}/branches`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createMergeRequest: async (payload: {
    task_id: number;
    subtask_id?: number;
    git_link_id?: number;
    project_id?: number;
    repo_url?: string;
    source_branch: string;
    target_branch: string;
    title: string;
    description?: string;
    remove_source_branch?: boolean;
    squash?: boolean;
  }): Promise<TaskMergeRequestResponse> =>
    request<TaskMergeRequestResponse>('/gitlab/merge-requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  addTaskGitLink: async (
    taskId: number,
    payload: { subtask_id?: number; service_name: string; repo_url: string; branch_name: string }
  ): Promise<TaskGitLinkResponse> =>
    request<TaskGitLinkResponse>(`/tasks/${taskId}/git-links`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteTaskGitLink: async (taskId: number, linkId: number): Promise<null> =>
    request<null>(`/tasks/${taskId}/git-links/${linkId}`, { method: 'DELETE' }),

  sprintSummary: async (sprintId: number, signal?: AbortSignal): Promise<GitlabSummaryResponse> => {
    const res = await request<Partial<GitlabSummaryResponse> | null>(
      `/internal-sprints/${sprintId}/gitlab-summary`,
      { signal }
    );
    return normalizeGitlabSummary(res);
  },

  deploymentSummary: async (
    deploymentId: number,
    signal?: AbortSignal
  ): Promise<GitlabSummaryResponse> => {
    const res = await request<Partial<GitlabSummaryResponse> | null>(
      `/deployments/${deploymentId}/gitlab-summary`,
      { signal }
    );
    return normalizeGitlabSummary(res);
  },
};
