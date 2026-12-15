import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { taskApi } from '@/services/api';
import { useProductsQuery, useUsersQuery } from '@/hooks/queries/useWorkspaceQueries';
import {
  useSubtaskActivitiesQuery,
  useTaskActivitiesQuery,
  useTaskBugsQuery,
  useTaskDetailQuery,
  useTaskTestCasesQuery,
} from '@/hooks/queries/useTaskQueries';
import { queryKeys } from '@/lib/queryKeys';
import { buildAssigneesUpdatePayload, syncMainTaskAssignees } from '@/lib/taskAssignees';
import { emitAppNotification } from '@/lib/notificationSound';
import { DEFAULT_TASK_STATUSES, UIUX_TASK_STATUSES, getStatusMeta } from '@/lib/status';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import type { SubtaskResponse, TaskActivityResponse, TaskResponse } from '@/types';
import type { LocalFileMeta } from './fileBlockUtils';
import { useTaskInspectorMutations } from './useTaskInspectorMutations';

export function useTaskInspectorController({
  taskId,
  initialSubtaskId,
  orderedTaskIds,
  isUiUxRoom,
  onNavigateTask,
  onClose,
  onUpdated,
}: {
  taskId: number | null;
  initialSubtaskId: number | null;
  orderedTaskIds: number[];
  isUiUxRoom: boolean;
  onNavigateTask?: (taskId: number) => void;
  onClose: () => void;
  onUpdated?: () => void;
}) {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const canEditDescription = useMemo(() => {
    const r = (user?.role_name || '').toLowerCase();
    return (
      r.includes('lead') ||
      r.includes('product manager') ||
      r === 'pm' ||
      r === 'apm' ||
      r.includes('admin')
    );
  }, [user?.role_name]);

  const [activeSubtaskId, setActiveSubtaskId] = useState<number | null>(initialSubtaskId);
  const [subtaskActivitiesMap, setSubtaskActivitiesMap] = useState<
    Record<number, TaskActivityResponse[]>
  >({});
  const [localFiles, setLocalFiles] = useState<Record<string, LocalFileMeta>>({});

  const taskQuery = useTaskDetailQuery(taskId);
  const activitiesQuery = useTaskActivitiesQuery(taskId);
  const subtaskActivitiesQuery = useSubtaskActivitiesQuery(taskId, activeSubtaskId);
  const testCasesQuery = useTaskTestCasesQuery(taskId);
  const bugsQuery = useTaskBugsQuery(taskId);
  const { data: users = [] } = useUsersQuery(undefined, Boolean(taskId));
  const { data: products = [] } = useProductsQuery(Boolean(taskId));

  const task = taskQuery.data ?? null;
  const activities = activitiesQuery.data ?? [];
  const testCases = testCasesQuery.data?.items ?? [];
  const bugs = bugsQuery.data ?? [];

  useEffect(() => {
    setActiveSubtaskId(initialSubtaskId ?? null);
  }, [initialSubtaskId, taskId]);

  useEffect(() => {
    if (taskQuery.isError && taskId) {
      toast(
        'Failed to load task',
        'error',
        taskQuery.error instanceof Error ? taskQuery.error.message : ''
      );
      onClose();
    }
  }, [taskQuery.isError, taskQuery.error, taskId, toast, onClose]);

  useEffect(() => {
    if (activeSubtaskId && subtaskActivitiesQuery.data) {
      setSubtaskActivitiesMap((prev) => ({
        ...prev,
        [activeSubtaskId]: subtaskActivitiesQuery.data,
      }));
    }
  }, [activeSubtaskId, subtaskActivitiesQuery.data]);

  const loadAll = useCallback(
    async (id: number) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.detail(id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.activities(id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.testCases(id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.bugs(id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.kpi.all }),
      ]);
    },
    [queryClient]
  );

  const useUiUxStatuses = useMemo(() => {
    if (isUiUxRoom) return true;
    const st = (task?.status || '').toLowerCase();
    return ['design request', 'design proses', 'review pm/apm', 'complete task'].includes(st);
  }, [isUiUxRoom, task?.status]);

  const roleStatuses = useMemo(
    () => (useUiUxStatuses ? [...UIUX_TASK_STATUSES] : [...DEFAULT_TASK_STATUSES]),
    [useUiUxStatuses]
  );

  const subtasks = task?.subtasks || [];
  const activeSubtask: SubtaskResponse | null = useMemo(
    () => (activeSubtaskId ? subtasks.find((s) => s.id === activeSubtaskId) || null : null),
    [subtasks, activeSubtaskId]
  );

  const navState = useMemo(() => {
    if (activeSubtask && subtasks.length > 0) {
      const idx = subtasks.findIndex((s) => s.id === activeSubtask.id);
      return {
        canUp: idx > 0,
        canDown: idx >= 0 && idx < subtasks.length - 1,
        onUp: () => idx > 0 && setActiveSubtaskId(subtasks[idx - 1].id),
        onDown: () => idx >= 0 && idx < subtasks.length - 1 && setActiveSubtaskId(subtasks[idx + 1].id),
        labelUp: 'Previous subtask',
        labelDown: 'Next subtask',
      };
    }
    if (taskId && orderedTaskIds.length > 1 && onNavigateTask) {
      const idx = orderedTaskIds.indexOf(taskId);
      return {
        canUp: idx > 0,
        canDown: idx >= 0 && idx < orderedTaskIds.length - 1,
        onUp: () => idx > 0 && onNavigateTask(orderedTaskIds[idx - 1]),
        onDown: () =>
          idx >= 0 && idx < orderedTaskIds.length - 1 && onNavigateTask(orderedTaskIds[idx + 1]),
        labelUp: 'Previous task',
        labelDown: 'Next task',
      };
    }
    return {
      canUp: false,
      canDown: false,
      onUp: () => {},
      onDown: () => {},
      labelUp: 'Previous task',
      labelDown: 'Next task',
    };
  }, [activeSubtask, subtasks, taskId, orderedTaskIds, onNavigateTask]);

  const handleStatusChange = async (nextStatus: string) => {
    if (!task) return;
    try {
      if (activeSubtask) {
        await taskApi.updateSubtask(task.id, activeSubtask.id, { status: nextStatus });
        toast(
          'Subtask status updated',
          'success',
          `${activeSubtask.subtask_code} → ${getStatusMeta(nextStatus).label}`
        );
      } else {
        await taskApi.updateStatus(task.id, nextStatus);
        toast('Status updated', 'success', `${task.task_code} → ${getStatusMeta(nextStatus).label}`);
      }
      emitAppNotification(
        {
          kind: 'task',
          title: `${activeSubtask ? `Subtask #${activeSubtask.subtask_code}` : `Task #${task.task_code}`} diperbarui`,
          subtitle: activeSubtask ? task.task_code : task.product_name || 'Task Activity',
          body: `Status diubah ke ${getStatusMeta(nextStatus).label}.`,
          taskId: task.id,
        },
        { playSound: false, showSystem: false }
      );
      await loadAll(task.id);
      onUpdated?.();
    } catch (err) {
      toast('Status update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleFieldUpdate = async (
    patch: {
      description?: string;
      priority?: string;
      due_date?: string | null;
      total_points?: number;
      product_id?: number;
      product_name?: string;
      assignees?: TaskResponse['assignees'];
    },
    successLabel: string
  ) => {
    if (!task) return;
    try {
      if (activeSubtask) {
        const nextSubAssignees =
          patch.assignees !== undefined
            ? patch.assignees.map((a) => ({
                user_id: a.user_id,
                points: a.points,
              }))
            : patch.total_points !== undefined
              ? buildAssigneesUpdatePayload(activeSubtask.assignees, {
                  totalPoints: patch.total_points,
                })
              : undefined;

        if (patch.total_points !== undefined && patch.assignees === undefined && !nextSubAssignees) {
          toast('Assign minimal 1 member pada subtask sebelum mengubah points', 'info');
          return;
        }

        const subBody: Record<string, unknown> = {
          ...(patch.description !== undefined ? { description: patch.description } : {}),
          ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
          ...(patch.due_date !== undefined ? { due_date: patch.due_date } : {}),
          ...(nextSubAssignees !== undefined ? { assignees: nextSubAssignees } : {}),
        };
        if (Object.keys(subBody).length > 0) {
          await taskApi.updateSubtask(task.id, activeSubtask.id, subBody);
        }
      } else {
        const nextTaskAssignees =
          patch.assignees !== undefined
            ? patch.assignees.map((a) => ({ user_id: a.user_id, points: a.points }))
            : patch.total_points !== undefined
              ? buildAssigneesUpdatePayload(task.assignees, { totalPoints: patch.total_points })
              : undefined;

        if (patch.total_points !== undefined && patch.assignees === undefined && !nextTaskAssignees) {
          toast('Assign minimal 1 member sebelum mengubah points', 'info');
          return;
        }

        const taskBody: Parameters<typeof taskApi.update>[1] = {
          ...(patch.description !== undefined ? { description: patch.description } : {}),
          ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
          ...(patch.due_date !== undefined ? { due_date: patch.due_date } : {}),
          ...(patch.product_id !== undefined ? { product_id: patch.product_id } : {}),
        };

        if (Object.keys(taskBody).length > 0) {
          await taskApi.update(task.id, taskBody);
        }
        if (nextTaskAssignees !== undefined) {
          await syncMainTaskAssignees(task.id, task.assignees, nextTaskAssignees);
        }
      }
      toast(successLabel, 'success');
      emitAppNotification(
        {
          kind: 'task',
          title: `Task #${activeSubtask ? activeSubtask.subtask_code : task.task_code} diperbarui`,
          subtitle: task.product_name || 'Task Activity',
          body: `${successLabel} — ${activeSubtask ? activeSubtask.title : task.title}`,
          taskId: task.id,
        },
        { playSound: false, showSystem: false }
      );
      await loadAll(task.id);
      onUpdated?.();
    } catch (err) {
      toast('Update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const mutations = useTaskInspectorMutations({
    task,
    activeSubtask,
    activeSubtaskId,
    users,
    loadAll,
    onClearActiveSubtask: () => setActiveSubtaskId(null),
    onUpdated,
    onAppendSubtaskActivity: (subId, act) =>
      setSubtaskActivitiesMap((prev) => ({ ...prev, [subId]: [act, ...(prev[subId] || [])] })),
  });

  const updateScopedActivities = (
    updater: (prev: TaskActivityResponse[]) => TaskActivityResponse[]
  ) => {
    if (activeSubtask) {
      const subId = activeSubtask.id;
      setSubtaskActivitiesMap((prev) => ({ ...prev, [subId]: updater(prev[subId] || []) }));
    } else if (task) {
      queryClient.setQueryData<TaskActivityResponse[]>(
        queryKeys.tasks.activities(task.id),
        (prev) => updater(prev ?? [])
      );
    }
  };

  return {
    loading: taskQuery.isLoading,
    task,
    activeSubtask,
    activeSubtaskId,
    setActiveSubtaskId,
    subtasks,
    scopedActivities: activeSubtask ? subtaskActivitiesMap[activeSubtask.id] || [] : activities,
    testCases,
    bugs,
    users,
    products,
    roleStatuses,
    useUiUxStatuses,
    canEditDescription,
    navState,
    localFiles,
    registerLocalFiles: (files: Record<string, LocalFileMeta>) =>
      setLocalFiles((prev) => ({ ...prev, ...files })),
    handleStatusChange,
    handleFieldUpdate,
    updateScopedActivities,
    ...mutations,
  };
}
