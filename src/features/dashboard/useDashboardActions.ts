import { useQueryClient } from '@tanstack/react-query';
import { taskApi } from '@/services/api';
import { queryKeys } from '@/lib/queryKeys';
import { buildAssigneesUpdatePayload, syncMainTaskAssignees } from '@/lib/taskAssignees';
import { emitAppNotification } from '@/lib/notificationSound';
import { getStatusMeta } from '@/lib/status';
import { useToast } from '@/context/ToastContext';
import type { TaskResponse } from '@/types';
import type { TaskQueuePatch } from './queue/types';

export interface DashboardTaskPatch extends TaskQueuePatch {
  product_id?: number;
}

export function useDashboardActions(tasks: TaskResponse[]) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const invalidateDashboardTasks = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.kpi.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.inbox.all }),
    ]);
  };

  const handleInlineUpdateTask = async (taskId: number, patch: DashboardTaskPatch) => {
    const targetTask = tasks.find((t) => t.id === taskId);
    try {
      const apiPatch: Parameters<typeof taskApi.update>[1] = {};
      if (patch.title !== undefined) apiPatch.title = patch.title;
      if (patch.priority !== undefined) apiPatch.priority = patch.priority;
      if (patch.due_date !== undefined) apiPatch.due_date = patch.due_date;
      if (patch.product_id !== undefined) apiPatch.product_id = patch.product_id;

      let nextAssignees: ReturnType<typeof buildAssigneesUpdatePayload>;
      if (patch.assigneeIds !== undefined || patch.total_points !== undefined) {
        nextAssignees = buildAssigneesUpdatePayload(targetTask?.assignees, {
          assigneeIds: patch.assigneeIds,
          totalPoints: patch.total_points,
        });
        if (!nextAssignees && patch.total_points !== undefined) {
          toast('Assign minimal 1 member sebelum mengubah points', 'info');
          return;
        }
      }

      if (patch.status !== undefined) {
        await taskApi.updateStatus(taskId, patch.status);
      }
      if (Object.keys(apiPatch).length > 0) {
        await taskApi.update(taskId, apiPatch);
      }
      if (nextAssignees !== undefined) {
        await syncMainTaskAssignees(taskId, targetTask?.assignees, nextAssignees);
      }

      await invalidateDashboardTasks();
      const changeSummary =
        patch.status !== undefined
          ? `Status diubah ke ${getStatusMeta(patch.status).label}`
          : patch.priority !== undefined
            ? `Prioritas diubah ke ${patch.priority}`
            : patch.due_date !== undefined
              ? 'Due date diperbarui'
              : patch.total_points !== undefined
                ? `Points diubah menjadi ${patch.total_points} pts`
                : patch.title !== undefined
                  ? `Judul diubah ke "${patch.title}"`
                  : 'Assignee diperbarui';
      emitAppNotification(
        {
          kind: 'task',
          title: `Task ${targetTask?.task_code ? `#${targetTask.task_code}` : `#${taskId}`} diperbarui`,
          subtitle: targetTask?.product_name || 'Dashboard Task',
          body: `${changeSummary}${targetTask?.title ? ` — ${targetTask.title}` : ''}`,
          taskId,
        },
        { playSound: false, showSystem: false }
      );
      toast('Task updated', 'success');
    } catch (err) {
      toast('Update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleInlineUpdateSubtask = async (
    taskId: number,
    subtaskId: number,
    patch: TaskQueuePatch
  ) => {
    const parentTask = tasks.find((t) => t.id === taskId);
    const currentSub = parentTask?.subtasks?.find((s) => s.id === subtaskId);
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

      await invalidateDashboardTasks();
      toast('Subtask updated', 'success');
    } catch (err) {
      toast('Update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleDuplicateTask = async (taskId: number, subtaskId?: number) => {
    const source = tasks.find((t) => t.id === taskId);
    if (!source) return;
    try {
      if (subtaskId) {
        const sub = source.subtasks?.find((s) => s.id === subtaskId);
        if (!sub) return;
        await taskApi.createSubtask(taskId, {
          title: `${sub.title} (Copy)`,
          status: sub.status,
          priority: sub.priority || undefined,
        });
        await invalidateDashboardTasks();
        toast('Subtask duplicated', 'success');
        return;
      }

      const created = await taskApi.duplicateTask(source.id, {
        product_id: source.product_id,
        status: source.status,
        subtask_ids: (source.subtasks || []).map((s) => s.id),
        include_assignees: true,
        include_tags: true,
        include_prds: true,
      });
      await invalidateDashboardTasks();
      toast('Task duplicated', 'success', `${created.task_code || `#${created.id}`} created`);
    } catch (err) {
      toast('Duplicate failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleDeleteTask = async (taskId: number, subtaskId?: number) => {
    try {
      if (subtaskId) {
        await taskApi.deleteSubtask(taskId, subtaskId);
        await invalidateDashboardTasks();
        toast('Subtask deleted', 'success');
        return;
      }
      await taskApi.delete(taskId);
      await invalidateDashboardTasks();
      toast('Task deleted', 'success');
    } catch (err) {
      toast('Delete failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleBulkUpdate = async (
    entries: { taskId: number; subtaskId?: number }[],
    patch: DashboardTaskPatch
  ) => {
    const results = await Promise.allSettled(
      entries.map(async (entry) => {
        const targetTask = tasks.find((t) => t.id === entry.taskId);
        if (entry.subtaskId) {
          const targetSub = targetTask?.subtasks?.find((s) => s.id === entry.subtaskId);
          const apiPatch: Parameters<typeof taskApi.updateSubtask>[2] = {};
          if (patch.title !== undefined) apiPatch.title = patch.title;
          if (patch.status !== undefined) apiPatch.status = patch.status;
          if (patch.priority !== undefined) apiPatch.priority = patch.priority;
          if (patch.due_date !== undefined) apiPatch.due_date = patch.due_date;
          if (patch.assigneeIds !== undefined || patch.total_points !== undefined) {
            const nextAssignees = buildAssigneesUpdatePayload(targetSub?.assignees, {
              assigneeIds: patch.assigneeIds,
              totalPoints: patch.total_points,
            });
            if (nextAssignees) apiPatch.assignees = nextAssignees;
          }
          await taskApi.updateSubtask(entry.taskId, entry.subtaskId, apiPatch);
          return;
        }
        const apiPatch: Parameters<typeof taskApi.update>[1] = {};
        if (patch.title !== undefined) apiPatch.title = patch.title;
        if (patch.priority !== undefined) apiPatch.priority = patch.priority;
        if (patch.due_date !== undefined) apiPatch.due_date = patch.due_date;
        if (patch.product_id !== undefined) apiPatch.product_id = patch.product_id;

        const nextAssignees =
          patch.assigneeIds !== undefined || patch.total_points !== undefined
            ? buildAssigneesUpdatePayload(targetTask?.assignees, {
                assigneeIds: patch.assigneeIds,
                totalPoints: patch.total_points,
              })
            : undefined;

        if (patch.status !== undefined) {
          await taskApi.updateStatus(entry.taskId, patch.status);
        }
        if (Object.keys(apiPatch).length > 0) {
          await taskApi.update(entry.taskId, apiPatch);
        }
        if (nextAssignees !== undefined) {
          await syncMainTaskAssignees(entry.taskId, targetTask?.assignees, nextAssignees);
        }
      })
    );
    await invalidateDashboardTasks();
    const okCount = results.filter((r) => r.status === 'fulfilled').length;
    const failCount = results.length - okCount;
    if (failCount === 0) {
      toast(`${okCount} item diperbarui`, 'success');
    } else {
      toast(`${okCount} berhasil, ${failCount} gagal diperbarui`, 'error');
    }
  };

  const handleBulkDelete = async (entries: { taskId: number; subtaskId?: number }[]) => {
    const results = await Promise.allSettled(
      entries.map((entry) =>
        entry.subtaskId
          ? taskApi.deleteSubtask(entry.taskId, entry.subtaskId)
          : taskApi.delete(entry.taskId)
      )
    );
    await invalidateDashboardTasks();
    const okCount = results.filter((r) => r.status === 'fulfilled').length;
    const failCount = results.length - okCount;
    if (failCount === 0) {
      toast(`${okCount} item dihapus`, 'success');
    } else {
      toast(`${okCount} terhapus, ${failCount} gagal dihapus`, 'error');
    }
  };

  const handleCopyTaskLink = (taskId: number) => {
    const url = `${window.location.origin}/tasks?task_id=${taskId}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    toast('Link copied', 'success', url);
  };

  return {
    handleInlineUpdateTask,
    handleInlineUpdateSubtask,
    handleDuplicateTask,
    handleDeleteTask,
    handleBulkUpdate,
    handleBulkDelete,
    handleCopyTaskLink,
  };
}
