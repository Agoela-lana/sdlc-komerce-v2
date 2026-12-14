import type { AssigneeResponse, TaskAssigneeInput } from '@/types';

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
