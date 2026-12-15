import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { taskApi } from '@/services/api';
import { queryKeys } from '@/lib/queryKeys';
import { buildAssigneesUpdatePayload } from '@/lib/taskAssignees';
import { emitAppNotification, extractMentionTargets } from '@/lib/notificationSound';
import { useToast } from '@/context/ToastContext';
import { useAuth } from '@/context/AuthContext';
import type { SubtaskResponse, TaskActivityResponse, TaskResponse, UserResponse } from '@/types';

export function useTaskInspectorMutations({
  task,
  activeSubtask,
  activeSubtaskId,
  users,
  loadAll,
  onClearActiveSubtask,
  onUpdated,
  onAppendSubtaskActivity,
}: {
  task: TaskResponse | null;
  activeSubtask: SubtaskResponse | null;
  activeSubtaskId: number | null;
  users: UserResponse[];
  loadAll: (id: number) => Promise<void>;
  onClearActiveSubtask: () => void;
  onUpdated?: () => void;
  onAppendSubtaskActivity: (subId: number, act: TaskActivityResponse) => void;
}) {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const handleAddSubtask = async (title: string) => {
    if (!task || !title.trim()) return;
    setBusy(true);
    try {
      await taskApi.createSubtask(task.id, { title: title.trim(), status: 'backlog' });
      await loadAll(task.id);
      onUpdated?.();
      toast('Subtask added', 'success');
    } catch (err) {
      toast('Could not add subtask', 'error', err instanceof Error ? err.message : '');
    } finally {
      setBusy(false);
    }
  };

  const handleSubtaskPatch = async (
    subId: number,
    patch: { total_points?: number; priority?: string; assigneeIds?: number[] }
  ) => {
    if (!task) return;
    const targetSub = task.subtasks?.find((s) => s.id === subId);
    try {
      const nextAssignees =
        patch.assigneeIds !== undefined || patch.total_points !== undefined
          ? buildAssigneesUpdatePayload(targetSub?.assignees, {
              assigneeIds: patch.assigneeIds,
              totalPoints: patch.total_points,
            })
          : undefined;
      if (patch.total_points !== undefined && !nextAssignees) {
        toast('Assign minimal 1 member pada subtask sebelum mengubah points', 'info');
        return;
      }
      await taskApi.updateSubtask(task.id, subId, {
        ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
        ...(nextAssignees !== undefined ? { assignees: nextAssignees } : {}),
      });
      await loadAll(task.id);
      onUpdated?.();
      toast('Subtask updated', 'success');
    } catch (err) {
      toast('Failed updating subtask', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleDeleteSubtask = async (subId: number) => {
    if (!task) return;
    try {
      await taskApi.deleteSubtask(task.id, subId);
      if (activeSubtaskId === subId) onClearActiveSubtask();
      await loadAll(task.id);
      onUpdated?.();
      toast('Subtask deleted', 'success');
    } catch (err) {
      toast('Delete failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleAddTestCase = async (title: string, behavior: 'positive' | 'negative') => {
    if (!task || !title.trim()) return;
    setBusy(true);
    try {
      await taskApi.createTestCase(task.id, {
        title: title.trim(),
        behavior,
        type: 'functional',
        priority: 'normal',
      });
      await loadAll(task.id);
      onUpdated?.();
      toast('Test case added', 'success');
    } catch (err) {
      toast('Could not add test case', 'error', err instanceof Error ? err.message : '');
    } finally {
      setBusy(false);
    }
  };

  const handleRunTest = async (
    tcId: number,
    status: 'passed' | 'failed',
    environment: 'development' | 'staging' | 'production' = 'development'
  ) => {
    if (!task) return;
    try {
      await taskApi.addTestResult(tcId, { environment, status });
      toast(`Test marked ${status} (${environment})`, status === 'passed' ? 'success' : 'error');
      await loadAll(task.id);
    } catch (err) {
      toast('Could not save test result', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleDeleteTestCase = async (tcId: number) => {
    if (!task) return;
    try {
      await taskApi.deleteTestCase(tcId);
      toast('Test case deleted', 'info');
      await loadAll(task.id);
      onUpdated?.();
    } catch (err) {
      toast('Delete failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleAddBug = async (
    title: string,
    severity: 'critical' | 'major' | 'minor' | 'trivial',
    category: 'frontend' | 'backend' | 'all' | 'other' = 'other'
  ) => {
    if (!task || !title.trim()) return;
    setBusy(true);
    try {
      await taskApi.createBug({
        task_id: task.id,
        title: title.trim(),
        category,
        severity,
      });
      await loadAll(task.id);
      onUpdated?.();
      toast('Bug reported', 'success');
    } catch (err) {
      toast('Could not add bug', 'error', err instanceof Error ? err.message : '');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteBug = async (bugId: number) => {
    if (!task) return;
    try {
      await taskApi.deleteBug(bugId);
      toast('Bug deleted', 'info');
      await loadAll(task.id);
      onUpdated?.();
    } catch (err) {
      toast('Delete failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleBugStatus = async (bugId: number, status: string) => {
    if (!task) return;
    try {
      await taskApi.updateBug(bugId, { status });
      toast('Bug updated', 'success', `Status → ${status}`);
      await loadAll(task.id);
    } catch (err) {
      toast('Could not update bug', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handlePostComment = async (content: string) => {
    if (!task || !content.trim()) return;
    const trimmed = content.trim();
    setBusy(true);
    try {
      if (activeSubtask) {
        const subId = activeSubtask.id;
        const createdAct = await taskApi.addSubtaskActivity(task.id, subId, trimmed);
        onAppendSubtaskActivity(subId, createdAct);
        await queryClient.invalidateQueries({
          queryKey: queryKeys.tasks.subtaskActivities(task.id, subId),
        });
      } else {
        await taskApi.addActivity(task.id, trimmed);
        await loadAll(task.id);
      }

      const { targets } = extractMentionTargets(trimmed, users);
      const code = activeSubtask ? activeSubtask.subtask_code : task.task_code;
      if (targets.length > 0) {
        emitAppNotification({
          kind: 'mention',
          mentionSource: 'task',
          title: `${user?.name || users[0]?.name || 'Team Member'} menyebut ${targets.map((t) => `@${t}`).join(', ')} di #${code}`,
          subtitle: activeSubtask
            ? `Task Comment · ${task.task_code}`
            : `Task Comment · ${task.product_name || 'SDLC'}`,
          body: trimmed,
          taskId: task.id,
        });
      } else {
        emitAppNotification(
          {
            kind: 'task',
            title: `Komentar baru di #${code}`,
            subtitle: activeSubtask ? task.task_code : task.product_name || 'Task Activity',
            body: trimmed,
            taskId: task.id,
          },
          { playSound: false, showSystem: false }
        );
      }
      return true;
    } catch (err) {
      toast('Failed posting comment', 'error', err instanceof Error ? err.message : '');
      return false;
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    handleAddSubtask,
    handleSubtaskPatch,
    handleDeleteSubtask,
    handleAddTestCase,
    handleRunTest,
    handleDeleteTestCase,
    handleAddBug,
    handleBugStatus,
    handleDeleteBug,
    handlePostComment,
  };
}
