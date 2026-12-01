import React, { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Bug,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  FlaskConical,
  FolderKanban,
  GitPullRequest,
  Layers,
  Palette,
  Rocket,
  Sparkles,
  Ticket,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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
  Skeleton,
  StatusPill,
} from '../components/ui/Primitives';
import { MetricCard, type MetricCardProps } from '../components/ui/MetricCard';
import { SectionCard } from '../components/ui/SectionCard';
import { ActionBanner } from '../components/ui/ActionBanner';
import { PipelineStrip, type PipelineStage } from '../components/dashboard/PipelineStrip';
import { TaskQueueList, type TaskQueueItem } from '../components/dashboard/TaskQueueList';
import { LeaderboardCard, type LeaderboardMember } from '../components/dashboard/LeaderboardCard';
import {
  getPovMeta,
  getTaskSortRank,
  isActiveWorkflowStatus,
  matchesLeadDivision,
} from '../lib/dashboardPov';
import { getScoreColor, getStatusMeta } from '../lib/status';
import { cn, getCurrentQuarter, round1 } from '../lib/utils';

export function DashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { openTaskInspector, refreshTrigger, dashboardPov: pov } =
    useOutletContext<WorkspaceOutletContext>();

  const currentQ = getCurrentQuarter();
  const [selectedQuarter, setSelectedQuarter] = useState<number>(currentQ.quarter);
  const [selectedYear, setSelectedYear] = useState<number>(currentQ.year);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [selectedStaffId, setSelectedStaffId] = useState<number | null>(null);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');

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
    staffScopedTasks.forEach((t) => {
      const key = (t.status || 'backlog').toLowerCase().trim();
      const meta = getStatusMeta(t.status);
      const cur = counts.get(key);
      if (cur) {
        cur.count += 1;
      } else {
        counts.set(key, { label: meta.label, count: 1, dotColor: meta.dotColor });
      }
    });

    const orderedStatuses = Array.from(counts.entries()).sort(
      (a, b) => getTaskSortRank(a[0], povMeta.isUiUxRoom) - getTaskSortRank(b[0], povMeta.isUiUxRoom)
    );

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

  // ── Daily Log Pulse (Lead View, Unsubmitted First) ─────────────────────────
  const dailyLogPulse = useMemo(() => {
    const feed = dashboard?.daily_log_feed || [];
    const divisionFeed = feed.filter((d) => matchesLeadDivision(d.role, pov));
    const list = divisionFeed.length > 0 ? divisionFeed : feed;
    return [...list].sort((a, b) => Number(a.has_submitted) - Number(b.has_submitted));
  }, [dashboard, pov]);

  // ── Tech Lead Throughput Comparison: FE vs BE vs Mobile (Zero-Baseline) ────
  const techThroughputData = useMemo(() => {
    const buckets: Record<'Frontend' | 'Backend' | 'Mobile', { completed: number; active: number }> = {
      Frontend: { completed: 0, active: 0 },
      Backend: { completed: 0, active: 0 },
      Mobile: { completed: 0, active: 0 },
    };

    (dashboard?.engineers || []).forEach((e) => {
      const r = e.role.toLowerCase();
      if (r.includes('front')) {
        buckets.Frontend.completed += e.completed_points;
        buckets.Frontend.active += e.active_points;
      } else if (r.includes('back')) {
        buckets.Backend.completed += e.completed_points;
        buckets.Backend.active += e.active_points;
      } else if (r.includes('mobile')) {
        buckets.Mobile.completed += e.completed_points;
        buckets.Mobile.active += e.active_points;
      }
    });

    return [
      { division: 'FE', Completed: buckets.Frontend.completed, Active: buckets.Frontend.active },
      { division: 'BE', Completed: buckets.Backend.completed, Active: buckets.Backend.active },
      { division: 'Mobile', Completed: buckets.Mobile.completed, Active: buckets.Mobile.active },
    ];
  }, [dashboard]);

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
            label: 'Design Request Masuk',
            value: countByStatus(povTasks, 'design request'),
            icon: <Palette className="w-4 h-4" />,
            tone: 'indigo',
            subtext: 'Antrean permintaan desain di room UI/UX',
            active: selectedStatusFilter === 'design request',
            onClick: () => toggleStatusCard('design request'),
          },
          {
            label: 'Design Proses',
            value: countByStatus(povTasks, 'design proses'),
            icon: <Sparkles className="w-4 h-4" />,
            tone: 'blue',
            subtext: 'Sedang dikerjakan oleh tim UI/UX',
            active: selectedStatusFilter === 'design proses',
            onClick: () => toggleStatusCard('design proses'),
          },
          {
            label: 'Menunggu Review PM/APM',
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
            label: 'Design Request',
            value: countByStatus(povTasks, 'design request'),
            icon: <Palette className="w-4 h-4" />,
            tone: 'indigo',
            subtext: 'Antrean masuk di room UI/UX',
            active: selectedStatusFilter === 'design request',
            onClick: () => toggleStatusCard('design request'),
          },
          {
            label: 'Design Proses',
            value: countByStatus(povTasks, 'design proses'),
            icon: <Sparkles className="w-4 h-4" />,
            tone: 'blue',
            subtext: 'Sedang kamu kerjakan saat ini',
            active: selectedStatusFilter === 'design proses',
            onClick: () => toggleStatusCard('design proses'),
          },
          {
            label: 'Review PM/APM',
            value: countByStatus(povTasks, 'review pm/apm'),
            icon: <Eye className="w-4 h-4" />,
            tone: 'orange',
            subtext: 'Menunggu feedback PM/APM',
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
        { key: 'design request', label: 'Design Request', count: countByStatus(povTasks, 'design request'), statusKey: 'design request' },
        { key: 'design proses', label: 'Design Proses', count: countByStatus(povTasks, 'design proses'), statusKey: 'design proses' },
        { key: 'review pm/apm', label: 'Review PM/APM', count: countByStatus(povTasks, 'review pm/apm'), statusKey: 'review pm/apm' },
        { key: 'revisi', label: 'Revisi', count: countByStatus(povTasks, 'revisi'), statusKey: 'revisi', highlight: true },
        {
          key: 'complete task',
          label: 'Complete Task',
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
      status?: string;
      priority?: string;
      due_date?: string | null;
      total_points?: number;
      assigneeIds?: number[];
    }
  ) => {
    try {
      const apiPatch: Partial<TaskResponse> = {};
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
      toast('Task updated', 'success');
    } catch (err) {
      toast('Update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleInlineUpdateSubtask = async (
    taskId: number,
    subtaskId: number,
    patch: {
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

  // ── Loading & Error States ─────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Skeleton className="h-80 lg:col-span-8" />
          <Skeleton className="h-80 lg:col-span-4" />
        </div>
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (error && !dashboard) {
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
  const dailyPct =
    dashboard && dashboard.daily_log_total > 0
      ? Math.round((dashboard.daily_log_submitted / dashboard.daily_log_total) * 100)
      : 0;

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
            className="h-full"
            noPadding
            title={
              povMeta.category === 'lead'
                ? `Active Tasks per Staff (${filteredQueueTasks.length})`
                : pov === 'staff_uiux'
                  ? `My Assigned & Active Design Tasks (${filteredQueueTasks.length})`
                  : `My Active Tasks (${filteredQueueTasks.length})`
            }
            subtitle={
              povMeta.isUiUxRoom
                ? 'Urutan prioritas: Revisi → Design Proses → Design Request → Review PM/APM · Klik untuk inspeksi'
                : 'Urutan prioritas: Revisi → In Progress / Testing → Ready to Sprint · Klik untuk inspeksi'
            }
            headerRight={
              <SegmentedControl
                size="sm"
                maxVisible={4}
                value={selectedStatusFilter}
                onChange={setSelectedStatusFilter}
                options={statusTabOptions}
              />
            }
          >
            <TaskQueueList
              tasks={filteredQueueTasks}
              users={users}
              isUiUxRoom={povMeta.isUiUxRoom}
              onSelectTask={openTaskInspector}
              onInlineUpdateTask={handleInlineUpdateTask}
              onInlineUpdateSubtask={handleInlineUpdateSubtask}
              showProject={!povMeta.hideProjectFilter}
              emptyTitle="Tidak ada task pada filter ini"
              emptyDescription={
                hasActiveQueueFilter
                  ? 'Coba reset filter staff atau status untuk melihat seluruh antrean aktif.'
                  : 'Semua task prioritas sudah selesai atau belum ada penugasan baru.'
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
                  ? 'Progres poin dari task selesai (Complete Task)'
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

      {/* ── ROW 3: ROLE-SPECIFIC OPERATIONAL STRIP ── */}
      {povMeta.category === 'lead' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 8 cols: Domain Queue / Pipeline */}
          <div className="lg:col-span-8 space-y-5">
            {pov === 'lead_pm' ? (
              <SectionCard
                title="Active Sprints & Delivery Overview"
                subtitle="Ringkasan progres sprint berjalan lintas project"
                headerRight={
                  <Link
                    to="/sprints"
                    className="text-[12.5px] font-medium text-[var(--sys-blue)] hover:underline inline-flex items-center gap-1"
                  >
                    Semua Sprint <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                }
              >
                {(dashboard?.active_sprints || []).length === 0 ? (
                  <p className="text-[13px] text-[var(--label-secondary)] py-4 text-center">
                    Belum ada sprint aktif saat ini.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(dashboard?.active_sprints || []).map((sp) => (
                      <div
                        key={`${sp.type}-${sp.id}`}
                        className="p-3.5 rounded-xl bg-[var(--bg-surface-secondary)]/55 border border-[var(--separator)]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-[var(--label-primary)] truncate">
                            {sp.title}
                          </span>
                          <span className="font-mono-code text-[13px] font-semibold text-[var(--sys-blue)] tabular-nums">
                            {Math.round(sp.progress)}%
                          </span>
                        </div>
                        <div className="text-[11.5px] text-[var(--label-tertiary)] mt-0.5 tabular-nums">
                          {sp.product_name} · {sp.completed_tasks}/{sp.total_tasks} tasks live
                        </div>
                        <ProgressBar
                          className="mt-2"
                          value={sp.progress}
                          color={sp.progress >= 80 ? 'var(--sys-green)' : 'var(--sys-blue)'}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </SectionCard>
            ) : (
              <SectionCard
                title={
                  pov === 'lead_uiux'
                    ? 'UI/UX Single-Room Pipeline'
                    : pov === 'lead_tech'
                      ? 'Deployment Pipeline & Throughput (FE vs BE vs Mobile)'
                      : pov === 'lead_qa'
                        ? 'QA Testing Queue Lintas Project'
                        : `${pov === 'lead_fe' ? 'FE' : 'BE'} Sprint Status Breakdown`
                }
                subtitle={
                  pov === 'lead_tech'
                    ? 'Status rilis aktif serta perbandingan poin selesai vs aktif antar divisi engineering'
                    : 'Klik stage untuk memfilter daftar Active Tasks di atas'
                }
              >
                <PipelineStrip
                  stages={pipelineStages}
                  activeKey={selectedStatusFilter !== 'all' ? selectedStatusFilter : null}
                  onSelect={
                    pov === 'lead_tech'
                      ? undefined
                      : (key) => toggleStatusCard(key)
                  }
                />

                {/* Tech Lead Extra: Zero-Baseline FE vs BE vs Mobile Throughput Chart + Active Incidents */}
                {pov === 'lead_tech' && (
                  <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-[var(--bg-surface-secondary)]/45 border border-[var(--separator)]">
                      <p className="text-[12.5px] font-semibold text-[var(--label-primary)] mb-3">
                        Throughput Q{selectedQuarter}: FE vs BE vs Mobile (Pts)
                      </p>
                      <div className="h-[180px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={techThroughputData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--separator)" vertical={false} />
                            <XAxis dataKey="division" tick={{ fontSize: 12, fill: 'var(--label-secondary)' }} axisLine={false} tickLine={false} />
                            <YAxis domain={[0, 'auto']} tick={{ fontSize: 11, fill: 'var(--label-tertiary)' }} axisLine={false} tickLine={false} />
                            <Tooltip
                              cursor={{ fill: 'var(--bg-hover)' }}
                              contentStyle={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--separator)',
                                borderRadius: '10px',
                                fontSize: '12px',
                              }}
                            />
                            <Bar dataKey="Completed" name="Completed Pts" fill="var(--sys-green)" radius={[5, 5, 0, 0]} maxBarSize={28} />
                            <Bar dataKey="Active" name="Active Pts" fill="var(--sys-blue)" radius={[5, 5, 0, 0]} maxBarSize={28} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-[var(--bg-surface-secondary)]/45 border border-[var(--separator)] flex flex-col">
                      <div className="flex items-center justify-between mb-2.5">
                        <p className="text-[12.5px] font-semibold text-[var(--label-primary)]">
                          Incidents (INVESTIGATING)
                        </p>
                        <Link to="/incidents" className="text-[11.5px] font-medium text-[var(--sys-blue)] hover:underline">
                          Semua
                        </Link>
                      </div>
                      {incidents.filter((i) => i.status?.toLowerCase() === 'investigating').length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center py-6 text-center">
                          <CheckCircle2 className="w-5 h-5 text-[var(--sys-green)] mb-1" />
                          <p className="text-[12.5px] text-[var(--label-secondary)]">Tidak ada incident aktif.</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {incidents
                            .filter((i) => i.status?.toLowerCase() === 'investigating')
                            .slice(0, 4)
                            .map((inc) => (
                              <div
                                key={inc.id}
                                className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--sys-red)]/25 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <span className="font-mono-code text-[11px] font-semibold text-[var(--sys-red)]">
                                    {inc.code}
                                  </span>
                                  <p className="text-[12.5px] font-medium text-[var(--label-primary)] truncate">
                                    {inc.title}
                                  </p>
                                </div>
                                <StatusPill status={inc.status} size="xs" />
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </SectionCard>
            )}
          </div>

          {/* Right 4 cols: Daily Log Pulse */}
          <div className="lg:col-span-4">
            <SectionCard
              title="Daily Log Pulse"
              subtitle={`${dashboard?.daily_log_submitted || 0}/${dashboard?.daily_log_total || 0} terkirim hari ini (${dailyPct}%)`}
              headerRight={
                <Link to="/daily-log" className="text-[12px] font-medium text-[var(--sys-blue)] hover:underline">
                  Feed
                </Link>
              }
            >
              <ProgressBar
                className="mb-4"
                value={dailyPct}
                color={dailyPct >= 90 ? 'var(--sys-green)' : 'var(--sys-orange)'}
              />
              {dailyLogPulse.length === 0 ? (
                <p className="text-[12.5px] text-[var(--label-secondary)] text-center py-4">
                  Belum ada data Daily Log hari ini.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
                  {dailyLogPulse.map((d) => (
                    <div key={d.user_id} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={d.user_name} src={d.profile_picture} size="xs" />
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-[var(--label-primary)] truncate">
                            {d.user_name}
                          </div>
                          <div className="text-[11px] text-[var(--label-tertiary)] truncate">{d.role}</div>
                        </div>
                      </div>
                      {d.has_submitted ? (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--sys-green)]/12 text-[var(--sys-green)] tabular-nums shrink-0">
                          {d.task_count} tasks
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--sys-orange)]/12 text-[var(--sys-orange)] shrink-0">
                          Belum isi
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>
        </div>
      ) : pov === 'staff_project' ? (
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
      ) : (
        /* Staff UI/UX Row 3: Single-Room Design Pipeline Counters (No Project Filter/Cards) */
        <SectionCard
          title="My UI/UX Room Design Pipeline"
          subtitle="Alur 1 room gabungan UI/UX tanpa pemisahan project · Klik stage untuk filter task"
        >
          <PipelineStrip
            stages={pipelineStages}
            activeKey={selectedStatusFilter !== 'all' ? selectedStatusFilter : null}
            onSelect={(key) => toggleStatusCard(key)}
          />
        </SectionCard>
      )}
    </div>
  );
}
