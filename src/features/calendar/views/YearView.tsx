import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import {
  addDays,
  dayKey,
  getMonthGridDays,
  isSameDay,
  type UnifiedCalendarItem,
} from '@/components/calendar/calendarTypes';
import { MONTHS_FULL, useNowMinutes, WEEKDAYS_SHORT_MOBILE } from './calendarLayoutUtils';

export function YearView({
  year,
  selectedDate,
  items,
  onSelectMonth,
  onSelectDay,
}: {
  year: number;
  selectedDate: Date;
  items: UnifiedCalendarItem[];
  onSelectMonth: (monthIndex: number) => void;
  onSelectDay: (d: Date) => void;
}) {
  const now = useNowMinutes();

  const countsByDay = useMemo(() => {
    const map = new Map<string, number>();
    const yearStart = new Date(year, 0, 1).getTime();
    const yearEnd = new Date(year, 11, 31, 23, 59, 59).getTime();
    for (const it of items) {
      if (it.end.getTime() < yearStart || it.start.getTime() > yearEnd) continue;
      const start = new Date(Math.max(it.start.getTime(), yearStart));
      const end = new Date(Math.min(it.end.getTime(), yearEnd));
      let cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
      let guard = 0;
      while (cur.getTime() <= endDay.getTime() && guard < 366) {
        const k = dayKey(cur);
        map.set(k, (map.get(k) || 0) + 1);
        cur = addDays(cur, 1);
        guard++;
      }
    }
    return map;
  }, [items, year]);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-5 bg-surface">
      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
        {MONTHS_FULL.map((monthName, monthIdx) => {
          const days = getMonthGridDays(year, monthIdx, 1);
          return (
            <div key={monthName} className="space-y-2">
              <button
                type="button"
                onClick={() => onSelectMonth(monthIdx)}
                className="min-h-[36px] inline-flex items-center text-[15px] font-semibold font-display text-sys-red hover:underline cursor-pointer"
              >
                {monthName}
              </button>
              <div className="grid grid-cols-7 gap-y-1 text-center">
                {WEEKDAYS_SHORT_MOBILE.map((l, i) => (
                  <span key={i} className="text-[10px] font-medium text-label-tertiary">
                    {l}
                  </span>
                ))}
                {days.map((d) => {
                  const inMonth = d.getMonth() === monthIdx;
                  const isToday = isSameDay(d, now);
                  const isSelected = isSameDay(d, selectedDate);
                  const count = inMonth ? countsByDay.get(dayKey(d)) || 0 : 0;
                  return (
                    <button
                      key={dayKey(d)}
                      type="button"
                      disabled={!inMonth}
                      onClick={() => onSelectDay(d)}
                      className={cn(
                        'relative mx-auto w-7.5 h-7.5 sm:w-6.5 sm:h-6.5 rounded-full text-[11.5px] sm:text-[11px] tabular-nums flex items-center justify-center transition-colors',
                        inMonth ? 'cursor-pointer hover:bg-hover' : 'opacity-0 pointer-events-none',
                        isToday && 'bg-sys-red text-white font-semibold hover:bg-sys-red',
                        !isToday && isSelected && 'bg-label-primary text-surface font-semibold',
                        !isToday && !isSelected && count >= 3 && 'bg-sys-blue/20 text-sys-blue font-semibold',
                        !isToday && !isSelected && count > 0 && count < 3 && 'bg-sys-blue/10 text-label-primary'
                      )}
                      title={count > 0 ? `${count} item(s) on ${d.toLocaleDateString()}` : undefined}
                    >
                      {d.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
