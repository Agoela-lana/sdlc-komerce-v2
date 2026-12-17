import { motion } from 'framer-motion';
import { Calendar, CalendarOff, Play } from 'lucide-react';
import { getListItemMotion } from '@/config';
import { cn } from '@/lib/utils';
import type { TaskSprintResponse } from '@/types';

const sprintDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function formatSprintDate(dateStr?: string | null): string {
  if (!dateStr) return '';
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return sprintDateFormatter.format(date);
}

function formatSprintRange(start?: string | null, end?: string | null): string {
  const startText = formatSprintDate(start);
  const endText = formatSprintDate(end);
  if (startText && endText) return `${startText} - ${endText}`;
  return startText || endText;
}

function getSprintStatusBadgeClass(status?: string): string {
  const normalized = (status || '').trim().toUpperCase();
  if (normalized === 'ACTIVE') {
    return 'bg-[#34C759]/15 text-[#1F8A3A] dark:text-[#30D158]';
  }
  if (normalized === 'CLOSED' || normalized === 'COMPLETED') {
    return 'bg-surface-secondary text-label-secondary';
  }
  return 'bg-sys-blue/15 text-sys-blue';
}

export function InspectorSprintsSection({
  sprints,
  onSelectSprint,
}: {
  sprints: TaskSprintResponse[];
  onSelectSprint?: (sprint: TaskSprintResponse) => void;
}) {
  return (
    <div className="border-b border-separator shrink-0">
      <div className="px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Play className="w-3.5 h-3.5 text-sys-indigo shrink-0" />
          <span className="text-[13px] font-semibold text-label-primary">Sprint</span>
        </div>
        <span
          className={cn(
            'min-w-[22px] h-[20px] px-1.5 rounded-md text-[11px] font-semibold tabular-nums inline-flex items-center justify-center',
            sprints.length > 0
              ? 'bg-sys-indigo/15 text-sys-indigo'
              : 'bg-surface-secondary text-label-tertiary'
          )}
        >
          {sprints.length}
        </span>
      </div>

      <div className="px-4 pb-3">
        {sprints.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-separator bg-surface/50 px-3 py-2.5 flex items-center justify-center gap-2 text-[12px] text-label-tertiary">
            <CalendarOff className="w-3.5 h-3.5 shrink-0 opacity-70" />
            <span>Task ini belum terhubung dengan sprint</span>
          </div>
        ) : (
          <div className="space-y-2 max-h-[168px] overflow-y-auto">
            {sprints.map((sp, idx) => {
              const isInternal = (sp.type || 'internal').toLowerCase() === 'internal';
              const dateRange = formatSprintRange(sp.start_date, sp.end_date);
              const statusLabel = (sp.status || '').trim().toUpperCase();

              return (
                <motion.button
                  key={`${sp.type || 'internal'}-${sp.id}`}
                  type="button"
                  {...getListItemMotion(idx)}
                  onClick={() => onSelectSprint?.(sp)}
                  className={cn(
                    'w-full text-left rounded-[12px] border border-separator bg-surface/85 px-3 py-2.5 space-y-2 transition-colors',
                    onSelectSprint
                      ? 'cursor-pointer hover:border-sys-indigo/45 hover:bg-surface'
                      : 'cursor-default'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[12.5px] font-semibold text-label-primary leading-snug break-words">
                      {sp.title || sp.name}
                    </span>
                    {statusLabel && (
                      <span
                        className={cn(
                          'shrink-0 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide leading-tight',
                          getSprintStatusBadgeClass(sp.status)
                        )}
                      >
                        {statusLabel}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold text-white leading-tight shrink-0',
                        isInternal ? 'bg-sys-indigo' : 'bg-sys-orange'
                      )}
                    >
                      {isInternal ? 'Internal' : 'ClickUp'}
                    </span>

                    {dateRange && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-label-secondary tabular-nums truncate">
                        <Calendar className="w-3 h-3 shrink-0 opacity-75" />
                        <span className="truncate">{dateRange}</span>
                      </span>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
