import React, { useState } from 'react';
import { Check, Flag, MoreHorizontal, Plus, Search, Trash2, UserPlus } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Avatar,
  Button,
  PriorityBadge,
  StatusPill,
  inputClass,
} from '@/components/shared';
import { TASK_PRIORITY_VALUES } from '@/config';
import { useConfirm } from '@/context/ConfirmContext';
import { getPriorityMeta, getStatusMeta } from '@/lib/status';
import { cn } from '@/lib/utils';
import type { SubtaskResponse, UserResponse } from '@/types';

export function InspectorSubtasksTab({
  parentStatus,
  subtasks,
  users,
  busy,
  onSelectSubtask,
  onAddSubtask,
  onPatchSubtask,
  onDeleteSubtask,
}: {
  parentStatus: string;
  subtasks: SubtaskResponse[];
  users: UserResponse[];
  busy: boolean;
  onSelectSubtask: (subId: number) => void;
  onAddSubtask: (title: string) => Promise<void>;
  onPatchSubtask: (
    subId: number,
    patch: { total_points?: number; priority?: string; assigneeIds?: number[] }
  ) => Promise<void>;
  onDeleteSubtask: (subId: number) => Promise<void>;
}) {
  const confirm = useConfirm();
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [priorityOpenId, setPriorityOpenId] = useState<number | null>(null);
  const [assigneeOpenId, setAssigneeOpenId] = useState<number | null>(null);
  const [assigneeSearch, setAssigneeSearch] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await onAddSubtask(newTitle.trim());
    setNewTitle('');
    setAdding(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold text-label-secondary">
          Subtasks ({subtasks.length})
        </span>
        <Button size="sm" variant="ghost" onClick={() => setAdding(true)}>
          <Plus className="w-3.5 h-3.5" /> Add Subtask
        </Button>
      </div>

      <div className="border border-separator rounded-xl overflow-visible bg-surface">
        <div className="grid grid-cols-[minmax(0,1fr)_125px_56px_72px_84px_28px] items-center gap-2 px-3 py-2 bg-surface-secondary/55 border-b border-separator rounded-t-xl text-[10.5px] font-semibold uppercase tracking-wider text-label-tertiary">
          <span>Name</span>
          <span>Status</span>
          <span className="text-right">Points</span>
          <span className="text-center">Assignee</span>
          <span className="text-right">Priority</span>
          <span aria-hidden="true" />
        </div>

        {subtasks.length === 0 && !adding ? (
          <div className="py-5 text-center space-y-2">
            <p className="text-[12.5px] text-label-secondary">Belum ada subtask</p>
            <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
              <Plus className="w-3.5 h-3.5" /> Add Subtask
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-separator/60">
            {subtasks.map((sub) => (
              <div
                key={sub.id}
                className="group/sub relative grid grid-cols-[minmax(0,1fr)_125px_56px_72px_84px_28px] items-center gap-2 px-3 py-2 hover:bg-hover text-[12.5px]"
              >
                <button
                  type="button"
                  onClick={() => onSelectSubtask(sub.id)}
                  className="min-w-0 flex items-center gap-1.5 text-left cursor-pointer hover:text-sys-blue"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border-[1.5px] border-dashed shrink-0"
                    style={{ borderColor: getStatusMeta('backlog').dotColor }}
                    title="Subtask status mengikuti Main Task"
                  />
                  <span className="truncate font-medium text-label-primary hover:text-sys-blue">
                    {sub.title}
                  </span>
                </button>

                <span
                  title="Status subtask otomatis mengikuti Main Task"
                  className="inline-flex items-center gap-1.5 text-[11.5px] text-label-secondary truncate"
                >
                  <StatusPill status={parentStatus || 'backlog'} size="xs" />
                </span>

                <input
                  type="number"
                  min={0}
                  max={100}
                  aria-label={`Points for ${sub.title}`}
                  defaultValue={sub.total_points || 0}
                  onBlur={(e) => {
                    const n = Number(e.target.value);
                    if (!Number.isNaN(n) && n >= 0 && n !== (sub.total_points || 0)) {
                      void onPatchSubtask(sub.id, { total_points: n });
                    }
                  }}
                  className="w-12 ml-auto h-6.5 px-1.5 rounded-md bg-transparent hover:bg-surface-secondary focus:bg-surface-secondary border border-transparent focus:border-sys-blue text-right tabular-nums text-[12px] text-label-secondary focus:outline-none"
                />

                <div className="flex justify-center" onClick={(e) => e.stopPropagation()}>
                  <Popover
                    open={assigneeOpenId === sub.id}
                    onOpenChange={(next) => {
                      setAssigneeOpenId(next ? sub.id : null);
                      if (next) setAssigneeSearch('');
                    }}
                  >
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        onClick={(e) => e.stopPropagation()}
                        title="Ubah Assignee Subtask"
                        className="px-1.5 py-1 rounded-lg hover:bg-surface-secondary cursor-pointer flex items-center justify-center min-w-[32px]"
                      >
                        {sub.assignees && sub.assignees.length > 0 ? (
                          <div className="flex -space-x-1">
                            {sub.assignees.slice(0, 2).map((a) => (
                              <Avatar
                                key={a.user_id}
                                name={a.user_name}
                                src={a.profile_picture}
                                size="xs"
                                className="ring-2 ring-surface"
                              />
                            ))}
                            {sub.assignees.length > 2 && (
                              <span className="w-5 h-5 rounded-full bg-surface-secondary border border-separator text-[9.5px] font-semibold text-label-secondary flex items-center justify-center">
                                +{sub.assignees.length - 2}
                              </span>
                            )}
                          </div>
                        ) : (
                          <UserPlus className="w-3.5 h-3.5 text-label-quaternary hover:text-sys-blue" />
                        )}
                      </button>
                    </PopoverTrigger>
                    <PopoverContent
                      align="end"
                      sideOffset={6}
                      onClick={(e) => e.stopPropagation()}
                      className="w-[235px] p-2 rounded-[14px] space-y-1.5 z-[60]"
                    >
                      <div className="relative flex items-center">
                        <Search className="w-3.5 h-3.5 text-label-tertiary absolute left-2.5 pointer-events-none" />
                        <input
                          type="text"
                          autoFocus
                          value={assigneeSearch}
                          onChange={(e) => setAssigneeSearch(e.target.value)}
                          placeholder="Search people…"
                          className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-surface-secondary border border-separator text-[12px] text-label-primary focus:outline-none focus:border-sys-blue"
                        />
                      </div>
                      <div className="max-h-[176px] overflow-y-auto space-y-0.5">
                        {(() => {
                          const assignedIds = new Set((sub.assignees || []).map((a) => a.user_id));
                          const q = assigneeSearch.trim().toLowerCase();
                          const filtered = users.filter(
                            (u) =>
                              !q ||
                              u.name.toLowerCase().includes(q) ||
                              (u.role_name || '').toLowerCase().includes(q)
                          );
                          if (filtered.length === 0) {
                            return (
                              <p className="text-[12px] text-label-tertiary text-center py-3">
                                No members found
                              </p>
                            );
                          }
                          return filtered.map((u) => {
                            const assigned = assignedIds.has(u.id);
                            return (
                              <button
                                key={u.id}
                                type="button"
                                onClick={() => {
                                  const nextIds = assigned
                                    ? Array.from(assignedIds).filter((id) => id !== u.id)
                                    : [...Array.from(assignedIds), u.id];
                                  void onPatchSubtask(sub.id, { assigneeIds: nextIds });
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
                                    <p className="text-[12.5px] font-medium truncate leading-tight">
                                      {u.name}
                                    </p>
                                    <p className="text-[10.5px] text-label-tertiary truncate">
                                      {u.role_name}
                                    </p>
                                  </div>
                                </div>
                                {assigned && <Check className="w-3.5 h-3.5 shrink-0 text-sys-blue" />}
                              </button>
                            );
                          });
                        })()}
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="flex items-center justify-start">
                  <Popover
                    open={priorityOpenId === sub.id}
                    onOpenChange={(v) => setPriorityOpenId(v ? sub.id : null)}
                  >
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        aria-label={`Priority for ${sub.title}`}
                        className="cursor-pointer hover:opacity-85 transition-opacity"
                      >
                        <PriorityBadge priority={sub.priority || 'normal'} />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent align="end" sideOffset={6} className="w-[160px] p-1.5 rounded-[14px] space-y-0.5 z-[60]">
                      {TASK_PRIORITY_VALUES.map((p) => {
                        const pm = getPriorityMeta(p);
                        const active = (sub.priority || 'normal').toLowerCase() === p;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => {
                              setPriorityOpenId(null);
                              void onPatchSubtask(sub.id, { priority: p });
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
                </div>

                <div className="flex items-center justify-end">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        aria-label={`Actions for ${sub.title}`}
                        className="w-6 h-6 rounded-md flex items-center justify-center text-label-tertiary hover:text-label-primary hover:bg-surface-secondary cursor-pointer transition-opacity opacity-0 group-hover/sub:opacity-100 focus:opacity-100 data-[state=open]:opacity-100"
                      >
                        <MoreHorizontal className="w-3.5 h-3.5" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" sideOffset={4} className="w-[140px] rounded-[12px] p-1 z-[60]">
                      <DropdownMenuItem
                        onSelect={() =>
                          void confirm({
                            title: 'Hapus Subtask?',
                            description: `Apakah kamu yakin ingin menghapus subtask "${sub.title}"? Tindakan ini tidak dapat dibatalkan.`,
                            confirmLabel: 'Hapus',
                            destructive: true,
                            onConfirm: () => onDeleteSubtask(sub.id),
                          })
                        }
                        className="text-sys-red focus:bg-sys-red/10 focus:text-sys-red"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))}
          </div>
        )}

        {adding && (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="p-2.5 border-t border-separator bg-surface-secondary/35 flex items-center gap-2"
          >
            <input
              type="text"
              autoFocus
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Subtask name…"
              className={inputClass}
            />
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setAdding(false);
                setNewTitle('');
              }}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={busy}>
              Save
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
