import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  BookOpen,
  Bug,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  FileText,
  FlaskConical,
  FolderKanban,
  GitPullRequest,
  Layers,
  MoreHorizontal,
  Palette,
  Plus,
  Rocket,
  Sparkles,
  Ticket,
  Trash2,
  TrendingUp,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  deploymentApi,
  incidentApi,
  kpiApi,
  performanceApi,
  productApi,
  roadmapApi,
  taskApi,
  ticketApi,
  userApi,
} from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type {
  DeploymentListResponse,
  IncidentResponse,
  KPIDashboardResponse,
  ProductResponse,
  RoadmapQuarterGroup,
  TaskResponse,
  TeamPerformanceResponse,
  TicketResponse,
  UserResponse,
} from '../types/api';
import type { WorkspaceOutletContext } from '../components/layout/AppShell';
import {
  Avatar,
  Button,
  GaugeRing,
  ProgressBar,
  SegmentedControl,
  SelectField,
  SheetModal,
  SkeletonTransition,
} from '../components/ui/Primitives';
import { DashboardSkeleton } from '../components/ui/PageSkeletons';
import { MetricCard, type MetricCardProps } from '../components/ui/MetricCard';
import { SectionCard } from '../components/ui/SectionCard';
import { ActionBanner } from '../components/ui/ActionBanner';
import { PipelineStrip, type PipelineStage } from '../components/dashboard/PipelineStrip';
import { TaskQueueList, type TaskQueueItem } from '../components/dashboard/TaskQueueList';
import { LeaderboardCard, type LeaderboardMember } from '../components/dashboard/LeaderboardCard';
import { EmptyBoxIllustration } from '../components/ui/EmptyBoxIllustration';
import {
  getPovMeta,
  getTaskSortRank,
  isActiveWorkflowStatus,
  matchesLeadDivision,
} from '../lib/dashboardPov';
import { DEFAULT_TASK_STATUSES, UIUX_TASK_STATUSES, getScoreColor, getStatusMeta } from '../lib/status';
import { emitAppNotification } from '../lib/notificationSound';
import { cn, getCurrentQuarter, round1 } from '../lib/utils';

export function DashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { openTaskInspector, openCreateTask, refreshTrigger, dashboardPov: pov } =
    useOutletContext<WorkspaceOutletContext>();

  const currentQ = getCurrentQuarter();
  const [selectedQuarter, setSelectedQuarter] = useState<number>(currentQ.quarter);
  const [selectedYear, setSelectedYear] = useState<number>(currentQ.year);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [selectedStaffId, setSelectedStaffId] = useState<number | null>(null);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [pickExistingOpen, setPickExistingOpen] = useState(false);
  const [pickExistingSearch, setPickExistingSearch] = useState('');
  const pickExistingRef = useRef<HTMLDivElement>(null);
  const [responsiveMaxTabs, setResponsiveMaxTabs] = useState<number>(4);
  const tabBarRowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = tabBarRowRef.current;
    if (!el) return;
    const updateTabsCount = (width: number) => {
      if (width >= 760) {
        setResponsiveMaxTabs(5);
      } else if (width >= 630) {
        setResponsiveMaxTabs(4);
      } else {
        setResponsiveMaxTabs(3);
      }
    };
    updateTabsCount(el.getBoundingClientRect().width);
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateTabsCount(entry.contentRect.width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!pickExistingOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (pickExistingRef.current && !pickExistingRef.current.contains(e.target as Node)) {
        setPickExistingOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickExistingOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [pickExistingOpen]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<Record<string, boolean>>({});
  const [bulkMoreOpen, setBulkMoreOpen] = useState(false);
  const [bulkPopover, setBulkPopover] = useState<null | 'status' | 'assignees' | 'date' | 'product'>(null);
  const bulkBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!bulkPopover) return;
    const onDown = (e: MouseEvent) => {
      if (bulkBarRef.current && !bulkBarRef.current.contains(e.target as Node)) {
        setBulkPopover(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBulkPopover(null);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [bulkPopover]);
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const bulkMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!bulkMoreOpen && !bulkMoveOpen) return;
    const onDown = (e: MouseEvent) => {
      if (bulkMenuRef.current && !bulkMenuRef.current.contains(e.target as Node)) {
        setBulkMoreOpen(false);
        setBulkMoveOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBulkMoreOpen(false);
        setBulkMoveOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [bulkMoreOpen, bulkMoveOpen]);

  const [dashboard, setDashboard] = useState<KPIDashboardResponse | null>(null);
  const [quarterPerformances, setQuarterPerformances] = useState<TeamPerformanceResponse[]>([]);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [deployments, setDeployments] = useState<DeploymentListResponse[]>([]);
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [roadmaps, setRoadmaps] = useState<RoadmapQuarterGroup[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const povMeta = getPovMeta(pov);

  // Reset sub-filters when POV changes from top header
  useEffect(() => {
    setSelectedStaffId(null);
    setSelectedStatusFilter('all');
    if (getPovMeta(pov).hideProjectFilter) {
      setSelectedProjectId('all');
    }
  }, [pov]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.allSettled([
      kpiApi.getDashboard(),
      performanceApi.list({ quarter: selectedQuarter, year: selectedYear, limit: 50 }),
      taskApi.list({ limit: 120 }),
      productApi.list(),
      deploymentApi.list({ limit: 30 }),
      incidentApi.list({ limit: 20 }),
      ticketApi.list({ limit: 30 }),
      roadmapApi.list({ year: selectedYear }),
      userApi.list(),
    ]).then(([kpiRes, perfRes, taskRes, prodRes, depRes, incRes, tktRes, roadRes, userRes]) => {
      if (!active) return;

      if (kpiRes.status === 'fulfilled') {
        setDashboard(kpiRes.value);
      } else {
        setError(kpiRes.reason instanceof Error ? kpiRes.reason.message : 'Failed to load KPI dashboard');
      }

      if (perfRes.status === 'fulfilled') setQuarterPerformances(perfRes.value.performances || []);
      if (taskRes.status === 'fulfilled') setTasks(taskRes.value.tasks || []);
      if (prodRes.status === 'fulfilled') setProducts(prodRes.value || []);
      if (depRes.status === 'fulfilled') setDeployments(depRes.value.deployments || []);
      if (incRes.status === 'fulfilled') setIncidents(incRes.value.items || []);
      if (tktRes.status === 'fulfilled') setTickets(tktRes.value.items || []);
      if (roadRes.status === 'fulfilled') setRoadmaps(roadRes.value || []);
      if (userRes.status === 'fulfilled') setUsers(userRes.value || []);

      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [refreshTrigger, selectedQuarter, selectedYear]);

  // ── Stale / Urgent Lookup Map from /kpi/dashboard ──────────────────────────
  const staleDaysByTaskId = useMemo(() => {
    const map = new Map<number, number>();
    dashboard?.stale_tasks.forEach((t) => {
      const id = t.is_subtask ? t.parent_task_id : t.task_id;
      if (typeof t.days_stale === 'number') map.set(id, t.days_stale);
    });
    return map;
  }, [dashboard]);

  // ── Project-filtered Tasks (Ignored for UI/UX single-room POVs) ────────────
  const effectiveProjectId = povMeta.hideProjectFilter ? 'all' : selectedProjectId;

  const scopedTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (effectiveProjectId !== 'all' && String(t.product_id) !== effectiveProjectId) {
        return false;
      }
      return true;
    });
  }, [tasks, effectiveProjectId]);

  // ── Division-filtered Tasks & Normalized TaskQueueItems ────────────────────
  const povTasks = useMemo<TaskQueueItem[]>(() => {
    const base = scopedTasks.filter((t) => {
      if (!isActiveWorkflowStatus(t.status, povMeta.isUiUxRoom)) return false;

      if (pov === 'lead_uiux') {
        const s = t.status.toLowerCase();
        const isUiUxStatus = ['design request', 'design proses', 'review pm/apm', 'revisi'].includes(s);
        const hasUiUxAssignee = t.assignees?.some((a) => matchesLeadDivision(a.role_name || '', 'lead_uiux'));
        return isUiUxStatus || hasUiUxAssignee;
      }

      if (pov === 'staff_uiux') {
        const assignedToMe = user ? t.assignees?.some((a) => a.user_id === user.id) : false;
        const hasUiUxAssignee = t.assignees?.some((a) => matchesLeadDivision(a.role_name || '', 'lead_uiux'));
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

    // Fallback to dashboard alerts if taskApi list is empty for the filtered view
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
        : [...(dashboard?.urgent_tasks || []), ...(dashboard?.stale_tasks || [])].map((a) => ({
            id: a.is_subtask ? a.parent_task_id : a.task_id,
            title: a.task_name,
            status: a.status,
            sprintTitle: a.sprint_title,
            points: a.points,
            daysStale: a.days_stale,
            assignees: (a.assignees || []).map((u) => ({
              userId: u.user_id,
              name: u.name,
              profilePicture: u.profile_picture,
            })),
          }));

    return sourceItems.sort((a, b) => {
      const rankDiff = getTaskSortRank(a.status, povMeta.isUiUxRoom) - getTaskSortRank(b.status, povMeta.isUiUxRoom);
      if (rankDiff !== 0) return rankDiff;
      return (b.daysStale || 0) - (a.daysStale || 0);
    });
  }, [scopedTasks, pov, povMeta.isUiUxRoom, user, staleDaysByTaskId, dashboard]);

  const staffScopedTasks = useMemo(() => {
    if (!selectedStaffId) return povTasks;
    return povTasks.filter((t) => t.assignees.some((a) => a.userId === selectedStaffId));
  }, [povTasks, selectedStaffId]);

  const statusTabOptions = useMemo(() => {
    const counts = new Map<string, { label: string; count: number; dotColor: string }>();
    const roleStatuses = povMeta.isUiUxRoom ? UIUX_TASK_STATUSES : DEFAULT_TASK_STATUSES;

    // Seed all workflow statuses belonging to the active role/POV so 0-count tabs are always visible
    roleStatuses.forEach((st) => {
      const key = st.toLowerCase().trim();
      const meta = getStatusMeta(st);
      counts.set(key, { label: meta.label, count: 0, dotColor: meta.dotColor });
    });

    staffScopedTasks.forEach((t) => {
      const rawKey = (t.status || 'backlog').toLowerCase().trim();
      const key = !povMeta.isUiUxRoom && rawKey === 'in progress' ? 'lagi dikerjain' : rawKey;
      const meta = getStatusMeta(t.status);
      const cur = counts.get(key);
      if (cur) {
        cur.count += 1;
      } else {
        counts.set(key, { label: meta.label, count: 1, dotColor: meta.dotColor });
      }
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
        icon: (
          <span
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{ backgroundColor: info.dotColor }}
          />
        ),
      })),
    ];
  }, [staffScopedTasks, povMeta.isUiUxRoom]);

  const filteredQueueTasks = useMemo(() => {
    return staffScopedTasks.filter((t) => {
      if (selectedStatusFilter !== 'all' && t.status.toLowerCase() !== selectedStatusFilter.toLowerCase()) {
        return false;
      }
      return true;
    });
  }, [staffScopedTasks, selectedStatusFilter]);

  // ── Leaderboard Members (Quarter-Aware, Division-Scoped) ───────────────────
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

    const useCurrentKpi = selectedQuarter === currentQ.quarter && (dashboard?.engineers?.length || 0) > 0;
    const rawMembers: LeaderboardMember[] = useCurrentKpi
      ? (dashboard?.engineers || []).map((e) => {
          const rev = revCountByUser.get(e.id) || 0;
          // Finalized decision: UI/UX has no automatic -20% point penalty; flag attention by low score or revision pileup
          const needsAttention = e.result_score < 70 || rev >= 2;
          const attentionReason =
            rev >= 2 ? `${rev} revisi` : e.result_score < 70 ? 'Skor < 70' : undefined;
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
            attentionReason,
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
            attentionReason: rev >= 2 ? `${rev} revisi` : score < 70 ? 'Capaian < 70%' : undefined,
          };
        });

    const divMatched = rawMembers.filter((m) => matchesLeadDivision(m.role, pov));
    return divMatched.length > 0 ? divMatched : rawMembers;
  }, [pov, povMeta.category, selectedQuarter, currentQ.quarter, dashboard, quarterPerformances, tasks]);

  // ── Staff Personal KPI (Strictly Private — Never Shows Other Staff) ────────
  const personalKpi = useMemo(() => {
    if (dashboard?.my_performance) return dashboard.my_performance;
    const matched =
      dashboard?.engineers?.find((e) => user && e.id === user.id) ||
      dashboard?.engineers?.[0];
    if (matched) {
      return {
        sprint_count: 4,
        active_sprint_count: dashboard?.active_sprints?.length || 1,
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
      active_points: povTasks.reduce((acc, t) => acc + (t.points || 0), 0),
      completed_points: 0,
      target_point: user?.target_point || 60,
      average_sprint_score: 0,
      capaian_point_pct: 0,
      result_score: 0,
    };
  }, [dashboard, user, povTasks]);

  // ── Staff Project-Based: My Invited Projects (Simulated V1 via task/watcher relation) ──
  const myInvitedProjects = useMemo(() => {
    const byProduct = new Map<number, { activeCount: number; revisionCount: number }>();
    tasks.forEach((t) => {
      const mine = !user || t.assignees?.some((a) => a.user_id === user.id) || t.watchers?.some((w) => w.id === user.id);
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

  // ── Row 1: 4 Adaptive Spotlight Cards ──────────────────────────────────────
  const toggleStatusCard = (statusKey: string) => {
    setSelectedStatusFilter((prev) => (prev === statusKey ? 'all' : statusKey));
  };

  const countByStatus = (list: TaskQueueItem[], statusKey: string) =>
    list.filter((t) => t.status.toLowerCase() === statusKey.toLowerCase()).length;

  const row1Metrics = useMemo<MetricCardProps[]>(() => {
    const revCount = countByStatus(povTasks, 'revisi');

    switch (pov) {
      case 'lead_uiux':
        return [
          {
            label: 'Request Design Masuk',
            value: countByStatus(povTasks, 'design request'),
            icon: <Palette className="w-4 h-4" />,
            tone: 'indigo',
            subtext: 'Antrean permintaan desain di room UI/UX',
            active: selectedStatusFilter === 'design request',
            onClick: () => toggleStatusCard('design request'),
          },
          {
            label: 'Design Process',
            value: countByStatus(povTasks, 'design proses'),
            icon: <Sparkles className="w-4 h-4" />,
            tone: 'blue',
            subtext: 'Sedang dikerjakan oleh tim UI/UX',
            active: selectedStatusFilter === 'design proses',
            onClick: () => toggleStatusCard('design proses'),
          },
          {
            label: 'Review APM/PM',
            value: countByStatus(povTasks, 'review pm/apm'),
            icon: <Eye className="w-4 h-4" />,
            tone: 'orange',
            subtext: 'Menunggu approval sebelum handoff',
            active: selectedStatusFilter === 'review pm/apm',
            onClick: () => toggleStatusCard('review pm/apm'),
          },
          {
            label: 'Task Revisi UI/UX',
            value: revCount,
            icon: <AlertTriangle className="w-4 h-4" />,
            tone: 'red',
            subtext: 'Tanpa penalti poin otomatis (adjust manual)',
            active: selectedStatusFilter === 'revisi',
            onClick: () => toggleStatusCard('revisi'),
          },
        ];

      case 'lead_pm': {
        const pm = dashboard?.pm_metrics;
        const deliveryPct =
          pm && pm.total_sprinted_tasks > 0
            ? Math.round((pm.live_sprinted_tasks / pm.total_sprinted_tasks) * 100)
            : 0;
        const qRoadmap = roadmaps.find((r) => r.quarter === selectedQuarter);
        const totalRoad = qRoadmap?.items.length || 0;
        const doneRoad =
          qRoadmap?.items.filter((i) => ['released', 'completed', 'live'].includes((i.release_status || '').toLowerCase()))
            .length || 0;
        const roadPct = totalRoad > 0 ? Math.round((doneRoad / totalRoad) * 100) : 0;
        const openTickets = tickets.filter((t) => !['closed', 'resolved'].includes((t.status || '').toLowerCase())).length;

        return [
          {
            label: 'Sprint Delivery Rate',
            value: `${deliveryPct}%`,
            icon: <Zap className="w-4 h-4" />,
            tone: 'green',
            progress: deliveryPct,
            subtext: pm ? `${pm.live_sprinted_tasks} live dari ${pm.total_sprinted_tasks} sprinted tasks` : 'Proxy KPI PM V1',
          },
          {
            label: `Roadmap Q${selectedQuarter} Progress`,
            value: `${roadPct}%`,
            icon: <FolderKanban className="w-4 h-4" />,
            tone: 'blue',
            progress: roadPct,
            subtext: `${doneRoad}/${totalRoad} inisiatif selesai`,
          },
          {
            label: 'Pending Review PM/APM',
            value: countByStatus(povTasks, 'review pm/apm'),
            icon: <Eye className="w-4 h-4" />,
            tone: 'orange',
            subtext: 'Desain / konsep menunggu approval PM',
            active: selectedStatusFilter === 'review pm/apm',
            onClick: () => toggleStatusCard('review pm/apm'),
          },
          {
            label: 'Open Tickets',
            value: openTickets,
            icon: <Ticket className="w-4 h-4" />,
            tone: openTickets > 5 ? 'red' : 'purple',
            subtext: 'Tiket support aktif yang perlu triase',
          },
        ];
      }

      // Shared Engineering Lead Template (FE Lead & BE Lead)
      case 'lead_fe':
      case 'lead_be': {
        const isFe = pov === 'lead_fe';
        const divLabel = isFe ? 'FE' : 'BE';
        const divRawTasks = scopedTasks.filter((t) =>
          t.assignees?.some((a) => matchesLeadDivision(a.role_name || '', pov))
        );
        const pendingMrs = divRawTasks.reduce(
          (sum, t) => sum + (t.merge_requests?.filter((m) => m.state === 'opened').length || 0),
          0
        );
        const openBugs = divRawTasks.reduce((sum, t) => sum + (t.bugs_count || 0), 0);
        const docsReadyCount = divRawTasks.filter(
          (t) => (t.prds?.length || 0) > 0 || (t.git_links?.length || 0) > 0
        ).length;
        const docsPct = divRawTasks.length > 0 ? Math.round((docsReadyCount / divRawTasks.length) * 100) : 100;

        return [
          {
            label: `Pending ${divLabel} Merge Requests`,
            value: pendingMrs,
            icon: <GitPullRequest className="w-4 h-4" />,
            tone: 'blue',
            subtext: `MR terbuka menunggu review ${divLabel} Lead`,
          },
          {
            label: `Task Revisi ${divLabel}`,
            value: revCount,
            icon: <AlertTriangle className="w-4 h-4" />,
            tone: 'red',
            subtext: `Prioritas tertinggi tim ${divLabel}`,
            active: selectedStatusFilter === 'revisi',
            onClick: () => toggleStatusCard('revisi'),
          },
          {
            label: `Open ${divLabel} Bugs`,
            value: openBugs,
            icon: <Bug className="w-4 h-4" />,
            tone: openBugs > 0 ? 'orange' : 'green',
            subtext: `Bug aktif pada task divisi ${divLabel}`,
          },
          {
            label: isFe ? 'Docs FE Compliance' : 'Tech Docs (ERD/Swagger)',
            value: `${docsPct}%`,
            icon: <FileText className="w-4 h-4" />,
            tone: docsPct >= 80 ? 'green' : 'orange',
            progress: docsPct,
            subtext: isFe ? 'Kepatuhan dokumentasi task FE' : 'Kelengkapan ERD/Swagger (blocker FE)',
          },
        ];
      }

      case 'lead_tech': {
        const activeDeps = deployments.filter((d) => !['live', 'completed', 'rejected'].includes((d.status || '').toLowerCase())).length;
        const pendingApproval = deployments.filter((d) => (d.status || '').toLowerCase() === 'request').length;
        const activeInc = incidents.filter((i) => (i.status || '').toLowerCase() === 'investigating').length;
        const staleCount = dashboard?.stale_tasks?.length || 0;

        return [
          {
            label: 'Active Deployments',
            value: activeDeps,
            icon: <Rocket className="w-4 h-4" />,
            tone: 'purple',
            subtext: 'Pipeline rilis berjalan (FE, BE & Mobile)',
          },
          {
            label: 'Pending Approval',
            value: pendingApproval,
            icon: <CheckCircle2 className="w-4 h-4" />,
            tone: pendingApproval > 0 ? 'orange' : 'green',
            subtext: 'Deployment request menunggu sign-off',
          },
          {
            label: 'Active Incidents',
            value: activeInc,
            icon: <AlertCircle className="w-4 h-4" />,
            tone: activeInc > 0 ? 'red' : 'green',
            subtext: 'Status INVESTIGATING lintas layanan',
          },
          {
            label: 'Cross-Team Stale Tasks',
            value: staleCount,
            icon: <Clock className="w-4 h-4" />,
            tone: staleCount > 0 ? 'orange' : 'blue',
            subtext: 'Stale > 3 hari di FE, BE & Mobile',
          },
        ];
      }

      case 'lead_qa': {
        const testingDev = countByStatus(povTasks, 'testing {dev}');
        const stagingCount = countByStatus(povTasks, 'staging');
        const totalBugs = scopedTasks.reduce((s, t) => s + (t.bugs_count || 0), 0);
        const totalTcs = scopedTasks.reduce((s, t) => s + (t.test_cases_count || 0), 0);
        const passRate = totalTcs > 0 ? Math.max(0, Math.round(((totalTcs - totalBugs) / totalTcs) * 100)) : 100;

        return [
          {
            label: 'Antrean Testing (Dev)',
            value: testingDev,
            icon: <FlaskConical className="w-4 h-4" />,
            tone: 'purple',
            subtext: 'Siap diuji di environment dev',
            active: selectedStatusFilter === 'testing {dev}',
            onClick: () => toggleStatusCard('testing {dev}'),
          },
          {
            label: 'Antrean Staging',
            value: stagingCount,
            icon: <Layers className="w-4 h-4" />,
            tone: 'orange',
            subtext: 'Verifikasi pre-release di staging',
            active: selectedStatusFilter === 'staging',
            onClick: () => toggleStatusCard('staging'),
          },
          {
            label: 'Open Bugs',
            value: totalBugs,
            icon: <Bug className="w-4 h-4" />,
            tone: totalBugs > 0 ? 'red' : 'green',
            subtext: 'Bug terbuka lintas FE & BE',
          },
          {
            label: 'Test Case Pass Rate',
            value: `${passRate}%`,
            icon: <CheckCircle2 className="w-4 h-4" />,
            tone: passRate >= 85 ? 'green' : 'orange',
            progress: passRate,
            subtext: `${totalTcs} test cases / Gherkin tercatat`,
          },
        ];
      }

      case 'staff_uiux':
        return [
          {
            label: 'Request Design',
            value: countByStatus(povTasks, 'design request'),
            icon: <Palette className="w-4 h-4" />,
            tone: 'indigo',
            subtext: 'Antrean masuk di room UI/UX',
            active: selectedStatusFilter === 'design request',
            onClick: () => toggleStatusCard('design request'),
          },
          {
            label: 'Design Process',
            value: countByStatus(povTasks, 'design proses'),
            icon: <Sparkles className="w-4 h-4" />,
            tone: 'blue',
            subtext: 'Sedang kamu kerjakan saat ini',
            active: selectedStatusFilter === 'design proses',
            onClick: () => toggleStatusCard('design proses'),
          },
          {
            label: 'Review APM/PM',
            value: countByStatus(povTasks, 'review pm/apm'),
            icon: <Eye className="w-4 h-4" />,
            tone: 'orange',
            subtext: 'Menunggu feedback APM/PM',
            active: selectedStatusFilter === 'review pm/apm',
            onClick: () => toggleStatusCard('review pm/apm'),
          },
          {
            label: 'Revisi Saya',
            value: revCount,
            icon: <AlertTriangle className="w-4 h-4" />,
            tone: 'red',
            subtext: 'Prioritas utama hari ini',
            active: selectedStatusFilter === 'revisi',
            onClick: () => toggleStatusCard('revisi'),
          },
        ];

      case 'staff_project':
      default: {
        const inProgressCount = countByStatus(povTasks, 'lagi dikerjain') + countByStatus(povTasks, 'testing {dev}');
        const readySprint = countByStatus(povTasks, 'ready to sprint');
        const ptsPct =
          personalKpi.target_point > 0
            ? Math.min(100, Math.round((personalKpi.completed_points / personalKpi.target_point) * 100))
            : 0;

        return [
          {
            label: 'Task Revisi Saya',
            value: revCount,
            icon: <AlertTriangle className="w-4 h-4" />,
            tone: revCount > 0 ? 'red' : 'green',
            subtext: revCount > 0 ? 'Selesaikan paling awal hari ini' : 'Tidak ada revisi tertunda',
            active: selectedStatusFilter === 'revisi',
            onClick: () => toggleStatusCard('revisi'),
          },
          {
            label: 'Sedang Dikerjakan',
            value: inProgressCount,
            icon: <Zap className="w-4 h-4" />,
            tone: 'blue',
            subtext: 'In Progress & Testing (Dev)',
            active: selectedStatusFilter === 'lagi dikerjain',
            onClick: () => toggleStatusCard('lagi dikerjain'),
          },
          {
            label: 'Ready to Sprint',
            value: readySprint,
            icon: <FolderKanban className="w-4 h-4" />,
            tone: 'teal',
            subtext: 'Antrean berikutnya di project kamu',
            active: selectedStatusFilter === 'ready to sprint',
            onClick: () => toggleStatusCard('ready to sprint'),
          },
          {
            label: `Poin Selesai Q${selectedQuarter}`,
            value: personalKpi.completed_points,
            unit: `/ ${personalKpi.target_point} pts`,
            icon: <TrendingUp className="w-4 h-4" />,
            tone: 'green',
            progress: ptsPct,
            subtext: `${ptsPct}% dari target poin kuartal`,
          },
        ];
      }
    }
  }, [
    pov,
    povTasks,
    scopedTasks,
    dashboard,
    roadmaps,
    tickets,
    deployments,
    incidents,
    selectedQuarter,
    selectedStatusFilter,
    personalKpi,
  ]);

  // ── Row 3 Pipeline Stages Helper ───────────────────────────────────────────
  const pipelineStages = useMemo<PipelineStage[]>(() => {
    if (pov === 'lead_uiux' || pov === 'staff_uiux') {
      return [
        { key: 'design request', label: 'Request Design', count: countByStatus(povTasks, 'design request'), statusKey: 'design request' },
        { key: 'design proses', label: 'Design Process', count: countByStatus(povTasks, 'design proses'), statusKey: 'design proses' },
        { key: 'review pm/apm', label: 'Review APM/PM', count: countByStatus(povTasks, 'review pm/apm'), statusKey: 'review pm/apm' },
        { key: 'revisi', label: 'Revisi', count: countByStatus(povTasks, 'revisi'), statusKey: 'revisi', highlight: true },
        {
          key: 'complete task',
          label: 'Complete Design',
          count: scopedTasks.filter((t) => t.status.toLowerCase() === 'complete task').length,
          statusKey: 'complete task',
        },
      ];
    }

    if (pov === 'lead_qa') {
      return [
        { key: 'testing {dev}', label: 'Testing (Dev)', count: countByStatus(povTasks, 'testing {dev}'), statusKey: 'testing {dev}' },
        { key: 'revisi', label: 'Revisi', count: countByStatus(povTasks, 'revisi'), statusKey: 'revisi', highlight: true },
        { key: 'ready to {staging}', label: 'Ready Staging', count: countByStatus(povTasks, 'ready to {staging}'), statusKey: 'ready to {staging}' },
        { key: 'staging', label: 'Staging', count: countByStatus(povTasks, 'staging'), statusKey: 'staging' },
        { key: 'ready to [live]', label: 'Ready Live', count: countByStatus(povTasks, 'ready to [live]'), statusKey: 'ready to [live]' },
      ];
    }

    if (pov === 'lead_tech') {
      return [
        { key: 'request', label: 'Pending Approval', count: deployments.filter((d) => d.status?.toLowerCase() === 'request').length, statusKey: 'request' },
        { key: 'staging', label: 'Staging', count: deployments.filter((d) => d.status?.toLowerCase() === 'staging').length, statusKey: 'staging' },
        { key: 'ready', label: 'Ready Live', count: deployments.filter((d) => d.status?.toLowerCase().includes('ready')).length, statusKey: 'ready to [live]' },
        { key: 'live', label: 'Live', count: deployments.filter((d) => ['live', 'completed'].includes((d.status || '').toLowerCase())).length, statusKey: 'live' },
      ];
    }

    // FE Lead & BE Lead sprint status breakdown
    return [
      { key: 'ready to sprint', label: 'Ready to Sprint', count: countByStatus(povTasks, 'ready to sprint'), statusKey: 'ready to sprint' },
      { key: 'lagi dikerjain', label: 'In Progress', count: countByStatus(povTasks, 'lagi dikerjain'), statusKey: 'lagi dikerjain' },
      { key: 'testing {dev}', label: 'Testing (Dev)', count: countByStatus(povTasks, 'testing {dev}'), statusKey: 'testing {dev}' },
      { key: 'revisi', label: 'Revisi', count: countByStatus(povTasks, 'revisi'), statusKey: 'revisi', highlight: true },
      { key: 'staging', label: 'Staging', count: countByStatus(povTasks, 'staging'), statusKey: 'staging' },
    ];
  }, [pov, povTasks, scopedTasks, deployments]);

  // ── Inline Task & Subtask Update Handlers (ClickUp-style Row Editing) ──────
  const handleInlineUpdateTask = async (
    taskId: number,
    patch: {
      title?: string;
      status?: string;
      priority?: string;
      due_date?: string | null;
      total_points?: number;
      assigneeIds?: number[];
    }
  ) => {
    try {
      const apiPatch: Partial<TaskResponse> = {};
      if (patch.title !== undefined) apiPatch.title = patch.title;
      if (patch.priority !== undefined) apiPatch.priority = patch.priority;
      if (patch.due_date !== undefined) apiPatch.due_date = patch.due_date;
      if (patch.total_points !== undefined) apiPatch.total_points = patch.total_points;
      if (patch.assigneeIds !== undefined) {
        apiPatch.assignees = patch.assigneeIds
          .map((uid) => users.find((u) => u.id === uid))
          .filter((u): u is UserResponse => Boolean(u))
          .map((u) => ({
            id: u.id,
            user_id: u.id,
            user_name: u.name,
            profile_picture: u.profile_picture,
            role_name: u.role_name,
            points: 0,
          }));
      }

      if (patch.status !== undefined) {
        await taskApi.updateStatus(taskId, patch.status);
      }
      if (Object.keys(apiPatch).length > 0) {
        await taskApi.update(taskId, apiPatch);
      }

      const targetTask = tasks.find((t) => t.id === taskId);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                ...(patch.status !== undefined ? { status: patch.status } : {}),
                ...apiPatch,
              }
            : t
        )
      );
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
    patch: {
      title?: string;
      status?: string;
      priority?: string;
      due_date?: string | null;
      total_points?: number;
      assigneeIds?: number[];
    }
  ) => {
    try {
      const nextAssignees =
        patch.assigneeIds !== undefined
          ? patch.assigneeIds
              .map((uid) => users.find((u) => u.id === uid))
              .filter((u): u is UserResponse => Boolean(u))
              .map((u) => ({
                id: u.id,
                user_id: u.id,
                user_name: u.name,
                profile_picture: u.profile_picture,
                points: 0,
              }))
          : undefined;

      await taskApi.updateSubtask(taskId, subtaskId, {
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
        ...(patch.due_date !== undefined ? { due_date: patch.due_date } : {}),
        ...(patch.total_points !== undefined ? { total_points: patch.total_points } : {}),
        ...(nextAssignees !== undefined ? { assignees: nextAssignees } : {}),
      });

      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                subtasks: (t.subtasks || []).map((s) =>
                  s.id === subtaskId
                    ? {
                        ...s,
                        ...(patch.title !== undefined ? { title: patch.title } : {}),
                        ...(patch.status !== undefined ? { status: patch.status } : {}),
                        ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
                        ...(patch.due_date !== undefined ? { due_date: patch.due_date } : {}),
                        ...(patch.total_points !== undefined ? { total_points: patch.total_points } : {}),
                        ...(nextAssignees !== undefined ? { assignees: nextAssignees } : {}),
                      }
                    : s
                ),
              }
            : t
        )
      );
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
        const createdSub = await taskApi.createSubtask(taskId, {
          title: `${sub.title} (Copy)`,
          status: sub.status,
          priority: sub.priority || undefined,
        });
        setTasks((prev) =>
          prev.map((t) => {
            if (t.id !== taskId) return t;
            const list = [...(t.subtasks || [])];
            const idx = list.findIndex((s) => s.id === subtaskId);
            if (createdSub) list.splice(idx >= 0 ? idx + 1 : list.length, 0, createdSub as NonNullable<TaskResponse['subtasks']>[number]);
            return { ...t, subtasks: list };
          })
        );
        toast('Subtask duplicated', 'success');
        return;
      }

      const created = await taskApi.create({
        product_id: source.product_id,
        title: `${source.title} (Copy)`,
        description: source.description,
        status: source.status,
        priority: source.priority || undefined,
        due_date: source.due_date || undefined,
        assignees: source.assignees?.map((a) => ({ user_id: a.user_id, points: a.points })),
      });
      setTasks((prev) => {
        const idx = prev.findIndex((t) => t.id === taskId);
        const next = [...prev];
        next.splice(idx >= 0 ? idx + 1 : 0, 0, created);
        return next;
      });
      toast('Task duplicated', 'success', `${created.task_code} created`);
    } catch (err) {
      toast('Duplicate failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleDeleteTask = async (taskId: number, subtaskId?: number) => {
    try {
      if (subtaskId) {
        await taskApi.deleteSubtask(taskId, subtaskId);
        setTasks((prev) =>
          prev.map((t) =>
            t.id === taskId
              ? { ...t, subtasks: (t.subtasks || []).filter((s) => s.id !== subtaskId) }
              : t
          )
        );
        toast('Subtask deleted', 'success');
        return;
      }
      await taskApi.delete(taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      toast('Task deleted', 'success');
    } catch (err) {
      toast('Delete failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleCopyTaskLink = (taskId: number) => {
    const url = `${window.location.origin}/tasks?task_id=${taskId}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    toast('Link copied', 'success', url);
  };

  // ── Error State ────────────────────────────────────────────────────────────
  if (error && !dashboard && !loading) {
    return (
      <div className="apple-card p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-[var(--sys-red)] mx-auto" />
        <h2 className="text-[16px] font-semibold">Unable to load KPI Dashboard</h2>
        <p className="text-[13px] text-[var(--label-secondary)]">{error}</p>
        <Button size="sm" variant="secondary" onClick={() => window.location.reload()}>
          Coba Lagi
        </Button>
      </div>
    );
  }

  const displayName = dashboard?.user_name || user?.name || 'Team Member';

  const quarterTabOptions = [1, 2, 3, 4].map((q) => ({
    value: String(q),
    label: `Q${q}`,
  }));

  const yearOptions = [currentQ.year - 2, currentQ.year - 1, currentQ.year, currentQ.year + 1].map((y) => ({
    value: String(y),
    label: String(y),
  }));

  const projectOptions = [
    { value: 'all', label: `Semua Project (${products.length})` },
    ...products.map((p) => ({ value: String(p.id), label: p.name })),
  ];

  const hasActiveQueueFilter = selectedStaffId !== null || selectedStatusFilter !== 'all';

  return (
    <SkeletonTransition loading={loading} skeleton={<DashboardSkeleton />}>
    <div className="space-y-6">
      {/* ── HEADER: Greeting + Role Badge | Q1–Q4 Tabs + Year Picker + Project Dropdown ── */}
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold bg-[var(--sys-blue)]/12 text-[var(--sys-blue)]">
              Q{selectedQuarter} {selectedYear} · {povMeta.shortLabel}
            </span>
            {povMeta.isUiUxRoom && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--sys-purple)]/12 text-[var(--sys-purple)]">
                Single Room UI/UX
              </span>
            )}
          </div>
          <h2 className="text-[22px] font-semibold text-[var(--label-primary)] font-display mt-1 truncate">
            Good to see you, {displayName}
          </h2>
          <p className="text-[12.5px] text-[var(--label-secondary)] mt-0.5">{povMeta.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Quarter Tabs (Q1 | Q2 | Q3 | Q4) — Reuses SegmentedControl */}
          <SegmentedControl
            size="sm"
            value={String(selectedQuarter)}
            onChange={(val) => setSelectedQuarter(Number(val))}
            options={quarterTabOptions}
          />

          {/* Year Picker — Reuses SelectField */}
          <SelectField
            ariaLabel="Pilih Tahun"
            value={String(selectedYear)}
            onChange={(val) => setSelectedYear(Number(val))}
            options={yearOptions}
            icon={<Calendar className="w-3.5 h-3.5" />}
            size="sm"
            className="min-w-[100px]"
          />

          {/* Project Filter — Strictly hidden for UI/UX Lead & UI/UX Staff */}
          {!povMeta.hideProjectFilter && (
            <SelectField
              ariaLabel="Filter Project"
              value={selectedProjectId}
              onChange={setSelectedProjectId}
              options={projectOptions}
              icon={<Layers className="w-3.5 h-3.5" />}
              size="sm"
              className="min-w-[165px]"
            />
          )}

          {povMeta.category === 'lead' && (
            <Link to="/performance">
              <Button variant="secondary" size="sm">
                <TrendingUp className="w-3.5 h-3.5" /> KPI Report
              </Button>
            </Link>
          )}
        </div>
      </header>

      {/* ── STAFF DAILY LOG ACTION BANNER ── */}
      {povMeta.category === 'staff' && (
        dashboard?.my_daily_log ? (
          <ActionBanner
            tone="success"
            icon={<CheckCircle2 className="w-4 h-4" />}
            title="Daily Log hari ini sudah terkirim"
            description="Terima kasih! Progres harianmu sudah tercatat di workspace tim."
            action={
              <Link to="/daily-log">
                <Button variant="secondary" size="sm">
                  Lihat Daily Log
                </Button>
              </Link>
            }
          />
        ) : (
          <ActionBanner
            tone="warning"
            icon={<BookOpen className="w-4 h-4" />}
            title="Kamu belum mengisi Daily Log hari ini"
            description="Catat progres singkatmu hari ini agar kepatuhan Daily Log tim tetap ≥ 90%."
            action={
              <Link to="/daily-log">
                <Button size="sm">
                  <BookOpen className="w-3.5 h-3.5" /> Submit Daily Log
                </Button>
              </Link>
            }
          />
        )
      )}

      {/* ── ROW 1: 4 ADAPTIVE SPOTLIGHT CARDS ── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {row1Metrics.map((card, i) => (
          <MetricCard key={`${pov}-m-${i}`} {...card} />
        ))}
      </section>

      {/* ── ROW 2: MAIN CONTENT (65% LEFT / 35% RIGHT) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT (65% = 8 cols): Active Tasks Queue (ClickUp-style Fixed Height + Scroll) */}
        <div className="lg:col-span-8">
          <SectionCard
            variant="folder"
            tabIcon={<FolderKanban className="w-4 h-4 text-[var(--label-secondary)]" />}
            tabDot
            className="h-full"
            noPadding
            title={
              povMeta.category === 'lead'
                ? `Active Tasks per Staff (${filteredQueueTasks.length})`
                : pov === 'staff_uiux'
                  ? `My Assigned & Active Design Tasks (${filteredQueueTasks.length})`
                  : `My Active Tasks (${filteredQueueTasks.length})`
            }
          >
            {/* Status Tabs (responsive 3-4-5 visible +N overflow above) & Bulk More Action */}
            <div
              ref={tabBarRowRef}
              className="px-5 py-2.5 border-b border-[var(--separator)] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2"
            >
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <SegmentedControl
                  size="sm"
                  maxVisible={responsiveMaxTabs}
                  showZeroBadge
                  overflowPlacement="top"
                  className="max-w-full"
                  value={selectedStatusFilter}
                  onChange={(val) => {
                    setSelectedStatusFilter(val);
                    setSelectedRowKeys({});
                    setBulkMoreOpen(false);
                    setBulkMoveOpen(false);
                    setPickExistingOpen(false);
                    setPickExistingSearch('');
                  }}
                  options={statusTabOptions}
                />

                {(() => {
                  const selectedEntries = Object.entries(selectedRowKeys)
                    .filter(([, checked]) => checked)
                    .map(([key]) => {
                      if (key.startsWith('sub-')) {
                        const [, tid, sid] = key.split('-');
                        return { taskId: Number(tid), subtaskId: Number(sid) };
                      }
                      return { taskId: Number(key.replace('task-', '')), subtaskId: undefined };
                    })
                    .filter((e) => !Number.isNaN(e.taskId));

                  if (selectedEntries.length === 0) return null;

                  const moveStatuses = povMeta.isUiUxRoom ? [...UIUX_TASK_STATUSES] : [...DEFAULT_TASK_STATUSES];

                  const applyBulkUpdate = async (patch: Record<string, unknown>) => {
                    setBulkBusy(true);
                    setBulkPopover(null);
                    try {
                      for (const entry of selectedEntries) {
                        if (entry.subtaskId) {
                          await handleInlineUpdateSubtask(entry.taskId, entry.subtaskId, patch);
                        } else {
                          await handleInlineUpdateTask(entry.taskId, patch);
                        }
                      }
                      setSelectedRowKeys({});
                    } finally {
                      setBulkBusy(false);
                    }
                  };

                  return createPortal(
                    <div
                      ref={bulkBarRef}
                      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[80] max-w-[calc(100vw-24px)]"
                    >
                      <div className="relative flex flex-wrap sm:flex-nowrap items-center gap-1.5 px-3 py-2 rounded-[16px] bg-[#18191C] text-[#F2F3F5] border border-white/[0.12] shadow-2xl">
                        {/* Selected count pill */}
                        <div className="flex items-center gap-2 px-2.5 py-1 rounded-[10px] bg-white/[0.08] text-[12.5px] font-medium whitespace-nowrap">
                          <span className="tabular-nums">
                            {selectedEntries.length} {selectedEntries.length === 1 ? 'Task' : 'Tasks'} selected
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRowKeys({});
                              setBulkPopover(null);
                            }}
                            aria-label="Clear selection"
                            className="p-0.5 rounded hover:bg-white/15 text-[#9A9CA2] hover:text-white cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="hidden sm:block w-px h-5 bg-white/12 mx-1" />

                        {/* Status */}
                        <div className="relative">
                          <button
                            type="button"
                            disabled={bulkBusy}
                            onClick={() => setBulkPopover((p) => (p === 'status' ? null : 'status'))}
                            className={cn(
                              'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                              bulkPopover === 'status' ? 'bg-white/15 text-white' : 'text-[#D0D2D6] hover:bg-white/10 hover:text-white'
                            )}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Status</span>
                          </button>
                          {bulkPopover === 'status' && (
                            <div className="absolute bottom-full left-0 mb-2 w-[210px] max-h-[196px] overflow-y-auto rounded-[14px] bg-[var(--bg-surface)] text-[var(--label-primary)] border border-[var(--separator)] shadow-2xl p-1.5 space-y-0.5">
                              {moveStatuses.map((st) => {
                                const meta = getStatusMeta(st);
                                return (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => applyBulkUpdate({ status: st })}
                                    className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
                                  >
                                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: meta.dotColor }} />
                                    <span className="truncate">{meta.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Assignees */}
                        <div className="relative">
                          <button
                            type="button"
                            disabled={bulkBusy}
                            onClick={() => setBulkPopover((p) => (p === 'assignees' ? null : 'assignees'))}
                            className={cn(
                              'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                              bulkPopover === 'assignees' ? 'bg-white/15 text-white' : 'text-[#D0D2D6] hover:bg-white/10 hover:text-white'
                            )}
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>Assignees</span>
                          </button>
                          {bulkPopover === 'assignees' && (
                            <div className="absolute bottom-full left-0 mb-2 w-[220px] max-h-[196px] overflow-y-auto rounded-[14px] bg-[var(--bg-surface)] text-[var(--label-primary)] border border-[var(--separator)] shadow-2xl p-1.5 space-y-0.5">
                              {users.map((u) => (
                                <button
                                  key={u.id}
                                  type="button"
                                  onClick={() => applyBulkUpdate({ assignee_id: u.id })}
                                  className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
                                >
                                  <Avatar name={u.name} src={u.profile_picture} size="xs" />
                                  <span className="truncate">{u.name}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Date */}
                        <div className="relative">
                          <button
                            type="button"
                            disabled={bulkBusy}
                            onClick={() => setBulkPopover((p) => (p === 'date' ? null : 'date'))}
                            className={cn(
                              'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                              bulkPopover === 'date' ? 'bg-white/15 text-white' : 'text-[#D0D2D6] hover:bg-white/10 hover:text-white'
                            )}
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Date</span>
                          </button>
                          {bulkPopover === 'date' && (
                            <div className="absolute bottom-full left-0 mb-2 w-[220px] rounded-[14px] bg-[var(--bg-surface)] text-[var(--label-primary)] border border-[var(--separator)] shadow-2xl p-2.5 space-y-2">
                              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                                Set Due Date
                              </div>
                              <input
                                type="date"
                                onChange={(e) => {
                                  if (e.target.value) applyBulkUpdate({ due_date: e.target.value });
                                }}
                                className="w-full h-8 px-2.5 rounded-lg bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12.5px] text-[var(--label-primary)]"
                              />
                              <button
                                type="button"
                                onClick={() => applyBulkUpdate({ due_date: null })}
                                className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] text-[var(--label-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                              >
                                Clear due date
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Product */}
                        <div className="relative">
                          <button
                            type="button"
                            disabled={bulkBusy}
                            onClick={() => setBulkPopover((p) => (p === 'product' ? null : 'product'))}
                            className={cn(
                              'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                              bulkPopover === 'product' ? 'bg-white/15 text-white' : 'text-[#D0D2D6] hover:bg-white/10 hover:text-white'
                            )}
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>Product</span>
                          </button>
                          {bulkPopover === 'product' && (
                            <div className="absolute bottom-full right-0 mb-2 w-[220px] max-h-[196px] overflow-y-auto rounded-[14px] bg-[var(--bg-surface)] text-[var(--label-primary)] border border-[var(--separator)] shadow-2xl p-1.5 space-y-0.5">
                              {products.map((prod) => (
                                <button
                                  key={prod.id}
                                  type="button"
                                  onClick={() => applyBulkUpdate({ product_id: prod.id })}
                                  className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] hover:bg-[var(--bg-hover)] truncate cursor-pointer"
                                >
                                  {prod.name}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="hidden sm:block w-px h-5 bg-white/12 mx-0.5" />

                        {/* Delete */}
                        <button
                          type="button"
                          disabled={bulkBusy}
                          onClick={() => {
                            setBulkPopover(null);
                            setBulkDeleteConfirm(true);
                          }}
                          title="Delete selected"
                          aria-label="Delete selected"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-[10px] text-[#FF6961] hover:bg-[#FF453A]/15 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>,
                    document.body
                  );
                })()}
              </div>

              <Button
                size="sm"
                onClick={() =>
                  openCreateTask(
                    selectedProjectId !== 'all' ? Number(selectedProjectId) : undefined,
                    selectedStatusFilter !== 'all' ? selectedStatusFilter : undefined
                  )
                }
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Task</span>
              </Button>
            </div>
            <TaskQueueList
              tasks={filteredQueueTasks}
              users={users}
              isUiUxRoom={povMeta.isUiUxRoom}
              selectedIds={selectedRowKeys}
              onSelectedIdsChange={setSelectedRowKeys}
              onSelectTask={(tid, sid) =>
                openTaskInspector(tid, {
                  subtaskId: sid,
                  orderedTaskIds: filteredQueueTasks.map((t) => t.id),
                })
              }
              onInlineUpdateTask={handleInlineUpdateTask}
              onInlineUpdateSubtask={handleInlineUpdateSubtask}
              onDuplicateTask={handleDuplicateTask}
              onDeleteTask={handleDeleteTask}
              onCopyLink={handleCopyTaskLink}
              showProject={!povMeta.hideProjectFilter}
              emptyIllustration={<EmptyBoxIllustration />}
              emptyTitle={
                selectedStatusFilter !== 'all'
                  ? `Belum ada task di ${getStatusMeta(selectedStatusFilter).label}`
                  : 'Tidak ada task pada filter ini'
              }
              emptyDescription={
                selectedStatusFilter === 'backlog'
                  ? 'Buat task baru di Backlog atau pindahkan task yang ada ke sini.'
                  : selectedStatusFilter !== 'all'
                    ? `Ambil dan pindahkan task yang sudah ada ke status ${getStatusMeta(selectedStatusFilter).label}.`
                    : hasActiveQueueFilter
                      ? 'Coba reset filter staff atau status untuk melihat seluruh antrean aktif.'
                      : 'Semua task prioritas sudah selesai atau belum ada penugasan baru.'
              }
              emptyAction={
                selectedStatusFilter === 'backlog' ? (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        openCreateTask(
                          selectedProjectId !== 'all' ? Number(selectedProjectId) : undefined,
                          'backlog'
                        )
                      }
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Buat Task</span>
                    </Button>
                    {selectedStaffId && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedStaffId(null)}
                      >
                        <span>Lihat Semua Staff</span>
                      </Button>
                    )}
                  </div>
                ) : selectedStatusFilter !== 'all' ? (
                  <div className="flex items-center gap-2">
                    {(() => {
                      const movableTasks = staffScopedTasks.filter(
                        (t) => (t.status || '').toLowerCase().trim() !== selectedStatusFilter.toLowerCase().trim()
                      );
                      const q = pickExistingSearch.trim().toLowerCase();
                      const filteredMovable = q
                        ? movableTasks.filter(
                            (t) =>
                              (t.taskCode || '').toLowerCase().includes(q) ||
                              (t.title || '').toLowerCase().includes(q) ||
                              (t.productName || '').toLowerCase().includes(q)
                          )
                        : movableTasks;

                      return (
                        <div ref={pickExistingRef} className="relative">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={movableTasks.length === 0}
                            onClick={() => {
                              setPickExistingOpen((v) => !v);
                              setPickExistingSearch('');
                            }}
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>
                              {movableTasks.length > 0
                                ? 'Ambil Task yang Ada'
                                : 'Belum Ada Task Tersedia'}
                            </span>
                          </Button>

                          {pickExistingOpen && (
                            <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-40 w-[300px] sm:w-[330px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-2 text-left">
                              <div className="px-1.5 pb-1.5">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] mb-1.5">
                                  Pindahkan ke {getStatusMeta(selectedStatusFilter).label}
                                </p>
                                <input
                                  type="text"
                                  value={pickExistingSearch}
                                  onChange={(e) => setPickExistingSearch(e.target.value)}
                                  placeholder="Cari kode atau judul task..."
                                  autoFocus
                                  className="w-full px-2.5 py-1.5 text-[12px] rounded-lg bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--sys-blue)]/30"
                                />
                              </div>

                              <div className="max-h-48 overflow-y-auto divide-y divide-[var(--separator)]/60">
                                {filteredMovable.length === 0 ? (
                                  <div className="py-5 px-3 text-center text-[12px] text-[var(--label-tertiary)]">
                                    Task tidak ditemukan.
                                  </div>
                                ) : (
                                  filteredMovable.map((t) => {
                                    const stMeta = getStatusMeta(t.status);
                                    return (
                                      <button
                                        key={t.id}
                                        type="button"
                                        onClick={async () => {
                                          setPickExistingOpen(false);
                                          await handleInlineUpdateTask(t.id, { status: selectedStatusFilter });
                                        }}
                                        className="w-full px-2 py-2 rounded-lg hover:bg-[var(--bg-hover)] transition-colors flex items-start justify-between gap-2 text-left cursor-pointer"
                                      >
                                        <div className="min-w-0 flex-1">
                                          <div className="flex items-center gap-1.5">
                                            {t.taskCode && (
                                              <span className="text-[11px] font-semibold text-[var(--sys-blue)] tabular-nums shrink-0">
                                                #{t.taskCode}
                                              </span>
                                            )}
                                            {t.productName && (
                                              <span className="text-[10.5px] text-[var(--label-tertiary)] truncate">
                                                {t.productName}
                                              </span>
                                            )}
                                          </div>
                                          <p className="text-[12.5px] font-medium text-[var(--label-primary)] truncate mt-0.5">
                                            {t.title}
                                          </p>
                                        </div>
                                        <span
                                          className={cn(
                                            'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10.5px] font-medium shrink-0 mt-0.5',
                                            stMeta.bgClass,
                                            stMeta.textClass
                                          )}
                                        >
                                          <span
                                            className="w-1.5 h-1.5 rounded-full"
                                            style={{ backgroundColor: stMeta.dotColor }}
                                          />
                                          {stMeta.label}
                                        </span>
                                      </button>
                                    );
                                  })
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                    {selectedStaffId && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedStaffId(null)}
                      >
                        <span>Lihat Semua Staff</span>
                      </Button>
                    )}
                  </div>
                ) : hasActiveQueueFilter ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSelectedStaffId(null);
                      setSelectedStatusFilter('all');
                    }}
                  >
                    <span>Reset Filter</span>
                  </Button>
                ) : undefined
              }
            />
          </SectionCard>
        </div>

        {/* RIGHT (35% = 4 cols): Leaderboard (Lead) OR Personal My KPI Q4 (Staff — Strictly Private) */}
        <div className="lg:col-span-4">
          {povMeta.category === 'lead' ? (
            <LeaderboardCard
              title={`Staff Leaderboard Q${selectedQuarter}`}
              subtitle={
                pov === 'lead_tech'
                  ? 'FE, BE & Mobile · Tab Attention untuk coaching'
                  : 'Diurutkan dari Result Score · Klik nama untuk filter task'
              }
              members={leaderboardMembers}
              selectedMemberId={selectedStaffId}
              onSelectMember={setSelectedStaffId}
              footnote={
                pov === 'lead_uiux'
                  ? 'UI/UX tanpa penalti poin otomatis (adjust manual)'
                  : pov === 'lead_pm'
                    ? 'V1 menggunakan proxy Delivery Rate & Readiness'
                    : 'Skor < 70 atau ≥ 2 revisi ditandai Attention'
              }
            />
          ) : (
            <SectionCard
              title={`My KPI Q${selectedQuarter} (Pribadi)`}
              subtitle={
                pov === 'staff_uiux'
                  ? 'Progres poin dari task selesai (Complete Design)'
                  : '75% Avg Sprint Score + 25% Capaian Target Point'
              }
              footer={
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[var(--label-tertiary)]">Privasi: hanya terlihat olehmu</span>
                  <Link
                    to="/performance"
                    className="font-medium text-[var(--sys-blue)] hover:underline inline-flex items-center gap-1"
                  >
                    Detail <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              }
            >
              <div className="flex flex-col items-center gap-5">
                <GaugeRing
                  value={personalKpi.result_score}
                  size={104}
                  strokeWidth={9}
                  color={getScoreColor(personalKpi.result_score)}
                  label={`${round1(personalKpi.result_score)}`}
                  sublabel="KPI Score"
                />

                <div className="grid grid-cols-2 gap-4 w-full">
                  <div className="flex flex-col items-center p-3 rounded-xl bg-[var(--bg-surface-secondary)]/60 border border-[var(--separator)]">
                    <GaugeRing
                      value={personalKpi.average_sprint_score}
                      size={64}
                      strokeWidth={6}
                      color="var(--sys-indigo)"
                      label={`${round1(personalKpi.average_sprint_score)}`}
                    />
                    <span className="text-[11.5px] text-[var(--label-secondary)] mt-1.5">Avg Sprint</span>
                  </div>
                  <div className="flex flex-col items-center p-3 rounded-xl bg-[var(--bg-surface-secondary)]/60 border border-[var(--separator)]">
                    <GaugeRing
                      value={personalKpi.capaian_point_pct}
                      size={64}
                      strokeWidth={6}
                      color="var(--sys-green)"
                      label={`${Math.round(personalKpi.capaian_point_pct)}%`}
                    />
                    <span className="text-[11.5px] text-[var(--label-secondary)] mt-1.5">Target Point</span>
                  </div>
                </div>

                <div className="w-full space-y-2 pt-1">
                  <div className="flex items-center justify-between text-[12.5px] tabular-nums">
                    <span className="text-[var(--label-secondary)]">Completed Points</span>
                    <span className="font-semibold text-[var(--label-primary)]">
                      {personalKpi.completed_points} / {personalKpi.target_point} pts
                    </span>
                  </div>
                  <ProgressBar
                    value={
                      personalKpi.target_point > 0
                        ? (personalKpi.completed_points / personalKpi.target_point) * 100
                        : 0
                    }
                    color="var(--sys-green)"
                  />
                  <div className="flex items-center justify-between text-[12px] text-[var(--label-tertiary)] tabular-nums pt-1">
                    <span>Active Points: {personalKpi.active_points}</span>
                    <span>Sprints: {personalKpi.sprint_count}</span>
                  </div>
                </div>
              </div>
            </SectionCard>
          )}
        </div>
      </div>

      {/* ── ROW 3 (STAFF ONLY): My Invited Projects / UI/UX Room Pipeline ── */}
      {pov === 'staff_project' ? (
        /* Staff Project-Based Row 3: My Invited Projects Strip */
        <SectionCard
          title={`My Invited Projects (${myInvitedProjects.length})`}
          subtitle="Hanya menampilkan project yang relevan denganmu · Klik card untuk memfilter task"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {myInvitedProjects.map((proj) => {
              const active = selectedProjectId === String(proj.id);
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => setSelectedProjectId(active ? 'all' : String(proj.id))}
                  className={cn(
                    'p-4 rounded-xl border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sys-blue)]/40',
                    active
                      ? 'bg-[var(--sys-blue)]/10 border-[var(--sys-blue)] ring-1 ring-[var(--sys-blue)]/25'
                      : 'bg-[var(--bg-surface-secondary)]/55 border-[var(--separator)] hover:border-[var(--sys-blue)]/40'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Layers className="w-4 h-4 text-[var(--sys-blue)] shrink-0" />
                      <span className="text-[14px] font-semibold text-[var(--label-primary)] truncate">
                        {proj.name}
                      </span>
                    </div>
                    {proj.revisionCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--sys-red)]/14 text-[var(--sys-red)] tabular-nums shrink-0">
                        {proj.revisionCount} revisi
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-[var(--label-secondary)] mt-1 truncate">
                    {proj.activeSprintTitle}
                  </p>
                  <p className="text-[11.5px] text-[var(--label-tertiary)] mt-1.5 tabular-nums">
                    {proj.activeCount} task aktif · {active ? 'Filter aktif (klik untuk reset)' : 'Klik untuk filter'}
                  </p>
                </button>
              );
            })}
          </div>
        </SectionCard>
      ) : null}

      {/* Bulk Confirm Delete Popup */}
      <SheetModal
        open={bulkDeleteConfirm}
        onClose={() => setBulkDeleteConfirm(false)}
        title="Delete Selected Tasks"
        subtitle="Tindakan ini tidak dapat dibatalkan."
        maxWidth="max-w-md"
      >
        {(() => {
          const selectedEntries = Object.entries(selectedRowKeys)
            .filter(([, checked]) => checked)
            .map(([key]) => {
              if (key.startsWith('sub-')) {
                const [, tid, sid] = key.split('-');
                return { taskId: Number(tid), subtaskId: Number(sid) };
              }
              return { taskId: Number(key.replace('task-', '')), subtaskId: undefined };
            })
            .filter((e) => !Number.isNaN(e.taskId));

          return (
            <div className="space-y-4">
              <p className="text-[13.5px] text-[var(--label-secondary)] leading-relaxed">
                Apakah kamu yakin ingin menghapus{' '}
                <strong className="text-[var(--label-primary)]">{selectedEntries.length} item</strong> yang dipilih?
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--separator)]">
                <Button type="button" variant="secondary" onClick={() => setBulkDeleteConfirm(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  loading={bulkBusy}
                  onClick={async () => {
                    setBulkBusy(true);
                    try {
                      for (const entry of selectedEntries) {
                        await handleDeleteTask(entry.taskId, entry.subtaskId);
                      }
                      setSelectedRowKeys({});
                      setBulkDeleteConfirm(false);
                    } finally {
                      setBulkBusy(false);
                    }
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          );
        })()}
      </SheetModal>
    </div>
    </SkeletonTransition>
  );
}
