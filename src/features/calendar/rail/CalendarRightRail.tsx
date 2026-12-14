import { useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { ProgressBar } from '@/components/shared';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import {
  formatTimeShort,
  isMultiDayOrAllDay,
  itemOverlapsDay,
  LAYER_MAP,
  type UnifiedCalendarItem,
} from '@/components/calendar/calendarTypes';
import { MiniMonthCalendar } from './MiniMonthCalendar';
import { CalendarItemDetail } from './CalendarItemDetail';

interface CalendarRightRailProps {
  variant?: 'inline' | 'drawer';
  open?: boolean;
  onCloseDrawer?: () => void;
  selectedDate: Date;
  items: UnifiedCalendarItem[];
  selectedItem: UnifiedCalendarItem | null;
  onSelectDate: (d: Date) => void;
  onSelectItem: (item: UnifiedCalendarItem | null) => void;
  onEditEvent: (item: UnifiedCalendarItem) => void;
  onDeleteEvent: (item: UnifiedCalendarItem) => void;
  onOpenTaskInspector: (taskId: number) => void;
  onNavigateRoute: (path: string) => void;
}

export function CalendarRightRail({
  variant = 'inline',
  open = true,
  onCloseDrawer,
  selectedDate,
  items,
  selectedItem,
  onSelectDate,
  onSelectItem,
  onEditEvent,
  onDeleteEvent,
  onOpenTaskInspector,
  onNavigateRoute,
}: CalendarRightRailProps) {
  const [miniMonth, setMiniMonth] = useState(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );

  useEffect(() => {
    setMiniMonth((prev) =>
      prev.getFullYear() === selectedDate.getFullYear() && prev.getMonth() === selectedDate.getMonth()
        ? prev
        : new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
    );
  }, [selectedDate]);

  const selectedDayItems = useMemo(
    () =>
      items
        .filter((it) => itemOverlapsDay(it, selectedDate))
        .sort((a, b) => {
          const aAll = isMultiDayOrAllDay(a) ? 0 : 1;
          const bAll = isMultiDayOrAllDay(b) ? 0 : 1;
          if (aAll !== bAll) return aAll - bAll;
          return a.start.getTime() - b.start.getTime();
        }),
    [items, selectedDate]
  );

  const body = (
    <div className="flex flex-col h-full min-h-0 bg-surface">
      <MiniMonthCalendar
        miniMonth={miniMonth}
        onChangeMiniMonth={setMiniMonth}
        selectedDate={selectedDate}
        items={items}
        onSelectDate={onSelectDate}
        hideOnDrawerItem={variant === 'drawer' && Boolean(selectedItem)}
      />

      <div className="flex-1 overflow-y-auto p-4 min-h-0">
        {selectedItem ? (
          <CalendarItemDetail
            item={selectedItem}
            onClearSelection={() => onSelectItem(null)}
            onEditEvent={onEditEvent}
            onDeleteEvent={onDeleteEvent}
            onOpenTaskInspector={onOpenTaskInspector}
            onNavigateRoute={onNavigateRoute}
            onCloseDrawer={onCloseDrawer}
          />
        ) : (
          <div className="space-y-3">
            <div>
              <div className="text-[13.5px] font-semibold font-display text-label-primary">
                {selectedDate.toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}
              </div>
              <div className="text-[11.5px] text-label-tertiary">
                {selectedDayItems.length} item{selectedDayItems.length === 1 ? '' : 's'} mapped
              </div>
            </div>

            {selectedDayItems.length === 0 ? (
              <div className="py-8 text-center">
                <CalendarIcon className="w-7 h-7 text-label-quaternary mx-auto mb-2" />
                <p className="text-[13px] font-medium text-label-secondary">No events or milestones</p>
                <p className="text-[12px] text-label-tertiary mt-0.5">
                  Tap an hour slot or + Add event to schedule.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {selectedDayItems.map((it) => (
                  <button
                    key={it.uid}
                    type="button"
                    onClick={() => onSelectItem(it)}
                    className="w-full text-left p-2.5 min-h-[48px] rounded-[11px] border border-separator hover:border-separator-strong bg-surface-secondary/45 hover:bg-surface-secondary transition-all cursor-pointer border-l-[3px]"
                    style={{ borderLeftColor: it.color }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-semibold" style={{ color: it.color }}>
                        {LAYER_MAP[it.layerId]?.shortLabel}
                      </span>
                      <span className="text-[10.5px] text-label-tertiary tabular-nums">
                        {it.allDay ? 'All day' : formatTimeShort(it.start)}
                      </span>
                    </div>
                    <div className="text-[13px] font-semibold text-label-primary mt-0.5 line-clamp-2">
                      {it.title}
                    </div>
                    {typeof it.progress === 'number' && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <ProgressBar value={it.progress} color={it.color} className="h-1" />
                        <span className="text-[10.5px] font-semibold tabular-nums text-label-secondary">
                          {it.progress}%
                        </span>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (variant === 'drawer') {
    return (
      <Sheet open={open} onOpenChange={(o) => !o && onCloseDrawer?.()}>
        <SheetContent side="right" className="w-full max-w-[380px] p-0 flex flex-col gap-0 xl:hidden">
          <div className="px-4 py-3 border-b border-separator text-left shrink-0">
            <SheetTitle className="text-[14.5px] font-semibold font-display text-label-primary">
              {selectedItem ? 'Event & Progress Details' : 'Mini Calendar & Agenda'}
            </SheetTitle>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">{body}</div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <aside className="hidden xl:flex w-[292px] shrink-0 border-l border-separator bg-surface flex-col min-h-0">
      {body}
    </aside>
  );
}
