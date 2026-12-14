import { useCallback, useEffect, useRef } from 'react';
import { gooeyToast } from 'goey-toast';
import { taskApi } from '@/services/api';
import {
  formatMarketingCategorySummary,
  getMarketingTaskPoints,
  isMarketingTask,
} from '@/lib/marketing';
import { buildAssigneesUpdatePayload, syncMainTaskAssignees } from '@/lib/taskAssignees';
import { useToast } from '@/context/ToastContext';
import type { TaskQueueItem, TaskQueuePatch } from '@/features/dashboard/queue/types';
import type { TaskResponse } from '@/types';

interface PendingUndoDelete {
  taskId: number;
  subtaskId?: number;
  label: string;
  taskSnapshot?: TaskResponse;
  originalIndex: number;
  undone: boolean;
}

export function mapTasksToQueueItems(
  list: TaskResponse[],
  options?: { isMarketingMode?: boolean }
): TaskQueueItem[] {
  return list.map((t) => {
    const marketing = options?.isMarketingMode || isMarketingTask(t);
    const categorySummary = marketing ? formatMarketingCategorySummary(t.description) : undefined;

    return {
      id: t.id,
      taskCode: t.task_code,
      title: t.title,
      status: t.status,
      priority: t.priority,
      dueDate: t.due_date,
      productName: marketing ? categorySummary : t.product_name,
      points: marketing ? getMarketingTaskPoints(t) : t.total_points,
      assignees: (t.assignees || []).map((a) => ({
        userId: a.user_id,
        name: a.user_name,
        profilePicture: a.profile_picture,
        roleName: a.role_name,
      })),
      subtasks: marketing
        ? []
        : (t.subtasks || []).map((s) => ({
            id: s.id,
            subtaskCode: s.subtask_code,
            title: s.title,
            status: s.status,
            priority: s.priority,
            dueDate: s.due_date,
            points: s.total_points,
            assignees: (s.assignees || []).map((a) => ({
              userId: a.user_id,
              name: a.user_name,
              profilePicture: a.profile_picture,
            })),
          })),
    };
  });
}

export function useTasksBoardActions({
  tasks,
  setTasksCache,
  invalidateTasks,
}: {
  tasks: TaskResponse[];
  setTasksCache: (updater: (prev: TaskResponse[]) => TaskResponse[]) => void;
  invalidateTasks: () => Promise<void>;
}) {
  const { toast } = useToast();
  const pendingUndoRef = useRef<PendingUndoDelete | null>(null);

  const handleInlineUpdateTask = useCallback(
    async (taskId: number, patch: TaskQueuePatch) => {
      const currentTask = tasks.find((t) => t.id === taskId);
      try {
        const nextAssignees =
          patch.assigneeIds !== undefined || patch.total_points !== undefined
            ? buildAssigneesUpdatePayload(currentTask?.assignees, {
                assigneeIds: patch.assigneeIds,
                totalPoints: patch.total_points,
              })
            : undefined;

        if (patch.total_points !== undefined && !nextAssignees) {
          toast('Assign minimal 1 member sebelum mengubah points', 'info');
          return;
        }

        if (patch.status !== undefined) {
          await taskApi.updateStatus(taskId, patch.status);
        }

        const apiPatch: Parameters<typeof taskApi.update>[1] = {
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
          ...(patch.due_date !== undefined ? { due_date: patch.due_date } : {}),
        };
        if (Object.keys(apiPatch).length > 0) {
          await taskApi.update(taskId, apiPatch);
        }
        if (nextAssignees !== undefined) {
          await syncMainTaskAssignees(taskId, currentTask?.assignees, nextAssignees);
        }
        await invalidateTasks();
      } catch (err) {
        toast('Failed to update task', 'error', err instanceof Error ? err.message : '');
      }
    },
    [tasks, invalidateTasks, toast]
  );

  const handleInlineUpdateSubtask = useCallback(
    async (taskId: number, subtaskId: number, patch: TaskQueuePatch) => {
      const currentSub = tasks
        .find((t) => t.id === taskId)
        ?.subtasks?.find((s) => s.id === subtaskId);
      try {
        const nextAssignees =
          patch.assigneeIds !== undefined || patch.total_points !== undefined
            ? buildAssigneesUpdatePayload(currentSub?.assignees, {
                assigneeIds: patch.assigneeIds,
                totalPoints: patch.total_points,
              })
            : undefined;

        if (patch.total_points !== undefined && !nextAssignees) {
          toast('Assign minimal 1 member sebelum mengubah points subtask', 'info');
          return;
        }

        await taskApi.updateSubtask(taskId, subtaskId, {
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
          ...(patch.due_date !== undefined ? { due_date: patch.due_date } : {}),
          ...(nextAssignees !== undefined ? { assignees: nextAssignees } : {}),
        });
        await invalidateTasks();
      } catch (err) {
        toast('Failed to update subtask', 'error', err instanceof Error ? err.message : '');
      }
    },
    [tasks, invalidateTasks, toast]
  );

  const handleDuplicateTask = useCallback(
    async (taskId: number, subtaskId?: number) => {
      const parent = tasks.find((t) => t.id === taskId);
      if (!parent) return;
      try {
        if (subtaskId) {
          const sub = parent.subtasks?.find((s) => s.id === subtaskId);
          if (!sub) return;
          await taskApi.createSubtask(taskId, {
            title: `${sub.title} (Copy)`,
            status: sub.status,
            priority: sub.priority || undefined,
          });
        } else {
          await taskApi.duplicateTask(taskId, {
            product_id: parent.product_id,
            status: parent.status,
            include_assignees: true,
            include_tags: true,
            include_prds: true,
          });
        }
        toast('Task duplicated', 'success');
        await invalidateTasks();
      } catch (err) {
        toast('Failed to duplicate task', 'error', err instanceof Error ? err.message : '');
      }
    },
    [tasks, invalidateTasks, toast]
  );

  const commitDelete = useCallback(
    async (item: PendingUndoDelete) => {
      try {
        if (item.subtaskId) await taskApi.deleteSubtask(item.taskId, item.subtaskId);
        else await taskApi.delete(item.taskId);
        await invalidateTasks();
      } catch (err) {
        toast('Failed to delete task', 'error', err instanceof Error ? err.message : '');
        await invalidateTasks();
      }
    },
    [invalidateTasks, toast]
  );

  useEffect(() => {
    return () => {
      const pending = pendingUndoRef.current;
      if (pending && !pending.undone) {
        pending.undone = true;
        pendingUndoRef.current = null;
        void commitDelete(pending);
      }
    };
  }, [commitDelete]);

  const handleDeleteTask = useCallback(
    async (taskId: number, subtaskId?: number) => {
      if (pendingUndoRef.current && !pendingUndoRef.current.undone) {
        const prev = pendingUndoRef.current;
        prev.undone = true;
        pendingUndoRef.current = null;
        await commitDelete(prev);
      }

      const idx = tasks.findIndex((t) => t.id === taskId);
      const taskSnap = idx !== -1 ? structuredClone(tasks[idx]) : undefined;
      const subSnap = subtaskId ? taskSnap?.subtasks?.find((s) => s.id === subtaskId) : undefined;
      const label = subtaskId
        ? subSnap?.title || `Subtask #${subtaskId}`
        : taskSnap
          ? `${taskSnap.task_code} · ${taskSnap.title}`
          : `Task #${taskId}`;

      setTasksCache((prev) => {
        if (subtaskId) {
          return prev.map((t) =>
            t.id === taskId
              ? { ...t, subtasks: (t.subtasks || []).filter((s) => s.id !== subtaskId) }
              : t
          );
        }
        return prev.filter((t) => t.id !== taskId);
      });

      const pendingItem: PendingUndoDelete = {
        taskId,
        subtaskId,
        label,
        taskSnapshot: taskSnap,
        originalIndex: idx >= 0 ? idx : 0,
        undone: false,
      };
      pendingUndoRef.current = pendingItem;

      const finalizeIfNotUndone = () => {
        if (!pendingItem.undone) {
          pendingItem.undone = true;
          if (pendingUndoRef.current === pendingItem) pendingUndoRef.current = null;
          void commitDelete(pendingItem);
        }
      };

      gooeyToast.info(`${label} dihapus`, {
        description: 'Terhapus permanen dalam 15 detik',
        duration: 15000,
        timing: { displayDuration: 15000 },
        showProgress: true,
        action: {
          label: 'Undo',
          successLabel: 'Task dikembalikan!',
          onClick: () => {
            pendingItem.undone = true;
            if (pendingUndoRef.current === pendingItem) pendingUndoRef.current = null;
            if (pendingItem.taskSnapshot) {
              const snap = pendingItem.taskSnapshot;
              setTasksCache((prev) => {
                if (prev.some((t) => t.id === snap.id)) {
                  return prev.map((t) => (t.id === snap.id ? snap : t));
                }
                const next = [...prev];
                const insertAt = Math.max(0, Math.min(next.length, pendingItem.originalIndex));
                next.splice(insertAt, 0, snap);
                return next;
              });
            } else {
              void invalidateTasks();
            }
          },
        },
        onAutoClose: finalizeIfNotUndone,
        onDismiss: finalizeIfNotUndone,
      });
    },
    [tasks, commitDelete, setTasksCache, invalidateTasks]
  );

  const handleCopyLink = useCallback(
    (taskId: number) => {
      const url = `${window.location.origin}/tasks?task_id=${taskId}`;
      navigator.clipboard?.writeText(url).catch(() => {});
      toast('Task link copied', 'success');
    },
    [toast]
  );

  return {
    handleInlineUpdateTask,
    handleInlineUpdateSubtask,
    handleDuplicateTask,
    handleDeleteTask,
    handleCopyLink,
  };
}
