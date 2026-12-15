import type { AssigneeResponse, TaskAssigneeInput } from '@/types';
import { taskApi } from '@/services/api';

/**
 * Backend calculates `total_points` strictly as the sum of `assignees[].points`
 * and ignores any top-level `total_points` or `assignee_ids` fields.
 */
export function buildAssigneesUpdatePayload(
  existing: AssigneeResponse[] | undefined,
  options: {
    assigneeIds?: number[];
    totalPoints?: number;
  }
): TaskAssigneeInput[] | undefined {
  const current = existing ?? [];
  const pointsByUserId = new Map<number, number>();
  current.forEach((a) => pointsByUserId.set(a.user_id, a.points ?? 0));

  let nextList: TaskAssigneeInput[];
  if (options.assigneeIds !== undefined) {
    nextList = options.assigneeIds.map((uid) => ({
      user_id: uid,
      points: pointsByUserId.get(uid) ?? 0,
    }));
  } else {
    nextList = current.map((a) => ({
      user_id: a.user_id,
      points: a.points ?? 0,
    }));
  }

  if (options.totalPoints !== undefined) {
    const target = Math.max(0, Math.round(options.totalPoints));
    if (nextList.length === 0) {
      return undefined;
    }
    if (nextList.length === 1) {
      nextList[0] = { ...nextList[0], points: target };
    } else {
      const othersSum = nextList.slice(1).reduce((sum, a) => sum + a.points, 0);
      if (target >= othersSum) {
        nextList[0] = { ...nextList[0], points: target - othersSum };
      } else {
        const base = Math.floor(target / nextList.length);
        let remainder = target - base * nextList.length;
        nextList = nextList.map((a) => {
          const extra = remainder > 0 ? 1 : 0;
          remainder = Math.max(0, remainder - 1);
          return { ...a, points: base + extra };
        });
      }
    }
  }

  return nextList;
}

/**
 * Synchronize Main Task assignees & points via the dedicated backend endpoints:
 * - POST   /tasks/:id/assignees
 * - PUT    /tasks/:id/assignees/:assigneeId
 * - DELETE /tasks/:id/assignees/:assigneeId
 *
 * Matches v1 behavior so points persist reliably and `points_changed` activity is logged.
 */
export async function syncMainTaskAssignees(
  taskId: number,
  existing: AssigneeResponse[] | undefined,
  desired: TaskAssigneeInput[]
): Promise<void> {
  const current = existing ?? [];
  const existingByUserId = new Map<number, AssigneeResponse>();
  current.forEach((a) => existingByUserId.set(a.user_id, a));

  const desiredByUserId = new Map<number, TaskAssigneeInput>();
  desired.forEach((d) => desiredByUserId.set(d.user_id, d));

  // If any existing record lacks a real DB assignee ID, fall back to PUT /tasks/:id
  const hasMissingDbId = current.some((a) => !a.id || a.id <= 0);
  if (hasMissingDbId) {
    await taskApi.update(taskId, { assignees: desired });
    return;
  }

  // 1. Remove unassigned members
  for (const curr of current) {
    if (!desiredByUserId.has(curr.user_id)) {
      await taskApi.removeAssignee(taskId, curr.id);
    }
  }

  // 2. Update points for existing members whose points changed
  for (const d of desired) {
    const curr = existingByUserId.get(d.user_id);
    if (curr && Number(curr.points ?? 0) !== Number(d.points ?? 0)) {
      await taskApi.updateAssignee(taskId, curr.id, d.points);
    }
  }

  // 3. Add newly assigned members with their points
  for (const d of desired) {
    if (!existingByUserId.has(d.user_id)) {
      await taskApi.addAssignee(taskId, d.user_id, d.points);
    }
  }
}
