import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { motion } from 'framer-motion';
import { TrendingUp, ChevronRight } from 'lucide-react';
import {
  APP_CONFIG,
  PERFORMANCE_ROLE_FILTER_OPTIONS,
  QUARTER_OPTIONS,
  buildYearOptions,
  getListItemMotion,
  withAllOption,
} from '@/config';
import { useTeamPerformanceQuery } from '@/hooks/queries/usePlanningQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { WorkspaceOutletContext } from '@/components/layout/AppShell';
import { getCurrentQuarter } from '../lib/utils';
import { getScoreColor } from '../lib/status';
import {
  Avatar,
  EmptyState,
  ProgressBar,
  SearchField,
  SegmentedControl,
  SelectField,
  SkeletonTransition,
} from '@/components/shared';
import { TableListSkeleton } from '../components/ui/PageSkeletons';

export function PerformancePage() {
  const { openKpiBreakdown } = useOutletContext<WorkspaceOutletContext>();
  const initial = getCurrentQuarter();
  const [quarter, setQuarter] = useState<string>(String(initial.quarter));
  const [year, setYear] = useState<number>(initial.year);
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), APP_CONFIG.debounceMs.search);

  const listQuery = useTeamPerformanceQuery({
    quarter: Number(quarter),
    year,
    role: role || undefined,
    search: debouncedSearch || undefined,
    limit: APP_CONFIG.pagination.performanceLimit,
  });

  const rows = listQuery.data?.performances ?? [];
  const loading = listQuery.isLoading;

  const openMemberDetail = (userId: number) => {
    openKpiBreakdown(userId, { quarter: Number(quarter), year });
  };

  return (
    <div className="space-y-5">
      {/* Header & Quarter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-semibold font-display text-label-primary">
            Team KPI Performance
          </h2>
          <p className="text-[13px] text-label-secondary mt-0.5">
            Formula: <span className="font-mono-code text-[12px]">Result = (Avg Sprint Score × 0.75) + (Point Achievement % × 0.25)</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl
            value={quarter}
            onChange={setQuarter}
            options={QUARTER_OPTIONS}
          />
          <SelectField
            ariaLabel="Select year"
            value={String(year)}
            onChange={(v) => setYear(Number(v))}
            className="bg-surface tabular-nums"
            options={buildYearOptions(year)}
          />
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="apple-card p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <SelectField
            ariaLabel="Filter by role"
            value={role}
            onChange={setRole}
            options={withAllOption('All Roles', PERFORMANCE_ROLE_FILTER_OPTIONS)}
          />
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
                <tr className="border-b border-separator bg-surface-secondary/55 text-[11.5px] font-semibold uppercase tracking-wider text-label-tertiary">
                  <th className="py-3 pl-5 pr-3">Member</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3 text-right">Sprints</th>
                  <th className="py-3 px-3 text-right">Active Pts</th>
                  <th className="py-3 px-3 text-right">Completed / Target</th>
                  <th className="py-3 px-4 w-56">Point Achievement</th>
                  <th className="py-3 pl-3 pr-5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-separator text-[13.5px]">
                {rows.map((row, idx) => (
                  <motion.tr
                    key={row.user_id}
                    {...getListItemMotion(idx)}
                    onClick={() => openMemberDetail(row.user_id)}
                    className="hover:bg-hover transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 pl-5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={row.username} src={row.profile_picture} size="sm" />
                        <span className="font-medium text-label-primary">{row.username}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-label-secondary">{row.role}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-label-primary">
                      {row.sprint_count}
                      {row.active_sprint_count > 0 && (
                        <span className="text-[11.5px] text-sys-blue ml-1">({row.active_sprint_count} live)</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-sys-blue font-medium">
                      {row.active_points}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums">
                      <span className="font-semibold text-label-primary">{row.total_points}</span>
                      <span className="text-label-tertiary"> / {row.target_point}</span>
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
                      <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-sys-blue">
                        Breakdown <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </SkeletonTransition>
    </div>
  );
}
