import { Eye, Palette, Sparkles } from 'lucide-react';
import type { MetricCardProps } from '@/components/ui/MetricCard';
import type { TaskQueueItem } from './queue/types';

function countStatus(tasks: TaskQueueItem[], key: string): number {
  return tasks.filter((t) => t.status.toLowerCase() === key).length;
}

export function buildMarketingMetrics({
  pov,
  povTasks,
  selectedStatusFilter,
  onToggleStatus,
}: {
  pov: 'lead_marketing' | 'staff_marketing';
  povTasks: TaskQueueItem[];
  selectedStatusFilter: string | null;
  onToggleStatus: (statusKey: string) => void;
}): MetricCardProps[] {
  const isLead = pov === 'lead_marketing';
  return [
    {
      label: isLead ? 'To do & Ontake' : 'To do',
      value: isLead
        ? countStatus(povTasks, 'to do') + countStatus(povTasks, 'ontake')
        : countStatus(povTasks, 'to do'),
      icon: <Palette className="w-4 h-4" />,
      tone: 'indigo',
      subtext: isLead
        ? 'Antrean brief & produksi awal konten/ads'
        : 'Task baru yang menunggu dikerjakan',
      active: selectedStatusFilter === (isLead ? 'ontake' : 'to do'),
      onClick: () => onToggleStatus(isLead ? 'ontake' : 'to do'),
    },
    {
      label: isLead ? 'Onque' : 'Ontake & Onque',
      value: isLead
        ? countStatus(povTasks, 'onque')
        : countStatus(povTasks, 'ontake') + countStatus(povTasks, 'onque'),
      icon: <Sparkles className="w-4 h-4" />,
      tone: 'blue',
      subtext: isLead ? 'Menunggu giliran editing konten' : 'Sedang proses take & antrean produksi',
      active: selectedStatusFilter === (isLead ? 'onque' : 'ontake'),
      onClick: () => onToggleStatus(isLead ? 'onque' : 'ontake'),
    },
    {
      label: 'Editing',
      value: countStatus(povTasks, 'editing'),
      icon: <Sparkles className="w-4 h-4" />,
      tone: 'blue',
      subtext: isLead ? 'Sedang dalam proses editing tim Marketing' : 'Dalam tahap editing konten / ads',
      active: selectedStatusFilter === 'editing',
      onClick: () => onToggleStatus('editing'),
    },
    {
      label: 'In review',
      value: countStatus(povTasks, 'in review'),
      icon: <Eye className="w-4 h-4" />,
      tone: 'orange',
      subtext: isLead ? 'Menunggu review Lead sebelum Done' : 'Menunggu approval sebelum Done',
      active: selectedStatusFilter === 'in review',
      onClick: () => onToggleStatus('in review'),
    },
  ];
}
