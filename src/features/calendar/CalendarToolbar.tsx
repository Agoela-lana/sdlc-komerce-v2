import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Layers,
  PanelLeft,
  PanelRight,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, SearchField, SegmentedControl, SelectField } from '@/components/shared';
import type { CalendarViewMode } from '@/components/calendar/calendarTypes';

const VIEW_OPTIONS: { value: CalendarViewMode; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

interface CalendarToolbarProps {
  selectedDate: Date;
  periodTitle: string;
  periodSubtitle: string;
  viewMode: CalendarViewMode;
  onViewModeChange: (v: CalendarViewMode) => void;
  desktopSidebarOpen: boolean;
  desktopRightRailOpen: boolean;
  mobileFiltersOpen: boolean;
  hasActiveFilter: boolean;
  searchQuery: string;
  onSearchChange: (v: string) => void;
  productFilter: string;
  onProductFilterChange: (v: string) => void;
  productOptions: { value: string; label: string }[];
  hasProducts: boolean;
  onToggleLeftSidebar: () => void;
  onToggleRightRail: () => void;
  onToggleMobileFilters: () => void;
  onStepPeriod: (delta: -1 | 1) => void;
  onJumpToday: () => void;
  onAddEvent: () => void;
}

export function CalendarToolbar({
  selectedDate,
  periodTitle,
  periodSubtitle,
  viewMode,
  onViewModeChange,
  desktopSidebarOpen,
  desktopRightRailOpen,
  mobileFiltersOpen,
  hasActiveFilter,
  searchQuery,
  onSearchChange,
  productFilter,
  onProductFilterChange,
  productOptions,
  hasProducts,
  onToggleLeftSidebar,
  onToggleRightRail,
  onToggleMobileFilters,
  onStepPeriod,
  onJumpToday,
  onAddEvent,
}: CalendarToolbarProps) {
  return (
    <div className="px-3 sm:px-4 py-2.5 sm:py-3 border-b border-separator bg-surface space-y-2.5 shrink-0">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleLeftSidebar}
            aria-label="Toggle calendars & SDLC layers"
            title="Calendars & SDLC Layers"
            className={cn(
              'w-9 h-9 rounded-[9px] border border-separator flex items-center justify-center transition-colors cursor-pointer shrink-0',
              desktopSidebarOpen
                ? 'lg:bg-surface-secondary lg:text-label-primary text-label-secondary'
                : 'bg-transparent text-label-secondary hover:bg-hover'
            )}
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          <div className="hidden sm:flex flex-col items-center justify-center w-9.5 h-9.5 rounded-[10px] border border-separator bg-surface-secondary/70 shrink-0 overflow-hidden">
            <span className="w-full text-center text-[8.5px] font-bold uppercase tracking-wider bg-sys-red text-white leading-tight py-0.5">
              {selectedDate.toLocaleDateString('en-US', { month: 'short' })}
            </span>
            <span className="text-[13.5px] font-bold tabular-nums text-label-primary leading-none my-auto">
              {selectedDate.getDate()}
            </span>
          </div>

          <div className="min-w-0">
            <h1 className="text-[15.5px] sm:text-[17px] font-semibold font-display text-label-primary leading-tight truncate">
              {periodTitle}
            </h1>
            <p className="text-[11.5px] sm:text-[12px] text-label-secondary truncate">
              {periodSubtitle}
            </p>
          </div>
        </div>

        <div className="hidden md:block shrink-0">
          <SegmentedControl options={VIEW_OPTIONS} value={viewMode} onChange={onViewModeChange} size="sm" />
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="inline-flex items-center rounded-[10px] border border-separator bg-surface-secondary/70 p-0.5">
            <button
              type="button"
              onClick={() => onStepPeriod(-1)}
              aria-label="Previous period"
              className="w-8 h-8 sm:w-7 sm:h-7 rounded-[7px] hover:bg-surface flex items-center justify-center text-label-secondary hover:text-label-primary cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onJumpToday}
              className="px-2 sm:px-2.5 h-8 sm:h-7 rounded-[7px] text-[12px] sm:text-[12.5px] font-medium text-label-primary hover:bg-surface cursor-pointer transition-colors"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => onStepPeriod(1)}
              aria-label="Next period"
              className="w-8 h-8 sm:w-7 sm:h-7 rounded-[7px] hover:bg-surface flex items-center justify-center text-label-secondary hover:text-label-primary cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {hasProducts && (
            <SelectField
              ariaLabel="Filter by product"
              value={productFilter}
              onChange={onProductFilterChange}
              options={productOptions}
              icon={<Layers className="w-3.5 h-3.5" />}
              size="sm"
              className="w-[138px] hidden lg:inline-flex"
            />
          )}

          <SearchField
            value={searchQuery}
            onChange={onSearchChange}
            placeholder="Search…"
            className="w-[150px] hidden lg:flex"
          />

          <button
            type="button"
            onClick={onToggleMobileFilters}
            aria-label="Toggle search and product filter"
            className={cn(
              'lg:hidden relative w-9 h-9 rounded-[9px] border border-separator flex items-center justify-center transition-colors cursor-pointer',
              mobileFiltersOpen || hasActiveFilter
                ? 'bg-active text-sys-blue border-sys-blue/30'
                : 'bg-transparent text-label-secondary hover:bg-hover'
            )}
          >
            <SlidersHorizontal className="w-4 h-4" />
            {hasActiveFilter && (
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-sys-blue" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleRightRail}
            aria-label="Toggle mini calendar & inspector"
            title="Mini Calendar & Details"
            className={cn(
              'w-9 h-9 rounded-[9px] border border-separator flex items-center justify-center transition-colors cursor-pointer',
              desktopRightRailOpen
                ? 'xl:bg-surface-secondary xl:text-label-primary text-label-secondary'
                : 'bg-transparent text-label-secondary hover:bg-hover'
            )}
          >
            <CalendarIcon className="w-4 h-4 xl:hidden" />
            <PanelRight className="w-4 h-4 hidden xl:block" />
          </button>

          <Button size="sm" className="h-9 sm:h-8 px-2.5 sm:px-3" onClick={onAddEvent}>
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add event</span>
          </Button>
        </div>
      </div>

      <div className="md:hidden">
        <div
          role="tablist"
          className="relative grid grid-cols-4 p-0.5 rounded-[10px] bg-surface-secondary border border-separator"
        >
          <div
            aria-hidden="true"
            className="absolute top-0.5 bottom-0.5 left-0.5 rounded-[8px] bg-surface shadow-xs pointer-events-none transition-transform duration-250 ease-out"
            style={{
              width: 'calc((100% - 4px) / 4)',
              transform: `translateX(${Math.max(0, VIEW_OPTIONS.findIndex((o) => o.value === viewMode)) * 100}%)`,
            }}
          />
          {VIEW_OPTIONS.map((opt) => {
            const active = viewMode === opt.value;
            return (
              <button
                key={opt.value}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onViewModeChange(opt.value)}
                className={cn(
                  'relative z-10 min-h-[34px] text-[12.5px] font-medium rounded-[8px] transition-colors cursor-pointer',
                  active ? 'text-label-primary' : 'text-label-secondary'
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="lg:hidden flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
          <SearchField
            value={searchQuery}
            onChange={onSearchChange}
            placeholder="Search events, sprints, tasks…"
            className="flex-1"
          />
          {hasProducts && (
            <SelectField
              ariaLabel="Filter by product"
              value={productFilter}
              onChange={onProductFilterChange}
              options={productOptions}
              icon={<Layers className="w-3.5 h-3.5" />}
              size="md"
              className="w-full sm:w-[180px]"
            />
          )}
        </div>
      )}
    </div>
  );
}
