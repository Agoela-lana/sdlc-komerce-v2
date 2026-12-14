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
import {
  DEFAULT_TASK_STATUSES,
  MARKETING_TASK_STATUSES,
  UIUX_TASK_STATUSES,
  getStatusMeta,
} from '@/lib/status';
import {
  calculateMarketingPoints,
  isMarketingTask,
  parseMarketingMeta,
  serializeMarketingMeta,
  type MarketingCategorySelection,
} from '@/lib/marketing';
import { isMarketingLead, isMarketingRole } from '@/lib/rbac';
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
  isMarketingMode = false,
  onNavigateTask,
  onClose,
  onUpdated,
}: {
  taskId: number | null;
  initialSubtaskId: number | null;
  orderedTaskIds: number[];
  isUiUxRoom: boolean;
  isMarketingMode?: boolean;
  onNavigateTask?: (taskId: number) => void;
  onClose: () => void;
  onUpdated?: () => void;
}) {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const canEditDescription = useMemo(() => {
    const r = (user?.role_name || '').toLowerCase();
    return ['lead', 'product manager', 'admin'].some((k) => r.includes(k)) || r === 'pm' || r === 'apm';
  }, [user?.role_name]);

  const [activeSubtaskId, setActiveSubtaskId] = useState<number | null>(initialSubtaskId);
  const [subtaskActivitiesMap, setSubtaskActivitiesMap] = useState<
    Record<number, TaskActivityResponse[]>
  >({});
  const [localFiles, setLocalFiles] = useState<Record<string, LocalFileMeta>>({});

  const isMarketingUser = isMarketingMode || isMarketingRole(user?.role_name);
  const taskQuery = useTaskDetailQuery(taskId);
  const activitiesQuery = useTaskActivitiesQuery(taskId);
  const nonMktTaskId = isMarketingUser ? null : taskId;
  const subtaskActivitiesQuery = useSubtaskActivitiesQuery(nonMktTaskId, isMarketingUser ? null : activeSubtaskId);
  const testCasesQuery = useTaskTestCasesQuery(nonMktTaskId);
  const bugsQuery = useTaskBugsQuery(nonMktTaskId);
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

  const useMarketingMode = useMemo(() => {
    if (isMarketingMode || isMarketingRole(user?.role_name)) return true;
    return isMarketingTask(task);
  }, [isMarketingMode, user?.role_name, task]);

  const canManageMarketingCategories = useMemo(
    () => isMarketingLead(user?.role_name),
    [user?.role_name]
  );

  const parsedMarketing = useMemo(
    () => parseMarketingMeta(task?.description),
    [task?.description]
  );

  const useUiUxStatuses = useMemo(() => {
    if (useMarketingMode) return false;
    if (isUiUxRoom) return true;
    const st = (task?.status || '').toLowerCase();
    return ['design request', 'design proses', 'review pm/apm', 'complete task'].includes(st);
  }, [useMarketingMode, isUiUxRoom, task?.status]);

  const roleStatuses = useMemo(
    () =>
      useMarketingMode
        ? [...MARKETING_TASK_STATUSES]
        : useUiUxStatuses
          ? [...UIUX_TASK_STATUSES]
          : [...DEFAULT_TASK_STATUSES],
    [useMarketingMode, useUiUxStatuses]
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
        onDown: () => idx >= 0 && idx < orderedTaskIds.length - 1 && onNavigateTask(orderedTaskIds[idx + 1]),
        labelUp: 'Previous task',
        labelDown: 'Next task',
      };
    }
    return { canUp: false, canDown: false, onUp: () => {}, onDown: () => {}, labelUp: 'Previous task', labelDown: 'Next task' };
  }, [activeSubtask, subtasks, taskId, orderedTaskIds, onNavigateTask]);

  const notifyTaskUpdate = (title: string, subtitle: string, body: string, id: number) =>
    emitAppNotification({ kind: 'task', title, subtitle, body, taskId: id }, { playSound: false, showSystem: false });

  const handleStatusChange = async (nextStatus: string) => {
    if (!task) return;
    try {
      const statusLabel = getStatusMeta(nextStatus).label;
      if (activeSubtask) {
        await taskApi.updateSubtask(task.id, activeSubtask.id, { status: nextStatus });
        toast('Subtask status updated', 'success', `${activeSubtask.subtask_code} → ${statusLabel}`);
      } else {
        await taskApi.updateStatus(task.id, nextStatus);
        toast('Status updated', 'success', `${task.task_code} → ${statusLabel}`);
      }
      notifyTaskUpdate(
        `${activeSubtask ? `Subtask #${activeSubtask.subtask_code}` : `Task #${task.task_code}`} diperbarui`,
        activeSubtask ? task.task_code : task.product_name || 'Task Activity',
        `Status diubah ke ${statusLabel}.`,
        task.id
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

        const resolvedDescription =
          patch.description !== undefined && useMarketingMode
            ? serializeMarketingMeta(patch.description, {
                startDate: parsedMarketing.meta?.startDate ?? null,
                categories: parsedMarketing.meta?.categories ?? [],
              })
            : patch.description;
        const taskBody: Parameters<typeof taskApi.update>[1] = {
          ...(resolvedDescription !== undefined ? { description: resolvedDescription } : {}),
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
      notifyTaskUpdate(
        `Task #${activeSubtask ? activeSubtask.subtask_code : task.task_code} diperbarui`,
        task.product_name || 'Task Activity',
        `${successLabel} — ${activeSubtask ? activeSubtask.title : task.title}`,
        task.id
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

  const handleMarketingMetaUpdate = async (
    nextMeta: {
      categories?: MarketingCategorySelection[];
      startDate?: string | null;
      dueDate?: string | null;
    },
    successLabel: string
  ) => {
    if (!task) return;
    const nextCategories = nextMeta.categories ?? parsedMarketing.meta?.categories ?? [];
    const nextStartDate =
      nextMeta.startDate !== undefined ? nextMeta.startDate : (parsedMarketing.meta?.startDate ?? null);
    const nextPoints = calculateMarketingPoints(nextCategories);
    const nextDescription = serializeMarketingMeta(parsedMarketing.cleanDescription, {
      startDate: nextStartDate,
      categories: nextCategories,
    });
    const currentSingle = (task.assignees || []).slice(0, 1);
    const syncedAssignees =
      currentSingle.length > 0
        ? [{ ...currentSingle[0], points: nextPoints }]
        : undefined;
    try {
      await taskApi.update(task.id, {
        description: nextDescription,
        ...(nextMeta.dueDate !== undefined ? { due_date: nextMeta.dueDate } : {}),
        ...(syncedAssignees ? { assignees: syncedAssignees } : {}),
      });
      toast(successLabel, 'success');
      await loadAll(task.id);
      onUpdated?.();
    } catch (err) {
      toast('Update failed', 'error', err instanceof Error ? err.message : '');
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
    useMarketingMode,
    canManageMarketingCategories,
    cleanDescription: useMarketingMode ? parsedMarketing.cleanDescription : task?.description || '',
    marketingCategories: parsedMarketing.meta?.categories ?? [],
    marketingStartDate: parsedMarketing.meta?.startDate ?? null,
    canEditDescription,
    navState,
    localFiles,
    registerLocalFiles: (files: Record<string, LocalFileMeta>) =>
      setLocalFiles((prev) => ({ ...prev, ...files })),
    handleStatusChange,
    handleFieldUpdate,
    handleMarketingMetaUpdate,
    updateScopedActivities,
    ...mutations,
  };
}
