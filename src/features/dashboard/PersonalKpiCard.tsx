import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Layers } from 'lucide-react';
import { AnimatedNumber, Button, GaugeRing, ProgressBar } from '@/components/shared';
import { ActionBanner } from '@/components/ui/ActionBanner';
import { SectionCard } from '@/components/ui/SectionCard';
import { getScoreColor } from '@/lib/status';
import { cn, round1 } from '@/lib/utils';
import type { DashboardPovId } from '@/lib/dashboardPov';
import type { ProductResponse } from '@/types';
import type { PersonalKpiSummary } from './buildDashboardMetrics';

export function StaffDailyLogBanner({ submitted }: { submitted: boolean }) {
  if (submitted) {
    return (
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
    );
  }

  return (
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
  );
}

export function PersonalKpiCard({
  pov,
  selectedQuarter,
  selectedYear,
  personalKpi,
  loading = false,
  onOpenDetail,
}: {
  pov: DashboardPovId;
  selectedQuarter: number;
  selectedYear?: number;
  personalKpi: PersonalKpiSummary;
  loading?: boolean;
  onOpenDetail?: () => void;
}) {
  return (
    <SectionCard
      title={`My KPI Q${selectedQuarter}${selectedYear ? ` ${selectedYear}` : ''} (Pribadi)`}
      subtitle={
        pov === 'staff_uiux'
          ? 'Progres poin dari task selesai (Complete Design)'
          : '75% Avg Sprint Score + 25% Capaian Target Point'
      }
      footer={
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-label-tertiary">Privasi: hanya terlihat olehmu</span>
          {onOpenDetail ? (
            <button
              type="button"
              onClick={onOpenDetail}
              className="font-medium text-sys-blue hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Detail <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <Link
              to="/performance"
              className="font-medium text-sys-blue hover:underline inline-flex items-center gap-1"
            >
              Detail <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      }
    >
      <div className={cn('flex flex-col items-center gap-5 transition-opacity', loading && 'opacity-55')}>
        <GaugeRing
          value={personalKpi.result_score}
          size={104}
          strokeWidth={9}
          color={getScoreColor(personalKpi.result_score)}
          label={`${round1(personalKpi.result_score)}`}
          sublabel="KPI Score"
        />

        <div className="grid grid-cols-2 gap-4 w-full">
          <div className="flex flex-col items-center p-3 rounded-xl bg-surface-secondary/60 border border-separator">
            <GaugeRing
              value={personalKpi.average_sprint_score}
              size={64}
              strokeWidth={6}
              color="var(--sys-indigo)"
              label={`${round1(personalKpi.average_sprint_score)}`}
            />
            <span className="text-[11.5px] text-label-secondary mt-1.5">Avg Sprint</span>
          </div>
          <div className="flex flex-col items-center p-3 rounded-xl bg-surface-secondary/60 border border-separator">
            <GaugeRing
              value={personalKpi.capaian_point_pct}
              size={64}
              strokeWidth={6}
              color="var(--sys-green)"
              label={`${Math.round(personalKpi.capaian_point_pct)}%`}
            />
            <span className="text-[11.5px] text-label-secondary mt-1.5">Target Point</span>
          </div>
        </div>

        <div className="w-full space-y-2 pt-1">
          <div className="flex items-center justify-between text-[12.5px] tabular-nums">
            <span className="text-label-secondary">Completed Points</span>
            <span className="font-semibold text-label-primary">
              <AnimatedNumber value={personalKpi.completed_points} decimals={1} /> / {personalKpi.target_point} pts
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
          <div className="flex items-center justify-between text-[12px] text-label-tertiary tabular-nums pt-1">
            <span>Active Points: {personalKpi.active_points}</span>
            <span>Sprints: {personalKpi.sprint_count}</span>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

export interface InvitedProjectItem extends ProductResponse {
  activeCount: number;
  revisionCount: number;
  activeSprintTitle: string;
}

export function InvitedProjectsStrip({
  projects,
  selectedProjectId,
  onSelectProject,
}: {
  projects: InvitedProjectItem[];
  selectedProjectId: string;
  onSelectProject: (nextId: string) => void;
}) {
  return (
    <SectionCard
      title={`My Invited Projects (${projects.length})`}
      subtitle="Hanya menampilkan project yang relevan denganmu · Klik card untuk memfilter task"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {projects.map((proj) => {
          const active = selectedProjectId === String(proj.id);
          return (
            <button
              key={proj.id}
              type="button"
              onClick={() => onSelectProject(active ? 'all' : String(proj.id))}
              className={cn(
                'p-4 rounded-xl border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sys-blue/40',
                active
                  ? 'bg-sys-blue/10 border-sys-blue ring-1 ring-sys-blue/25'
                  : 'bg-surface-secondary/55 border-separator hover:border-sys-blue/40'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Layers className="w-4 h-4 text-sys-blue shrink-0" />
                  <span className="text-[14px] font-semibold text-label-primary truncate">
                    {proj.name}
                  </span>
                </div>
                {proj.revisionCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sys-red/14 text-sys-red tabular-nums shrink-0">
                    {proj.revisionCount} revisi
                  </span>
                )}
              </div>
              <p className="text-[12px] text-label-secondary mt-1 truncate">
                {proj.activeSprintTitle}
              </p>
              <p className="text-[11.5px] text-label-tertiary mt-1.5 tabular-nums">
                {proj.activeCount} task aktif ·{' '}
                {active ? 'Filter aktif (klik untuk reset)' : 'Klik untuk filter'}
              </p>
            </button>
          );
        })}
      </div>
    </SectionCard>
  );
}
