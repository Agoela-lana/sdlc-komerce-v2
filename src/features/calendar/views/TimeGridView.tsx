import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  addDays,
  dayKey,
  formatHourLabel,
  formatTimeShort,
  isMultiDayOrAllDay,
  isSameDay,
  startOfWeek,
  type UnifiedCalendarItem,
} from '@/components/calendar/calendarTypes';
import {
  computeSpanSegments,
  HOUR_HEIGHT,
  HOURS,
  KindGlyph,
  layoutTimedItems,
  MONTHS_FULL,
  useNowMinutes,
} from './calendarLayoutUtils';

export interface TimeGridProps {
  days: Date[];
  items: UnifiedCalendarItem[];
  selectedDate: Date;
  selectedItemUid: string | null;
  onSelectDate: (d: Date) => void;
  onSelectItem: (item: UnifiedCalendarItem) => void;
  onQuickCreate: (date: Date, hour: number) => void;
}

export function TimeGridView({
  days,
  items,
  selectedDate,
  selectedItemUid,
  onSelectDate,
  onSelectItem,
  onQuickCreate,
}: TimeGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const now = useNowMinutes();
  const isSingleDay = days.length === 1;
  const [armedSlot, setArmedSlot] = useState<{ key: string; hour: number } | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 8 * HOUR_HEIGHT - 24;
    }
  }, [days.length]);

  const allDaySpan = useMemo(
    () => computeSpanSegments(days, items.filter((it) => isMultiDayOrAllDay(it))),
    [days, items]
  );

  const timedByDay = useMemo(
    () =>
      days.map((d) =>
        layoutTimedItems(
          items.filter((it) => !isMultiDayOrAllDay(it) && isSameDay(it.start, d)),
          d
        )
      ),
    [days, items]
  );

  const nowTop = ((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR_HEIGHT;
  const gridMinWidthClass = isSingleDay ? 'min-w-full' : 'min-w-[680px] sm:min-w-[760px] lg:min-w-full';
  const gutterCol = '52px';

  return (
    <div ref={scrollRef} className="flex-1 h-full min-h-0 overflow-auto bg-surface relative">
      <div className={cn('flex flex-col min-h-full', gridMinWidthClass)}>
        <div className="sticky top-0 z-30 bg-surface shadow-[0_1px_0_var(--separator)]">
          <div
            className="grid border-b border-separator bg-surface"
            style={{ gridTemplateColumns: `${gutterCol} repeat(${days.length}, minmax(0, 1fr))` }}
          >
            <div className="sticky left-0 z-30 bg-surface py-2 px-1.5 text-[10px] font-medium text-label-tertiary flex items-end justify-end border-r border-separator">
              WIB
            </div>
            {days.map((d) => {
              const isToday = isSameDay(d, now);
              const isSelected = isSameDay(d, selectedDate);
              const isWeekend = d.getDay() === 0 || d.getDay() === 6;
              return (
                <button
                  key={dayKey(d)}
                  type="button"
                  onClick={() => onSelectDate(d)}
                  className={cn(
                    'py-2 px-2 sm:px-3 min-h-[44px] border-r last:border-r-0 border-separator text-left transition-colors cursor-pointer',
                    isWeekend && 'bg-surface-secondary/35',
                    isSelected && !isSingleDay && 'bg-sys-blue/[0.05]'
                  )}
                >
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <span
                      className={cn(
                        'text-[11px] sm:text-[11.5px] font-medium',
                        isToday ? 'text-sys-red' : 'text-label-secondary'
                      )}
                    >
                      {d.toLocaleDateString('en-US', { weekday: isSingleDay ? 'long' : 'short' })}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center justify-center w-6.5 h-6.5 rounded-full text-[12.5px] sm:text-[13px] font-semibold tabular-nums shrink-0',
                        isToday
                          ? 'bg-sys-red text-white shadow-xs'
                          : isSelected
                            ? 'bg-label-primary text-surface'
                            : 'text-label-primary'
                      )}
                    >
                      {d.getDate()}
                    </span>
                    {isSingleDay && (
                      <span className="text-[12px] sm:text-[12.5px] text-label-tertiary ml-0.5 truncate">
                        {MONTHS_FULL[d.getMonth()]} {d.getFullYear()}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {allDaySpan.segments.length > 0 && (
            <div
              className="grid border-b border-separator bg-surface max-h-[144px] overflow-y-auto"
              style={{ gridTemplateColumns: `${gutterCol} minmax(0, 1fr)` }}
            >
              <div className="sticky left-0 z-20 bg-surface py-2 px-1.5 text-[10px] font-medium text-label-tertiary text-right border-r border-separator select-none">
                all-day
              </div>

              <div className="relative min-w-0">
                <div
                  className="absolute inset-0 grid pointer-events-none"
                  style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
                >
                  {days.map((d) => {
                    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                    return (
                      <div
                        key={dayKey(d)}
                        className={cn(
                          'border-r last:border-r-0 border-separator',
                          isWeekend ? 'bg-surface-secondary/35' : 'bg-surface-secondary/15'
                        )}
                      />
                    );
                  })}
                </div>

                <div
                  className="relative z-10 grid gap-y-1 py-1.5"
                  style={{
                    gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${allDaySpan.laneCount}, minmax(26px, auto))`,
                  }}
                >
                  {allDaySpan.segments.map((seg) => {
                    const { item: it } = seg;
                    const selected = it.uid === selectedItemUid;
                    return (
                      <button
                        key={`${it.uid}-${seg.startCol}`}
                        type="button"
                        onClick={() => onSelectItem(it)}
                        style={{
                          gridColumn: `${seg.startCol + 1} / span ${seg.span}`,
                          gridRow: seg.lane + 1,
                          backgroundColor: `${it.color}22`,
                          borderTopColor: `${it.color}38`,
                          borderBottomColor: `${it.color}38`,
                          borderRightColor: seg.continuesAfter ? 'transparent' : `${it.color}38`,
                          borderLeftColor: seg.continuesBefore ? 'transparent' : it.color,
                          color: 'var(--label-primary)',
                        }}
                        className={cn(
                          'min-w-0 h-[26px] px-2 text-left text-[11.5px] font-medium flex items-center justify-between gap-2 transition-all cursor-pointer border-t border-b',
                          seg.continuesBefore ? 'ml-0 rounded-l-none pl-1.5' : 'ml-1 rounded-l-[7px] border-l-[3.5px]',
                          seg.continuesAfter ? 'mr-0 rounded-r-none pr-1.5' : 'mr-1 rounded-r-[7px] border-r',
                          selected && 'ring-2 ring-sys-blue z-20 shadow-xs'
                        )}
                        title={`${it.title}${it.subtitle ? ` — ${it.subtitle}` : ''}`}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          {seg.continuesBefore && (
                            <ChevronLeft className="w-3 h-3 shrink-0 opacity-70" style={{ color: it.color }} />
                          )}
                          <span style={{ color: it.color }}>
                            <KindGlyph kind={it.kind} />
                          </span>
                          <span className="truncate font-semibold">{it.title}</span>
                          {seg.span >= 2 && it.productName && (
                            <span className="hidden sm:inline text-[10.5px] text-label-secondary truncate">
                              · {it.productName}
                            </span>
                          )}
                        </span>
                        <span className="flex items-center gap-1 shrink-0">
                          {typeof it.progress === 'number' && (
                            <span
                              className="text-[10px] font-semibold tabular-nums px-1.5 py-0.2 rounded-full"
                              style={{ backgroundColor: `${it.color}28`, color: it.color }}
                            >
                              {it.progress}%
                            </span>
                          )}
                          {seg.continuesAfter && (
                            <ChevronRight className="w-3 h-3 shrink-0 opacity-70" style={{ color: it.color }} />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        <div
          className="grid relative flex-1"
          style={{
            gridTemplateColumns: `${gutterCol} repeat(${days.length}, minmax(0, 1fr))`,
            height: `${24 * HOUR_HEIGHT}px`,
          }}
        >
          <div className="sticky left-0 z-20 border-r border-separator select-none bg-surface">
            {HOURS.map((h) => (
              <div
                key={h}
                className="absolute right-1.5 sm:right-2 text-[10px] font-medium text-label-tertiary tabular-nums -translate-y-1/2 whitespace-nowrap"
                style={{ top: `${h * HOUR_HEIGHT}px` }}
              >
                {h === 0 ? '' : formatHourLabel(h)}
              </div>
            ))}
          </div>

          {days.map((d, dayIdx) => {
            const k = dayKey(d);
            const isToday = isSameDay(d, now);
            const isWeekend = d.getDay() === 0 || d.getDay() === 6;
            const positioned = timedByDay[dayIdx];

            return (
              <div
                key={k}
                className={cn(
                  'relative border-r last:border-r-0 border-separator',
                  isWeekend && 'bg-surface-secondary/25'
                )}
              >
                {HOURS.map((h) => {
                  const isArmed = armedSlot?.key === k && armedSlot?.hour === h;
                  return (
                    <div
                      key={h}
                      onClick={() =>
                        setArmedSlot((prev) =>
                          prev && prev.key === k && prev.hour === h ? null : { key: k, hour: h }
                        )
                      }
                      onDoubleClick={() => {
                        setArmedSlot(null);
                        onQuickCreate(d, h);
                      }}
                      title="Click + or double-click to schedule an event"
                      className={cn(
                        'group absolute inset-x-0 border-b border-separator/75 transition-colors',
                        isArmed ? 'bg-sys-blue/[0.06]' : 'hover:bg-sys-blue/[0.025]'
                      )}
                      style={{ top: `${h * HOUR_HEIGHT}px`, height: `${HOUR_HEIGHT}px` }}
                    >
                      <div
                        className="absolute inset-x-0 border-b border-dashed border-separator/35 pointer-events-none"
                        style={{ top: `${HOUR_HEIGHT / 2}px` }}
                      />
                      {isArmed && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setArmedSlot(null);
                            onQuickCreate(d, h);
                          }}
                          className="absolute inset-x-1.5 top-1.5 z-10 h-7 rounded-[7px] bg-sys-blue text-white text-[11px] font-medium flex items-center justify-center gap-1 shadow-sm cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>New at {formatHourLabel(h)}</span>
                        </button>
                      )}
                    </div>
                  );
                })}

                {isToday && (
                  <div
                    className="absolute inset-x-0 z-15 pointer-events-none flex items-center"
                    style={{ top: `${nowTop}px` }}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-sys-red -ml-1.5 shadow-xs" />
                    <div className="flex-1 h-[1.5px] bg-sys-red" />
                  </div>
                )}

                {positioned.map(({ item, top, height, col, totalCols }) => {
                  const selected = item.uid === selectedItemUid;
                  const widthPct = 100 / totalCols;
                  const leftPct = col * widthPct;
                  return (
                    <button
                      key={item.uid}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setArmedSlot(null);
                        onSelectItem(item);
                      }}
                      className={cn(
                        'absolute z-10 text-left rounded-[8px] px-2 py-1.5 overflow-hidden border-l-[3px] border transition-shadow cursor-pointer',
                        selected ? 'ring-2 ring-sys-blue shadow-md z-20' : 'hover:shadow-sm'
                      )}
                      style={{
                        top: `${top + 1}px`,
                        height: `${height}px`,
                        left: `calc(${leftPct}% + 3px)`,
                        width: `calc(${widthPct}% - 6px)`,
                        backgroundColor: `${item.color}18`,
                        borderColor: `${item.color}38`,
                        borderLeftColor: item.color,
                      }}
                    >
                      <div className="flex items-center gap-1 min-w-0">
                        <span style={{ color: item.color }}>
                          <KindGlyph kind={item.kind} />
                        </span>
                        <span className="text-[11.5px] sm:text-[12px] font-semibold text-label-primary truncate leading-tight">
                          {item.title}
                        </span>
                      </div>
                      {height >= 42 && (
                        <div className="text-[10.5px] sm:text-[11px] text-label-secondary tabular-nums truncate mt-0.5">
                          {formatTimeShort(item.start)} – {formatTimeShort(item.end)}
                        </div>
                      )}
                      {height >= 64 && item.location && (
                        <div className="text-[10px] sm:text-[10.5px] text-label-tertiary truncate mt-0.5">
                          {item.location}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function DayView(props: Omit<TimeGridProps, 'days'>) {
  return <TimeGridView {...props} days={[props.selectedDate]} />;
}

export function WeekView(props: Omit<TimeGridProps, 'days'>) {
  const days = useMemo(() => {
    const start = startOfWeek(props.selectedDate, 1);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [props.selectedDate]);
  return <TimeGridView {...props} days={days} />;
}
