import { useMemo } from 'react';
import type { LeaderboardMember } from '@/components/dashboard/LeaderboardCard';
import {
  getPovMeta,
  getTaskSortRank,
  isActiveWorkflowStatus,
  matchesLeadDivision,
  type DashboardPovId,
} from '@/lib/dashboardPov';
import { DEFAULT_TASK_STATUSES, UIUX_TASK_STATUSES, getStatusMeta } from '@/lib/status';
import type {
  KPIDashboardResponse,
  ProductResponse,
  TaskResponse,
  TeamPerformanceResponse,
  UserPerformanceDetailResponse,
  UserResponse,
} from '@/types';
import type { PersonalKpiSummary } from './buildDashboardMetrics';
import type { TaskQueueItem } from './queue/types';

export function useDashboardViewModel({
  pov,
  user,
  dashboard,
  quarterPerformances,
  myQuarterPerformance,
  quarterTasks,
  tasks,
  products,
  selectedQuarter,
  selectedYear,
  currentQuarter,
  currentYear,
  selectedProjectId,
  selectedStaffId,
  selectedStatusFilter,
}: {
  pov: DashboardPovId;
  user: UserResponse | null;
  dashboard: KPIDashboardResponse | null;
  quarterPerformances: TeamPerformanceResponse[];
  myQuarterPerformance: UserPerformanceDetailResponse | null;
  quarterTasks: TaskResponse[];
  tasks: TaskResponse[];
  products: ProductResponse[];
  selectedQuarter: number;
  selectedYear: number;
  currentQuarter: number;
  currentYear: number;
  selectedProjectId: string;
  selectedStaffId: number | null;
  selectedStatusFilter: string;
}) {
  const povMeta = getPovMeta(pov);
  const isCurrentPeriod = selectedQuarter === currentQuarter && selectedYear === currentYear;
  const activeTaskSource = !isCurrentPeriod && povMeta.category === 'staff' ? quarterTasks : tasks;

  const staleDaysByTaskId = useMemo(() => {
    const map = new Map<number, number>();
    dashboard?.stale_tasks.forEach((t) => {
      const id = t.is_subtask ? t.parent_task_id : t.task_id;
      if (typeof t.days_stale === 'number') map.set(id, t.days_stale);
    });
    return map;
  }, [dashboard]);

  const effectiveProjectId = povMeta.hideProjectFilter ? 'all' : selectedProjectId;

  const scopedTasks = useMemo(
    () =>
      activeTaskSource.filter(
        (t) => effectiveProjectId === 'all' || String(t.product_id) === effectiveProjectId
      ),
    [activeTaskSource, effectiveProjectId]
  );

  const povTasks = useMemo<TaskQueueItem[]>(() => {
    const base = !isCurrentPeriod && povMeta.category === 'staff'
      ? scopedTasks
      : scopedTasks.filter((t) => {
      if (!isActiveWorkflowStatus(t.status, povMeta.isUiUxRoom)) return false;

      if (pov === 'lead_uiux') {
        const s = t.status.toLowerCase();
        const isUiUxStatus = ['design request', 'design proses', 'review pm/apm', 'revisi'].includes(s);
        const hasUiUxAssignee = t.assignees?.some((a) =>
          matchesLeadDivision(a.role_name || '', 'lead_uiux')
        );
        return isUiUxStatus || hasUiUxAssignee;
      }

      if (pov === 'staff_uiux') {
        const assignedToMe = user ? t.assignees?.some((a) => a.user_id === user.id) : false;
        const hasUiUxAssignee = t.assignees?.some((a) =>
          matchesLeadDivision(a.role_name || '', 'lead_uiux')
        );
        return assignedToMe || hasUiUxAssignee;
      }

      if (pov === 'staff_project') {
        if (!user) return true;
        const assigned = t.assignees?.some((a) => a.user_id === user.id);
        return assigned || t.watchers?.some((w) => w.id === user.id) || false;
      }

      if (pov === 'lead_fe' || pov === 'lead_be' || pov === 'lead_qa') {
        return (
          t.assignees?.some((a) => matchesLeadDivision(a.role_name || '', pov)) ||
          (pov === 'lead_qa' && ['testing {dev}', 'staging'].includes(t.status.toLowerCase()))
        );
      }

      if (pov === 'lead_tech') {
        return (
          t.assignees?.some((a) => matchesLeadDivision(a.role_name || '', 'lead_tech')) ||
          staleDaysByTaskId.has(t.id)
        );
      }

      return true;
    });

    const sourceItems: TaskQueueItem[] =
      base.length > 0
        ? base.map((t) => ({
            id: t.id,
            taskCode: t.task_code,
            title: t.title,
            status: t.status,
            priority: t.priority,
            dueDate: t.due_date,
            productName: t.product_name,
            points: t.total_points,
            daysStale: staleDaysByTaskId.get(t.id),
            isUrgent: (t.priority || '').toLowerCase() === 'urgent',
            assignees: (t.assignees || []).map((a) => ({
              userId: a.user_id,
              name: a.user_name,
              profilePicture: a.profile_picture,
              roleName: a.role_name,
            })),
            subtasks: (t.subtasks || []).map((s) => ({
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
          }))
        : [];

    return sourceItems.sort((a, b) => {
      const rankDiff =
        getTaskSortRank(a.status, povMeta.isUiUxRoom) - getTaskSortRank(b.status, povMeta.isUiUxRoom);
      if (rankDiff !== 0) return rankDiff;
      return (b.daysStale || 0) - (a.daysStale || 0);
    });
  }, [scopedTasks, pov, povMeta.category, povMeta.isUiUxRoom, user, staleDaysByTaskId, dashboard, isCurrentPeriod]);

  const staffScopedTasks = useMemo(() => {
    if (!selectedStaffId) return povTasks;
    return povTasks.filter((t) => t.assignees.some((a) => a.userId === selectedStaffId));
  }, [povTasks, selectedStaffId]);

  const normalizeStatusKey = (rawStatus?: string) => {
    const rawKey = (rawStatus || 'backlog').toLowerCase().trim();
    return !povMeta.isUiUxRoom && rawKey === 'in progress' ? 'lagi dikerjain' : rawKey;
  };

  const statusTabOptions = useMemo(() => {
    const counts = new Map<string, { label: string; count: number; dotColor: string }>();
    const roleStatuses = povMeta.isUiUxRoom ? UIUX_TASK_STATUSES : DEFAULT_TASK_STATUSES;

    roleStatuses.forEach((st) => {
      const key = st.toLowerCase().trim();
      const meta = getStatusMeta(st);
      counts.set(key, { label: meta.label, count: 0, dotColor: meta.dotColor });
    });

    staffScopedTasks.forEach((t) => {
      const key = normalizeStatusKey(t.status);
      const meta = getStatusMeta(t.status);
      const cur = counts.get(key);
      if (cur) cur.count += 1;
      else counts.set(key, { label: meta.label, count: 1, dotColor: meta.dotColor });
    });

    const roleOrder = new Map<string, number>();
    roleStatuses.forEach((st, idx) => roleOrder.set(st.toLowerCase().trim(), idx));

    const orderedStatuses = Array.from(counts.entries()).sort((a, b) => {
      const idxA = roleOrder.get(a[0]) ?? 999;
      const idxB = roleOrder.get(b[0]) ?? 999;
      if (idxA !== idxB) return idxA - idxB;
      return getTaskSortRank(a[0], povMeta.isUiUxRoom) - getTaskSortRank(b[0], povMeta.isUiUxRoom);
    });

    return [
      { value: 'all', label: 'All', badge: staffScopedTasks.length },
      ...orderedStatuses.map(([key, info]) => ({
        value: key,
        label: info.label,
        badge: info.count,
        dotColor: info.dotColor,
      })),
    ];
  }, [staffScopedTasks, povMeta.isUiUxRoom]);

  const filteredQueueTasks = useMemo(
    () =>
      staffScopedTasks.filter(
        (t) =>
          selectedStatusFilter === 'all' ||
          normalizeStatusKey(t.status) === normalizeStatusKey(selectedStatusFilter)
      ),
    [staffScopedTasks, selectedStatusFilter, povMeta.isUiUxRoom]
  );

  const leaderboardMembers = useMemo<LeaderboardMember[]>(() => {
    if (povMeta.category !== 'lead') return [];

    const revCountByUser = new Map<number, number>();
    tasks.forEach((t) => {
      if (t.status.toLowerCase() === 'revisi') {
        t.assignees?.forEach((a) => {
          revCountByUser.set(a.user_id, (revCountByUser.get(a.user_id) || 0) + 1);
        });
      }
    });

    const useCurrentKpi = isCurrentPeriod && (dashboard?.engineers?.length || 0) > 0;
    const rawMembers: LeaderboardMember[] = useCurrentKpi
      ? (dashboard?.engineers || []).map((e) => {
          const rev = revCountByUser.get(e.id) || 0;
          const needsAttention = e.result_score < 70 || rev >= 2;
          return {
            id: e.id,
            name: e.name,
            role: e.role,
            profilePicture: e.profile_picture,
            completedPoints: e.completed_points,
            targetPoint: e.target_point,
            resultScore: e.result_score,
            averageSprintScore: e.average_sprint_score,
            revisionCount: rev,
            needsAttention,
            attentionReason:
              rev >= 2 ? `${rev} revisi` : e.result_score < 70 ? 'Skor < 70' : undefined,
          };
        })
      : quarterPerformances.map((p) => {
          const rev = revCountByUser.get(p.user_id) || 0;
          const score = p.capaian_point_pct;
          const needsAttention = score < 70 || rev >= 2;
          return {
            id: p.user_id,
            name: p.username,
            role: p.role,
            profilePicture: p.profile_picture,
            completedPoints: p.total_points,
            targetPoint: p.target_point,
            resultScore: score,
            averageSprintScore: score,
            revisionCount: rev,
            needsAttention,
            attentionReason:
              rev >= 2 ? `${rev} revisi` : score < 70 ? 'Capaian < 70%' : undefined,
          };
        });

    const divMatched = rawMembers.filter((m) => matchesLeadDivision(m.role, pov));
    return divMatched.length > 0 ? divMatched : rawMembers;
  }, [pov, povMeta.category, isCurrentPeriod, dashboard, quarterPerformances, tasks]);

  const personalKpi = useMemo<PersonalKpiSummary>(() => {
    if (isCurrentPeriod && dashboard?.my_performance) return dashboard.my_performance;
    if (myQuarterPerformance) {
      return {
        sprint_count: myQuarterPerformance.sprint_count,
        active_sprint_count: myQuarterPerformance.active_sprint_count,
        total_tasks: myQuarterPerformance.sprints.reduce((s, sp) => s + (sp.total_tasks || 0), 0),
        completed_tasks: myQuarterPerformance.sprints.reduce((s, sp) => s + (sp.completed_tasks || 0), 0),
        total_points: myQuarterPerformance.total_points,
        active_points: myQuarterPerformance.active_points,
        completed_points: myQuarterPerformance.total_points,
        target_point: myQuarterPerformance.target_point,
        average_sprint_score: myQuarterPerformance.average_sprint_score,
        capaian_point_pct: myQuarterPerformance.capaian_point_pct,
        result_score: myQuarterPerformance.result_score,
      };
    }
    const matched = isCurrentPeriod
      ? dashboard?.engineers?.find((e) => user && e.id === user.id)
      : undefined;
    if (matched) {
      return {
        sprint_count: 0,
        active_sprint_count: dashboard?.active_sprints?.length ?? 0,
        total_tasks: matched.total_tasks,
        completed_tasks: Math.max(0, matched.total_tasks - povTasks.length),
        total_points: matched.total_points,
        active_points: matched.active_points,
        completed_points: matched.completed_points,
        target_point: matched.target_point,
        average_sprint_score: matched.average_sprint_score,
        capaian_point_pct: matched.capaian_point_pct,
        result_score: matched.result_score,
      };
    }
    return {
      sprint_count: 0,
      active_sprint_count: 0,
      total_tasks: povTasks.length,
      completed_tasks: 0,
      total_points: 0,
      active_points: isCurrentPeriod ? povTasks.reduce((acc, t) => acc + (t.points || 0), 0) : 0,
      completed_points: 0,
      target_point: user?.target_point || dashboard?.my_performance?.target_point || 0,
      average_sprint_score: 0,
      capaian_point_pct: 0,
      result_score: 0,
    };
  }, [isCurrentPeriod, dashboard, myQuarterPerformance, user, povTasks]);

  const myInvitedProjects = useMemo(() => {
    const byProduct = new Map<number, { activeCount: number; revisionCount: number }>();
    tasks.forEach((t) => {
      const mine =
        !user ||
        t.assignees?.some((a) => a.user_id === user.id) ||
        t.watchers?.some((w) => w.id === user.id);
      if (!mine || !isActiveWorkflowStatus(t.status, false)) return;
      const cur = byProduct.get(t.product_id) || { activeCount: 0, revisionCount: 0 };
      cur.activeCount += 1;
      if (t.status.toLowerCase() === 'revisi') cur.revisionCount += 1;
      byProduct.set(t.product_id, cur);
    });

    const invited = products
      .filter((p) => byProduct.has(p.id))
      .map((p) => {
        const counts = byProduct.get(p.id)!;
        const activeSprint = dashboard?.active_sprints.find(
          (s) => s.product_name.toLowerCase() === p.name.toLowerCase()
        );
        return {
          ...p,
          activeCount: counts.activeCount,
          revisionCount: counts.revisionCount,
          activeSprintTitle: activeSprint?.title || 'Ongoing Sprint',
        };
      });

    if (invited.length > 0) return invited;
    return products.slice(0, 2).map((p) => ({
      ...p,
      activeCount: 0,
      revisionCount: 0,
      activeSprintTitle: 'No active sprint',
    }));
  }, [products, tasks, user, dashboard]);

  return {
    povMeta,
    scopedTasks,
    povTasks,
    staffScopedTasks,
    statusTabOptions,
    filteredQueueTasks,
    leaderboardMembers,
    personalKpi,
    myInvitedProjects,
  };
}
