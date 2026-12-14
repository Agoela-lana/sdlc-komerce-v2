import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  Map as MapIcon,
  Rocket,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  endOfDay,
  isMultiDayOrAllDay,
  itemOverlapsDay,
  startOfDay,
  type UnifiedCalendarItem,
} from '@/components/calendar/calendarTypes';

export const WEEKDAYS_MON = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const WEEKDAYS_SHORT_MOBILE = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;
export const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

export const HOURS = Array.from({ length: 24 }, (_, i) => i);
export const HOUR_HEIGHT = 60;
export const MAX_MONTH_LANES = 3;

export function KindGlyph({
  kind,
  className,
}: {
  kind: UnifiedCalendarItem['kind'];
  className?: string;
}) {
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

export interface SpanSegment {
  item: UnifiedCalendarItem;
  startCol: number;
  endCol: number;
  span: number;
  lane: number;
  continuesBefore: boolean;
  continuesAfter: boolean;
  isBar: boolean;
}

export function computeSpanSegments(days: Date[], items: UnifiedCalendarItem[]): {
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

    raw.push({
      item,
      startCol,
      endCol,
      span: endCol - startCol + 1,
      continuesBefore: startOfDay(item.start).getTime() < rangeStart,
      continuesAfter: startOfDay(item.end).getTime() > startOfDay(days[days.length - 1]).getTime(),
      isBar: isMultiDayOrAllDay(item),
    });
  }

  raw.sort((a, b) => {
    if (a.isBar !== b.isBar) return a.isBar ? -1 : 1;
    if (a.startCol !== b.startCol) return a.startCol - b.startCol;
    if (b.span !== a.span) return b.span - a.span;
    return a.item.start.getTime() - b.item.start.getTime();
  });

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

export interface PositionedTimedItem {
  item: UnifiedCalendarItem;
  top: number;
  height: number;
  col: number;
  totalCols: number;
}

export function layoutTimedItems(items: UnifiedCalendarItem[], day: Date): PositionedTimedItem[] {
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
    while (col < colEnds.length && colEnds[col] > startMin) col++;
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

export function useNowMinutes() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}
