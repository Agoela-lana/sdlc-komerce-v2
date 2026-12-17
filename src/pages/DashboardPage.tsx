import { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import { staggerCardVariants, staggerContainerVariants } from '@/config';
import { useDashboardData } from '@/hooks/queries/useDashboardQueries';
import { useAuth } from '@/context/AuthContext';
import type { WorkspaceOutletContext } from '@/components/layout/AppShell';
import { Button, SkeletonTransition } from '@/components/shared';
import { DashboardSkeleton } from '@/components/ui/PageSkeletons';
import { MetricCard } from '@/components/ui/MetricCard';
import { LeaderboardCard } from '@/components/dashboard/LeaderboardCard';
import { buildDashboardMetrics } from '@/features/dashboard/buildDashboardMetrics';
import { useDashboardActions } from '@/features/dashboard/useDashboardActions';
import { useDashboardViewModel } from '@/features/dashboard/useDashboardViewModel';
import { DashboardHeader } from '@/features/dashboard/DashboardHeader';
import { DashboardQueueCard } from '@/features/dashboard/DashboardQueueCard';
import { TaskBulkActionBar } from '@/features/dashboard/TaskBulkActionBar';
import {
  InvitedProjectsStrip,
  PersonalKpiCard,
  StaffDailyLogBanner,
} from '@/features/dashboard/PersonalKpiCard';
import { getPovMeta } from '@/lib/dashboardPov';
import { getCurrentQuarter } from '@/lib/utils';

export function DashboardPage() {
  const { user } = useAuth();
  const { openTaskInspector, openCreateTask, openKpiBreakdown, dashboardPov: pov } =
    useOutletContext<WorkspaceOutletContext>();

  const currentQ = getCurrentQuarter();
  const [selectedQuarter, setSelectedQuarter] = useState<number>(currentQ.quarter);
  const [selectedYear, setSelectedYear] = useState<number>(currentQ.year);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [selectedStaffId, setSelectedStaffId] = useState<number | null>(null);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [selectedRowKeys, setSelectedRowKeys] = useState<Record<string, boolean>>({});

  const isCurrentPeriod = selectedQuarter === currentQ.quarter && selectedYear === currentQ.year;

  useEffect(() => {
    setSelectedStaffId(null);
    setSelectedStatusFilter('all');
    if (getPovMeta(pov).hideProjectFilter) setSelectedProjectId('all');
  }, [pov]);

  useEffect(() => {
    setSelectedStatusFilter('all');
    setSelectedRowKeys({});
  }, [selectedQuarter, selectedYear]);

  useEffect(() => {
    setSelectedRowKeys({});
  }, [pov, selectedProjectId, selectedStaffId, selectedStatusFilter]);

  const {
    dashboard,
    quarterPerformances,
    myQuarterPerformance,
    quarterTasks,
    tasks,
    products,
    users,
    deployments,
    incidents,
    tickets,
    roadmaps,
    loading,
    periodLoading,
    error,
    refetchDashboard,
  } = useDashboardData(selectedQuarter, selectedYear, pov, Boolean(user), {
    userId: user?.id,
    userRole: user?.role_name,
    isCurrentPeriod,
  });

  const {
    povMeta,
    scopedTasks,
    povTasks,
    staffScopedTasks,
    statusTabOptions,
    filteredQueueTasks,
    leaderboardMembers,
    personalKpi,
    myInvitedProjects,
  } = useDashboardViewModel({
    pov,
    user,
    dashboard,
    quarterPerformances,
    myQuarterPerformance,
    quarterTasks,
    tasks,
    products,
    selectedQuarter,
    selectedYear,
    currentQuarter: currentQ.quarter,
    currentYear: currentQ.year,
    selectedProjectId,
    selectedStaffId,
    selectedStatusFilter,
  });

  const {
    handleInlineUpdateTask,
    handleInlineUpdateSubtask,
    handleDuplicateTask,
    handleDeleteTask,
    handleBulkUpdate,
    handleBulkDelete,
    handleCopyTaskLink,
  } = useDashboardActions(isCurrentPeriod || povMeta.category === 'lead' ? tasks : quarterTasks);

  const row1Metrics = useMemo(
    () =>
      buildDashboardMetrics({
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
        onToggleStatus: (key) => setSelectedStatusFilter((prev) => (prev === key ? 'all' : key)),
      }),
    [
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
    ]
  );

  if (error && !dashboard && !loading) {
    return (
      <div className="apple-card p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-sys-red mx-auto" />
        <h2 className="text-[16px] font-semibold">Unable to load KPI Dashboard</h2>
        <p className="text-[13px] text-label-secondary">{error}</p>
        <Button size="sm" variant="secondary" onClick={() => void refetchDashboard()}>
          Coba Lagi
        </Button>
      </div>
    );
  }

  const displayName = dashboard?.user_name || user?.name || 'Team Member';

  return (
    <SkeletonTransition loading={loading} skeleton={<DashboardSkeleton />}>
      <div className="space-y-6">
        <DashboardHeader
          displayName={displayName}
          povMeta={povMeta}
          selectedQuarter={selectedQuarter}
          selectedYear={selectedYear}
          currentYear={currentQ.year}
          selectedProjectId={selectedProjectId}
          products={products}
          onSelectQuarter={setSelectedQuarter}
          onSelectYear={setSelectedYear}
          onSelectProject={setSelectedProjectId}
        />

        {povMeta.category === 'staff' && (
          <StaffDailyLogBanner submitted={Boolean(dashboard?.my_daily_log)} />
        )}

        {/* Row 1: 4 Adaptive Spotlight Cards */}
        <motion.section
          key={`${pov}-${selectedQuarter}-${selectedYear}`}
          variants={staggerContainerVariants}
          initial="initial"
          animate="animate"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {row1Metrics.map((card, i) => (
            <motion.div key={`${pov}-m-${i}`} variants={staggerCardVariants} className="h-full">
              <MetricCard {...card} className="h-full" />
            </motion.div>
          ))}
        </motion.section>

        {/* Row 2: Active Tasks Queue + Leaderboard / Personal KPI */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8">
            <DashboardQueueCard
              pov={pov}
              povMeta={povMeta}
              selectedQuarter={selectedQuarter}
              selectedYear={selectedYear}
              isCurrentPeriod={isCurrentPeriod}
              users={users}
              staffScopedTasks={staffScopedTasks}
              filteredQueueTasks={filteredQueueTasks}
              statusTabOptions={statusTabOptions}
              selectedProjectId={selectedProjectId}
              selectedStaffId={selectedStaffId}
              selectedStatusFilter={selectedStatusFilter}
              selectedRowKeys={selectedRowKeys}
              onSelectStatusFilter={setSelectedStatusFilter}
              onClearStaffFilter={() => setSelectedStaffId(null)}
              onResetFilters={() => {
                setSelectedStaffId(null);
                setSelectedStatusFilter('all');
              }}
              onSelectedRowKeysChange={setSelectedRowKeys}
              onOpenTaskInspector={(tid, sid) =>
                openTaskInspector(tid, {
                  subtaskId: sid,
                  orderedTaskIds: filteredQueueTasks.map((t) => t.id),
                })
              }
              onOpenCreateTask={openCreateTask}
              onInlineUpdateTask={handleInlineUpdateTask}
              onInlineUpdateSubtask={handleInlineUpdateSubtask}
              onDuplicateTask={handleDuplicateTask}
              onDeleteTask={handleDeleteTask}
              onCopyLink={handleCopyTaskLink}
            />
          </div>

          <div className="lg:col-span-4">
            {povMeta.category === 'lead' ? (
              <LeaderboardCard
                title={`Staff Leaderboard Q${selectedQuarter} ${selectedYear}`}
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
              <PersonalKpiCard
                pov={pov}
                selectedQuarter={selectedQuarter}
                selectedYear={selectedYear}
                personalKpi={personalKpi}
                loading={periodLoading}
                onOpenDetail={
                  user
                    ? () =>
                        openKpiBreakdown(user.id, {
                          quarter: selectedQuarter,
                          year: selectedYear,
                        })
                    : undefined
                }
              />
            )}
          </div>
        </div>

        {/* Row 3 (Staff Project Only) */}
        {pov === 'staff_project' && (
          <InvitedProjectsStrip
            projects={myInvitedProjects}
            selectedProjectId={selectedProjectId}
            onSelectProject={setSelectedProjectId}
          />
        )}

        <TaskBulkActionBar
          selectedRowKeys={selectedRowKeys}
          isUiUxRoom={povMeta.isUiUxRoom}
          users={users}
          products={products}
          onClearSelection={() => setSelectedRowKeys({})}
          onBulkUpdate={handleBulkUpdate}
          onBulkDelete={handleBulkDelete}
        />
      </div>
    </SkeletonTransition>
  );
}
