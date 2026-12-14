import { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProgressBar } from '@/components/shared';
import {
  dayKey,
  formatTimeShort,
  getMonthGridDays,
  isMultiDayOrAllDay,
  isSameDay,
  isSameMonth,
  itemOverlapsDay,
  LAYER_MAP,
  type UnifiedCalendarItem,
} from '@/components/calendar/calendarTypes';
import {
  computeSpanSegments,
  KindGlyph,
  MAX_MONTH_LANES,
  MONTHS_FULL,
  useNowMinutes,
  WEEKDAYS_MON,
  WEEKDAYS_SHORT_MOBILE,
} from './calendarLayoutUtils';

export function MonthView({
  cursorDate,
  selectedDate,
  items,
  selectedItemUid,
  onSelectDate,
  onSelectItem,
  onOpenDay,
  onQuickCreate,
}: {
  cursorDate: Date;
  selectedDate: Date;
  items: UnifiedCalendarItem[];
  selectedItemUid: string | null;
  onSelectDate: (d: Date) => void;
  onSelectItem: (item: UnifiedCalendarItem) => void;
  onOpenDay: (d: Date) => void;
  onQuickCreate: (date: Date, hour: number) => void;
}) {
  const now = useNowMinutes();
  const gridDays = useMemo(
    () => getMonthGridDays(cursorDate.getFullYear(), cursorDate.getMonth(), 1),
    [cursorDate]
  );

  const weeks = useMemo(() => {
    const rows: Date[][] = [];
    for (let w = 0; w < 6; w++) rows.push(gridDays.slice(w * 7, w * 7 + 7));
    return rows;
  }, [gridDays]);

  const weekLayouts = useMemo(
    () =>
      weeks.map((weekDays) => {
        const { segments } = computeSpanSegments(weekDays, items);
        const visibleSegments = segments.filter((s) => s.lane < MAX_MONTH_LANES);
        const hiddenCounts = Array(7).fill(0) as number[];
        for (const seg of segments) {
          if (seg.lane >= MAX_MONTH_LANES) {
            for (let c = seg.startCol; c <= seg.endCol; c++) hiddenCounts[c] += 1;
          }
        }
        return { visibleSegments, hiddenCounts };
      }),
    [weeks, items]
  );

  const itemsByDay = useMemo(() => {
    const map = new Map<string, UnifiedCalendarItem[]>();
    for (const d of gridDays) {
      map.set(dayKey(d), items.filter((it) => itemOverlapsDay(it, d)));
    }
    return map;
  }, [gridDays, items]);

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

  return (
    <div className="flex flex-col h-full min-h-0 bg-surface overflow-y-auto">
      <div className="grid grid-cols-7 border-b border-separator shrink-0 sticky top-0 z-20 bg-surface">
        {WEEKDAYS_MON.map((wd, idx) => (
          <div
            key={wd}
            className={cn(
              'py-2 px-1.5 sm:px-3 text-[11px] sm:text-[11.5px] font-semibold text-center sm:text-right border-r last:border-r-0 border-separator',
              idx >= 5 ? 'text-label-tertiary bg-surface-secondary/30' : 'text-label-secondary'
            )}
          >
            <span className="hidden sm:inline">{wd}</span>
            <span className="sm:hidden">{WEEKDAYS_SHORT_MOBILE[idx]}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-1 shrink-0">
        {weeks.map((weekDays, wIdx) => {
          const { visibleSegments, hiddenCounts } = weekLayouts[wIdx];
          const hasAnyHidden = hiddenCounts.some((c) => c > 0);

          return (
            <div
              key={dayKey(weekDays[0])}
              className="relative sm:flex-1 border-b border-separator min-h-[56px] sm:min-h-[108px] flex flex-col"
            >
              <div className="absolute inset-0 grid grid-cols-7">
                {weekDays.map((d) => {
                  const inMonth = isSameMonth(d, cursorDate);
                  const isSelected = isSameDay(d, selectedDate);
                  const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                  return (
                    <div
                      key={dayKey(d)}
                      onClick={() => onSelectDate(d)}
                      onDoubleClick={() => onQuickCreate(d, 10)}
                      className={cn(
                        'border-r last:border-r-0 border-separator transition-colors cursor-pointer',
                        isWeekend && 'bg-surface-secondary/30',
                        !inMonth && 'bg-surface-secondary/15',
                        isSelected && 'bg-sys-blue/[0.06]'
                      )}
                    />
                  );
                })}
              </div>

              <div className="relative z-10 grid grid-cols-7 pointer-events-none pt-1 sm:pt-1.5 px-0.5">
                {weekDays.map((d) => {
                  const k = dayKey(d);
                  const inMonth = isSameMonth(d, cursorDate);
                  const isToday = isSameDay(d, now);
                  const isSelected = isSameDay(d, selectedDate);
                  const dayItems = itemsByDay.get(k) || [];

                  return (
                    <div
                      key={k}
                      className={cn('flex flex-col items-center sm:items-stretch px-1', !inMonth && 'opacity-45')}
                    >
                      <div className="flex items-center justify-center sm:justify-between">
                        <span className="hidden sm:inline text-[10.5px] font-medium text-label-tertiary pl-0.5">
                          {d.getDate() === 1 ? MONTHS_FULL[d.getMonth()].slice(0, 3) : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectDate(d)}
                          className={cn(
                            'pointer-events-auto w-7 h-7 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-[12.5px] sm:text-[12px] font-semibold tabular-nums cursor-pointer',
                            isToday
                              ? 'bg-sys-red text-white'
                              : isSelected
                                ? 'bg-label-primary text-surface'
                                : 'text-label-primary hover:bg-hover'
                          )}
                        >
                          {d.getDate()}
                        </button>
                      </div>

                      {dayItems.length > 0 && (
                        <div className="flex sm:hidden items-center justify-center gap-1 mt-1 pb-1">
                          {dayItems.slice(0, 4).map((it) => (
                            <span
                              key={it.uid}
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: it.color }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div
                className="hidden sm:grid relative z-10 grid-cols-7 gap-y-1 py-1 pointer-events-none"
                style={{
                  gridTemplateRows: `repeat(${MAX_MONTH_LANES}, minmax(20px, auto))${hasAnyHidden ? ' auto' : ''}`,
                }}
              >
                {visibleSegments.map((seg) => {
                  const { item: it } = seg;
                  const selected = it.uid === selectedItemUid;

                  if (seg.isBar) {
                    return (
                      <button
                        key={`${it.uid}-w${wIdx}-c${seg.startCol}`}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectItem(it);
                        }}
                        style={{
                          gridColumn: `${seg.startCol + 1} / span ${seg.span}`,
                          gridRow: seg.lane + 1,
                          backgroundColor: `${it.color}22`,
                          borderLeftColor: seg.continuesBefore ? 'transparent' : it.color,
                          color: 'var(--label-primary)',
                        }}
                        className={cn(
                          'pointer-events-auto min-w-0 h-[20px] px-1.5 text-left text-[11px] leading-none flex items-center justify-between gap-1 transition-all cursor-pointer truncate',
                          seg.continuesBefore ? 'ml-0 rounded-l-none pl-1' : 'ml-1 rounded-l-[5px] border-l-[3px]',
                          seg.continuesAfter ? 'mr-0 rounded-r-none pr-1' : 'mr-1 rounded-r-[5px]',
                          selected && 'ring-1.5 ring-sys-blue z-20 shadow-xs'
                        )}
                        title={`${it.title}${it.subtitle ? ` — ${it.subtitle}` : ''}`}
                      >
                        <span className="flex items-center gap-1 min-w-0">
                          {seg.continuesBefore && (
                            <ChevronLeft className="w-2.5 h-2.5 shrink-0 opacity-70" style={{ color: it.color }} />
                          )}
                          <span style={{ color: it.color }}>
                            <KindGlyph kind={it.kind} />
                          </span>
                          <span className="truncate font-medium">{it.title}</span>
                        </span>

                        <span className="flex items-center gap-0.5 shrink-0">
                          {typeof it.progress === 'number' && (
                            <span
                              className="text-[9.5px] font-semibold tabular-nums hidden md:inline"
                              style={{ color: it.color }}
                            >
                              {it.progress}%
                            </span>
                          )}
                          {seg.continuesAfter && (
                            <ChevronRight className="w-2.5 h-2.5 shrink-0 opacity-70" style={{ color: it.color }} />
                          )}
                        </span>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={`${it.uid}-w${wIdx}-c${seg.startCol}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectDate(weekDays[seg.startCol]);
                        onSelectItem(it);
                      }}
                      style={{
                        gridColumn: `${seg.startCol + 1} / span 1`,
                        gridRow: seg.lane + 1,
                        backgroundColor: selected ? `${it.color}20` : 'transparent',
                      }}
                      className={cn(
                        'pointer-events-auto mx-1 min-w-0 h-[20px] px-1.5 rounded-[5px] text-left text-[11px] leading-none flex items-center gap-1 hover:bg-hover transition-colors cursor-pointer truncate',
                        selected && 'ring-1.5 ring-sys-blue'
                      )}
                      title={`${it.title} (${formatTimeShort(it.start)})`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: it.color }} />
                      <span className="truncate font-medium text-label-primary flex-1">{it.title}</span>
                      <span className="text-[10px] text-label-tertiary tabular-nums shrink-0 hidden lg:inline">
                        {formatTimeShort(it.start).replace(':00 ', '')}
                      </span>
                    </button>
                  );
                })}

                {hiddenCounts.map((count, colIdx) =>
                  count > 0 ? (
                    <button
                      key={`more-${colIdx}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenDay(weekDays[colIdx]);
                      }}
                      style={{ gridColumn: `${colIdx + 1} / span 1`, gridRow: MAX_MONTH_LANES + 1 }}
                      className="pointer-events-auto mx-1.5 text-left text-[10.5px] font-semibold text-label-secondary hover:text-sys-blue cursor-pointer"
                    >
                      +{count} more
                    </button>
                  ) : null
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="sm:hidden flex-1 p-3.5 space-y-2.5 bg-surface-secondary/30">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[13.5px] font-semibold text-label-primary">
              {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </div>
            <div className="text-[11.5px] text-label-tertiary">
              {selectedDayItems.length} item{selectedDayItems.length === 1 ? '' : 's'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onQuickCreate(selectedDate, 10)}
            className="inline-flex items-center gap-1 px-3 min-h-[36px] rounded-[9px] bg-surface border border-separator text-[12.5px] font-medium text-sys-blue cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>

        {selectedDayItems.length === 0 ? (
          <div className="py-6 text-center text-[13px] text-label-tertiary">
            No events or SDLC milestones on this day.
          </div>
        ) : (
          <div className="space-y-2">
            {selectedDayItems.map((it) => (
              <button
                key={it.uid}
                type="button"
                onClick={() => onSelectItem(it)}
                className="w-full text-left p-3 min-h-[48px] rounded-[12px] bg-surface border border-separator border-l-[3.5px] shadow-2xs active:scale-[0.99] transition-transform cursor-pointer"
                style={{ borderLeftColor: it.color }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold" style={{ color: it.color }}>
                    {LAYER_MAP[it.layerId]?.shortLabel}
                  </span>
                  <span className="text-[11px] text-label-tertiary tabular-nums">
                    {it.allDay ? 'All day' : `${formatTimeShort(it.start)} – ${formatTimeShort(it.end)}`}
                  </span>
                </div>
                <div className="text-[13.5px] font-semibold text-label-primary mt-0.5">{it.title}</div>
                {typeof it.progress === 'number' && (
                  <div className="mt-2 flex items-center gap-2">
                    <ProgressBar value={it.progress} color={it.color} className="h-1.5" />
                    <span className="text-[11px] font-semibold tabular-nums text-label-secondary">
                      {it.progress}%
                    </span>
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
