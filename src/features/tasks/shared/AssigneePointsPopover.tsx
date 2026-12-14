import { useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Avatar } from '@/components/shared';
import { cn } from '@/lib/utils';
import type { UserResponse } from '@/types';

export interface AssigneePointEntry {
  user_id: number;
  user_name: string;
  profile_picture?: string;
  role_name?: string;
  points: number;
}

const FIBONACCI_POINTS = [1, 2, 3, 5, 8, 13] as const;

export function AssigneePointsPopover({
  assignees,
  users,
  defaultSinglePoints,
  open,
  onOpenChange,
  onChangeAssignees,
  singleSelect = false,
  lockedPoints,
}: {
  assignees: AssigneePointEntry[];
  users: UserResponse[];
  defaultSinglePoints: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChangeAssignees: (next: AssigneePointEntry[]) => void;
  singleSelect?: boolean;
  lockedPoints?: number;
}) {
  const [search, setSearch] = useState('');
  const [pendingAssignee, setPendingAssignee] = useState<UserResponse | null>(null);
  const [editingPtsUserId, setEditingPtsUserId] = useState<number | null>(null);

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      (u.role_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleToggle = (u: UserResponse) => {
    const exists = assignees.some((a) => a.user_id === u.id);
    if (singleSelect) {
      if (exists) {
        onChangeAssignees([]);
      } else {
        onChangeAssignees([
          {
            user_id: u.id,
            user_name: u.name,
            profile_picture: u.profile_picture,
            role_name: u.role_name,
            points: lockedPoints ?? defaultSinglePoints,
          },
        ]);
      }
      onOpenChange(false);
      return;
    }
    if (exists) {
      setPendingAssignee(null);
      setEditingPtsUserId((prev) => (prev === u.id ? null : u.id));
      return;
    }
    if (assignees.length >= 1) {
      setEditingPtsUserId(null);
      setPendingAssignee((prev) => (prev?.id === u.id ? null : u));
      return;
    }
    onChangeAssignees([
      {
        user_id: u.id,
        user_name: u.name,
        profile_picture: u.profile_picture,
        role_name: u.role_name,
        points: defaultSinglePoints,
      },
    ]);
  };

  const handleConfirmPending = (pts: number) => {
    if (!pendingAssignee) return;
    onChangeAssignees([
      ...assignees,
      {
        user_id: pendingAssignee.id,
        user_name: pendingAssignee.name,
        profile_picture: pendingAssignee.profile_picture,
        role_name: pendingAssignee.role_name,
        points: pts,
      },
    ]);
    setPendingAssignee(null);
  };

  const handleUpdatePts = (userId: number, pts: number) => {
    onChangeAssignees(assignees.map((a) => (a.user_id === userId ? { ...a, points: pts } : a)));
    setEditingPtsUserId(null);
  };

  const handleRemove = (userId: number) => {
    onChangeAssignees(assignees.filter((a) => a.user_id !== userId));
    if (editingPtsUserId === userId) setEditingPtsUserId(null);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (next) {
          setSearch('');
        } else {
          setPendingAssignee(null);
          setEditingPtsUserId(null);
        }
      }}
    >
      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
        {assignees.length > 0 && (
          <div className="flex items-center -space-x-1.5">
            {assignees.map((a) => (
              <div key={a.user_id} className="relative group/av hover:z-10">
                <button
                  type="button"
                  title={`${a.user_name} (${a.points} pts)`}
                  onClick={() => {
                    setSearch('');
                    setPendingAssignee(null);
                    setEditingPtsUserId(a.user_id);
                    onOpenChange(true);
                  }}
                  className="block rounded-full cursor-pointer"
                >
                  <Avatar
                    name={a.user_name}
                    src={a.profile_picture}
                    size="xs"
                    className="ring-2 ring-surface"
                  />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${a.user_name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(a.user_id);
                  }}
                  className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-label-primary text-surface flex items-center justify-center opacity-0 group-hover/av:opacity-100 transition-opacity cursor-pointer shadow-xs"
                >
                  <X className="w-2.5 h-2.5 stroke-[2.5]" />
                </button>
              </div>
            ))}
          </div>
        )}
        <PopoverTrigger asChild>
          <button
            type="button"
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-hover text-[12px] text-label-secondary cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>{assignees.length === 0 ? 'Assign' : ''}</span>
          </button>
        </PopoverTrigger>
      </div>

      <PopoverContent align="start" sideOffset={6} className="w-[240px] p-2 rounded-[14px] space-y-1.5 z-[60]">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-label-tertiary absolute left-2.5 pointer-events-none" />
          <input
            type="text"
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search people…"
            className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-surface-secondary border border-separator text-[12px] text-label-primary focus:outline-none focus:border-sys-blue"
          />
        </div>
        <div className="max-h-[240px] overflow-y-auto space-y-1">
          {filteredUsers.map((u) => {
            const assignedEntry = assignees.find((a) => a.user_id === u.id);
            const assigned = Boolean(assignedEntry);
            const isEditingPts = assigned && editingPtsUserId === u.id;
            const isPending = pendingAssignee?.id === u.id;
            return (
              <div
                key={u.id}
                className={cn(
                  'w-full px-2 py-1.5 rounded-lg space-y-1.5',
                  assigned
                    ? 'bg-active text-sys-blue'
                    : isPending
                      ? 'bg-surface-secondary border border-sys-blue/50'
                      : 'hover:bg-hover text-label-primary'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggle(u)}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <Avatar name={u.name} src={u.profile_picture} size="xs" />
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-medium truncate leading-tight">{u.name}</p>
                      <p className="text-[10.5px] text-label-tertiary truncate">
                        {u.role_name}
                      </p>
                    </div>
                  </button>
                  {assigned && !singleSelect && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPendingAssignee(null);
                        setEditingPtsUserId(isEditingPts ? null : u.id);
                      }}
                      className="px-2 py-0.5 rounded-md bg-surface border border-separator hover:border-sys-blue text-[11.5px] font-semibold tabular-nums text-label-primary cursor-pointer shrink-0"
                    >
                      {assignedEntry?.points ?? 0} pts
                    </button>
                  )}
                  {assigned && singleSelect && (
                    <span className="px-2 py-0.5 rounded-md bg-sys-blue/12 text-sys-blue text-[11px] font-semibold tabular-nums shrink-0">
                      {lockedPoints ?? assignedEntry?.points ?? 0} pts
                    </span>
                  )}
                </div>

                {isEditingPts && (
                  <div className="space-y-1.5 pt-1.5 border-t border-separator/70">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-label-tertiary">
                        Pilih Point Fibonacci
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemove(u.id)}
                        className="text-[10.5px] font-medium text-sys-red hover:underline cursor-pointer"
                      >
                        Unassign
                      </button>
                    </div>
                    <div className="grid grid-cols-6 gap-1">
                      {FIBONACCI_POINTS.map((fp) => (
                        <button
                          key={fp}
                          type="button"
                          onClick={() => handleUpdatePts(u.id, fp)}
                          className={cn(
                            'h-7 rounded-md text-[11.5px] font-semibold tabular-nums cursor-pointer border',
                            (assignedEntry?.points ?? 0) === fp
                              ? 'bg-sys-blue text-white border-sys-blue'
                              : 'bg-surface text-label-primary border-separator hover:border-sys-blue'
                          )}
                        >
                          {fp}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isPending && (
                  <div className="space-y-1.5 pt-1.5 border-t border-separator/70">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-label-tertiary">
                        Pilih Point untuk Assign
                      </span>
                      <button
                        type="button"
                        onClick={() => setPendingAssignee(null)}
                        className="w-5 h-5 rounded-md hover:bg-hover flex items-center justify-center text-label-tertiary cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="grid grid-cols-6 gap-1">
                      {FIBONACCI_POINTS.map((fp) => (
                        <button
                          key={fp}
                          type="button"
                          onClick={() => handleConfirmPending(fp)}
                          className="h-7 rounded-md bg-surface border border-separator hover:bg-sys-blue hover:text-white text-[11.5px] font-semibold tabular-nums text-label-primary cursor-pointer"
                        >
                          {fp}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
