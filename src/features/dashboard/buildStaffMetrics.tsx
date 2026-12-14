import { AlertTriangle, Eye, FolderKanban, Palette, Sparkles, TrendingUp, Zap } from 'lucide-react';
import type { MetricCardProps } from '@/components/ui/MetricCard';
import type { TaskQueueItem } from '@/features/dashboard/queue/types';
import type { PersonalKpiSummary } from './buildDashboardMetrics';

function countByStatus(list: TaskQueueItem[], statusKey: string) {
  const target = statusKey.toLowerCase();
  return list.filter((t) => t.status.toLowerCase() === target).length;
}

export function buildStaffMetrics({
  pov,
  povTasks,
  selectedQuarter,
  selectedStatusFilter,
  personalKpi,
  onToggleStatus,
}: {
  pov: 'staff_uiux' | 'staff_project';
  povTasks: TaskQueueItem[];
  selectedQuarter: number;
  selectedStatusFilter: string;
  personalKpi: PersonalKpiSummary;
  onToggleStatus: (statusKey: string) => void;
}): MetricCardProps[] {
  const revCount = countByStatus(povTasks, 'revisi');

  if (pov === 'staff_uiux') {
    return [
      {
        label: 'Request Design',
        value: countByStatus(povTasks, 'design request'),
        icon: <Palette className="w-4 h-4" />,
        tone: 'indigo',
        subtext: 'Antrean masuk di room UI/UX',
        active: selectedStatusFilter === 'design request',
        onClick: () => onToggleStatus('design request'),
      },
      {
        label: 'Design Process',
        value: countByStatus(povTasks, 'design proses'),
        icon: <Sparkles className="w-4 h-4" />,
        tone: 'blue',
        subtext: 'Sedang kamu kerjakan saat ini',
        active: selectedStatusFilter === 'design proses',
        onClick: () => onToggleStatus('design proses'),
      },
      {
        label: 'Review APM/PM',
        value: countByStatus(povTasks, 'review pm/apm'),
        icon: <Eye className="w-4 h-4" />,
        tone: 'orange',
        subtext: 'Menunggu feedback APM/PM',
        active: selectedStatusFilter === 'review pm/apm',
        onClick: () => onToggleStatus('review pm/apm'),
      },
      {
        label: 'Revisi Saya',
        value: revCount,
        icon: <AlertTriangle className="w-4 h-4" />,
        tone: 'red',
        subtext: 'Prioritas utama hari ini',
        active: selectedStatusFilter === 'revisi',
        onClick: () => onToggleStatus('revisi'),
      },
    ];
  }

  const inProgressCount =
    countByStatus(povTasks, 'lagi dikerjain') +
    countByStatus(povTasks, 'in progress') +
    countByStatus(povTasks, 'testing {dev}');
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
      onClick: () => onToggleStatus('revisi'),
    },
    {
      label: 'Sedang Dikerjakan',
      value: inProgressCount,
      icon: <Zap className="w-4 h-4" />,
      tone: 'blue',
      subtext: 'In Progress & Testing (Dev)',
      active: selectedStatusFilter === 'lagi dikerjain',
      onClick: () => onToggleStatus('lagi dikerjain'),
    },
    {
      label: 'Ready to Sprint',
      value: readySprint,
      icon: <FolderKanban className="w-4 h-4" />,
      tone: 'teal',
      subtext: 'Antrean berikutnya di project kamu',
      active: selectedStatusFilter === 'ready to sprint',
      onClick: () => onToggleStatus('ready to sprint'),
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
