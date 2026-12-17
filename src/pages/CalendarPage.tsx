import { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { directionalSlideVariants } from '@/config';
import type { WorkspaceOutletContext } from '@/components/layout/AppShell';
import { SkeletonTransition } from '@/components/shared';
import { CalendarSkeleton } from '@/components/ui/PageSkeletons';
import { DayView, MonthView, WeekView, YearView } from '@/components/calendar/CalendarViews';
import { CalendarRightRail } from '@/components/calendar/CalendarRightRail';
import { EventFormModal } from '@/components/calendar/EventFormModal';
import { useCalendarController } from '@/features/calendar/useCalendarController';
import { CalendarToolbar } from '@/features/calendar/CalendarToolbar';
import {
  CalendarLayersBody,
  MobileCalendarLayersDrawer,
} from '@/features/calendar/CalendarLayersSidebar';

export function CalendarPage() {
  const navigate = useNavigate();
  const { openTaskInspector } = useOutletContext<WorkspaceOutletContext>();
  const c = useCalendarController();
  const [stepDir, setStepDir] = useState<number>(1);

  const handleStepPeriod = (delta: -1 | 1) => {
    setStepDir(delta);
    c.stepPeriod(delta);
  };

  const periodKey =
    c.viewMode === 'year'
      ? `year-${c.selectedDate.getFullYear()}`
      : c.viewMode === 'month'
        ? `month-${c.selectedDate.getFullYear()}-${c.selectedDate.getMonth()}`
        : `${c.viewMode}-${c.selectedDate.getFullYear()}-${c.selectedDate.getMonth()}-${c.selectedDate.getDate()}`;

  return (
    <div className="flex flex-col gap-3">
      <div className="apple-card overflow-hidden flex flex-col h-[calc(100dvh-96px)] sm:h-[calc(100dvh-108px)] min-h-[520px]">
        <CalendarToolbar
          selectedDate={c.selectedDate}
          periodTitle={c.periodTitle}
          periodSubtitle={c.periodSubtitle}
          viewMode={c.viewMode}
          onViewModeChange={c.setViewMode}
          desktopSidebarOpen={c.desktopSidebarOpen}
          desktopRightRailOpen={c.desktopRightRailOpen}
          mobileFiltersOpen={c.mobileFiltersOpen}
          hasActiveFilter={c.hasActiveFilter}
          searchQuery={c.searchQuery}
          onSearchChange={c.setSearchQuery}
          productFilter={c.productFilter}
          onProductFilterChange={c.setProductFilter}
          productOptions={c.productOptions}
          hasProducts={c.isMarketingMode ? false : c.products.length > 0}
          onToggleLeftSidebar={c.handleToggleLeftSidebar}
          onToggleRightRail={c.handleToggleRightRail}
          onToggleMobileFilters={() => c.setMobileFiltersOpen((v) => !v)}
          onStepPeriod={handleStepPeriod}
          onJumpToday={c.jumpToday}
          onAddEvent={() => c.openCreateModal(c.selectedDate, 10)}
        />

        <div className="flex-1 flex flex-row min-h-0 overflow-hidden">
          {c.desktopSidebarOpen && (
            <aside className="hidden lg:flex w-[216px] shrink-0 border-r border-separator bg-surface-secondary/45 p-3.5 overflow-y-auto flex-col">
              <CalendarLayersBody
                activeLayers={c.activeLayers}
                layerCounts={c.layerCounts}
                refreshing={c.refreshing}
                isMarketingMode={c.isMarketingMode}
                onToggleLayer={c.toggleLayer}
                onToggleGroup={c.toggleGroup}
                onSync={() => void c.loadAll()}
              />
            </aside>
          )}

          <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
            <SkeletonTransition
              loading={c.loading}
              skeleton={<div className="p-4 sm:p-6"><CalendarSkeleton /></div>}
              className="flex-1 min-h-0 flex flex-col"
            >
              <AnimatePresence mode="wait" initial={false} custom={stepDir}>
                <motion.div
                  key={periodKey}
                  custom={stepDir}
                  variants={directionalSlideVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="flex-1 min-h-0 flex flex-col"
                >
                  {c.viewMode === 'day' ? (
                    <DayView
                      selectedDate={c.selectedDate}
                      items={c.visibleItems}
                      selectedItemUid={c.selectedItemUid}
                      onSelectDate={c.setSelectedDate}
                      onSelectItem={c.handleSelectItem}
                      onQuickCreate={(d, h) => c.openCreateModal(d, h)}
                    />
                  ) : c.viewMode === 'week' ? (
                    <WeekView
                      selectedDate={c.selectedDate}
                      items={c.visibleItems}
                      selectedItemUid={c.selectedItemUid}
                      onSelectDate={c.setSelectedDate}
                      onSelectItem={c.handleSelectItem}
                      onQuickCreate={(d, h) => c.openCreateModal(d, h)}
                    />
                  ) : c.viewMode === 'month' ? (
                    <MonthView
                      cursorDate={c.selectedDate}
                      selectedDate={c.selectedDate}
                      items={c.visibleItems}
                      selectedItemUid={c.selectedItemUid}
                      onSelectDate={c.setSelectedDate}
                      onSelectItem={c.handleSelectItem}
                      onOpenDay={(d) => {
                        c.setSelectedDate(d);
                        c.setViewMode('day');
                      }}
                      onQuickCreate={(d, h) => c.openCreateModal(d, h)}
                    />
                  ) : (
                    <YearView
                      year={c.selectedDate.getFullYear()}
                      selectedDate={c.selectedDate}
                      items={c.visibleItems}
                      onSelectMonth={(monthIdx) => {
                        c.setSelectedDate(new Date(c.selectedDate.getFullYear(), monthIdx, 1));
                        c.setViewMode('month');
                      }}
                      onSelectDay={(d) => {
                        c.setSelectedDate(d);
                        c.setViewMode('day');
                      }}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </SkeletonTransition>
          </div>

          {c.desktopRightRailOpen && (
            <CalendarRightRail
              variant="inline"
              selectedDate={c.selectedDate}
              items={c.visibleItems}
              selectedItem={c.selectedItem}
              onSelectDate={(d) => {
                c.setSelectedDate(d);
                c.setSelectedItemUid(null);
              }}
              onSelectItem={(it) => c.setSelectedItemUid(it ? it.uid : null)}
              onEditEvent={c.openEditModal}
              onDeleteEvent={c.handleDeleteEvent}
              onOpenTaskInspector={(taskId) => openTaskInspector(taskId)}
              onNavigateRoute={(path) => navigate(path)}
            />
          )}
        </div>
      </div>

      <MobileCalendarLayersDrawer
        open={c.mobileLayersOpen}
        onClose={() => c.setMobileLayersOpen(false)}
        activeLayers={c.activeLayers}
        layerCounts={c.layerCounts}
        refreshing={c.refreshing}
        onToggleLayer={c.toggleLayer}
        onToggleGroup={c.toggleGroup}
        onSync={() => void c.loadAll()}
      />

      <CalendarRightRail
        variant="drawer"
        open={c.mobileRightDrawerOpen}
        onCloseDrawer={() => c.setMobileRightDrawerOpen(false)}
        selectedDate={c.selectedDate}
        items={c.visibleItems}
        selectedItem={c.selectedItem}
        onSelectDate={(d) => {
          c.setSelectedDate(d);
          c.setSelectedItemUid(null);
        }}
        onSelectItem={(it) => c.setSelectedItemUid(it ? it.uid : null)}
        onEditEvent={c.openEditModal}
        onDeleteEvent={c.handleDeleteEvent}
        onOpenTaskInspector={(taskId) => openTaskInspector(taskId)}
        onNavigateRoute={(path) => navigate(path)}
      />

      <EventFormModal
        open={c.modalOpen}
        onClose={() => {
          c.setModalOpen(false);
          c.setEditingEvent(null);
        }}
        editingEvent={c.editingEvent}
        defaultStart={c.defaultModalStart}
        users={c.users}
        saving={c.savingEvent}
        onSubmit={c.handleSaveEvent}
      />
    </div>
  );
}
