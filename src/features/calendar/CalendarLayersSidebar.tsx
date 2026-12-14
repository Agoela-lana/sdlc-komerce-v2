import { Check, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import {
  CALENDAR_LAYERS,
  MARKETING_CALENDAR_LAYERS,
  type CalendarLayerId,
} from '@/components/calendar/calendarTypes';

interface CalendarLayersBodyProps {
  activeLayers: Set<CalendarLayerId>;
  layerCounts: Map<CalendarLayerId, number>;
  refreshing: boolean;
  isMarketingMode?: boolean;
  onToggleLayer: (id: CalendarLayerId) => void;
  onToggleGroup: (group: 'events' | 'sdlc') => void;
  onSync: () => void;
}

export function CalendarLayersBody({
  activeLayers,
  layerCounts,
  refreshing,
  isMarketingMode = false,
  onToggleLayer,
  onToggleGroup,
  onSync,
}: CalendarLayersBodyProps) {
  const eventLayers = CALENDAR_LAYERS.filter((l) => l.group === 'events');
  const sdlcLayers = isMarketingMode
    ? MARKETING_CALENDAR_LAYERS
    : CALENDAR_LAYERS.filter((l) => l.group === 'sdlc');

  const renderGroup = (title: string, group: 'events' | 'sdlc', list: typeof eventLayers) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-label-tertiary">
          {title}
        </span>
        <button
          type="button"
          onClick={() => onToggleGroup(group)}
          className="text-[11.5px] font-medium text-sys-blue hover:underline cursor-pointer px-1 py-0.5"
        >
          {list.every((l) => activeLayers.has(l.id)) ? 'Hide' : 'All'}
        </button>
      </div>
      <div className="space-y-0.5">
        {list.map((layer) => {
          const checked = activeLayers.has(layer.id);
          const count = layerCounts.get(layer.id) || 0;
          return (
            <button
              key={layer.id}
              type="button"
              onClick={() => onToggleLayer(layer.id)}
              title={layer.description}
              className="w-full min-h-[38px] lg:min-h-[32px] flex items-center justify-between gap-2 px-2 py-1.5 rounded-[8px] hover:bg-hover transition-colors cursor-pointer text-left"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-4.5 h-4.5 lg:w-4 lg:h-4 rounded-[5px] flex items-center justify-center shrink-0 transition-all border"
                  style={
                    checked
                      ? { backgroundColor: layer.color, borderColor: layer.color }
                      : { backgroundColor: 'transparent', borderColor: layer.color }
                  }
                >
                  {checked && <Check className="w-3 h-3 text-white stroke-[3]" />}
                </span>
                <span
                  className={cn(
                    'text-[13px] lg:text-[12.5px] truncate',
                    checked ? 'text-label-primary font-medium' : 'text-label-tertiary'
                  )}
                >
                  {layer.label}
                </span>
              </span>
              <span className="text-[11.5px] lg:text-[11px] text-label-tertiary tabular-nums">
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col justify-between h-full gap-4">
      <div className="space-y-5">
        {!isMarketingMode && renderGroup('Team Events', 'events', eventLayers)}
        {renderGroup(isMarketingMode ? 'Marketing Status' : 'SDLC Progress', 'sdlc', sdlcLayers)}
      </div>

      <div className="pt-3 border-t border-separator flex items-center justify-between text-[11.5px] text-label-tertiary">
        <span>Live SDLC sync</span>
        <button
          type="button"
          onClick={onSync}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-hover text-label-secondary hover:text-label-primary cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={cn('w-3.5 h-3.5', refreshing && 'animate-spin')} />
          <span>Sync</span>
        </button>
      </div>
    </div>
  );
}

export function MobileCalendarLayersDrawer({
  open,
  onClose,
  ...bodyProps
}: CalendarLayersBodyProps & { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="left" className="w-full max-w-[300px] p-0 flex flex-col gap-0 lg:hidden">
        <div className="px-4 py-3 border-b border-separator text-left shrink-0">
          <SheetTitle className="text-[14.5px] font-semibold font-display text-label-primary">
            Calendars &amp; SDLC Layers
          </SheetTitle>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <CalendarLayersBody {...bodyProps} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
