import React, { useEffect, useState } from 'react';
import { Check, Link as LinkIcon, MapPin, Users } from 'lucide-react';
import type { CalendarEventResponse, CalendarEventType, UserResponse } from '../../types/api';
import { cn } from '../../lib/utils';
import {
  Avatar,
  Button,
  SheetModal,
  inputClass,
  labelClass,
  textareaClass,
} from '../ui/Primitives';
import {
  EVENT_TYPE_OPTIONS,
  safeParseDate,
  toDateTimeLocalValue,
} from './calendarTypes';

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
  const [guestSearch, setGuestSearch] = useState('');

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
    setGuestSearch('');
  }, [open, editingEvent, defaultStart]);

  const toggleGuest = (id: number) => {
    setSelectedGuests((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate || !endDate) return;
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

  const filteredUsers = users.filter((u) => {
    if (!guestSearch.trim()) return true;
    const q = guestSearch.toLowerCase();
    return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      title={editingEvent ? 'Edit Calendar Event' : 'New Calendar Event'}
      subtitle="Synced directly with /api/v1/calendar-events"
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClass}>Event Title *</label>
          <input
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Sprint 26 Backlog Grooming"
            className={inputClass}
          />
        </div>

        {/* Category Pills */}
        <div>
          <label className={labelClass}>Calendar Category</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {EVENT_TYPE_OPTIONS.map((opt) => {
              const active = eventType === opt.apiType;
              return (
                <button
                  key={opt.apiType}
                  type="button"
                  onClick={() => setEventType(opt.apiType)}
                  className={cn(
                    'flex items-center gap-2 px-2.5 py-2 rounded-[10px] border text-[12.5px] font-medium transition-all cursor-pointer',
                    active
                      ? 'bg-[var(--bg-surface)] border-[var(--separator-strong)] text-[var(--label-primary)] shadow-2xs'
                      : 'bg-[var(--bg-surface-secondary)]/60 border-transparent text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
                  )}
                >
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: opt.color }} />
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* All-day + Start/End */}
        <div className="space-y-2.5">
          <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[var(--label-primary)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
              className="rounded border-[var(--separator-strong)] accent-[var(--sys-blue)]"
            />
            All-day event
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Start *</label>
              <input
                required
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>End *</label>
              <input
                required
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> Location
              </span>
            </label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Meeting Room / Google Meet"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>
              <span className="inline-flex items-center gap-1">
                <LinkIcon className="w-3.5 h-3.5" /> Meeting / Event URL
              </span>
            </label>
            <input
              type="url"
              value={eventUrl}
              onChange={(e) => setEventUrl(e.target.value)}
              placeholder="https://meet.google.com/..."
              className={inputClass}
            />
          </div>
        </div>

        {/* Guests Multi-Select */}
        {users.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[12.5px] font-medium text-[var(--label-secondary)] inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> Guests ({selectedGuests.length})
              </label>
              <input
                type="text"
                value={guestSearch}
                onChange={(e) => setGuestSearch(e.target.value)}
                placeholder="Filter team…"
                className="h-7 px-2.5 rounded-lg bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)]"
              />
            </div>
            <div className="max-h-32 overflow-y-auto rounded-[10px] border border-[var(--separator)] bg-[var(--bg-surface-secondary)]/40 p-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1">
              {filteredUsers.map((u) => {
                const picked = selectedGuests.includes(u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => toggleGuest(u.id)}
                    className={cn(
                      'flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-left text-[12px] transition-colors cursor-pointer',
                      picked
                        ? 'bg-[var(--bg-active)] text-[var(--sys-blue)] font-medium'
                        : 'hover:bg-[var(--bg-hover)] text-[var(--label-primary)]'
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Avatar name={u.name} src={u.profile_picture} size="xs" />
                      <span className="truncate">{u.name}</span>
                    </span>
                    {picked && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label className={labelClass}>Agenda / Notes</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Topics, links, or deployment checklist…"
            className={textareaClass}
          />
        </div>

        <div className="pt-3 flex justify-end gap-2 border-t border-[var(--separator)]">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {editingEvent ? 'Save Changes' : 'Add Event'}
          </Button>
        </div>
      </form>
    </SheetModal>
  );
}
