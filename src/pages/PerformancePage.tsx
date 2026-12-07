import React, { useEffect, useState } from 'react';
import { RefreshCw, TrendingUp, Award, ChevronRight } from 'lucide-react';
import { performanceApi } from '../lib/api';
import type {
  TeamPerformanceResponse,
  UserPerformanceDetailResponse,
} from '../types/api';
import { getCurrentQuarter, round1 } from '../lib/utils';
import { getScoreColor } from '../lib/status';
import {
  Avatar,
  Button,
  EmptyState,
  GaugeRing,
  ProgressBar,
  SearchField,
  SegmentedControl,
  SheetModal,
  Skeleton,
  SkeletonTransition,
  StatusPill,
} from '../components/ui/Primitives';
import { TableListSkeleton } from '../components/ui/PageSkeletons';
import { useToast } from '../context/ToastContext';

export function PerformancePage() {
  const { toast } = useToast();
  const initial = getCurrentQuarter();
  const [quarter, setQuarter] = useState<string>(String(initial.quarter));
  const [year, setYear] = useState<number>(initial.year);
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<TeamPerformanceResponse[]>([]);
  const [loading, setLoading] = useState(true);

  // Drill-down detail modal
  const [detail, setDetail] = useState<UserPerformanceDetailResponse | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    performanceApi
      .list({ quarter: Number(quarter), year, role: role || undefined, search: search || undefined, limit: 50 })
      .then((res) => setRows(res.performances))
      .catch((err) => toast('Could not load team performance', 'error', err instanceof Error ? err.message : ''))
      .finally(() => setLoading(false));
  }, [quarter, year, role, search, toast]);

  const openMemberDetail = async (userId: number) => {
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const res = await performanceApi.detail(userId, Number(quarter), year);
      setDetail(res);
    } catch (err) {
      toast('Could not load KPI breakdown', 'error', err instanceof Error ? err.message : '');
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSync = async (userId: number) => {
    try {
      await performanceApi.sync(userId);
      toast('ClickUp sprints synced', 'success');
      openMemberDetail(userId);
    } catch (err) {
      toast('Sync failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Quarter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-semibold font-display text-[var(--label-primary)]">
            Team KPI Performance
          </h2>
          <p className="text-[13px] text-[var(--label-secondary)] mt-0.5">
            Formula: <span className="font-mono-code text-[12px]">Result = (Avg Sprint Score × 0.75) + (Point Achievement % × 0.25)</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl
            value={quarter}
            onChange={setQuarter}
            options={[
              { value: '1', label: 'Q1' },
              { value: '2', label: 'Q2' },
              { value: '3', label: 'Q3' },
              { value: '4', label: 'Q4' },
            ]}
          />
          <select
            aria-label="Select year"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="h-9 px-3 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--separator)] text-[13px] font-medium tabular-nums cursor-pointer"
          >
            {[year - 1, year, year + 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="apple-card p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="h-9 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13px] cursor-pointer"
          >
            <option value="">All Engineering & QA Roles</option>
            <option value="Backend">Backend</option>
            <option value="Frontend">Frontend</option>
            <option value="Mobile">Mobile</option>
            <option value="Quality Assurance">Quality Assurance</option>
            <option value="UI/UX">UI/UX</option>
          </select>
        </div>
        <SearchField value={search} onChange={setSearch} placeholder="Search team member…" className="w-full sm:w-64" />
      </div>

      {/* Performance Table */}
      <SkeletonTransition loading={loading} skeleton={<TableListSkeleton rows={6} />}>
      {rows.length === 0 ? (
        <EmptyState
          icon={<TrendingUp className="w-6 h-6" />}
          title={`No KPI records for Q${quarter} ${year}`}
          description="Try switching quarters or clearing your role filter to view engineer performance scores."
        />
      ) : (
        <div className="apple-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--separator)] bg-[var(--bg-surface-secondary)]/55 text-[11.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                  <th className="py-3 pl-5 pr-3">Member</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3 text-right">Sprints</th>
                  <th className="py-3 px-3 text-right">Active Pts</th>
                  <th className="py-3 px-3 text-right">Completed / Target</th>
                  <th className="py-3 px-4 w-56">Point Achievement</th>
                  <th className="py-3 pl-3 pr-5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--separator)] text-[13.5px]">
                {rows.map((row) => (
                  <tr
                    key={row.user_id}
                    onClick={() => openMemberDetail(row.user_id)}
                    className="hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 pl-5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={row.username} src={row.profile_picture} size="sm" />
                        <span className="font-medium text-[var(--label-primary)]">{row.username}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-[var(--label-secondary)]">{row.role}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-[var(--label-primary)]">
                      {row.sprint_count}
                      {row.active_sprint_count > 0 && (
                        <span className="text-[11.5px] text-[var(--sys-blue)] ml-1">({row.active_sprint_count} live)</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-[var(--sys-blue)] font-medium">
                      {row.active_points}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums">
                      <span className="font-semibold text-[var(--label-primary)]">{row.total_points}</span>
                      <span className="text-[var(--label-tertiary)]"> / {row.target_point}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <ProgressBar
                          value={row.capaian_point_pct}
                          color={getScoreColor(row.capaian_point_pct)}
                        />
                        <span className="font-mono-code text-[12px] font-semibold tabular-nums w-11 text-right">
                          {Math.round(row.capaian_point_pct)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right">
                      <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--sys-blue)]">
                        Breakdown <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </SkeletonTransition>

      {/* KPI Drill-down Sheet */}
      <SheetModal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detail ? `${detail.username} — Q${quarter} ${year} KPI` : 'KPI Breakdown'}
        subtitle={detail ? `${detail.role} · Target ${detail.target_point} pts` : undefined}
        maxWidth="max-w-2xl"
      >
        {detailLoading || !detail ? (
          <div className="space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : (
          <div className="space-y-5">
            {/* Three Apple KPI Gauges */}
            <div className="grid grid-cols-3 gap-4 p-4 rounded-2xl bg-[var(--bg-surface-secondary)]/70 border border-[var(--separator)] text-center">
              <div>
                <GaugeRing
                  value={detail.result_score}
                  color={getScoreColor(detail.result_score)}
                  label={`${round1(detail.result_score)}`}
                  sublabel="KPI"
                />
                <div className="text-[12px] font-medium text-[var(--label-secondary)] mt-1">Result Score</div>
              </div>
              <div>
                <GaugeRing
                  value={detail.average_sprint_score}
                  color="var(--sys-indigo)"
                  label={`${round1(detail.average_sprint_score)}`}
                  sublabel="75%"
                />
                <div className="text-[12px] font-medium text-[var(--label-secondary)] mt-1">Avg Sprint Score</div>
              </div>
              <div>
                <GaugeRing
                  value={detail.capaian_point_pct}
                  color="var(--sys-green)"
                  label={`${Math.round(detail.capaian_point_pct)}%`}
                  sublabel="25%"
                />
                <div className="text-[12px] font-medium text-[var(--label-secondary)] mt-1">
                  Points ({detail.total_points}/{detail.target_point})
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h4 className="text-[13.5px] font-semibold flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[var(--sys-blue)]" /> Sprint Score Breakdown ({detail.sprints.length})
              </h4>
              <Button size="sm" variant="secondary" onClick={() => handleSync(detail.user_id)}>
                <RefreshCw className="w-3.5 h-3.5" /> Sync ClickUp
              </Button>
            </div>

            <div className="space-y-3">
              {detail.sprints.map((sp) => (
                <div
                  key={`${sp.is_internal ? 'int' : 'cu'}-${sp.sprint_id}`}
                  className="p-4 rounded-2xl bg-[var(--bg-surface-secondary)]/50 border border-[var(--separator)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[14px] font-semibold text-[var(--label-primary)]">{sp.sprint_title}</div>
                      <div className="text-[12px] text-[var(--label-secondary)]">
                        {sp.sprint_date} · {sp.completed_tasks}/{sp.total_tasks} tasks · {sp.total_points} pts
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
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[var(--separator)]">
                      {sp.details.map((d) => (
                        <div
                          key={d.type}
                          className="flex items-center justify-between text-[12px] px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--separator)]"
                        >
                          <span className="text-[var(--label-secondary)]">{d.label}</span>
                          <span className="font-mono-code tabular-nums">
                            <span className="text-[var(--label-tertiary)] mr-1.5">
                              {d.actual}/{d.target}
                            </span>
                            <span className={d.score < 0 ? 'text-[var(--sys-red)] font-semibold' : 'text-[var(--label-primary)] font-semibold'}>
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
          </div>
        )}
      </SheetModal>
    </div>
  );
}
