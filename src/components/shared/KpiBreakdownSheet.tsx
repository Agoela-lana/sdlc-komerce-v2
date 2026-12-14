import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Award, RefreshCw } from 'lucide-react';
import { performanceApi } from '@/services/api';
import { usePerformanceDetailQuery } from '@/hooks/queries/usePlanningQueries';
import { queryKeys } from '@/lib/queryKeys';
import { getScoreColor } from '@/lib/status';
import { round1 } from '@/lib/utils';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { MemberQaTasksSection } from '@/features/performance/MemberQaTasksSection';
import { GaugeRing } from './GaugeRing';
import { SheetModal } from './SheetModal';
import { StatusPill } from './StatusPill';

export interface KpiBreakdownSheetProps {
  userId: number | null;
  quarter: number;
  year: number;
  onClose: () => void;
}

export function KpiBreakdownSheet({
  userId,
  quarter,
  year,
  onClose,
}: KpiBreakdownSheetProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(false);

  const open = userId !== null;
  const detailQuery = usePerformanceDetailQuery(userId, quarter, year);
  const detail = detailQuery.data ?? null;
  const loading = detailQuery.isLoading;

  const handleSync = async (targetUserId: number) => {
    setSyncing(true);
    try {
      await performanceApi.sync(targetUserId);
      toast('ClickUp sprints synced', 'success');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.performance.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.kpi.all }),
      ]);
    } catch (err) {
      toast('Sync failed', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      title={detail ? `${detail.username} — Q${quarter} ${year} KPI` : 'KPI Breakdown'}
      subtitle={detail ? `${detail.role} · Target ${detail.target_point} pts` : undefined}
      maxWidth="max-w-2xl"
    >
      {detailQuery.isError ? (
        <div className="p-6 rounded-2xl bg-surface-secondary/50 border border-separator text-center space-y-3">
          <p className="text-[13.5px] font-medium text-label-primary">
            Gagal memuat detail KPI
          </p>
          <p className="text-[12.5px] text-label-secondary">
            {detailQuery.error instanceof Error ? detailQuery.error.message : 'Terjadi kesalahan saat mengambil data.'}
          </p>
          <Button size="sm" variant="secondary" onClick={() => void detailQuery.refetch()}>
            Coba Lagi
          </Button>
        </div>
      ) : loading || !detail ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <div className="space-y-5">
          {/* Three Apple KPI Gauges */}
          <div className="grid grid-cols-3 gap-4 p-4 rounded-2xl bg-surface-secondary/70 border border-separator text-center">
            <div>
              <GaugeRing
                value={detail.result_score}
                color={getScoreColor(detail.result_score)}
                label={`${round1(detail.result_score)}`}
                sublabel="KPI"
              />
              <div className="text-[12px] font-medium text-label-secondary mt-1">Result Score</div>
            </div>
            <div>
              <GaugeRing
                value={detail.average_sprint_score}
                color="var(--sys-indigo)"
                label={`${round1(detail.average_sprint_score)}`}
                sublabel="75%"
              />
              <div className="text-[12px] font-medium text-label-secondary mt-1">
                Avg Sprint Score
              </div>
            </div>
            <div>
              <GaugeRing
                value={detail.capaian_point_pct}
                color="var(--sys-green)"
                label={`${Math.round(detail.capaian_point_pct)}%`}
                sublabel="25%"
              />
              <div className="text-[12px] font-medium text-label-secondary mt-1">
                Points ({detail.total_points}/{detail.target_point})
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <h4 className="text-[13.5px] font-semibold flex items-center gap-1.5">
              <Award className="w-4 h-4 text-sys-blue" /> Sprint Score Breakdown (
              {detail.sprints.length})
            </h4>
            <Button
              size="sm"
              variant="secondary"
              loading={syncing}
              onClick={() => void handleSync(detail.user_id)}
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sync ClickUp
            </Button>
          </div>

          <div className="space-y-3">
            {detail.sprints.map((sp) => (
              <div
                key={`${sp.is_internal ? 'int' : 'cu'}-${sp.sprint_id}`}
                className="p-4 rounded-2xl bg-surface-secondary/50 border border-separator space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[14px] font-semibold text-label-primary">
                      {sp.sprint_title}
                    </div>
                    <div className="text-[12px] text-label-secondary">
                      {sp.sprint_date} · {sp.completed_tasks}/{sp.total_tasks} tasks ·{' '}
                      {sp.total_points} pts
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={sp.status} size="xs" />
                    <span
                      className="font-mono-code text-[15px] font-bold tabular-nums"
                      style={{ color: getScoreColor(sp.sprint_score) }}
                    >
                      {round1(sp.sprint_score)}
                    </span>
                  </div>
                </div>

                {sp.details && sp.details.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-separator">
                    {sp.details.map((d) => (
                      <div
                        key={d.type}
                        className="flex items-center justify-between text-[12px] px-2.5 py-1.5 rounded-lg bg-surface border border-separator"
                      >
                        <span className="text-label-secondary">{d.label}</span>
                        <span className="font-mono-code tabular-nums">
                          <span className="text-label-tertiary mr-1.5">
                            {d.actual}/{d.target}
                          </span>
                          <span
                            className={
                              d.score < 0
                                ? 'text-sys-red font-semibold'
                                : 'text-label-primary font-semibold'
                            }
                          >
                            {d.score >= 0 ? `+${round1(d.score)}` : round1(d.score)}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <MemberQaTasksSection
            userId={detail.user_id}
            role={detail.role}
            quarter={quarter}
            year={year}
          />
        </div>
      )}
    </SheetModal>
  );
}
