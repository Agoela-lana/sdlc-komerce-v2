import { Calendar } from 'lucide-react';
import { StatusPill } from '@/components/shared';
import { formatShortDate } from '@/lib/utils';
import { stripHtmlToText } from '@/lib/richHtml';
import type { ClickUpSprintResponse, InternalSprintResponse } from '@/types';

export function InternalSprintCard({
  sprint,
  onSelect,
}: {
  sprint: InternalSprintResponse;
  onSelect: (id: number) => void;
}) {
  return (
    <div
      onClick={() => onSelect(sprint.id)}
      className="apple-card p-5 space-y-3.5 hover:border-sys-blue/45 transition-all cursor-pointer flex flex-col justify-between"
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded-md bg-surface-secondary text-label-secondary">
            {sprint.product_name}
          </span>
          <StatusPill status={sprint.status} size="xs" />
        </div>
        <h3 className="text-[15px] font-semibold text-label-primary leading-snug">
          {sprint.title}
        </h3>
        {sprint.notes && (
          <p className="text-[12.5px] text-label-secondary line-clamp-2">{stripHtmlToText(sprint.notes)}</p>
        )}
      </div>

      <div className="pt-3 border-t border-separator space-y-2">
        <div className="flex items-center justify-between text-[12px] text-label-secondary">
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {formatShortDate(sprint.start_date)} – {formatShortDate(sprint.end_date)}
          </span>
          <span className="font-mono-code font-medium text-label-primary">
            {sprint.total_tasks} tasks · {sprint.total_subtasks} sub
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {sprint.require_docs_erd && (
            <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-sys-indigo/10 text-sys-indigo font-medium">
              ERD
            </span>
          )}
          {sprint.require_docs_swagger && (
            <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-sys-blue/10 text-sys-blue font-medium">
              Swagger
            </span>
          )}
          {sprint.require_docs_tc && (
            <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-sys-purple/10 text-sys-purple font-medium">
              TC
            </span>
          )}
          {sprint.require_docs_bugs && (
            <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-sys-orange/10 text-sys-orange font-medium">
              Bugs
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function ClickUpSprintCard({ sprint }: { sprint: ClickUpSprintResponse }) {
  return (
    <div className="apple-card p-5 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11.5px] font-medium text-label-secondary">
          {sprint.product_name || 'ClickUp'}
        </span>
        <StatusPill status={sprint.status} size="xs" />
      </div>
      <h3 className="text-[15px] font-semibold">{sprint.title}</h3>
      <p className="text-[12.5px] text-label-secondary">
        {formatShortDate(sprint.start_date)} – {formatShortDate(sprint.end_date)} ·{' '}
        {sprint.total_tasks || 0} tasks
      </p>
    </div>
  );
}
