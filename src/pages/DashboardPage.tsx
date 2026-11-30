import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Users,
  Zap,
  BookOpen,
  Layers,
  AlertCircle,
  Clock,
  CheckCircle2,
  ArrowRight,
  Rocket,
  TrendingUp,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { kpiApi } from '../lib/api';
import type { KPIDashboardResponse } from '../types/api';
import type { WorkspaceOutletContext } from '../components/layout/AppShell';
import {
  Avatar,
  Button,
  GaugeRing,
  ProgressBar,
  Skeleton,
  StatusPill,
} from '../components/ui/Primitives';
import { formatShortDate, getCurrentQuarter, round1 } from '../lib/utils';
import { getScoreColor } from '../lib/status';

export function DashboardPage() {
  const { openTaskInspector, refreshTrigger } = useOutletContext<WorkspaceOutletContext>();
  const [data, setData] = useState<KPIDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { quarter, year } = getCurrentQuarter();

  useEffect(() => {
    setLoading(true);
    setError(null);
    kpiApi
      .getDashboard()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load KPI dashboard'))
      .finally(() => setLoading(false));
  }, [refreshTrigger]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-20 w-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Skeleton className="h-72 lg:col-span-2" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="apple-card p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-[var(--sys-red)] mx-auto" />
        <h2 className="text-[16px] font-semibold">Unable to load KPI Dashboard</h2>
        <p className="text-[13px] text-[var(--label-secondary)]">{error || 'No data returned from /api/v1/kpi/dashboard.'}</p>
      </div>
    );
  }

  const dailyPct = data.daily_log_total > 0 ? Math.round((data.daily_log_submitted / data.daily_log_total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Greeting & Daily Log Action Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--sys-blue)]">
            Q{quarter} {year} · {data.user_role} Workspace
          </p>
          <h2 className="text-[22px] font-semibold text-[var(--label-primary)] font-display mt-0.5">
            Good to see you, {data.user_name}
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          {!data.my_daily_log ? (
            <Link to="/daily-log">
              <Button size="md">
                <BookOpen className="w-4 h-4" /> Submit Today’s Daily Log
              </Button>
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] font-medium bg-[var(--sys-green)]/12 text-[var(--sys-green)] border border-[var(--sys-green)]/25">
              <CheckCircle2 className="w-4 h-4" /> Daily Log Submitted
            </span>
          )}
          <Link to="/performance">
            <Button variant="secondary" size="md">
              <TrendingUp className="w-4 h-4" /> Full KPI Report
            </Button>
          </Link>
        </div>
      </div>

      {/* PERSONAL ENGINEER / QA VIEW (when my_performance is populated by backend) */}
      {data.my_performance && (
        <section className="apple-card p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1">
              <h3 className="text-[15px] font-semibold text-[var(--label-primary)]">
                My Q{quarter} KPI Performance
              </h3>
              <p className="text-[13px] text-[var(--label-secondary)]">
                Weighted score: 75% Average Sprint Score + 25% Target Point Achievement
              </p>
              <div className="pt-3 grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <div className="text-[11.5px] text-[var(--label-tertiary)]">Completed Pts</div>
                  <div className="text-[18px] font-semibold tabular-nums text-[var(--label-primary)]">
                    {data.my_performance.completed_points}{' '}
                    <span className="text-[12.5px] font-normal text-[var(--label-secondary)]">
                      / {data.my_performance.target_point}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[var(--label-tertiary)]">Active Points</div>
                  <div className="text-[18px] font-semibold tabular-nums text-[var(--sys-blue)]">
                    {data.my_performance.active_points}
                  </div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[var(--label-tertiary)]">Sprints</div>
                  <div className="text-[18px] font-semibold tabular-nums text-[var(--label-primary)]">
                    {data.my_performance.sprint_count}
                  </div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[var(--label-tertiary)]">Total Tasks</div>
                  <div className="text-[18px] font-semibold tabular-nums text-[var(--label-primary)]">
                    {data.my_performance.total_tasks}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6 shrink-0">
              <div className="text-center">
                <GaugeRing
                  value={data.my_performance.result_score}
                  size={88}
                  strokeWidth={8}
                  color={getScoreColor(data.my_performance.result_score)}
                  label={`${round1(data.my_performance.result_score)}`}
                  sublabel="Result"
                />
                <div className="text-[11.5px] text-[var(--label-secondary)] mt-1">KPI Score</div>
              </div>
              <div className="text-center">
                <GaugeRing
                  value={data.my_performance.average_sprint_score}
                  size={74}
                  strokeWidth={6}
                  color="var(--sys-indigo)"
                  label={`${round1(data.my_performance.average_sprint_score)}`}
                  sublabel="Sprint"
                />
                <div className="text-[11.5px] text-[var(--label-secondary)] mt-1">Avg Sprint</div>
              </div>
              <div className="text-center">
                <GaugeRing
                  value={data.my_performance.capaian_point_pct}
                  size={74}
                  strokeWidth={6}
                  color="var(--sys-green)"
                  label={`${Math.round(data.my_performance.capaian_point_pct)}%`}
                  sublabel="Target"
                />
                <div className="text-[11.5px] text-[var(--label-secondary)] mt-1">Point Goal</div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* PM METRICS STRIP (when pm_metrics is populated by backend) */}
      {data.pm_metrics && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="apple-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-medium text-[var(--label-secondary)]">Quarter Sprints</span>
              <Zap className="w-4 h-4 text-[var(--sys-blue)]" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[26px] font-semibold tabular-nums">{data.pm_metrics.total_sprints}</span>
              <span className="text-[12.5px] text-[var(--label-secondary)]">
                {data.pm_metrics.active_sprints} active · {data.pm_metrics.completed_sprints} completed
              </span>
            </div>
          </div>
          <div className="apple-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-medium text-[var(--label-secondary)]">Deployments</span>
              <Rocket className="w-4 h-4 text-[var(--sys-purple)]" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[26px] font-semibold tabular-nums">{data.pm_metrics.total_deployments}</span>
              <span className="text-[12.5px] text-[var(--label-secondary)]">
                {data.pm_metrics.active_deployments} active · {data.pm_metrics.completed_deployments} live
              </span>
            </div>
          </div>
          <div className="apple-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-medium text-[var(--label-secondary)]">Sprinted Tasks Live</span>
              <CheckCircle2 className="w-4 h-4 text-[var(--sys-green)]" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[26px] font-semibold tabular-nums">{data.pm_metrics.live_sprinted_tasks}</span>
              <span className="text-[12.5px] text-[var(--label-secondary)]">
                of {data.pm_metrics.total_sprinted_tasks} ({data.pm_metrics.not_live_sprinted_tasks} remaining)
              </span>
            </div>
            <ProgressBar
              className="mt-3"
              value={
                data.pm_metrics.total_sprinted_tasks > 0
                  ? (data.pm_metrics.live_sprinted_tasks / data.pm_metrics.total_sprinted_tasks) * 100
                  : 0
              }
              color="var(--sys-green)"
            />
          </div>
        </section>
      )}

      {/* EXECUTIVE SUMMARY CARDS (Admin / Lead / PM) */}
      {!data.my_performance && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="apple-card p-5">
            <div className="flex items-center justify-between text-[var(--label-secondary)]">
              <span className="text-[12.5px] font-medium">Active Sprints</span>
              <Zap className="w-4 h-4 text-[var(--sys-blue)]" />
            </div>
            <div className="text-[28px] font-semibold tabular-nums mt-1.5">{data.active_sprints.length}</div>
            <p className="text-[12px] text-[var(--label-tertiary)] mt-1">Across {data.total_products} product spaces</p>
          </div>

          <div className="apple-card p-5">
            <div className="flex items-center justify-between text-[var(--label-secondary)]">
              <span className="text-[12.5px] font-medium">Daily Log Compliance</span>
              <BookOpen className="w-4 h-4 text-[var(--sys-green)]" />
            </div>
            <div className="flex items-baseline gap-2 mt-1.5">
              <span className="text-[28px] font-semibold tabular-nums">{dailyPct}%</span>
              <span className="text-[12.5px] text-[var(--label-secondary)] tabular-nums">
                {data.daily_log_submitted}/{data.daily_log_total} logged
              </span>
            </div>
            <ProgressBar className="mt-2.5" value={dailyPct} color="var(--sys-green)" />
          </div>

          <div className="apple-card p-5">
            <div className="flex items-center justify-between text-[var(--label-secondary)]">
              <span className="text-[12.5px] font-medium">Team Engineers</span>
              <Users className="w-4 h-4 text-[var(--sys-indigo)]" />
            </div>
            <div className="text-[28px] font-semibold tabular-nums mt-1.5">{data.total_engineers}</div>
            <p className="text-[12px] text-[var(--label-tertiary)] mt-1">Tracked in Q{quarter} KPI cycle</p>
          </div>

          <div className="apple-card p-5">
            <div className="flex items-center justify-between text-[var(--label-secondary)]">
              <span className="text-[12.5px] font-medium">Attention Needed</span>
              <AlertCircle className="w-4 h-4 text-[var(--sys-red)]" />
            </div>
            <div className="text-[28px] font-semibold tabular-nums mt-1.5">
              {data.urgent_tasks.length + data.stale_tasks.length}
            </div>
            <p className="text-[12px] text-[var(--label-tertiary)] mt-1">
              {data.urgent_tasks.length} urgent · {data.stale_tasks.length} stale (&gt;3d)
            </p>
          </div>
        </section>
      )}

      {/* MAIN ANALYTICS ROW: Engineer KPI Chart + Active Sprints */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-5">
          {/* Zero-Baseline KPI Comparison Chart (Lead/Admin View) */}
          {data.engineers.length > 0 && (
            <section className="apple-card p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-[15px] font-semibold text-[var(--label-primary)]">
                    Q{quarter} KPI Score Comparison
                  </h3>
                  <p className="text-[12.5px] text-[var(--label-secondary)]">
                    Result Score vs. Target Point Achievement % (0–100 scale)
                  </p>
                </div>
                <Link
                  to="/performance"
                  className="text-[12.5px] font-medium text-[var(--sys-blue)] hover:underline inline-flex items-center gap-1"
                >
                  Details <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.engineers.map((e) => ({
                      name: e.name.split(' ')[0],
                      Result: round1(e.result_score),
                      TargetPct: round1(e.capaian_point_pct),
                    }))}
                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--separator)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--label-secondary)' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11.5, fill: 'var(--label-tertiary)' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: 'var(--bg-hover)' }}
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--separator)',
                        borderRadius: '12px',
                        fontSize: '12.5px',
                      }}
                    />
                    <Bar dataKey="Result" name="KPI Result Score" fill="var(--sys-blue)" radius={[6, 6, 0, 0]} maxBarSize={32} />
                    <Bar dataKey="TargetPct" name="Target Point %" fill="var(--sys-green)" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          {/* Active Sprints Progress */}
          <section className="apple-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[15px] font-semibold text-[var(--label-primary)]">Active Sprints</h3>
                <p className="text-[12.5px] text-[var(--label-secondary)]">Live completion across ongoing sprints</p>
              </div>
              <Link
                to="/sprints"
                className="text-[12.5px] font-medium text-[var(--sys-blue)] hover:underline inline-flex items-center gap-1"
              >
                All Sprints <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {data.active_sprints.length === 0 ? (
              <p className="text-[13px] text-[var(--label-secondary)] py-6 text-center">
                No active sprints right now.
              </p>
            ) : (
              <div className="space-y-3">
                {data.active_sprints.map((sp) => (
                  <div
                    key={`${sp.type}-${sp.id}`}
                    className="p-3.5 rounded-xl bg-[var(--bg-surface-secondary)]/55 border border-[var(--separator)] hover:border-[var(--sys-blue)]/35 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13.5px] font-semibold text-[var(--label-primary)] truncate">
                            {sp.title}
                          </span>
                          <span className="px-2 py-0.2 rounded-full text-[11px] font-medium bg-[var(--bg-surface)] border border-[var(--separator)] text-[var(--label-secondary)]">
                            {sp.product_name}
                          </span>
                        </div>
                        <div className="text-[12px] text-[var(--label-tertiary)] mt-0.5">
                          {formatShortDate(sp.start_date)} – {formatShortDate(sp.end_date)} · {sp.completed_tasks}/{sp.total_tasks} tasks completed
                        </div>
                      </div>
                      <span className="font-mono-code text-[14px] font-semibold text-[var(--sys-blue)] tabular-nums">
                        {Math.round(sp.progress)}%
                      </span>
                    </div>
                    <ProgressBar className="mt-2.5" value={sp.progress} color={sp.progress >= 80 ? 'var(--sys-green)' : 'var(--sys-blue)'} />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Engineer Leaderboard Table */}
          {data.engineers.length > 0 && (
            <section className="apple-card overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--separator)] flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-[var(--label-primary)]">
                  Top Team Performers (Q{quarter})
                </h3>
                <span className="text-[12px] text-[var(--label-tertiary)]">Sorted by Result Score</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--separator)] bg-[var(--bg-surface-secondary)]/50 text-[11.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                      <th className="py-2.5 px-5">Member</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3 text-right">Points</th>
                      <th className="py-2.5 px-3 text-right">Sprint Avg</th>
                      <th className="py-2.5 px-5 text-right">Result Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--separator)] text-[13.5px]">
                    {data.engineers.map((eng) => (
                      <tr key={eng.id} className="hover:bg-[var(--bg-hover)] transition-colors">
                        <td className="py-3 px-5">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={eng.name} src={eng.profile_picture} size="sm" />
                            <span className="font-medium text-[var(--label-primary)]">{eng.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-[var(--label-secondary)]">{eng.role}</td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          <span className="font-medium text-[var(--label-primary)]">{eng.completed_points}</span>
                          <span className="text-[var(--label-tertiary)]"> / {eng.target_point}</span>
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-[var(--label-secondary)]">
                          {round1(eng.average_sprint_score)}
                        </td>
                        <td className="py-3 px-5 text-right">
                          <span
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[12.5px] font-semibold tabular-nums bg-[var(--bg-surface-secondary)]"
                            style={{ color: getScoreColor(eng.result_score) }}
                          >
                            {round1(eng.result_score)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Urgent / Stale Alerts + Daily Log Pulse + Products */}
        <div className="space-y-5">
          {/* Urgent & Stale Action Queue */}
          <section className="apple-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-[var(--label-primary)]">Action Queue</h3>
              <span className="text-[12px] text-[var(--label-tertiary)]">Click to inspect</span>
            </div>

            {data.urgent_tasks.length === 0 && data.stale_tasks.length === 0 ? (
              <div className="py-6 text-center text-[13px] text-[var(--label-secondary)]">
                <CheckCircle2 className="w-6 h-6 text-[var(--sys-green)] mx-auto mb-1.5" />
                No urgent blockers or stale tasks.
              </div>
            ) : (
              <div className="space-y-2.5">
                {data.urgent_tasks.map((t, idx) => (
                  <button
                    key={`u-${t.task_id}-${idx}`}
                    type="button"
                    onClick={() => openTaskInspector(t.is_subtask ? t.parent_task_id : t.task_id)}
                    className="w-full text-left p-3 rounded-xl bg-[var(--sys-red)]/6 border border-[var(--sys-red)]/20 hover:border-[var(--sys-red)]/45 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sys-red)]">
                        Urgent
                      </span>
                      <StatusPill status={t.status} size="xs" />
                    </div>
                    <p className="text-[13px] font-medium text-[var(--label-primary)] line-clamp-2">{t.task_name}</p>
                    <p className="text-[11.5px] text-[var(--label-secondary)] mt-1 truncate">{t.sprint_title}</p>
                  </button>
                ))}

                {data.stale_tasks.map((t, idx) => (
                  <button
                    key={`s-${t.task_id}-${idx}`}
                    type="button"
                    onClick={() => openTaskInspector(t.is_subtask ? t.parent_task_id : t.task_id)}
                    className="w-full text-left p-3 rounded-xl bg-[var(--sys-orange)]/7 border border-[var(--sys-orange)]/20 hover:border-[var(--sys-orange)]/45 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sys-orange)]">
                        <Clock className="w-3 h-3" /> Stale {t.days_stale}d
                      </span>
                      <StatusPill status={t.status} size="xs" />
                    </div>
                    <p className="text-[13px] font-medium text-[var(--label-primary)] line-clamp-2">{t.task_name}</p>
                    <p className="text-[11.5px] text-[var(--label-secondary)] mt-1 truncate">{t.sprint_title}</p>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Daily Log Pulse */}
          {data.daily_log_feed.length > 0 && (
            <section className="apple-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-[var(--label-primary)]">Today’s Daily Log</h3>
                <Link to="/daily-log" className="text-[12px] font-medium text-[var(--sys-blue)] hover:underline">
                  View Feed
                </Link>
              </div>
              <div className="space-y-2">
                {data.daily_log_feed.map((d) => (
                  <div key={d.user_id} className="flex items-center justify-between gap-2 py-1">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={d.user_name} src={d.profile_picture} size="xs" />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[var(--label-primary)] truncate">{d.user_name}</div>
                        <div className="text-[11px] text-[var(--label-tertiary)]">{d.role}</div>
                      </div>
                    </div>
                    {d.has_submitted ? (
                      <span className="text-[11.5px] font-medium px-2 py-0.5 rounded-full bg-[var(--sys-green)]/12 text-[var(--sys-green)] tabular-nums">
                        {d.task_count} tasks
                      </span>
                    ) : (
                      <span className="text-[11.5px] text-[var(--label-tertiary)]">Pending</span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Product Spaces Quick Overview */}
          {data.product_stats.length > 0 && (
            <section className="apple-card p-5 space-y-3">
              <h3 className="text-[15px] font-semibold text-[var(--label-primary)]">Product Spaces</h3>
              <div className="space-y-2">
                {data.product_stats.map((p) => (
                  <Link
                    key={p.id}
                    to={`/tasks?product_id=${p.id}`}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-surface-secondary)]/55 hover:bg-[var(--bg-surface-secondary)] border border-[var(--separator)] transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Layers className="w-4 h-4 text-[var(--sys-blue)]" />
                      <div>
                        <div className="text-[13px] font-medium text-[var(--label-primary)]">{p.name}</div>
                        <div className="text-[11.5px] text-[var(--label-tertiary)] tabular-nums">
                          {p.total_sprints} sprints · {p.total_tasks} tasks
                        </div>
                      </div>
                    </div>
                    {p.has_active && (
                      <span className="w-2 h-2 rounded-full bg-[var(--sys-green)]" title="Has active sprint" />
                    )}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
