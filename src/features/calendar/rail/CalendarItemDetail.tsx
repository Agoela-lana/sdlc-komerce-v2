import { useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  Check,
  CheckSquare,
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
import { Avatar, Button, PriorityBadge, ProgressBar, RichHtmlContent, StatusPill } from '@/components/shared';
import { hasHtmlMarkup, stripHtmlToText } from '@/lib/richHtml';
import {
  formatTimeShort,
  isSameDay,
  LAYER_MAP,
  type UnifiedCalendarItem,
} from '@/components/calendar/calendarTypes';

function renderKindIcon(kind: UnifiedCalendarItem['kind']) {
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
}

interface CalendarItemDetailProps {
  item: UnifiedCalendarItem;
  onClearSelection: () => void;
  onEditEvent: (item: UnifiedCalendarItem) => void;
  onDeleteEvent: (item: UnifiedCalendarItem) => void;
  onOpenTaskInspector: (taskId: number) => void;
  onNavigateRoute: (path: string) => void;
  onCloseDrawer?: () => void;
}

export function CalendarItemDetail({
  item,
  onClearSelection,
  onEditEvent,
  onDeleteEvent,
  onOpenTaskInspector,
  onNavigateRoute,
  onCloseDrawer,
}: CalendarItemDetailProps) {
  const [copied, setCopied] = useState(false);

  const handleCopySummary = () => {
    const lines = [
      item.title,
      `${item.start.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}${
        !item.allDay ? ` · ${formatTimeShort(item.start)} – ${formatTimeShort(item.end)}` : ''
      }`,
      item.location ? `Location: ${item.location}` : '',
      item.url ? `Link: ${item.url}` : '',
      item.description ? `\n${stripHtmlToText(item.description)}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    navigator.clipboard?.writeText(lines).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full mb-1.5"
            style={{ backgroundColor: `${item.color}1A`, color: item.color }}
          >
            {renderKindIcon(item.kind)}
            <span>{LAYER_MAP[item.layerId]?.label || item.subtitle}</span>
          </div>
          <h3 className="text-[15.5px] font-semibold font-display text-label-primary leading-snug break-words">
            {item.title}
          </h3>
          {item.productName && (
            <div className="text-[12px] text-label-secondary mt-0.5">
              {item.productName}
              {item.code ? ` · ${item.code}` : ''}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleCopySummary}
            title="Copy details"
            className="w-8.5 h-8.5 rounded-lg flex items-center justify-center text-label-tertiary hover:text-label-primary hover:bg-hover cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-sys-green" /> : <Copy className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClearSelection}
            title="Back to day agenda"
            className="w-8.5 h-8.5 rounded-lg flex items-center justify-center text-label-tertiary hover:text-label-primary hover:bg-hover cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2 text-[13px] text-label-secondary">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-label-tertiary shrink-0" />
          <span>
            {item.start.toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
            {!isSameDay(item.start, item.end) && (
              <>
                {' – '}
                {item.end.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-label-tertiary shrink-0" />
          <span className="tabular-nums">
            {item.allDay ? 'All day' : `${formatTimeShort(item.start)} – ${formatTimeShort(item.end)}`}
          </span>
        </div>

        {item.location && (
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-label-tertiary shrink-0" />
            <span className="break-words">{item.location}</span>
          </div>
        )}

        {item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sys-blue hover:underline text-[13px] font-medium py-0.5"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Open event link</span>
          </a>
        )}
      </div>

      {(item.status || item.priority || typeof item.progress === 'number') && (
        <div className="p-3 rounded-[12px] bg-surface-secondary/70 border border-separator space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {item.status && <StatusPill status={item.status} size="xs" />}
            {item.priority && <PriorityBadge priority={item.priority} />}
          </div>
          {typeof item.progress === 'number' && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-label-secondary">Progress</span>
                <span className="font-semibold tabular-nums text-label-primary">{item.progress}%</span>
              </div>
              <ProgressBar value={item.progress} color={item.color} />
            </div>
          )}
        </div>
      )}

      {item.guests && item.guests.length > 0 && (
        <div className="pt-3 border-t border-separator space-y-2">
          <div className="flex -space-x-1.5">
            {item.guests.slice(0, 7).map((g) => (
              <div key={g.id} title={g.email ? `${g.name} (${g.email})` : g.name}>
                <Avatar name={g.name} src={g.profile_picture} size="sm" />
              </div>
            ))}
            {item.guests.length > 7 && (
              <div className="w-7 h-7 rounded-full bg-surface-tertiary text-[11px] font-semibold flex items-center justify-center text-label-secondary ring-1 ring-separator">
                +{item.guests.length - 7}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[12.5px] text-label-secondary">
            <Users className="w-3.5 h-3.5 text-label-tertiary" />
            <span className="font-medium text-label-primary">
              {item.guests.length} {item.kind === 'task' ? 'assignees' : 'guests'}
            </span>
          </div>
        </div>
      )}

      {item.description && (
        <div className="pt-3 border-t border-separator space-y-1.5">
          <div className="text-[12px] font-semibold text-label-primary">
            About this {item.kind === 'calendar_event' ? 'event' : 'item'}
          </div>
          {hasHtmlMarkup(item.description) ? (
            <RichHtmlContent html={item.description} compact />
          ) : (
            <p className="text-[13px] text-label-secondary whitespace-pre-line leading-relaxed break-words">
              {item.description}
            </p>
          )}
        </div>
      )}

      {item.kind === 'calendar_event' && (
        <div className="pt-3 border-t border-separator flex items-center gap-2.5">
          <Button variant="secondary" size="md" className="flex-1" onClick={() => onEditEvent(item)}>
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit Event</span>
          </Button>
          <Button variant="destructive" size="md" onClick={() => onDeleteEvent(item)}>
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </Button>
        </div>
      )}

      {item.kind === 'task' && item.rawTask && (
        <Button
          variant="secondary"
          size="md"
          className="w-full"
          onClick={() => {
            onOpenTaskInspector(item.rawTask!.id);
            onCloseDrawer?.();
          }}
        >
          Open Task Inspector
        </Button>
      )}
      {item.kind === 'sprint' && (
        <Button variant="secondary" size="md" className="w-full" onClick={() => onNavigateRoute('/sprints')}>
          View in Sprints
        </Button>
      )}
      {item.kind === 'deployment' && (
        <Button variant="secondary" size="md" className="w-full" onClick={() => onNavigateRoute('/deployments')}>
          View in Deployments
        </Button>
      )}
      {item.kind === 'roadmap' && (
        <Button variant="secondary" size="md" className="w-full" onClick={() => onNavigateRoute('/roadmap')}>
          View in Roadmap
        </Button>
      )}
      {item.kind === 'incident' && (
        <Button variant="secondary" size="md" className="w-full" onClick={() => onNavigateRoute('/incidents')}>
          View in Incidents
        </Button>
      )}
    </div>
  );
}
