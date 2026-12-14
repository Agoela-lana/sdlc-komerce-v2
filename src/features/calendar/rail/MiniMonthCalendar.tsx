import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  addMonths,
  dayKey,
  getMonthGridDays,
  isSameDay,
  isSameMonth,
  itemOverlapsDay,
  type UnifiedCalendarItem,
} from '@/components/calendar/calendarTypes';

const MINI_WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const;
const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

interface MiniMonthCalendarProps {
  miniMonth: Date;
  onChangeMiniMonth: (next: Date) => void;
  selectedDate: Date;
  items: UnifiedCalendarItem[];
  onSelectDate: (d: Date) => void;
  hideOnDrawerItem?: boolean;
}

export function MiniMonthCalendar({
  miniMonth,
  onChangeMiniMonth,
  selectedDate,
  items,
  onSelectDate,
  hideOnDrawerItem,
}: MiniMonthCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const miniDays = useMemo(
    () => getMonthGridDays(miniMonth.getFullYear(), miniMonth.getMonth(), 1),
    [miniMonth]
  );

  const dayDotColors = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const d of miniDays) {
      const k = dayKey(d);
      const colors: string[] = [];
      for (const it of items) {
        if (itemOverlapsDay(it, d)) {
          if (!colors.includes(it.color)) colors.push(it.color);
          if (colors.length >= 3) break;
        }
      }
      if (colors.length > 0) map.set(k, colors);
    }
    return map;
  }, [miniDays, items]);

  return (
    <div
      className={cn(
        'p-4 border-b border-separator shrink-0',
        hideOnDrawerItem && 'hidden sm:block'
      )}
    >
      <div className="flex items-center justify-between mb-2.5">
        <button
          type="button"
          onClick={() => onChangeMiniMonth(addMonths(miniMonth, -1))}
          aria-label="Previous month"
          className="w-8.5 h-8.5 rounded-lg hover:bg-hover flex items-center justify-center text-label-secondary cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-[13.5px] font-semibold font-display text-label-primary">
          {MONTHS_FULL[miniMonth.getMonth()]} {miniMonth.getFullYear()}
        </span>
        <button
          type="button"
          onClick={() => onChangeMiniMonth(addMonths(miniMonth, 1))}
          aria-label="Next month"
          className="w-8.5 h-8.5 rounded-lg hover:bg-hover flex items-center justify-center text-label-secondary cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center mb-1">
        {MINI_WEEKDAYS.map((wd) => (
          <span key={wd} className="text-[11px] font-medium text-label-tertiary py-1">
            {wd}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center">
        {miniDays.map((d) => {
          const k = dayKey(d);
          const inMonth = isSameMonth(d, miniMonth);
          const isToday = isSameDay(d, today);
          const isSelected = isSameDay(d, selectedDate);
          const dots = dayDotColors.get(k);

          return (
            <button
              key={k}
              type="button"
              onClick={() => onSelectDate(d)}
              className={cn(
                'relative mx-auto w-8.5 h-8.5 rounded-full flex flex-col items-center justify-center text-[12px] tabular-nums transition-all cursor-pointer',
                !inMonth && 'text-label-quaternary',
                inMonth && !isSelected && !isToday && 'text-label-primary hover:bg-hover',
                isToday && !isSelected && 'text-sys-red font-semibold ring-1 ring-sys-red/50',
                isSelected && 'bg-label-primary text-surface font-semibold shadow-xs'
              )}
            >
              <span className="leading-none">{d.getDate()}</span>
              {dots && dots.length > 0 && (
                <span className="flex items-center gap-0.5 mt-0.5">
                  {dots.map((c, idx) => (
                    <span
                      key={idx}
                      className="w-1 h-1 rounded-full"
                      style={{ backgroundColor: isSelected ? 'currentColor' : c }}
                    />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
