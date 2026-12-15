import { useState } from 'react';
import {
  Check,
  Copy,
  Flag,
  Link2,
  MoreHorizontal,
  Pencil,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, PriorityBadge } from '@/components/shared';
import { getPriorityMeta, getStatusMeta } from '@/lib/status';
import { cn } from '@/lib/utils';
import type { UserResponse } from '@/types';
import { FIBONACCI_POINTS, PRIORITY_OPTIONS } from './types';
import { StatusCircle } from './StatusCircle';

export function InlineStatusPicker({
  status,
  roleStatuses,
  isUiUxRoom,
  onChange,
}: {
  status: string;
  roleStatuses: string[];
  isUiUxRoom: boolean;
  onChange: (nextStatus: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const meta = getStatusMeta(status);
  const filtered = roleStatuses.filter(
    (s) =>
      getStatusMeta(s).label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setSearchTerm('');
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          title={`Status: ${meta.label} (klik untuk ubah)`}
          className="p-1 rounded-md hover:bg-surface-secondary cursor-pointer flex items-center justify-center"
        >
          <StatusCircle status={status} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="w-[230px] p-2 rounded-[14px] space-y-1.5">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-label-tertiary absolute left-2.5 pointer-events-none" />
          <input
            type="text"
            autoFocus
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search status…"
            className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-surface-secondary border border-separator text-[12px] text-label-primary focus:outline-none focus:border-sys-blue"
          />
        </div>
        <div className="px-1.5 pt-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-label-tertiary">
          {isUiUxRoom ? 'UI/UX Room Statuses' : 'Workflow Statuses'}
        </div>
        <div className="max-h-[176px] overflow-y-auto space-y-0.5">
          {filtered.map((s) => {
            const m = getStatusMeta(s);
            const active = s.toLowerCase() === status.toLowerCase();
            return (
              <button
                key={s}
                type="button"
                onClick={() => {
                  onChange(s);
                  setOpen(false);
                }}
                className={cn(
                  'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer transition-colors',
                  active
                    ? 'bg-active text-sys-blue font-medium'
                    : 'text-label-primary hover:bg-hover'
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <StatusCircle status={s} size={12} />
                  <span className="truncate">{m.label}</span>
                </span>
                {active && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function InlineAssigneePicker({
  assignees,
  users,
  onChange,
}: {
  assignees: { userId: number; name: string; profilePicture?: string }[];
  users: UserResponse[];
  onChange: (nextIds: number[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const assignedIdSet = new Set(assignees.map((a) => a.userId));
  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.role_name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setSearchTerm('');
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          title="Ubah Assignee"
          className="px-1.5 py-1 rounded-lg hover:bg-surface-secondary cursor-pointer flex items-center justify-center min-w-[36px]"
        >
          {assignees.length > 0 ? (
            <div className="flex -space-x-1.5">
              {assignees.slice(0, 3).map((a) => (
                <Avatar
                  key={a.userId}
                  name={a.name}
                  src={a.profilePicture}
                  size="xs"
                  className="ring-2 ring-surface"
                />
              ))}
            </div>
          ) : (
            <UserPlus className="w-3.5 h-3.5 text-label-quaternary hover:text-label-secondary" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={6} className="w-[235px] p-2 rounded-[14px] space-y-1.5">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-label-tertiary absolute left-2.5 pointer-events-none" />
          <input
            type="text"
            autoFocus
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search people…"
            className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-surface-secondary border border-separator text-[12px] text-label-primary focus:outline-none focus:border-sys-blue"
          />
        </div>
        <div className="max-h-[184px] overflow-y-auto space-y-0.5">
          {filteredUsers.length === 0 ? (
            <p className="text-[12px] text-label-tertiary text-center py-3">
              No members found
            </p>
          ) : (
            filteredUsers.map((u) => {
              const assigned = assignedIdSet.has(u.id);
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    const nextIds = assigned
                      ? Array.from(assignedIdSet).filter((id) => id !== u.id)
                      : [...Array.from(assignedIdSet), u.id];
                    onChange(nextIds);
                  }}
                  className={cn(
                    'w-full px-2 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 cursor-pointer transition-colors',
                    assigned
                      ? 'bg-active text-sys-blue'
                      : 'hover:bg-hover text-label-primary'
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar name={u.name} src={u.profile_picture} size="xs" />
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-medium truncate leading-tight">{u.name}</p>
                      <p className="text-[10.5px] text-label-tertiary truncate">{u.role_name}</p>
                    </div>
                  </div>
                  {assigned && <Check className="w-3.5 h-3.5 shrink-0 text-sys-blue" />}
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function InlinePriorityPicker({
  priority,
  onChange,
}: {
  priority?: string | null;
  onChange: (nextPriority: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title="Ubah Priority"
          className="px-1 py-0.5 rounded-lg hover:bg-surface-secondary cursor-pointer"
        >
          {priority ? (
            <PriorityBadge priority={priority} />
          ) : (
            <Flag className="w-3.5 h-3.5 text-label-quaternary hover:text-label-secondary" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={6} className="w-[160px] p-1.5 rounded-[14px] space-y-0.5">
        {PRIORITY_OPTIONS.map((p) => {
          const pm = getPriorityMeta(p);
          const active = (priority || '').toLowerCase() === p;
          return (
            <button
              key={p}
              type="button"
              onClick={() => {
                onChange(p);
                setOpen(false);
              }}
              className={cn(
                'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer',
                active
                  ? 'bg-active text-sys-blue font-medium'
                  : 'hover:bg-hover text-label-primary'
              )}
            >
              <span className="flex items-center gap-2">
                <Flag className="w-3.5 h-3.5" style={{ color: pm.color }} />
                <span>{pm.label}</span>
              </span>
              {active && <Check className="w-3.5 h-3.5" />}
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}

export function InlinePointsPicker({
  points,
  subtasksPoints = 0,
  isSubtask,
  onChange,
}: {
  points?: number;
  subtasksPoints?: number;
  isSubtask?: boolean;
  onChange: (nextPoints: number) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title={
            !isSubtask && subtasksPoints > 0
              ? `Main: ${points || 0} pts · Subtasks: ${subtasksPoints} pts · Total: ${(points || 0) + subtasksPoints} pts`
              : 'Ubah Points (Fibonacci max 13)'
          }
          className="px-1.5 py-1 rounded-lg hover:bg-surface-secondary text-right text-[12px] text-label-secondary tabular-nums cursor-pointer"
        >
          {!isSubtask && subtasksPoints > 0
            ? `${(points || 0) + subtasksPoints} pts`
            : typeof points === 'number' && points > 0
              ? `${points} pts`
              : '—'}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={6} className="w-[216px] p-2 rounded-[14px] space-y-2">
        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-label-tertiary px-0.5">
          Fibonacci Points (Max 13)
        </div>
        <div className="grid grid-cols-6 gap-1">
          {FIBONACCI_POINTS.map((fp) => {
            const active = (points || 0) === fp;
            return (
              <button
                key={fp}
                type="button"
                onClick={() => {
                  onChange(fp);
                  setOpen(false);
                }}
                className={cn(
                  'h-7 rounded-lg text-[12px] font-semibold tabular-nums cursor-pointer transition-colors border',
                  active
                    ? 'bg-sys-blue text-white border-sys-blue'
                    : 'bg-surface-secondary text-label-primary border-separator hover:border-sys-blue hover:text-sys-blue'
                )}
              >
                {fp}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function RowActionsMenu({
  title,
  onCopyLink,
  onRename,
  onDuplicate,
  onDelete,
}: {
  title: string;
  onCopyLink: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Actions for ${title}`}
          title="Actions"
          className="w-6 h-6 rounded-md flex items-center justify-center text-label-tertiary hover:text-label-primary hover:bg-surface-secondary cursor-pointer transition-opacity opacity-0 group-hover:opacity-100 focus:opacity-100 data-[state=open]:opacity-100 data-[state=open]:bg-surface-secondary data-[state=open]:text-label-primary"
        >
          <MoreHorizontal className="w-3.5 h-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="w-[190px] rounded-[14px] p-1">
        <DropdownMenuItem onSelect={onCopyLink} className="justify-center font-medium">
          <Link2 className="w-3.5 h-3.5 text-label-secondary" />
          <span>Copy link</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onRename}>
          <Pencil className="w-3.5 h-3.5 text-label-secondary" />
          <span>Rename</span>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onDuplicate}>
          <Copy className="w-3.5 h-3.5 text-label-secondary" />
          <span>Duplicate</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={onDelete}
          className="text-sys-red focus:bg-sys-red/10 focus:text-sys-red"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
