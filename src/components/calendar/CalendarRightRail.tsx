import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Map as MapIcon,
  MapPin,
  Pencil,
  Rocket,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { Avatar, Button, PriorityBadge, ProgressBar, StatusPill } from '../ui/Primitives';
import {
  addMonths,
  dayKey,
  formatTimeShort,
  getMonthGridDays,
  isMultiDayOrAllDay,
  isSameDay,
  isSameMonth,
  itemOverlapsDay,
  LAYER_MAP,
  type UnifiedCalendarItem,
} from './calendarTypes';

const MINI_WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const;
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
  const [miniMonth, setMiniMonth] = useState(() => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMiniMonth((prev) =>
      prev.getFullYear() === selectedDate.getFullYear() && prev.getMonth() === selectedDate.getMonth()
        ? prev
        : new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
    );
  }, [selectedDate]);

  useEffect(() => {
    if (variant !== 'drawer' || !open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseDrawer?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [variant, open, onCloseDrawer]);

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

  const handleCopySummary = (item: UnifiedCalendarItem) => {
    const lines = [
      item.title,
      `${item.start.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}${
        !item.allDay ? ` · ${formatTimeShort(item.start)} – ${formatTimeShort(item.end)}` : ''
      }`,
      item.location ? `Location: ${item.location}` : '',
      item.url ? `Link: ${item.url}` : '',
      item.description ? `\n${item.description}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    navigator.clipboard?.writeText(lines).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const renderKindIcon = (kind: UnifiedCalendarItem['kind']) => {
    switch (kind) {
      case 'sprint':
        return <Zap className="w-3.5 h-3.5" />;
      case 'task':
        return <CheckSquare className="w-3.5 h-3.5" />;
      case 'deployment':
        return <Rocket className="w-3.5 h-3.5" />;
      case 'roadmap':
        return <MapIcon className="w-3.5 h-3.5" />;
      case 'incident':
        return <AlertTriangle className="w-3.5 h-3.5" />;
      default:
        return <CalendarIcon className="w-3.5 h-3.5" />;
    }
  };

  if (variant === 'drawer' && !open) return null;

  const content = (
    <div className="flex flex-col h-full min-h-0 bg-[var(--bg-surface)]">
      {/* Drawer Header on Mobile/Tablet */}
      {variant === 'drawer' && (
        <div className="px-4 py-3 border-b border-[var(--separator)] flex items-center justify-between shrink-0">
          <span className="text-[14.5px] font-semibold font-display text-[var(--label-primary)]">
            {selectedItem ? 'Event & Progress Details' : 'Mini Calendar & Agenda'}
          </span>
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Close panel"
            className="w-9 h-9 rounded-full bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-tertiary)] flex items-center justify-center text-[var(--label-secondary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mini Month Calendar (shown in inline mode, or in drawer when no item is focused or on taller screens) */}
      <div
        className={cn(
          'p-4 border-b border-[var(--separator)] shrink-0',
          variant === 'drawer' && selectedItem && 'hidden sm:block'
        )}
      >
        <div className="flex items-center justify-between mb-2.5">
          <button
            type="button"
            onClick={() => setMiniMonth((m) => addMonths(m, -1))}
            aria-label="Previous month"
            className="w-8.5 h-8.5 rounded-lg hover:bg-[var(--bg-hover)] flex items-center justify-center text-[var(--label-secondary)] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-[13.5px] font-semibold font-display text-[var(--label-primary)]">
            {MONTHS_FULL[miniMonth.getMonth()]} {miniMonth.getFullYear()}
          </span>
          <button
            type="button"
            onClick={() => setMiniMonth((m) => addMonths(m, 1))}
            aria-label="Next month"
            className="w-8.5 h-8.5 rounded-lg hover:bg-[var(--bg-hover)] flex items-center justify-center text-[var(--label-secondary)] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 text-center mb-1">
          {MINI_WEEKDAYS.map((wd) => (
            <span key={wd} className="text-[11px] font-medium text-[var(--label-tertiary)] py-1">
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
                  !inMonth && 'text-[var(--label-quaternary)]',
                  inMonth && !isSelected && !isToday && 'text-[var(--label-primary)] hover:bg-[var(--bg-hover)]',
                  isToday && !isSelected && 'text-[var(--sys-red)] font-semibold ring-1 ring-[var(--sys-red)]/50',
                  isSelected && 'bg-[var(--label-primary)] text-[var(--bg-surface)] font-semibold shadow-xs'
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

      {/* Bottom Inspector: Selected Event / SDLC Progress Details OR Selected Day Agenda */}
      <div className="flex-1 overflow-y-auto p-4 min-h-0">
        {selectedItem ? (
          <div className="space-y-4">
            {/* Title + Safe Non-Destructive Top Controls */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full mb-1.5"
                  style={{ backgroundColor: `${selectedItem.color}1A`, color: selectedItem.color }}
                >
                  {renderKindIcon(selectedItem.kind)}
                  <span>{LAYER_MAP[selectedItem.layerId]?.label || selectedItem.subtitle}</span>
                </div>
                <h3 className="text-[15.5px] font-semibold font-display text-[var(--label-primary)] leading-snug break-words">
                  {selectedItem.title}
                </h3>
                {selectedItem.productName && (
                  <div className="text-[12px] text-[var(--label-secondary)] mt-0.5">
                    {selectedItem.productName}
                    {selectedItem.code ? ` · ${selectedItem.code}` : ''}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopySummary(selectedItem)}
                  title="Copy details"
                  className="w-8.5 h-8.5 rounded-lg flex items-center justify-center text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-[var(--sys-green)]" /> : <Copy className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectItem(null)}
                  title="Back to day agenda"
                  className="w-8.5 h-8.5 rounded-lg flex items-center justify-center text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Date & Time Metadata */}
            <div className="space-y-2 text-[13px] text-[var(--label-secondary)]">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[var(--label-tertiary)] shrink-0" />
                <span>
                  {selectedItem.start.toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                  {!isSameDay(selectedItem.start, selectedItem.end) && (
                    <>
                      {' – '}
                      {selectedItem.end.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--label-tertiary)] shrink-0" />
                <span className="tabular-nums">
                  {selectedItem.allDay
                    ? 'All day'
                    : `${formatTimeShort(selectedItem.start)} – ${formatTimeShort(selectedItem.end)}`}
                </span>
              </div>

              {selectedItem.location && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[var(--label-tertiary)] shrink-0" />
                  <span className="break-words">{selectedItem.location}</span>
                </div>
              )}

              {selectedItem.url && (
                <a
                  href={selectedItem.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[var(--sys-blue)] hover:underline text-[13px] font-medium py-0.5"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Open event link</span>
                </a>
              )}
            </div>

            {/* SDLC Status, Priority & Progress */}
            {(selectedItem.status || selectedItem.priority || typeof selectedItem.progress === 'number') && (
              <div className="p-3 rounded-[12px] bg-[var(--bg-surface-secondary)]/70 border border-[var(--separator)] space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedItem.status && <StatusPill status={selectedItem.status} size="xs" />}
                  {selectedItem.priority && <PriorityBadge priority={selectedItem.priority} />}
                </div>
                {typeof selectedItem.progress === 'number' && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[var(--label-secondary)]">Progress</span>
                      <span className="font-semibold tabular-nums text-[var(--label-primary)]">
                        {selectedItem.progress}%
                      </span>
                    </div>
                    <ProgressBar value={selectedItem.progress} color={selectedItem.color} />
                  </div>
                )}
              </div>
            )}

            {/* Guests / Assignees */}
            {selectedItem.guests && selectedItem.guests.length > 0 && (
              <div className="pt-3 border-t border-[var(--separator)] space-y-2">
                <div className="flex -space-x-1.5">
                  {selectedItem.guests.slice(0, 7).map((g) => (
                    <div key={g.id} title={g.email ? `${g.name} (${g.email})` : g.name}>
                      <Avatar name={g.name} src={g.profile_picture} size="sm" />
                    </div>
                  ))}
                  {selectedItem.guests.length > 7 && (
                    <div className="w-7 h-7 rounded-full bg-[var(--bg-surface-tertiary)] text-[11px] font-semibold flex items-center justify-center text-[var(--label-secondary)] ring-1 ring-[var(--separator)]">
                      +{selectedItem.guests.length - 7}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-[12.5px] text-[var(--label-secondary)]">
                  <Users className="w-3.5 h-3.5 text-[var(--label-tertiary)]" />
                  <span className="font-medium text-[var(--label-primary)]">
                    {selectedItem.guests.length} {selectedItem.kind === 'task' ? 'assignees' : 'guests'}
                  </span>
                </div>
              </div>
            )}

            {/* Description / About this event */}
            {selectedItem.description && (
              <div className="pt-3 border-t border-[var(--separator)] space-y-1.5">
                <div className="text-[12px] font-semibold text-[var(--label-primary)]">
                  About this {selectedItem.kind === 'calendar_event' ? 'event' : 'item'}
                </div>
                <p className="text-[13px] text-[var(--label-secondary)] whitespace-pre-line leading-relaxed break-words">
                  {selectedItem.description}
                </p>
              </div>
            )}

            {/* Calendar Event Edit / Delete Actions (Touch-safe size & spacing) */}
            {selectedItem.kind === 'calendar_event' && (
              <div className="pt-3 border-t border-[var(--separator)] flex items-center gap-2.5">
                <Button
                  variant="secondary"
                  size="md"
                  className="flex-1"
                  onClick={() => onEditEvent(selectedItem)}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Event</span>
                </Button>
                <Button
                  variant="destructive"
                  size="md"
                  onClick={() => onDeleteEvent(selectedItem)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </Button>
              </div>
            )}

            {/* Deep-link Action into SDLC Module */}
            {selectedItem.kind === 'task' && selectedItem.rawTask && (
              <Button
                variant="secondary"
                size="md"
                className="w-full"
                onClick={() => {
                  onOpenTaskInspector(selectedItem.rawTask!.id);
                  onCloseDrawer?.();
                }}
              >
                Open Task Inspector
              </Button>
            )}
            {selectedItem.kind === 'sprint' && (
              <Button
                variant="secondary"
                size="md"
                className="w-full"
                onClick={() => onNavigateRoute('/sprints')}
              >
                View in Sprints
              </Button>
            )}
            {selectedItem.kind === 'deployment' && (
              <Button
                variant="secondary"
                size="md"
                className="w-full"
                onClick={() => onNavigateRoute('/deployments')}
              >
                View in Deployments
              </Button>
            )}
            {selectedItem.kind === 'roadmap' && (
              <Button
                variant="secondary"
                size="md"
                className="w-full"
                onClick={() => onNavigateRoute('/roadmap')}
              >
                View in Roadmap
              </Button>
            )}
            {selectedItem.kind === 'incident' && (
              <Button
                variant="secondary"
                size="md"
                className="w-full"
                onClick={() => onNavigateRoute('/incidents')}
              >
                View in Incidents
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[13.5px] font-semibold font-display text-[var(--label-primary)]">
                  {selectedDate.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })}
                </div>
                <div className="text-[11.5px] text-[var(--label-tertiary)]">
                  {selectedDayItems.length} item{selectedDayItems.length === 1 ? '' : 's'} mapped
                </div>
              </div>
            </div>

            {selectedDayItems.length === 0 ? (
              <div className="py-8 text-center">
                <CalendarIcon className="w-7 h-7 text-[var(--label-quaternary)] mx-auto mb-2" />
                <p className="text-[13px] font-medium text-[var(--label-secondary)]">No events or milestones</p>
                <p className="text-[12px] text-[var(--label-tertiary)] mt-0.5">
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
                    className="w-full text-left p-2.5 min-h-[48px] rounded-[11px] border border-[var(--separator)] hover:border-[var(--separator-strong)] bg-[var(--bg-surface-secondary)]/45 hover:bg-[var(--bg-surface-secondary)] transition-all cursor-pointer border-l-[3px]"
                    style={{ borderLeftColor: it.color }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-semibold" style={{ color: it.color }}>
                        {LAYER_MAP[it.layerId]?.shortLabel}
                      </span>
                      <span className="text-[10.5px] text-[var(--label-tertiary)] tabular-nums">
                        {it.allDay ? 'All day' : formatTimeShort(it.start)}
                      </span>
                    </div>
                    <div className="text-[13px] font-semibold text-[var(--label-primary)] mt-0.5 line-clamp-2">
                      {it.title}
                    </div>
                    {typeof it.progress === 'number' && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <ProgressBar value={it.progress} color={it.color} className="h-1" />
                        <span className="text-[10.5px] font-semibold tabular-nums text-[var(--label-secondary)]">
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
      <div
        className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-xs animate-backdrop-fade xl:hidden"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onCloseDrawer?.();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          className="w-full max-w-[380px] h-full bg-[var(--bg-surface)] border-l border-[var(--separator)] shadow-2xl animate-drawer-slide-right flex flex-col overflow-hidden"
        >
          {content}
        </div>
      </div>
    );
  }

  return (
    <aside className="hidden xl:flex w-[292px] shrink-0 border-l border-[var(--separator)] bg-[var(--bg-surface)] flex-col min-h-0">
      {content}
    </aside>
  );
}
