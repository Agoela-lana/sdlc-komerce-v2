import React, { useCallback, useEffect, useState } from 'react';
import { Calendar as CalendarIcon, Plus, MapPin, Trash2 } from 'lucide-react';
import { calendarApi } from '../lib/api';
import type { CalendarEventResponse, CalendarLabel } from '../types/api';
import { formatDateTime } from '../lib/utils';
import {
  Avatar,
  Button,
  EmptyState,
  SheetModal,
  Skeleton,
  inputClass,
  labelClass,
  textareaClass,
} from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';

const CALENDAR_TYPES: { label: CalendarLabel; apiType: string; color: string }[] = [
  { label: 'Grooming', apiType: 'GROOMING', color: '#5856D6' },
  { label: 'Sprint Planning', apiType: 'SPRINT_PLANNING', color: '#007AFF' },
  { label: 'Deployment', apiType: 'DEPLOYMENT', color: '#FF9500' },
  { label: 'Discussion', apiType: 'DISCUSSION', color: '#34C759' },
];

export function CalendarPage() {
  const { toast } = useToast();
  const [events, setEvents] = useState<CalendarEventResponse[]>([]);
  const [activeFilters, setActiveFilters] = useState<CalendarLabel[]>(CALENDAR_TYPES.map((c) => c.label));
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState('GROOMING');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await calendarApi.list(activeFilters);
      setEvents(res.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()));
    } catch (err) {
      toast('Could not load calendar events', 'error', err instanceof Error ? err.message : '');
    } finally {
      setLoading(false);
    }
  }, [activeFilters, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleFilter = (label: CalendarLabel) => {
    setActiveFilters((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate || !endDate) return;
    try {
      await calendarApi.create({
        title: title.trim(),
        event_type: eventType,
        start_date: startDate.replace('T', ' '),
        end_date: endDate.replace('T', ' '),
        location,
        description,
      });
      toast('Event scheduled', 'success');
      setCreateOpen(false);
      setTitle('');
      setLocation('');
      setDescription('');
      load();
    } catch (err) {
      toast('Could not schedule event', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await calendarApi.delete(id);
      toast('Event removed', 'info');
      load();
    } catch (err) {
      toast('Delete failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">Team Calendar</h2>
          <p className="text-[13px] text-[var(--label-secondary)]">
            Grooming, Sprint Planning, Deployments, and Architecture Discussions.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" /> Schedule Event
        </Button>
      </div>

      {/* Category Filter Pills */}
      <div className="apple-card p-3 flex flex-wrap items-center gap-2">
        {CALENDAR_TYPES.map((c) => {
          const active = activeFilters.includes(c.label);
          return (
            <button
              key={c.label}
              type="button"
              onClick={() => toggleFilter(c.label)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[12.5px] font-medium border transition-all cursor-pointer ${
                active
                  ? 'bg-[var(--bg-surface)] border-[var(--separator-strong)] text-[var(--label-primary)] shadow-2xs'
                  : 'bg-transparent border-transparent text-[var(--label-tertiary)] opacity-60'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
              {c.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : events.length === 0 ? (
        <EmptyState
          icon={<CalendarIcon className="w-6 h-6" />}
          title="No upcoming events"
          description="Schedule a Grooming session, Sprint Planning ceremony, or Deployment window."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" /> Schedule Event
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => {
            const meta = CALENDAR_TYPES.find((c) => c.label === ev.extendedProps.calendar) || CALENDAR_TYPES[3];
            return (
              <div key={ev.id} className="apple-card p-5 space-y-3 border-l-4" style={{ borderLeftColor: meta.color }}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: `${meta.color}18`, color: meta.color }}
                    >
                      {ev.extendedProps.calendar}
                    </span>
                    <h3 className="text-[15.5px] font-semibold mt-1.5">{ev.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(ev.id)}
                    aria-label="Delete event"
                    className="text-[var(--label-tertiary)] hover:text-[var(--sys-red)] p-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-[12.5px] text-[var(--label-secondary)] space-y-1">
                  <div>{formatDateTime(ev.start)} → {formatDateTime(ev.end)}</div>
                  {ev.extendedProps.location && (
                    <div className="inline-flex items-center gap-1 text-[var(--label-tertiary)]">
                      <MapPin className="w-3.5 h-3.5" /> {ev.extendedProps.location}
                    </div>
                  )}
                </div>

                {ev.extendedProps.description && (
                  <p className="text-[13px] text-[var(--label-secondary)]">{ev.extendedProps.description}</p>
                )}

                {ev.extendedProps.guest_users && ev.extendedProps.guest_users.length > 0 && (
                  <div className="pt-2 border-t border-[var(--separator)] flex items-center gap-2">
                    <div className="flex -space-x-1.5">
                      {ev.extendedProps.guest_users.slice(0, 6).map((g) => (
                        <Avatar key={g.id} name={g.name} src={g.profile_picture} size="xs" />
                      ))}
                    </div>
                    <span className="text-[11.5px] text-[var(--label-tertiary)]">
                      {ev.extendedProps.guest_users.length} invited
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <SheetModal open={createOpen} onClose={() => setCreateOpen(false)} title="Schedule Calendar Event">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className={labelClass}>Event Title *</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Category</label>
            <select value={eventType} onChange={(e) => setEventType(e.target.value)} className={inputClass}>
              {CALENDAR_TYPES.map((c) => (
                <option key={c.apiType} value={c.apiType}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Start *</label>
              <input required type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>End *</label>
              <input required type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div>
            <label className={labelClass}>Location / Meeting Link</label>
            <input value={location} onChange={(e) => setLocation(e.target.value)} className={inputClass} placeholder="Google Meet or Room" />
          </div>
          <div>
            <label className={labelClass}>Agenda / Notes</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={textareaClass} />
          </div>
          <div className="pt-2 flex justify-end gap-2 border-t border-[var(--separator)]">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Schedule Event</Button>
          </div>
        </form>
      </SheetModal>
    </div>
  );
}
