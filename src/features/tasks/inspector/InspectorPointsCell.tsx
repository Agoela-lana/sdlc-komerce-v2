import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { FIBONACCI_POINTS, MAX_SPRINT_POINTS } from '@/config';
import { cn } from '@/lib/utils';
import type { AssigneeResponse, SubtaskResponse, TaskResponse } from '@/types';

export function InspectorPointsCell({
  task,
  activeSubtask,
  currentAssignees,
  onOpenAssigneePicker,
  onUpdatePoints,
}: {
  task: TaskResponse;
  activeSubtask: SubtaskResponse | null;
  currentAssignees: AssigneeResponse[];
  onOpenAssigneePicker: () => void;
  onUpdatePoints: (fp: number, syncedAssignees?: AssigneeResponse[]) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  const subtasks = task.subtasks || [];
  const currentPoints = activeSubtask ? activeSubtask.total_points || 0 : task.total_points || 0;
  const subtasksPointsTotal = subtasks.reduce((sum, s) => sum + (s.total_points || 0), 0);
  const grandTotalPoints = (task.total_points || 0) + subtasksPointsTotal;

  const renderPopover = (trigger: React.ReactNode) => (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="w-[228px] p-2 rounded-[14px] space-y-2 z-[60]">
        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-label-tertiary px-0.5">
          Fibonacci Points (Max {MAX_SPRINT_POINTS})
        </div>
        {currentAssignees.length === 0 ? (
          <div className="space-y-2 px-0.5 py-1">
            <p className="text-[12px] text-label-secondary leading-snug">
              Assign minimal 1 member terlebih dahulu agar poin bisa tersimpan.
            </p>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenAssigneePicker();
              }}
              className="w-full h-7.5 rounded-lg bg-sys-blue text-white text-[12px] font-medium hover:opacity-90 cursor-pointer"
            >
              Pilih Assignee
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-6 gap-1">
            {FIBONACCI_POINTS.map((fp) => (
              <button
                key={fp}
                type="button"
                onClick={() => {
                  const synced =
                    currentAssignees.length === 1
                      ? [{ ...currentAssignees[0], points: fp }]
                      : undefined;
                  void onUpdatePoints(fp, synced);
                  setOpen(false);
                }}
                className={cn(
                  'h-7 rounded-lg text-[12px] font-semibold tabular-nums cursor-pointer transition-colors border',
                  currentPoints === fp
                    ? 'bg-sys-blue text-white border-sys-blue'
                    : 'bg-surface-secondary text-label-primary border-separator hover:border-sys-blue hover:text-sys-blue'
                )}
              >
                {fp}
              </button>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );

  return (
    <div className="flex items-center gap-3">
      <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
        <Sparkles className="w-3.5 h-3.5" /> Sprint points
      </span>

      {currentAssignees.length > 1 ? (
        <div className="flex flex-wrap items-center gap-1.5 text-[13px] tabular-nums">
          {currentAssignees.map((a, idx) => (
            <React.Fragment key={a.user_id}>
              {idx > 0 && <span className="text-label-quaternary">|</span>}
              <div className="relative group/pt-mem inline-flex items-center">
                <button
                  type="button"
                  onClick={onOpenAssigneePicker}
                  className="px-1 py-0.5 rounded-md hover:bg-hover font-semibold text-label-primary cursor-pointer"
                >
                  {a.points || 0}
                </button>
                <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-0.5 rounded-md bg-label-primary text-surface text-[10.5px] font-medium whitespace-nowrap opacity-0 group-hover/pt-mem:opacity-100 transition-opacity duration-75 shadow-sm z-30">
                  {a.points || 0} ({(a.user_name || 'Member').split(' ')[0]})
                </span>
              </div>
            </React.Fragment>
          ))}
          {!activeSubtask && (subtasks.length > 0 || subtasksPointsTotal > 0) && (
            <>
              <span className="text-label-quaternary">|</span>
              <span className="px-1 py-0.5 rounded-md font-semibold text-label-primary" title="Subtask points">
                {subtasksPointsTotal}
              </span>
            </>
          )}
          <span className="ml-1 text-[12.5px] text-label-secondary">
            total :{' '}
            <strong
              key={
                !activeSubtask && (subtasks.length > 0 || subtasksPointsTotal > 0)
                  ? currentAssignees.reduce((s, a) => s + (a.points || 0), 0) + subtasksPointsTotal
                  : currentAssignees.reduce((s, a) => s + (a.points || 0), 0)
              }
              className="inline-block text-sys-blue font-semibold animate-badge-pop"
            >
              {!activeSubtask && (subtasks.length > 0 || subtasksPointsTotal > 0)
                ? currentAssignees.reduce((s, a) => s + (a.points || 0), 0) + subtasksPointsTotal
                : currentAssignees.reduce((s, a) => s + (a.points || 0), 0)}
            </strong>
          </span>
        </div>
      ) : activeSubtask ? (
        renderPopover(
          <button
            type="button"
            className="px-2 py-0.5 -ml-2 rounded-lg hover:bg-hover text-[13px] font-semibold tabular-nums text-label-primary cursor-pointer"
          >
            <span key={currentPoints} className="inline-block animate-badge-pop">
              {currentPoints} pts
            </span>
          </button>
        )
      ) : (
        <div className="flex flex-wrap items-center gap-1.5 text-[13px] tabular-nums">
          {renderPopover(
            <button
              type="button"
              className="px-1.5 py-0.5 -ml-1.5 rounded-md hover:bg-hover font-semibold text-label-primary cursor-pointer"
            >
              <span key={currentPoints} className="inline-block animate-badge-pop">
                {currentPoints}
              </span>
            </button>
          )}
          {(subtasks.length > 0 || subtasksPointsTotal > 0) && (
            <>
              <span className="text-label-quaternary">|</span>
              <span className="px-1 py-0.5 rounded-md font-semibold text-label-primary" title="Subtask points">
                {subtasksPointsTotal}
              </span>
              <span className="ml-1 text-[12.5px] text-label-secondary">
                total :{' '}
                <strong key={grandTotalPoints} className="inline-block text-sys-blue font-semibold animate-badge-pop">
                  {grandTotalPoints}
                </strong>
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
