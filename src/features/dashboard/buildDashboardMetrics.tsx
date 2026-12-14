import {
  AlertCircle,
  AlertTriangle,
  Bug,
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
  Zap,
} from 'lucide-react';
import { buildStaffMetrics } from './buildStaffMetrics';
import { buildMarketingMetrics } from './buildMarketingMetrics';
import type { MetricCardProps } from '@/components/ui/MetricCard';
import type { TaskQueueItem } from '@/features/dashboard/queue/types';
import { matchesLeadDivision, type DashboardPovId } from '@/lib/dashboardPov';
import type {
  DeploymentListResponse,
  IncidentResponse,
  KPIDashboardResponse,
  RoadmapQuarterGroup,
  TaskResponse,
  TicketResponse,
} from '@/types';

export interface PersonalKpiSummary {
  sprint_count: number;
  active_sprint_count: number;
  total_tasks: number;
  completed_tasks: number;
  total_points: number;
  active_points: number;
  completed_points: number;
  target_point: number;
  average_sprint_score: number;
  capaian_point_pct: number;
  result_score: number;
}

function countByStatus(list: TaskQueueItem[], statusKey: string) {
  const target = statusKey.toLowerCase();
  return list.filter((t) => t.status.toLowerCase() === target).length;
}

export function buildDashboardMetrics({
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
  onToggleStatus,
}: {
  pov: DashboardPovId;
  povTasks: TaskQueueItem[];
  scopedTasks: TaskResponse[];
  dashboard: KPIDashboardResponse | null;
  roadmaps: RoadmapQuarterGroup[];
  tickets: TicketResponse[];
  deployments: DeploymentListResponse[];
  incidents: IncidentResponse[];
  selectedQuarter: number;
  selectedStatusFilter: string;
  personalKpi: PersonalKpiSummary;
  onToggleStatus: (statusKey: string) => void;
}): MetricCardProps[] {
  const revCount = countByStatus(povTasks, 'revisi');

  switch (pov) {
    case 'lead_marketing':
    case 'staff_marketing':
      return buildMarketingMetrics({
        pov,
        povTasks,
        selectedStatusFilter,
        onToggleStatus,
      });

    case 'lead_uiux':
      return [
        {
          label: 'Request Design Masuk',
          value: countByStatus(povTasks, 'design request'),
          icon: <Palette className="w-4 h-4" />,
          tone: 'indigo',
          subtext: 'Antrean permintaan desain di room UI/UX',
          active: selectedStatusFilter === 'design request',
          onClick: () => onToggleStatus('design request'),
        },
        {
          label: 'Design Process',
          value: countByStatus(povTasks, 'design proses'),
          icon: <Sparkles className="w-4 h-4" />,
          tone: 'blue',
          subtext: 'Sedang dikerjakan oleh tim UI/UX',
          active: selectedStatusFilter === 'design proses',
          onClick: () => onToggleStatus('design proses'),
        },
        {
          label: 'Review APM/PM',
          value: countByStatus(povTasks, 'review pm/apm'),
          icon: <Eye className="w-4 h-4" />,
          tone: 'orange',
          subtext: 'Menunggu approval sebelum handoff',
          active: selectedStatusFilter === 'review pm/apm',
          onClick: () => onToggleStatus('review pm/apm'),
        },
        {
          label: 'Task Revisi UI/UX',
          value: revCount,
          icon: <AlertTriangle className="w-4 h-4" />,
          tone: 'red',
          subtext: 'Tanpa penalti poin otomatis (adjust manual)',
          active: selectedStatusFilter === 'revisi',
          onClick: () => onToggleStatus('revisi'),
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
        qRoadmap?.items.filter((i) =>
          ['released', 'completed', 'live'].includes((i.release_status || '').toLowerCase())
        ).length || 0;
      const roadPct = totalRoad > 0 ? Math.round((doneRoad / totalRoad) * 100) : 0;
      const openTickets = tickets.filter(
        (t) => !['closed', 'resolved'].includes((t.status || '').toLowerCase())
      ).length;

      return [
        {
          label: 'Sprint Delivery Rate',
          value: `${deliveryPct}%`,
          icon: <Zap className="w-4 h-4" />,
          tone: 'green',
          progress: deliveryPct,
          subtext: pm
            ? `${pm.live_sprinted_tasks} live dari ${pm.total_sprinted_tasks} sprinted tasks`
            : 'Proxy KPI PM V1',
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
          onClick: () => onToggleStatus('review pm/apm'),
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
      const docsPct =
        divRawTasks.length > 0 ? Math.round((docsReadyCount / divRawTasks.length) * 100) : 100;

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
          onClick: () => onToggleStatus('revisi'),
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
          subtext: isFe
            ? 'Kepatuhan dokumentasi task FE'
            : 'Kelengkapan ERD/Swagger (blocker FE)',
        },
      ];
    }

    case 'lead_tech': {
      const activeDeps = deployments.filter(
        (d) => !['live', 'completed', 'rejected'].includes((d.status || '').toLowerCase())
      ).length;
      const pendingApproval = deployments.filter(
        (d) => (d.status || '').toLowerCase() === 'request'
      ).length;
      const activeInc = incidents.filter(
        (i) => (i.status || '').toLowerCase() === 'investigating'
      ).length;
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
      const passRate =
        totalTcs > 0 ? Math.max(0, Math.round(((totalTcs - totalBugs) / totalTcs) * 100)) : 100;

      return [
        {
          label: 'Antrean Testing (Dev)',
          value: testingDev,
          icon: <FlaskConical className="w-4 h-4" />,
          tone: 'purple',
          subtext: 'Siap diuji di environment dev',
          active: selectedStatusFilter === 'testing {dev}',
          onClick: () => onToggleStatus('testing {dev}'),
        },
        {
          label: 'Antrean Staging',
          value: stagingCount,
          icon: <Layers className="w-4 h-4" />,
          tone: 'orange',
          subtext: 'Verifikasi pre-release di staging',
          active: selectedStatusFilter === 'staging',
          onClick: () => onToggleStatus('staging'),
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
    case 'staff_project':
    default:
      return buildStaffMetrics({
        pov: pov === 'staff_uiux' ? 'staff_uiux' : 'staff_project',
        povTasks,
        selectedQuarter,
        selectedStatusFilter,
        personalKpi,
        onToggleStatus,
      });
  }
}
