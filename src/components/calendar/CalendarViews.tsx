import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Map as MapIcon,
  Plus,
  Rocket,
  Zap,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { ProgressBar } from '../ui/Primitives';
import {
  addDays,
  dayKey,
  endOfDay,
  formatHourLabel,
  formatTimeShort,
  getMonthGridDays,
  isMultiDayOrAllDay,
  isSameDay,
  isSameMonth,
  itemOverlapsDay,
  LAYER_MAP,
  startOfDay,
  startOfWeek,
  type UnifiedCalendarItem,
} from './calendarTypes';

const WEEKDAYS_MON = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
const WEEKDAYS_SHORT_MOBILE = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;
const MONTHS_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 60; // 60px per hour = 1px per minute
const MAX_MONTH_LANES = 3;

function KindGlyph({ kind, className }: { kind: UnifiedCalendarItem['kind']; className?: string }) {
  switch (kind) {
    case 'sprint':
      return <Zap className={cn('w-3 h-3 shrink-0', className)} />;
    case 'task':
      return <CheckSquare className={cn('w-3 h-3 shrink-0', className)} />;
    case 'deployment':
      return <Rocket className={cn('w-3 h-3 shrink-0', className)} />;
    case 'roadmap':
      return <MapIcon className={cn('w-3 h-3 shrink-0', className)} />;
    case 'incident':
      return <AlertTriangle className={cn('w-3 h-3 shrink-0', className)} />;
    default:
      return null;
  }
}

// ── Multi-Day Horizontal Span Segment Packing (Apple Calendar Week & Month) ──

interface SpanSegment {
  item: UnifiedCalendarItem;
  startCol: number; // 0 .. days.length - 1
  endCol: number;   // 0 .. days.length - 1
  span: number;     // endCol - startCol + 1
  lane: number;     // 0-indexed vertical row lane
  continuesBefore: boolean;
  continuesAfter: boolean;
  isBar: boolean;   // true for all-day or multi-day items, false for single-day timed dot items
}

function computeSpanSegments(days: Date[], items: UnifiedCalendarItem[]): {
  segments: SpanSegment[];
  laneCount: number;
} {
  if (days.length === 0) return { segments: [], laneCount: 0 };

  const rangeStart = startOfDay(days[0]).getTime();
  const rangeEnd = endOfDay(days[days.length - 1]).getTime();

  const raw: Omit<SpanSegment, 'lane'>[] = [];

  for (const item of items) {
    const itemStart = item.start.getTime();
    const itemEnd = item.end.getTime();
    if (itemEnd < rangeStart || itemStart > rangeEnd) continue;

    let startCol = -1;
    let endCol = -1;
    for (let c = 0; c < days.length; c++) {
      if (itemOverlapsDay(item, days[c])) {
        if (startCol === -1) startCol = c;
        endCol = c;
      }
    }
    if (startCol === -1 || endCol === -1) continue;

    const isBar = isMultiDayOrAllDay(item);
    raw.push({
      item,
      startCol,
      endCol,
      span: endCol - startCol + 1,
      continuesBefore: startOfDay(item.start).getTime() < rangeStart,
      continuesAfter: startOfDay(item.end).getTime() > startOfDay(days[days.length - 1]).getTime(),
      isBar,
    });
  }

  // Sort: multi-day/all-day bars first, earlier startCol, longer span first, then start time
  raw.sort((a, b) => {
    if (a.isBar !== b.isBar) return a.isBar ? -1 : 1;
    if (a.startCol !== b.startCol) return a.startCol - b.startCol;
    if (b.span !== a.span) return b.span - a.span;
    return a.item.start.getTime() - b.item.start.getTime();
  });

  // Greedy lane packing without overlap
  const lanesOccupied: boolean[][] = [];
  const segments: SpanSegment[] = [];

  for (const seg of raw) {
    let assignedLane = -1;
    for (let l = 0; l < lanesOccupied.length; l++) {
      let free = true;
      for (let c = seg.startCol; c <= seg.endCol; c++) {
        if (lanesOccupied[l][c]) {
          free = false;
          break;
        }
      }
      if (free) {
        assignedLane = l;
        break;
      }
    }

    if (assignedLane === -1) {
      assignedLane = lanesOccupied.length;
      lanesOccupied.push(Array(days.length).fill(false));
    }

    for (let c = seg.startCol; c <= seg.endCol; c++) {
      lanesOccupied[assignedLane][c] = true;
    }

    segments.push({ ...seg, lane: assignedLane });
  }

  return { segments, laneCount: lanesOccupied.length };
}

// Compute side-by-side column positions for overlapping timed events
interface PositionedTimedItem {
  item: UnifiedCalendarItem;
  top: number;
  height: number;
  col: number;
  totalCols: number;
}

function layoutTimedItems(items: UnifiedCalendarItem[], day: Date): PositionedTimedItem[] {
  const dayStartMs = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0).getTime();
  const sorted = [...items].sort((a, b) => a.start.getTime() - b.start.getTime());

  const positioned: PositionedTimedItem[] = [];
  let cluster: PositionedTimedItem[] = [];
  let clusterEnd = -1;

  const flushCluster = () => {
    if (cluster.length === 0) return;
    const maxCols = Math.max(...cluster.map((c) => c.col)) + 1;
    cluster.forEach((c) => {
      c.totalCols = maxCols;
      positioned.push(c);
    });
    cluster = [];
    clusterEnd = -1;
  };

  const colEnds: number[] = [];

  for (const item of sorted) {
    const startMin = Math.max(0, (item.start.getTime() - dayStartMs) / 60000);
    const rawEndMin = (item.end.getTime() - dayStartMs) / 60000;
    const endMin = Math.min(24 * 60, Math.max(startMin + 30, rawEndMin));

    if (cluster.length > 0 && startMin >= clusterEnd) {
      flushCluster();
      colEnds.length = 0;
    }

    let col = 0;
    while (col < colEnds.length && colEnds[col] > startMin) {
      col++;
    }
    colEnds[col] = endMin;
    clusterEnd = Math.max(clusterEnd, endMin);

    cluster.push({
      item,
      top: (startMin / 60) * HOUR_HEIGHT,
      height: Math.max(28, ((endMin - startMin) / 60) * HOUR_HEIGHT - 2),
      col,
      totalCols: 1,
    });
  }
  flushCluster();
  return positioned;
}

function useNowMinutes() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

// ── Shared Day / Week Time Grid (Continuous Multi-Day Spanning Bars!) ────────

interface TimeGridProps {
  days: Date[];
  items: UnifiedCalendarItem[];
  selectedDate: Date;
  selectedItemUid: string | null;
  onSelectDate: (d: Date) => void;
  onSelectItem: (item: UnifiedCalendarItem) => void;
  onQuickCreate: (date: Date, hour: number) => void;
}

function TimeGridView({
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

  // Continuous spanning segments across all visible days in the All-Day / SDLC strip
  const allDaySpan = useMemo(() => {
    const barItems = items.filter((it) => isMultiDayOrAllDay(it));
    return computeSpanSegments(days, barItems);
  }, [days, items]);

  const timedByDay = useMemo(() => {
    return days.map((d) => {
      const dayTimed = items.filter((it) => !isMultiDayOrAllDay(it) && isSameDay(it.start, d));
      return layoutTimedItems(dayTimed, d);
    });
  }, [days, items]);

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowTop = (nowMinutes / 60) * HOUR_HEIGHT;

  const gridMinWidthClass = isSingleDay ? 'min-w-full' : 'min-w-[680px] sm:min-w-[760px] lg:min-w-full';
  const gutterCol = '52px';

  return (
    <div
      ref={scrollRef}
      className="flex-1 h-full min-h-0 overflow-auto bg-[var(--bg-surface)] relative"
    >
      <div className={cn('flex flex-col min-h-full', gridMinWidthClass)}>
        {/* Sticky Top Header Block (Day Headers + Continuous All-Day Spanning Strip) */}
        <div className="sticky top-0 z-30 bg-[var(--bg-surface)] shadow-[0_1px_0_var(--separator)]">
          {/* Day Column Headers */}
          <div
            className="grid border-b border-[var(--separator)] bg-[var(--bg-surface)]"
            style={{ gridTemplateColumns: `${gutterCol} repeat(${days.length}, minmax(0, 1fr))` }}
          >
            <div className="sticky left-0 z-30 bg-[var(--bg-surface)] py-2 px-1.5 text-[10px] font-medium text-[var(--label-tertiary)] flex items-end justify-end border-r border-[var(--separator)]">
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
                    'py-2 px-2 sm:px-3 min-h-[44px] border-r last:border-r-0 border-[var(--separator)] text-left transition-colors cursor-pointer',
                    isWeekend && 'bg-[var(--bg-surface-secondary)]/35',
                    isSelected && !isSingleDay && 'bg-[var(--sys-blue)]/[0.05]'
                  )}
                >
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <span
                      className={cn(
                        'text-[11px] sm:text-[11.5px] font-medium',
                        isToday ? 'text-[var(--sys-red)]' : 'text-[var(--label-secondary)]'
                      )}
                    >
                      {d.toLocaleDateString('en-US', { weekday: isSingleDay ? 'long' : 'short' })}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center justify-center w-6.5 h-6.5 rounded-full text-[12.5px] sm:text-[13px] font-semibold tabular-nums shrink-0',
                        isToday
                          ? 'bg-[var(--sys-red)] text-white shadow-xs'
                          : isSelected
                            ? 'bg-[var(--label-primary)] text-[var(--bg-surface)]'
                            : 'text-[var(--label-primary)]'
                      )}
                    >
                      {d.getDate()}
                    </span>
                    {isSingleDay && (
                      <span className="text-[12px] sm:text-[12.5px] text-[var(--label-tertiary)] ml-0.5 truncate">
                        {MONTHS_FULL[d.getMonth()]} {d.getFullYear()}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Continuous Multi-Day All-Day & SDLC Progress Strip */}
          {allDaySpan.segments.length > 0 && (
            <div
              className="grid border-b border-[var(--separator)] bg-[var(--bg-surface)] max-h-[144px] overflow-y-auto"
              style={{ gridTemplateColumns: `${gutterCol} minmax(0, 1fr)` }}
            >
              <div className="sticky left-0 z-20 bg-[var(--bg-surface)] py-2 px-1.5 text-[10px] font-medium text-[var(--label-tertiary)] text-right border-r border-[var(--separator)] select-none">
                all-day
              </div>

              <div className="relative min-w-0">
                {/* Background Day Column Gridlines */}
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
                          'border-r last:border-r-0 border-[var(--separator)]',
                          isWeekend ? 'bg-[var(--bg-surface-secondary)]/35' : 'bg-[var(--bg-surface-secondary)]/15'
                        )}
                      />
                    );
                  })}
                </div>

                {/* Continuous Spanning Event Bars */}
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
                          seg.continuesBefore
                            ? 'ml-0 rounded-l-none pl-1.5'
                            : 'ml-1 rounded-l-[7px] border-l-[3.5px]',
                          seg.continuesAfter
                            ? 'mr-0 rounded-r-none pr-1.5'
                            : 'mr-1 rounded-r-[7px] border-r',
                          selected && 'ring-2 ring-[var(--sys-blue)] z-20 shadow-xs'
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
                            <span className="hidden sm:inline text-[10.5px] text-[var(--label-secondary)] truncate">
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

        {/* Hourly Timeline Body */}
        <div
          className="grid relative flex-1"
          style={{
            gridTemplateColumns: `${gutterCol} repeat(${days.length}, minmax(0, 1fr))`,
            height: `${24 * HOUR_HEIGHT}px`,
          }}
        >
          {/* Sticky Left Time Gutter */}
          <div className="sticky left-0 z-20 border-r border-[var(--separator)] select-none bg-[var(--bg-surface)]">
            {HOURS.map((h) => (
              <div
                key={h}
                className="absolute right-1.5 sm:right-2 text-[10px] font-medium text-[var(--label-tertiary)] tabular-nums -translate-y-1/2 whitespace-nowrap"
                style={{ top: `${h * HOUR_HEIGHT}px` }}
              >
                {h === 0 ? '' : formatHourLabel(h)}
              </div>
            ))}
          </div>

          {/* Day Columns */}
          {days.map((d, dayIdx) => {
            const k = dayKey(d);
            const isToday = isSameDay(d, now);
            const isWeekend = d.getDay() === 0 || d.getDay() === 6;
            const positioned = timedByDay[dayIdx];

            return (
              <div
                key={k}
                className={cn(
                  'relative border-r last:border-r-0 border-[var(--separator)]',
                  isWeekend && 'bg-[var(--bg-surface-secondary)]/25'
                )}
              >
                {/* Hour Slots: Desktop Double-Click + Mobile Tap-to-Arm "+" Button */}
                {HOURS.map((h) => {
                  const isArmed = armedSlot?.key === k && armedSlot?.hour === h;
                  return (
                    <div
                      key={h}
                      onClick={() => {
                        setArmedSlot((prev) =>
                          prev && prev.key === k && prev.hour === h ? null : { key: k, hour: h }
                        );
                      }}
                      onDoubleClick={() => {
                        setArmedSlot(null);
                        onQuickCreate(d, h);
                      }}
                      title="Click + or double-click to schedule an event"
                      className={cn(
                        'group absolute inset-x-0 border-b border-[var(--separator)]/75 transition-colors',
                        isArmed ? 'bg-[var(--sys-blue)]/[0.06]' : 'hover:bg-[var(--sys-blue)]/[0.025]'
                      )}
                      style={{ top: `${h * HOUR_HEIGHT}px`, height: `${HOUR_HEIGHT}px` }}
                    >
                      <div
                        className="absolute inset-x-0 border-b border-dashed border-[var(--separator)]/35 pointer-events-none"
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
                          className="absolute inset-x-1.5 top-1.5 z-10 h-7 rounded-[7px] bg-[var(--sys-blue)] text-white text-[11px] font-medium flex items-center justify-center gap-1 shadow-sm cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>New at {formatHourLabel(h)}</span>
                        </button>
                      )}
                    </div>
                  );
                })}

                {/* Apple Red Current Time Indicator */}
                {isToday && (
                  <div
                    className="absolute inset-x-0 z-15 pointer-events-none flex items-center"
                    style={{ top: `${nowTop}px` }}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--sys-red)] -ml-1.5 shadow-xs" />
                    <div className="flex-1 h-[1.5px] bg-[var(--sys-red)]" />
                  </div>
                )}

                {/* Timed Event Blocks */}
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
                        selected
                          ? 'ring-2 ring-[var(--sys-blue)] shadow-md z-20'
                          : 'hover:shadow-sm'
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
                        <span className="text-[11.5px] sm:text-[12px] font-semibold text-[var(--label-primary)] truncate leading-tight">
                          {item.title}
                        </span>
                      </div>
                      {height >= 42 && (
                        <div className="text-[10.5px] sm:text-[11px] text-[var(--label-secondary)] tabular-nums truncate mt-0.5">
                          {formatTimeShort(item.start)} – {formatTimeShort(item.end)}
                        </div>
                      )}
                      {height >= 64 && item.location && (
                        <div className="text-[10px] sm:text-[10.5px] text-[var(--label-tertiary)] truncate mt-0.5">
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

// ── Apple Calendar Month View (Continuous Multi-Day Spanning Bars per Week Row!) ─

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

  // Split 42 days into 6 weekly rows of 7 days so multi-day events span continuously across columns!
  const weeks = useMemo(() => {
    const rows: Date[][] = [];
    for (let w = 0; w < 6; w++) {
      rows.push(gridDays.slice(w * 7, w * 7 + 7));
    }
    return rows;
  }, [gridDays]);

  // Precompute continuous span segments for each of the 6 week rows (used on >= sm)
  const weekLayouts = useMemo(() => {
    return weeks.map((weekDays) => {
      const { segments } = computeSpanSegments(weekDays, items);
      const visibleSegments = segments.filter((s) => s.lane < MAX_MONTH_LANES);
      const hiddenCounts = Array(7).fill(0) as number[];
      for (const seg of segments) {
        if (seg.lane >= MAX_MONTH_LANES) {
          for (let c = seg.startCol; c <= seg.endCol; c++) {
            hiddenCounts[c] += 1;
          }
        }
      }
      return { visibleSegments, hiddenCounts };
    });
  }, [weeks, items]);

  // Per-day map for mobile (< sm) indicator dots
  const itemsByDay = useMemo(() => {
    const map = new Map<string, UnifiedCalendarItem[]>();
    for (const d of gridDays) {
      map.set(
        dayKey(d),
        items.filter((it) => itemOverlapsDay(it, d))
      );
    }
    return map;
  }, [gridDays, items]);

  const selectedDayItems = useMemo(() => {
    return items
      .filter((it) => itemOverlapsDay(it, selectedDate))
      .sort((a, b) => {
        const aAll = isMultiDayOrAllDay(a) ? 0 : 1;
        const bAll = isMultiDayOrAllDay(b) ? 0 : 1;
        if (aAll !== bAll) return aAll - bAll;
        return a.start.getTime() - b.start.getTime();
      });
  }, [items, selectedDate]);

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--bg-surface)] overflow-y-auto">
      {/* Weekday Header */}
      <div className="grid grid-cols-7 border-b border-[var(--separator)] shrink-0 sticky top-0 z-20 bg-[var(--bg-surface)]">
        {WEEKDAYS_MON.map((wd, idx) => (
          <div
            key={wd}
            className={cn(
              'py-2 px-1.5 sm:px-3 text-[11px] sm:text-[11.5px] font-semibold text-center sm:text-right border-r last:border-r-0 border-[var(--separator)]',
              idx >= 5
                ? 'text-[var(--label-tertiary)] bg-[var(--bg-surface-secondary)]/30'
                : 'text-[var(--label-secondary)]'
            )}
          >
            <span className="hidden sm:inline">{wd}</span>
            <span className="sm:hidden">{WEEKDAYS_SHORT_MOBILE[idx]}</span>
          </div>
        ))}
      </div>

      {/* 6 Weekly Rows */}
      <div className="flex flex-col sm:flex-1 shrink-0">
        {weeks.map((weekDays, wIdx) => {
          const { visibleSegments, hiddenCounts } = weekLayouts[wIdx];
          const hasAnyHidden = hiddenCounts.some((c) => c > 0);

          return (
            <div
              key={dayKey(weekDays[0])}
              className="relative sm:flex-1 border-b border-[var(--separator)] min-h-[56px] sm:min-h-[108px] flex flex-col"
            >
              {/* Background Interactive Day Cells (7 columns) */}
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
                        'border-r last:border-r-0 border-[var(--separator)] transition-colors cursor-pointer',
                        isWeekend && 'bg-[var(--bg-surface-secondary)]/30',
                        !inMonth && 'bg-[var(--bg-surface-secondary)]/15',
                        isSelected && 'bg-[var(--sys-blue)]/[0.06]'
                      )}
                    />
                  );
                })}
              </div>

              {/* Foreground Day Numbers Row */}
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
                      className={cn(
                        'flex flex-col items-center sm:items-stretch px-1',
                        !inMonth && 'opacity-45'
                      )}
                    >
                      <div className="flex items-center justify-center sm:justify-between">
                        <span className="hidden sm:inline text-[10.5px] font-medium text-[var(--label-tertiary)] pl-0.5">
                          {d.getDate() === 1 ? MONTHS_FULL[d.getMonth()].slice(0, 3) : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectDate(d)}
                          className={cn(
                            'pointer-events-auto w-7 h-7 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-[12.5px] sm:text-[12px] font-semibold tabular-nums cursor-pointer',
                            isToday
                              ? 'bg-[var(--sys-red)] text-white'
                              : isSelected
                                ? 'bg-[var(--label-primary)] text-[var(--bg-surface)]'
                                : 'text-[var(--label-primary)] hover:bg-[var(--bg-hover)]'
                          )}
                        >
                          {d.getDate()}
                        </button>
                      </div>

                      {/* Mobile (< sm): iOS Apple Calendar colored indicator dots */}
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

              {/* Tablet & Desktop (>= sm): Continuous Multi-Day Spanning Lanes + Single-Day Timed Events */}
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
                          seg.continuesBefore
                            ? 'ml-0 rounded-l-none pl-1'
                            : 'ml-1 rounded-l-[5px] border-l-[3px]',
                          seg.continuesAfter ? 'mr-0 rounded-r-none pr-1' : 'mr-1 rounded-r-[5px]',
                          selected && 'ring-1.5 ring-[var(--sys-blue)] z-20 shadow-xs'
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

                  // Single-day timed event pill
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
                        'pointer-events-auto mx-1 min-w-0 h-[20px] px-1.5 rounded-[5px] text-left text-[11px] leading-none flex items-center gap-1 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer truncate',
                        selected && 'ring-1.5 ring-[var(--sys-blue)]'
                      )}
                      title={`${it.title} (${formatTimeShort(it.start)})`}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: it.color }}
                      />
                      <span className="truncate font-medium text-[var(--label-primary)] flex-1">
                        {it.title}
                      </span>
                      <span className="text-[10px] text-[var(--label-tertiary)] tabular-nums shrink-0 hidden lg:inline">
                        {formatTimeShort(it.start).replace(':00 ', '')}
                      </span>
                    </button>
                  );
                })}

                {/* +N more overflow triggers per column */}
                {hiddenCounts.map((count, colIdx) =>
                  count > 0 ? (
                    <button
                      key={`more-${colIdx}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenDay(weekDays[colIdx]);
                      }}
                      style={{
                        gridColumn: `${colIdx + 1} / span 1`,
                        gridRow: MAX_MONTH_LANES + 1,
                      }}
                      className="pointer-events-auto mx-1.5 text-left text-[10.5px] font-semibold text-[var(--label-secondary)] hover:text-[var(--sys-blue)] cursor-pointer"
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

      {/* Mobile (< sm) iOS-style Inline Selected Day Agenda List below Month Grid */}
      <div className="sm:hidden flex-1 p-3.5 space-y-2.5 bg-[var(--bg-surface-secondary)]/30">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[13.5px] font-semibold text-[var(--label-primary)]">
              {selectedDate.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })}
            </div>
            <div className="text-[11.5px] text-[var(--label-tertiary)]">
              {selectedDayItems.length} item{selectedDayItems.length === 1 ? '' : 's'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onQuickCreate(selectedDate, 10)}
            className="inline-flex items-center gap-1 px-3 min-h-[36px] rounded-[9px] bg-[var(--bg-surface)] border border-[var(--separator)] text-[12.5px] font-medium text-[var(--sys-blue)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>

        {selectedDayItems.length === 0 ? (
          <div className="py-6 text-center text-[13px] text-[var(--label-tertiary)]">
            No events or SDLC milestones on this day.
          </div>
        ) : (
          <div className="space-y-2">
            {selectedDayItems.map((it) => (
              <button
                key={it.uid}
                type="button"
                onClick={() => onSelectItem(it)}
                className="w-full text-left p-3 min-h-[48px] rounded-[12px] bg-[var(--bg-surface)] border border-[var(--separator)] border-l-[3.5px] shadow-2xs active:scale-[0.99] transition-transform cursor-pointer"
                style={{ borderLeftColor: it.color }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold" style={{ color: it.color }}>
                    {LAYER_MAP[it.layerId]?.shortLabel}
                  </span>
                  <span className="text-[11px] text-[var(--label-tertiary)] tabular-nums">
                    {it.allDay ? 'All day' : `${formatTimeShort(it.start)} – ${formatTimeShort(it.end)}`}
                  </span>
                </div>
                <div className="text-[13.5px] font-semibold text-[var(--label-primary)] mt-0.5">
                  {it.title}
                </div>
                {typeof it.progress === 'number' && (
                  <div className="mt-2 flex items-center gap-2">
                    <ProgressBar value={it.progress} color={it.color} className="h-1.5" />
                    <span className="text-[11px] font-semibold tabular-nums text-[var(--label-secondary)]">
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

// ── Apple Calendar Year View ─────────────────────────────────────────────────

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
    <div className="h-full overflow-y-auto p-4 sm:p-5 bg-[var(--bg-surface)]">
      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
        {MONTHS_FULL.map((monthName, monthIdx) => {
          const days = getMonthGridDays(year, monthIdx, 1);
          return (
            <div key={monthName} className="space-y-2">
              <button
                type="button"
                onClick={() => onSelectMonth(monthIdx)}
                className="min-h-[36px] inline-flex items-center text-[15px] font-semibold font-display text-[var(--sys-red)] hover:underline cursor-pointer"
              >
                {monthName}
              </button>
              <div className="grid grid-cols-7 gap-y-1 text-center">
                {WEEKDAYS_SHORT_MOBILE.map((l, i) => (
                  <span key={i} className="text-[10px] font-medium text-[var(--label-tertiary)]">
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
                        inMonth ? 'cursor-pointer hover:bg-[var(--bg-hover)]' : 'opacity-0 pointer-events-none',
                        isToday && 'bg-[var(--sys-red)] text-white font-semibold hover:bg-[var(--sys-red)]',
                        !isToday && isSelected && 'bg-[var(--label-primary)] text-[var(--bg-surface)] font-semibold',
                        !isToday && !isSelected && count >= 3 && 'bg-[var(--sys-blue)]/20 text-[var(--sys-blue)] font-semibold',
                        !isToday && !isSelected && count > 0 && count < 3 && 'bg-[var(--sys-blue)]/10 text-[var(--label-primary)]'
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
