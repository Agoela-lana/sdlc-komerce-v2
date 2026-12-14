import type { ClickUpHierarchyItem } from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray } from './normalizers';

export interface ClickUpRemoteTask {
  id: string;
  name: string;
  description?: string;
  status?: { status?: string } | string;
  points?: number;
  priority?: { priority?: string } | string | null;
  date_created?: string;
  date_updated?: string;
  assignees?: { id: number; username: string; profilePicture?: string }[];
  subtasks?: ClickUpRemoteTask[];
}

export interface ImportClickUpPayload {
  product_id: number;
  tasks: {
    name: string;
    description: string;
    status: string;
    points: number;
    priority: string;
    date_created?: string;
    date_updated?: string;
    assignees: { id: number; username: string; profilePicture: string }[];
    subtasks: {
      name: string;
      description: string;
      status: string;
      points: number;
      priority: string;
      date_created?: string;
      date_updated?: string;
      assignees: { id: number; username: string; profilePicture: string }[];
    }[];
  }[];
}

function normalizeHierarchyNode(
  node: ClickUpHierarchyItem,
  fallbackType: string
): ClickUpHierarchyItem {
  const folderChildren = asArray(node.folders).map((f) => normalizeHierarchyNode(f, 'folder'));
  const listChildren = asArray(node.lists).map((l) => ({
    ...l,
    type: l.type || 'list',
  }));
  const explicitChildren = asArray(node.children).map((c) =>
    normalizeHierarchyNode(c, c.type || (c.children?.length ? 'folder' : 'list'))
  );
  const combined = [...folderChildren, ...listChildren, ...explicitChildren];
  return {
    ...node,
    type: node.type || fallbackType,
    children: combined.length > 0 ? combined : undefined,
  };
}

export const clickupApi = {
  hierarchy: async (signal?: AbortSignal): Promise<ClickUpHierarchyItem[]> => {
    const res = await request<
      | ClickUpHierarchyItem[]
      | { hierarchy?: ClickUpHierarchyItem[]; spaces?: ClickUpHierarchyItem[] }
      | null
    >('/clickup/hierarchy', { signal });
    const raw = Array.isArray(res) ? res : asArray(res?.hierarchy ?? res?.spaces);
    return raw.map((space) => normalizeHierarchyNode(space, 'space'));
  },

  tasks: async (
    params: {
      list_id: string;
      status?: string;
      date_updated_gt?: string;
      date_updated_lt?: string;
      assignee_id?: string;
    },
    signal?: AbortSignal
  ): Promise<ClickUpRemoteTask[]> => {
    const res = await request<ClickUpRemoteTask[] | { tasks?: ClickUpRemoteTask[] } | null>(
      `/clickup/tasks${buildQuery({ ...params })}`,
      { signal }
    );
    if (Array.isArray(res)) return res;
    return asArray(res?.tasks);
  },

  importTasks: async (payload: ImportClickUpPayload): Promise<{ imported?: number }> =>
    request<{ imported?: number }>('/tasks/import-clickup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  syncMembers: async (): Promise<{ synced_count: number }> =>
    request<{ synced_count: number }>('/clickup/sync-members', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
};
