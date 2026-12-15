import { useState } from 'react';
import {
  CalendarDays,
  Check,
  Clock,
  Link as LinkIcon,
  MapPin,
  Plus,
  Search,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Avatar } from '@/components/shared';
import { cn } from '@/lib/utils';
import type { CalendarEventType, UserResponse } from '@/types';
import { EVENT_TYPE_OPTIONS } from './calendarTypes';

export function EventMetadataGrid({
  eventType,
  allDay,
  startDate,
  endDate,
  location,
  eventUrl,
  selectedGuests,
  users,
  onChangeEventType,
  onToggleAllDay,
  onChangeStartDate,
  onChangeEndDate,
  onChangeLocation,
  onChangeEventUrl,
  onToggleGuest,
}: {
  eventType: CalendarEventType;
  allDay: boolean;
  startDate: string;
  endDate: string;
  location: string;
  eventUrl: string;
  selectedGuests: number[];
  users: UserResponse[];
  onChangeEventType: (next: CalendarEventType) => void;
  onToggleAllDay: () => void;
  onChangeStartDate: (val: string) => void;
  onChangeEndDate: (val: string) => void;
  onChangeLocation: (val: string) => void;
  onChangeEventUrl: (val: string) => void;
  onToggleGuest: (userId: number) => void;
}) {
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [guestSearch, setGuestSearch] = useState('');

  const activeCategory =
    EVENT_TYPE_OPTIONS.find((o) => o.apiType === eventType) ?? EVENT_TYPE_OPTIONS[0];
  const guestUsers = users.filter((u) => selectedGuests.includes(u.id));
  const filteredUsers = users.filter((u) => {
    if (!guestSearch.trim()) return true;
    const q = guestSearch.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.role_name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 py-4 border-y border-separator text-[13px]">
      {/* Category */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <Tag className="w-3.5 h-3.5" /> Category
        </span>
        <Popover open={categoryOpen} onOpenChange={setCategoryOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-medium bg-surface-secondary hover:bg-hover border border-separator text-label-primary cursor-pointer transition-colors"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: activeCategory.color }}
              />
              <span>{activeCategory.label}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            sideOffset={6}
            className="w-[220px] p-1.5 rounded-[14px] z-[60]"
          >
            <div className="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-label-tertiary">
              Event Category
            </div>
            <div className="max-h-[176px] overflow-y-auto space-y-0.5">
              {EVENT_TYPE_OPTIONS.map((opt) => {
                const active = eventType === opt.apiType;
                return (
                  <button
                    key={opt.apiType}
                    type="button"
                    onClick={() => {
                      onChangeEventType(opt.apiType);
                      setCategoryOpen(false);
                    }}
                    className={cn(
                      'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer',
                      active
                        ? 'bg-active text-sys-blue font-medium'
                        : 'hover:bg-hover text-label-primary'
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: opt.color }}
                      />
                      <span className="truncate">{opt.label}</span>
                    </span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Guests */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <Users className="w-3.5 h-3.5" /> Guests
        </span>
        <Popover
          open={guestsOpen}
          onOpenChange={(next) => {
            setGuestsOpen(next);
            if (next) setGuestSearch('');
          }}
        >
          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            {guestUsers.length > 0 && (
              <div className="flex items-center -space-x-1.5">
                {guestUsers.slice(0, 4).map((g) => (
                  <div key={g.id} className="relative group/av hover:z-10">
                    <Avatar
                      name={g.name}
                      src={g.profile_picture}
                      size="xs"
                      className="ring-2 ring-surface"
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${g.name}`}
                      onClick={() => onToggleGuest(g.id)}
                      className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-label-primary text-surface flex items-center justify-center opacity-0 group-hover/av:opacity-100 transition-opacity cursor-pointer shadow-xs"
                    >
                      <X className="w-2.5 h-2.5 stroke-[2.5]" />
                    </button>
                  </div>
                ))}
                {guestUsers.length > 4 && (
                  <span className="w-5 h-5 rounded-full bg-surface-secondary border border-separator text-[10px] font-semibold text-label-secondary flex items-center justify-center">
                    +{guestUsers.length - 4}
                  </span>
                )}
              </div>
            )}
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-hover text-[12px] text-label-secondary cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>{guestUsers.length === 0 ? 'Invite' : ''}</span>
              </button>
            </PopoverTrigger>
          </div>

          <PopoverContent
            align="start"
            sideOffset={6}
            className="w-[245px] p-2 rounded-[14px] space-y-1.5 z-[60]"
          >
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-label-tertiary absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                autoFocus
                value={guestSearch}
                onChange={(e) => setGuestSearch(e.target.value)}
                placeholder="Search people…"
                className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-surface-secondary border border-separator text-[12px] text-label-primary focus:outline-none focus:border-sys-blue"
              />
            </div>
            <div className="max-h-[176px] overflow-y-auto space-y-0.5">
              {filteredUsers.length === 0 ? (
                <p className="text-[12px] text-label-tertiary text-center py-3">
                  No members found
                </p>
              ) : (
                filteredUsers.map((u) => {
                  const picked = selectedGuests.includes(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onToggleGuest(u.id)}
                      className={cn(
                        'w-full px-2 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 cursor-pointer transition-colors',
                        picked
                          ? 'bg-active text-sys-blue'
                          : 'hover:bg-hover text-label-primary'
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar name={u.name} src={u.profile_picture} size="xs" />
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-medium truncate leading-tight">
                            {u.name}
                          </p>
                          <p className="text-[10.5px] text-label-tertiary truncate">
                            {u.role_name || u.email}
                          </p>
                        </div>
                      </div>
                      {picked && <Check className="w-3.5 h-3.5 shrink-0 text-sys-blue" />}
                    </button>
                  );
                })
              )}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Start */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <Clock className="w-3.5 h-3.5" /> Start
        </span>
        <input
          required
          type="datetime-local"
          value={startDate}
          onChange={(e) => onChangeStartDate(e.target.value)}
          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-surface-secondary/70 hover:bg-surface-secondary border border-separator focus:border-sys-blue text-[12.5px] text-label-primary focus:outline-none"
        />
      </div>

      {/* End */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <Clock className="w-3.5 h-3.5" /> End
        </span>
        <input
          required
          type="datetime-local"
          value={endDate}
          onChange={(e) => onChangeEndDate(e.target.value)}
          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-surface-secondary/70 hover:bg-surface-secondary border border-separator focus:border-sys-blue text-[12.5px] text-label-primary focus:outline-none"
        />
      </div>

      {/* Location */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <MapPin className="w-3.5 h-3.5" /> Location
        </span>
        <input
          type="text"
          value={location}
          onChange={(e) => onChangeLocation(e.target.value)}
          placeholder="Room / Google Meet…"
          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-transparent hover:bg-surface-secondary/70 focus:bg-surface-secondary border border-transparent focus:border-sys-blue text-[12.5px] text-label-primary placeholder:text-label-quaternary focus:outline-none"
        />
      </div>

      {/* All-day toggle */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <CalendarDays className="w-3.5 h-3.5" /> Duration
        </span>
        <button
          type="button"
          onClick={onToggleAllDay}
          className={cn(
            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-medium border cursor-pointer transition-colors',
            allDay
              ? 'bg-sys-blue/12 border-sys-blue/40 text-sys-blue'
              : 'bg-surface-secondary border-separator text-label-secondary hover:text-label-primary'
          )}
        >
          <span
            className={cn(
              'w-2 h-2 rounded-full',
              allDay ? 'bg-sys-blue' : 'bg-label-quaternary'
            )}
          />
          {allDay ? 'All-day event' : 'Timed event'}
        </button>
      </div>

      {/* Meeting / Event URL */}
      <div className="sm:col-span-2 flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <LinkIcon className="w-3.5 h-3.5" /> Event URL
        </span>
        <input
          type="url"
          value={eventUrl}
          onChange={(e) => onChangeEventUrl(e.target.value)}
          placeholder="https://meet.google.com/…"
          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-transparent hover:bg-surface-secondary/70 focus:bg-surface-secondary border border-transparent focus:border-sys-blue text-[12.5px] text-label-primary placeholder:text-label-quaternary focus:outline-none"
        />
      </div>
    </div>
  );
}
