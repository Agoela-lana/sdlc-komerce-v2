import { useState } from 'react';
import { ArrowRight, Calendar as CalendarIcon, CalendarPlus, ChevronRight, RotateCcw, X } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { DateRangeRecurringPanel } from './DateRangeRecurringPanel';
import {
  DEFAULT_RECURRING,
  WEEKDAYS_SHORT,
  addDaysLocal,
  formatDayMonthShort,
  isRecurringHit,
  parseISODateLocal,
  toISODateLocal,
  type TaskRecurringConfig,
} from './taskDateMeta';

export function DateRangeField({
  startDate,
  dueDate,
  recurring,
  statusOptions,
  variant = 'pill',
  onChange,
  onRecurringSave,
}: {
  startDate?: string | null;
  dueDate?: string | null;
  recurring?: TaskRecurringConfig | null;
  statusOptions?: { value: string; label: string }[];
  variant?: 'pill' | 'compact';
  onChange: (next: { startDate: string | null; dueDate: string | null }) => void;
  onRecurringSave?: (next: TaskRecurringConfig | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeField, setActiveField] = useState<'start' | 'due'>('start');
  const [viewMode, setViewMode] = useState<'presets' | 'recurring'>('presets');

  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayISO = toISODateLocal(todayLocal);

  const [cursorMonth, setCursorMonth] = useState<Date>(() => {
    const initial = parseISODateLocal(dueDate) || parseISODateLocal(startDate) || todayLocal;
    return new Date(initial.getFullYear(), initial.getMonth(), 1);
  });
  const [recDraft, setRecDraft] = useState<TaskRecurringConfig>(() => recurring || DEFAULT_RECURRING);

  const cleanStart = startDate ? startDate.slice(0, 10) : null;
  const cleanDue = dueDate ? dueDate.slice(0, 10) : null;
  const startObj = parseISODateLocal(cleanStart) ?? undefined;
  const dueObj = parseISODateLocal(cleanDue) ?? undefined;

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setActiveField('start');
      setViewMode('presets');
      setRecDraft(recurring || DEFAULT_RECURRING);
      const initial = dueObj || startObj || todayLocal;
      setCursorMonth(new Date(initial.getFullYear(), initial.getMonth(), 1));
    }
    setOpen(next);
  };

  const applySelectedDate = (iso: string) => {
    if (activeField === 'start') {
      const nextDue = cleanDue && iso <= cleanDue ? cleanDue : null;
      onChange({ startDate: iso, dueDate: nextDue });
      setActiveField('due');
    } else {
      if (cleanStart && iso < cleanStart) {
        onChange({ startDate: iso, dueDate: cleanStart });
      } else {
        onChange({ startDate: cleanStart, dueDate: iso });
      }
      setActiveField('start');
    }
    const picked = parseISODateLocal(iso);
    if (picked) setCursorMonth(new Date(picked.getFullYear(), picked.getMonth(), 1));
  };

  const dayOfWeek = todayLocal.getDay();
  const daysToSat = (6 - dayOfWeek + 7) % 7 || 7;
  const daysToMon = (8 - dayOfWeek) % 7 || 7;
  const laterLabel = new Date(now.getTime() + 2 * 60 * 60 * 1000)
    .toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })
    .toLowerCase();

  const presets = [
    { label: 'Today', sub: WEEKDAYS_SHORT[todayLocal.getDay()], iso: todayISO },
    { label: 'Later', sub: laterLabel, iso: todayISO },
    { label: 'Tomorrow', sub: WEEKDAYS_SHORT[addDaysLocal(todayLocal, 1).getDay()], iso: toISODateLocal(addDaysLocal(todayLocal, 1)) },
    { label: 'This weekend', sub: 'Sat', iso: toISODateLocal(addDaysLocal(todayLocal, daysToSat)) },
    { label: 'Next week', sub: 'Mon', iso: toISODateLocal(addDaysLocal(todayLocal, daysToMon)) },
    { label: 'Next weekend', sub: formatDayMonthShort(toISODateLocal(addDaysLocal(todayLocal, daysToSat + 7))), iso: toISODateLocal(addDaysLocal(todayLocal, daysToSat + 7)) },
    { label: '2 weeks', sub: formatDayMonthShort(toISODateLocal(addDaysLocal(todayLocal, 14))), iso: toISODateLocal(addDaysLocal(todayLocal, 14)) },
    { label: '4 weeks', sub: formatDayMonthShort(toISODateLocal(addDaysLocal(todayLocal, 28))), iso: toISODateLocal(addDaysLocal(todayLocal, 28)) },
  ];

  const targetStatusOpts =
    statusOptions && statusOptions.length > 0
      ? statusOptions.map((s) => ({ value: s.value, label: `■ ${s.label.toUpperCase()}` }))
      : [
          { value: 'backlog', label: '■ BACKLOG' },
          { value: 'ready to sprint', label: '■ READY TO SPRINT' },
          { value: 'lagi dikerjain', label: '■ IN PROGRESS' },
        ];

  const showRecurringPreview = viewMode === 'recurring' || Boolean(recurring?.enabled);
  const activeRec = viewMode === 'recurring' ? recDraft : recurring;
  const anchorDate = dueObj || startObj || todayLocal;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        {variant === 'compact' ? (
          <button
            type="button"
            onClick={(e) => e.stopPropagation()}
            className="px-1.5 py-1 rounded-lg hover:bg-surface-secondary cursor-pointer text-[12px] tabular-nums text-label-secondary inline-flex items-center gap-1"
          >
            {cleanStart && cleanDue ? (
              <span className="truncate">
                {formatDayMonthShort(cleanStart)} → {formatDayMonthShort(cleanDue)}
              </span>
            ) : cleanDue ? (
              <span className="truncate">{formatDayMonthShort(cleanDue)}</span>
            ) : cleanStart ? (
              <span className="truncate">{formatDayMonthShort(cleanStart)} →</span>
            ) : (
              <CalendarIcon className="w-3.5 h-3.5 text-label-quaternary hover:text-label-secondary" />
            )}
            {recurring?.enabled && <RotateCcw className="w-2.5 h-2.5 text-[#5E6AD2] shrink-0" />}
          </button>
        ) : (
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 -ml-1 rounded-[8px] bg-surface-secondary/75 hover:bg-hover border border-transparent hover:border-separator text-[12.5px] font-medium text-label-secondary cursor-pointer transition-colors"
          >
            <span className={cn('inline-flex items-center gap-1', cleanStart ? 'text-label-primary tabular-nums' : 'text-label-tertiary')}>
              <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
              <span>{cleanStart ? formatDayMonthShort(cleanStart) : 'Start'}</span>
            </span>
            <ArrowRight className="w-3 h-3 text-label-quaternary shrink-0" />
            <span className={cn('inline-flex items-center gap-1', cleanDue ? 'text-label-primary tabular-nums' : 'text-label-tertiary')}>
              <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
              <span>{cleanDue ? formatDayMonthShort(cleanDue) : 'Due'}</span>
            </span>
            {recurring?.enabled && <RotateCcw className="w-3 h-3 text-[#5E6AD2] ml-0.5 shrink-0" />}
          </button>
        )}
      </PopoverTrigger>

      <PopoverContent
        align="start"
        onClick={(e) => e.stopPropagation()}
        className="w-[min(510px,calc(100vw-24px))] p-0 rounded-[16px] overflow-hidden"
      >
        <div className="grid grid-cols-2 gap-2.5 p-2.5 border-b border-separator">
          {(['start', 'due'] as const).map((field) => {
            const val = field === 'start' ? cleanStart : cleanDue;
            const active = activeField === field;
            return (
              <div
                key={field}
                role="button"
                tabIndex={0}
                onClick={() => setActiveField(field)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setActiveField(field)}
                className={cn(
                  'h-9 px-2.5 rounded-[9px] flex items-center justify-between gap-1.5 text-[12.5px] cursor-pointer transition-all border',
                  active
                    ? 'bg-surface border-[#5E6AD2] ring-2 ring-[#5E6AD2]/20 text-label-primary'
                    : 'bg-surface-secondary/80 border-transparent text-label-secondary hover:bg-surface-secondary'
                )}
              >
                <span className="flex items-center gap-2 truncate">
                  <CalendarIcon className={cn('w-3.5 h-3.5 shrink-0', active ? 'text-[#5E6AD2]' : 'text-label-tertiary')} />
                  <span className={val ? 'font-medium text-label-primary tabular-nums' : 'text-label-tertiary'}>
                    {val ? formatDayMonthShort(val) : field === 'start' ? 'Start date' : 'Due date'}
                  </span>
                </span>
                {val && (
                  <button
                    type="button"
                    aria-label={`Clear ${field} date`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onChange(field === 'start' ? { startDate: null, dueDate: cleanDue } : { startDate: cleanStart, dueDate: null });
                    }}
                    className="w-4 h-4 rounded-full hover:bg-hover flex items-center justify-center text-label-tertiary cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[216px_1fr] divide-y sm:divide-y-0 sm:divide-x divide-separator">
          {viewMode === 'presets' ? (
            <div className="flex flex-col justify-between">
              <div className="p-1.5 space-y-0.5">
                {presets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => applySelectedDate(p.iso)}
                    className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] hover:bg-hover flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <span className="text-label-primary font-medium">{p.label}</span>
                    <span className="text-[11.5px] text-label-tertiary tabular-nums">{p.sub}</span>
                  </button>
                ))}
              </div>
              <div className="p-1.5 border-t border-separator">
                <button
                  type="button"
                  onClick={() => {
                    setRecDraft(recurring || { ...DEFAULT_RECURRING, enabled: true });
                    setViewMode('recurring');
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-left text-[12.5px] hover:bg-hover flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <span className="font-medium text-label-primary flex items-center gap-1.5">
                    <span>Set Recurring</span>
                    {recurring?.enabled && <span className="w-1.5 h-1.5 rounded-full bg-[#5E6AD2]" />}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-label-tertiary" />
                </button>
              </div>
            </div>
          ) : (
            <DateRangeRecurringPanel
              recurring={recurring}
              recDraft={recDraft}
              setRecDraft={setRecDraft}
              targetStatusOpts={targetStatusOpts}
              onDisable={() => {
                onRecurringSave?.(null);
                setViewMode('presets');
              }}
              onCancel={() => setViewMode('presets')}
              onSave={(saved) => {
                onRecurringSave?.(saved);
                setViewMode('presets');
              }}
            />
          )}

          <div className="p-2 flex flex-col justify-between">
            <Calendar
              mode="single"
              month={cursorMonth}
              onMonthChange={setCursorMonth}
              selected={activeField === 'due' ? dueObj ?? startObj : startObj ?? dueObj}
              onSelect={(day) => {
                if (day) applySelectedDate(toISODateLocal(day));
              }}
              modifiers={{
                rangeStart: startObj ? [startObj] : [],
                rangeEnd: dueObj ? [dueObj] : [],
                inRange: (day) => Boolean(startObj && dueObj && day > startObj && day < dueObj),
                recurring: (day) => showRecurringPreview && isRecurringHit(day, anchorDate, activeRec),
              }}
              modifiersClassNames={{
                rangeStart: '[&>button]:bg-[#5E6AD2] [&>button]:text-white [&>button]:font-semibold',
                rangeEnd: '[&>button]:bg-[#5E6AD2] [&>button]:text-white [&>button]:font-semibold',
                inRange: '[&>button]:rounded-md [&>button]:bg-[#5E6AD2]/10 [&>button]:text-[#5E6AD2]',
                recurring: '[&>button]:rounded-[8px] [&>button]:bg-[#5E6AD2]/16 [&>button]:text-[#5E6AD2] dark:[&>button]:text-[#9AA4FF] [&>button]:font-semibold',
              }}
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export const DateRangePicker = DateRangeField;
