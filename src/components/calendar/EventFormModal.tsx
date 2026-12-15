import React, { useEffect, useRef, useState } from 'react';
import { CalendarDays, FileText, Plus, X } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import type { CalendarEventResponse, CalendarEventType, UserResponse } from '@/types';
import { Button } from '@/components/shared';
import { EVENT_TYPE_OPTIONS, safeParseDate, toDateTimeLocalValue } from './calendarTypes';
import { EventMetadataGrid } from './EventMetadataGrid';

export interface EventFormSubmitPayload {
  title: string;
  event_type: CalendarEventType;
  start_date: string;
  end_date: string;
  all_day: boolean;
  event_url: string;
  location: string;
  description: string;
  guests: number[];
}

interface EventFormModalProps {
  open: boolean;
  onClose: () => void;
  editingEvent: CalendarEventResponse | null;
  defaultStart?: Date | null;
  users: UserResponse[];
  saving: boolean;
  onSubmit: (payload: EventFormSubmitPayload) => Promise<void>;
}

function labelToApiType(label?: string): CalendarEventType {
  const norm = (label || '').toLowerCase();
  if (norm.includes('groom')) return 'GROOMING';
  if (norm.includes('sprint') || norm.includes('plan')) return 'SPRINT_PLANNING';
  if (norm.includes('deploy')) return 'DEPLOYMENT';
  return 'DISCUSSION';
}

export function EventFormModal({
  open,
  onClose,
  editingEvent,
  defaultStart,
  users,
  saving,
  onSubmit,
}: EventFormModalProps) {
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<CalendarEventType>('GROOMING');
  const [allDay, setAllDay] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [location, setLocation] = useState('');
  const [eventUrl, setEventUrl] = useState('');
  const [description, setDescription] = useState('');
  const [selectedGuests, setSelectedGuests] = useState<number[]>([]);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (editingEvent) {
      setTitle(editingEvent.title);
      setEventType(labelToApiType(editingEvent.extendedProps?.calendar));
      setAllDay(Boolean(editingEvent.allDay));
      const s = safeParseDate(editingEvent.start) || new Date();
      const e = safeParseDate(editingEvent.end) || new Date(s.getTime() + 60 * 60 * 1000);
      setStartDate(toDateTimeLocalValue(s));
      setEndDate(toDateTimeLocalValue(e));
      setLocation(editingEvent.extendedProps?.location || '');
      setEventUrl(editingEvent.url || '');
      setDescription(editingEvent.extendedProps?.description || '');
      setSelectedGuests(editingEvent.extendedProps?.guests || []);
    } else {
      const base = defaultStart ? new Date(defaultStart) : new Date();
      if (!defaultStart) {
        base.setMinutes(0, 0, 0);
        base.setHours(base.getHours() + 1);
      }
      const end = new Date(base.getTime() + 60 * 60 * 1000);
      setTitle('');
      setEventType('GROOMING');
      setAllDay(false);
      setStartDate(toDateTimeLocalValue(base));
      setEndDate(toDateTimeLocalValue(end));
      setLocation('');
      setEventUrl('');
      setDescription('');
      setSelectedGuests([]);
    }
    window.setTimeout(() => titleInputRef.current?.focus(), 60);
  }, [open, editingEvent, defaultStart]);

  const handleClose = () => {
    if (saving) return;
    onClose();
  };

  const toggleGuest = (id: number) => {
    setSelectedGuests((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!title.trim()) {
      titleInputRef.current?.focus();
      return;
    }
    if (!startDate || !endDate) return;
    await onSubmit({
      title: title.trim(),
      event_type: eventType,
      start_date: startDate.replace('T', ' '),
      end_date: endDate.replace('T', ' '),
      all_day: allDay,
      event_url: eventUrl.trim(),
      location: location.trim(),
      description: description.trim(),
      guests: selectedGuests,
    });
  };

  const activeCategory =
    EVENT_TYPE_OPTIONS.find((o) => o.apiType === eventType) ?? EVENT_TYPE_OPTIONS[0];

  return (
    <Sheet open={open} onOpenChange={(v) => !v && handleClose()}>
      <SheetContent
        side="right"
        hideClose
        className="w-full sm:max-w-[780px] p-0 sm:rounded-l-[20px] flex flex-col overflow-hidden"
      >
        <SheetTitle className="sr-only">
          {editingEvent ? 'Edit Calendar Event Drawer' : 'Create Calendar Event Drawer'}
        </SheetTitle>

        {/* Top Drawer Bar — matches CreateTaskModal */}
        <div className="px-4 py-3 border-b border-separator flex items-center justify-between gap-3 shrink-0 bg-surface">
          <div className="flex items-center gap-2 min-w-0 text-[12.5px] text-label-secondary">
            <CalendarDays className="w-3.5 h-3.5 text-sys-blue shrink-0" />
            <span className="truncate font-medium">Calendar</span>
            <span>/</span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-surface-secondary border border-separator text-label-primary shrink-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: activeCategory.color }}
              />
              {activeCategory.label}
            </span>
            <span>/</span>
            <span className="font-mono-code text-[12px] font-semibold text-label-primary shrink-0">
              {editingEvent ? 'Edit Event' : 'New Event'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={saving}
              onClick={handleClose}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              loading={saving}
              disabled={!title.trim() || !startDate || !endDate}
              onClick={() => void handleSubmit()}
            >
              <Plus className="w-3.5 h-3.5" />
              {editingEvent ? 'Save Changes' : 'Add Event'}
            </Button>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close event drawer"
              className="w-7 h-7 rounded-full bg-surface-secondary hover:bg-surface-tertiary flex items-center justify-center text-label-secondary cursor-pointer shrink-0 ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body — mirrors CreateTaskModal vertical hierarchy & 2-col metadata grid */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex-1 min-h-0 overflow-y-auto p-6 space-y-5"
        >
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-surface-secondary border border-separator text-label-secondary">
                <CalendarDays className="w-3 h-3 text-sys-blue" /> Event
              </span>
              <span className="font-mono-code text-[12px] font-semibold text-label-tertiary">
                {editingEvent ? `EVT-${editingEvent.id}` : 'DRAFT'}
              </span>
            </div>

            <input
              ref={titleInputRef}
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  void handleSubmit();
                }
              }}
              placeholder="Event Name… (e.g. Sprint 26 Backlog Grooming)"
              className="w-full bg-transparent text-[21px] font-semibold text-label-primary placeholder:text-label-quaternary font-display leading-snug focus:outline-none"
            />
          </div>

          <EventMetadataGrid
            eventType={eventType}
            allDay={allDay}
            startDate={startDate}
            endDate={endDate}
            location={location}
            eventUrl={eventUrl}
            selectedGuests={selectedGuests}
            users={users}
            onChangeEventType={setEventType}
            onToggleAllDay={() => setAllDay((prev) => !prev)}
            onChangeStartDate={setStartDate}
            onChangeEndDate={setEndDate}
            onChangeLocation={setLocation}
            onChangeEventUrl={setEventUrl}
            onToggleGuest={toggleGuest}
          />

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-label-tertiary">
              <FileText className="w-3.5 h-3.5" />
              <span>Description &amp; Agenda</span>
            </div>
            <textarea
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write agenda, related task links, or deployment checklist…"
              className="w-full px-3.5 py-3 rounded-xl bg-surface-secondary/45 hover:bg-surface-secondary/65 focus:bg-surface border border-separator focus:border-sys-blue text-[13.5px] leading-relaxed text-label-primary placeholder:text-label-quaternary focus:outline-none resize-y transition-colors"
            />
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
