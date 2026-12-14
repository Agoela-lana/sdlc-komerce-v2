import { useEffect, useRef, useState } from 'react';
import { FolderKanban, Plus } from 'lucide-react';
import { Button, SegmentedControl } from '@/components/shared';
import { SectionCard } from '@/components/ui/SectionCard';
import { EmptyBoxIllustration } from '@/components/ui/EmptyBoxIllustration';
import { APP_CONFIG } from '@/config';
import { getStatusMeta } from '@/lib/status';
import type { DashboardPovId, DashboardPovMeta } from '@/lib/dashboardPov';
import type { UserResponse } from '@/types';
import { TaskQueueList } from './queue/TaskQueueList';
import type { TaskQueueItem, TaskQueuePatch } from './queue/types';
import { PickExistingTaskPopover } from './PickExistingTaskPopover';
import type { DashboardTaskPatch } from './useDashboardActions';

export function DashboardQueueCard({
  pov,
  povMeta,
  selectedQuarter,
  selectedYear,
  isCurrentPeriod = true,
  users,
  staffScopedTasks,
  filteredQueueTasks,
  statusTabOptions,
  selectedProjectId,
  selectedStaffId,
  selectedStatusFilter,
  selectedRowKeys,
  onSelectStatusFilter,
  onClearStaffFilter,
  onResetFilters,
  onSelectedRowKeysChange,
  onOpenTaskInspector,
  onOpenCreateTask,
  onInlineUpdateTask,
  onInlineUpdateSubtask,
  onDuplicateTask,
  onDeleteTask,
  onCopyLink,
}: {
  pov: DashboardPovId;
  povMeta: DashboardPovMeta;
  selectedQuarter?: number;
  selectedYear?: number;
  isCurrentPeriod?: boolean;
  users: UserResponse[];
  staffScopedTasks: TaskQueueItem[];
  filteredQueueTasks: TaskQueueItem[];
  statusTabOptions: { value: string; label: string; badge: number; dotColor?: string }[];
  selectedProjectId: string;
  selectedStaffId: number | null;
  selectedStatusFilter: string;
  selectedRowKeys: Record<string, boolean>;
  onSelectStatusFilter: (val: string) => void;
  onClearStaffFilter: () => void;
  onResetFilters: () => void;
  onSelectedRowKeysChange: (next: Record<string, boolean>) => void;
  onOpenTaskInspector: (taskId: number, subtaskId?: number) => void;
  onOpenCreateTask: (productId?: number, status?: string) => void;
  onInlineUpdateTask: (taskId: number, patch: DashboardTaskPatch) => Promise<void>;
  onInlineUpdateSubtask: (taskId: number, subtaskId: number, patch: TaskQueuePatch) => Promise<void>;
  onDuplicateTask: (taskId: number, subtaskId?: number) => Promise<void>;
  onDeleteTask: (taskId: number, subtaskId?: number) => Promise<void>;
  onCopyLink: (taskId: number) => void;
}) {
  const [responsiveMaxTabs, setResponsiveMaxTabs] = useState<number>(
    APP_CONFIG.ui.dashboardMinVisibleStatusTabs
  );
  const tabBarRowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = tabBarRowRef.current;
    if (!el) return;
    const updateTabsCount = (width: number) => {
      if (width >= APP_CONFIG.ui.dashboardDesktopBreakpointPx) {
        setResponsiveMaxTabs(APP_CONFIG.ui.dashboardDesktopMaxStatusTabs);
      } else {
        setResponsiveMaxTabs(APP_CONFIG.ui.dashboardMinVisibleStatusTabs);
      }
    };
    updateTabsCount(el.getBoundingClientRect().width);
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) updateTabsCount(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hasActiveQueueFilter = selectedStaffId !== null || selectedStatusFilter !== 'all';
  const segmentedOptions = statusTabOptions.map((opt) => ({
    value: opt.value,
    label: opt.label,
    badge: opt.badge,
    icon: opt.dotColor ? (
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: opt.dotColor }}
      />
    ) : undefined,
  }));

  const periodSuffix =
    !isCurrentPeriod && selectedQuarter && selectedYear
      ? ` Q${selectedQuarter} ${selectedYear}`
      : '';

  const title =
    povMeta.category === 'lead'
      ? `Active Tasks per Staff (${filteredQueueTasks.length})`
      : pov === 'staff_uiux'
        ? isCurrentPeriod
          ? `My Assigned & Active Design Tasks (${filteredQueueTasks.length})`
          : `My Design Tasks${periodSuffix} (${filteredQueueTasks.length})`
        : isCurrentPeriod
          ? `My Active Tasks (${filteredQueueTasks.length})`
          : `My Tasks${periodSuffix} (${filteredQueueTasks.length})`;

  const canCreate = pov !== 'staff_marketing';
  const isEntryStatus =
    selectedStatusFilter === 'backlog' ||
    (Boolean(povMeta.isMarketingRoom) && selectedStatusFilter === 'to do');
  const emptyAction =
    isEntryStatus && canCreate ? (
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() =>
            onOpenCreateTask(
              selectedProjectId !== 'all' ? Number(selectedProjectId) : undefined,
              selectedStatusFilter
            )
          }
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Buat Task</span>
        </Button>
        {selectedStaffId && (
          <Button type="button" variant="ghost" size="sm" onClick={onClearStaffFilter}>
            <span>Lihat Semua Staff</span>
          </Button>
        )}
      </div>
    ) : selectedStatusFilter !== 'all' ? (
      <div className="flex items-center gap-2">
        <PickExistingTaskPopover
          targetStatus={selectedStatusFilter}
          staffScopedTasks={staffScopedTasks}
          onMoveTask={(taskId, status) => onInlineUpdateTask(taskId, { status })}
        />
        {selectedStaffId && (
          <Button type="button" variant="ghost" size="sm" onClick={onClearStaffFilter}>
            <span>Lihat Semua Staff</span>
          </Button>
        )}
      </div>
    ) : hasActiveQueueFilter ? (
      <Button type="button" variant="secondary" size="sm" onClick={onResetFilters}>
        <span>Reset Filter</span>
      </Button>
    ) : undefined;

  return (
    <SectionCard
      variant="folder"
      tabIcon={<FolderKanban className="w-4 h-4 text-label-secondary" />}
      tabDot
      className="h-full"
      noPadding
      title={title}
    >
      <div
        ref={tabBarRowRef}
        className="px-5 py-2.5 border-b border-separator flex flex-wrap sm:flex-nowrap items-center justify-between gap-2"
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <SegmentedControl
            size="sm"
            maxVisible={responsiveMaxTabs}
            minVisible={APP_CONFIG.ui.dashboardMinVisibleStatusTabs}
            hideZeroInVisible
            promoteActiveFromOverflow
            showZeroBadge
            overflowPlacement="top"
            className="max-w-full"
            value={selectedStatusFilter}
            onChange={(val) => {
              onSelectStatusFilter(val);
              onSelectedRowKeysChange({});
            }}
            options={segmentedOptions}
          />
        </div>

        {canCreate && (
          <Button
            size="sm"
            onClick={() =>
              onOpenCreateTask(
                selectedProjectId !== 'all' ? Number(selectedProjectId) : undefined,
                selectedStatusFilter !== 'all' ? selectedStatusFilter : undefined
              )
            }
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Task</span>
          </Button>
        )}
      </div>

      <TaskQueueList
        tasks={filteredQueueTasks}
        users={users}
        isUiUxRoom={povMeta.isUiUxRoom}
        isMarketingMode={Boolean(povMeta.isMarketingRoom)}
        selectedIds={selectedRowKeys}
        onSelectedIdsChange={onSelectedRowKeysChange}
        onSelectTask={onOpenTaskInspector}
        onInlineUpdateTask={onInlineUpdateTask}
        onInlineUpdateSubtask={onInlineUpdateSubtask}
        onDuplicateTask={onDuplicateTask}
        onDeleteTask={onDeleteTask}
        onCopyLink={onCopyLink}
        showProject={!povMeta.hideProjectFilter}
        emptyIllustration={<EmptyBoxIllustration />}
        emptyTitle={
          selectedStatusFilter !== 'all'
            ? `Belum ada task di ${getStatusMeta(selectedStatusFilter).label}`
            : 'Tidak ada task pada filter ini'
        }
        emptyDescription={
          selectedStatusFilter === 'backlog'
            ? 'Buat task baru di Backlog atau pindahkan task yang ada ke sini.'
            : selectedStatusFilter !== 'all'
              ? `Ambil dan pindahkan task yang sudah ada ke status ${getStatusMeta(selectedStatusFilter).label}.`
              : hasActiveQueueFilter
                ? 'Coba reset filter staff atau status untuk melihat seluruh antrean aktif.'
                : 'Semua task prioritas sudah selesai atau belum ada penugasan baru.'
        }
        emptyAction={emptyAction}
      />
    </SectionCard>
  );
}
