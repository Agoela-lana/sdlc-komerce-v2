import { useQuery } from '@tanstack/react-query';
import type { TaskFilterParams } from '@/types';
import {
  bugApi,
  tagApi,
  taskCoreApi,
  taskRelationsApi,
  taskSubtasksApi,
  testCaseApi,
} from '@/services/api';
import { APP_CONFIG } from '@/config';
import { queryKeys } from '@/lib/queryKeys';

export function useTasksListQuery(filters?: TaskFilterParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.tasks.list(filters),
    queryFn: ({ signal }) => taskCoreApi.list(filters, signal),
    enabled,
  });
}

export function useTasksBoardQuery(filters?: TaskFilterParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.tasks.board(filters),
    queryFn: ({ signal }) => taskCoreApi.board(filters, signal),
    enabled,
  });
}

export function useTaskJumpListQuery(search?: string, productId?: number | string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.tasks.jumpList(search, productId),
    queryFn: ({ signal }) => taskCoreApi.jumpList(search, productId, signal),
    enabled,
    staleTime: APP_CONFIG.queryStaleMs.short,
  });
}

export function useTaskDetailQuery(taskId: number | null) {
  return useQuery({
    queryKey: queryKeys.tasks.detail(taskId ?? 0),
    queryFn: ({ signal }) => taskCoreApi.get(taskId!, signal),
    enabled: Boolean(taskId),
  });
}

export function useTaskActivitiesQuery(taskId: number | null) {
  return useQuery({
    queryKey: queryKeys.tasks.activities(taskId ?? 0),
    queryFn: ({ signal }) => taskRelationsApi.listActivities(taskId!, signal),
    enabled: Boolean(taskId),
  });
}

export function useSubtaskActivitiesQuery(taskId: number | null, subtaskId: number | null) {
  return useQuery({
    queryKey: queryKeys.tasks.subtaskActivities(taskId ?? 0, subtaskId ?? 0),
    queryFn: ({ signal }) => taskSubtasksApi.listSubtaskActivities(taskId!, subtaskId!, signal),
    enabled: Boolean(taskId && subtaskId),
  });
}

export function useTaskTestCasesQuery(taskId: number | null) {
  return useQuery({
    queryKey: queryKeys.tasks.testCases(taskId ?? 0),
    queryFn: ({ signal }) => testCaseApi.listTestCases(taskId!, undefined, signal),
    enabled: Boolean(taskId),
  });
}

export function useTaskBugsQuery(taskId: number | null) {
  return useQuery({
    queryKey: queryKeys.tasks.bugs(taskId ?? 0),
    queryFn: ({ signal }) => bugApi.listBugs(taskId!, signal),
    enabled: Boolean(taskId),
  });
}

export function useTagsQuery(search?: string) {
  return useQuery({
    queryKey: queryKeys.tags.all(search),
    queryFn: ({ signal }) => tagApi.listTags(search, signal),
    staleTime: APP_CONFIG.queryStaleMs.default,
  });
}
