import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, ChevronRight, Clock, CornerDownRight, GripVertical } from 'lucide-react';
import { getListItemMotion } from '@/config';
import {
  DateRangePicker,
  getTaskDateMeta,
  saveTaskDateMeta,
} from '@/components/shared';
import { getStatusMeta } from '@/lib/status';
import { cn } from '@/lib/utils';
import type { UserResponse } from '@/types';
import {
  InlineAssigneePicker,
  InlinePointsPicker,
  InlinePriorityPicker,
  InlineStatusPicker,
  RowActionsMenu,
} from './TaskQueuePickers';
import { StatusCircle } from './StatusCircle';
import type { TaskQueuePatch } from './types';

export interface TaskQueueRowProps {
  rowKey: string;
  taskId: number;
  subtaskId?: number;
  code?: string;
  title: string;
  status: string;
  priority?: string | null;
  dueDate?: string | null;
  points?: number;
  subtasksPoints?: number;
  productName?: string;
  daysStale?: number;
  assignees: { userId: number; name: string; profilePicture?: string }[];
  subtaskCount?: number;
  isExpanded?: boolean;
  isSubtask?: boolean;
  checked: boolean;
  isBreaking: boolean;
  isNewlyAdded: boolean;
  showProject: boolean;
  isUiUxRoom: boolean;
  roleStatuses: string[];
  users: UserResponse[];
  parentIdx: number;
  totalParentCount: number;
  draggingTaskId?: number | null;
  dropIndicatorIndex?: number | null;
  onToggleSelect: (checked: boolean) => void;
  onToggleExpand?: () => void;
  onSelect: () => void;
  onPatch: (patch: TaskQueuePatch) => void;
  onCopyLink: () => void;
  onDuplicate: () => void;
  onRequestDelete: () => void;
  onTaskDragStart?: (e: React.DragEvent<HTMLElement>, taskId: number) => void;
  onTaskDragEnd?: () => void;
  onTaskDragOver?: (e: React.DragEvent<HTMLElement>, insertIndex: number) => void;
  onTaskDrop?: (e: React.DragEvent<HTMLElement>, insertIndex: number) => void;
}

export const TaskQueueRow = React.memo(function TaskQueueRow({
  rowKey,
  taskId,
  subtaskId,
  code,
  title,
  status,
  priority,
  dueDate,
  points,
  subtasksPoints = 0,
  productName,
  daysStale,
  assignees,
  subtaskCount,
  isExpanded,
  isSubtask,
  checked,
  isBreaking,
  isNewlyAdded,
  showProject,
  isUiUxRoom,
  roleStatuses,
  users,
  parentIdx,
  totalParentCount,
  draggingTaskId,
  dropIndicatorIndex,
  onToggleSelect,
  onToggleExpand,
  onSelect,
  onPatch,
  onCopyLink,
  onDuplicate,
  onRequestDelete,
  onTaskDragStart,
  onTaskDragEnd,
  onTaskDragOver,
  onTaskDrop,
}: TaskQueueRowProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState(title);
  const [dateMetaTick, setDateMetaTick] = useState(0);

  const isStale = typeof daysStale === 'number' && daysStale >= 3;
  const isDraggable = !isSubtask && Boolean(onTaskDragStart);
  const showLineAbove = !isSubtask && parentIdx !== -1 && dropIndicatorIndex === parentIdx;
  const showLineBelow =
    !isSubtask && parentIdx === totalParentCount - 1 && dropIndicatorIndex === totalParentCount;

  const getPlacementIndex = (e: React.DragEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    return e.clientY < midY ? parentIdx : parentIdx + 1;
  };

  const commitRename = () => {
    const trimmed = renameDraft.trim();
    if (trimmed && trimmed !== title) {
      onPatch({ title: trimmed });
    }
    setIsRenaming(false);
  };

  void dateMetaTick;
  const dateEntityKey = subtaskId ? `sub-${taskId}-${subtaskId}` : `task-${taskId}`;
  const dateMeta = getTaskDateMeta(dateEntityKey);

  const cascadeMotion = getListItemMotion(isSubtask ? 0 : parentIdx);

  return (
    <motion.div
      layout="position"
      initial={cascadeMotion.initial}
      animate={cascadeMotion.animate}
      transition={{
        ...cascadeMotion.transition,
        layout: { type: 'spring', stiffness: 460, damping: 34, mass: 0.8 },
      }}
    >
      <div
        draggable={isDraggable}
        onDragStart={isDraggable ? (e) => onTaskDragStart?.(e, taskId) : undefined}
        onDragEnd={isDraggable ? () => onTaskDragEnd?.() : undefined}
        onDragOver={
          isDraggable && onTaskDragOver
            ? (e) => {
                e.preventDefault();
                e.stopPropagation();
                onTaskDragOver(e, getPlacementIndex(e));
              }
            : undefined
        }
        onDrop={
          isDraggable && onTaskDrop
            ? (e) => {
                e.preventDefault();
                e.stopPropagation();
                onTaskDrop(e, getPlacementIndex(e));
              }
            : undefined
        }
        className={cn(
          'group relative grid grid-cols-[minmax(0,1fr)_82px_84px_86px_58px_28px] items-center gap-2 px-3 py-2 hover:bg-hover transition-colors',
          isSubtask && 'bg-surface-secondary/30',
          checked && 'bg-active/50',
          isDraggable && 'cursor-grab active:cursor-grabbing',
          !isSubtask &&
            draggingTaskId === taskId &&
            'opacity-50 scale-[0.99] shadow-lg ring-1 ring-accent-amber/50 bg-surface-secondary/80',
          isBreaking && 'animate-task-break',
          isNewlyAdded && 'animate-task-slide-top'
        )}
      >
        {showLineAbove && (
          <div className="pointer-events-none absolute -top-[1.5px] inset-x-3 z-20 flex items-center">
            <div className="w-full led-drop-strip" />
          </div>
        )}
        {showLineBelow && (
          <div className="pointer-events-none absolute -bottom-[1.5px] inset-x-3 z-20 flex items-center">
            <div className="w-full led-drop-strip" />
          </div>
        )}

        {/* Name Column */}
        <div className={cn('flex items-center gap-1.5 min-w-0', isSubtask && 'pl-6')}>
          {isDraggable && (
            <span
              title="Drag untuk memindahkan posisi atau status task"
              className={cn(
                'inline-flex items-center justify-center w-3.5 h-4 text-label-tertiary hover:text-label-primary cursor-grab active:cursor-grabbing shrink-0 transition-opacity',
                draggingTaskId === taskId ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              )}
            >
              <GripVertical className="w-3.5 h-3.5" />
            </span>
          )}

          <input
            type="checkbox"
            aria-label={`Select ${title}`}
            checked={checked}
            onChange={(e) => onToggleSelect(e.target.checked)}
            className={cn(
              'w-3.5 h-3.5 rounded accent-sys-blue cursor-pointer shrink-0 transition-opacity',
              checked ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
            )}
          />

          {!isSubtask ? (
            <button
              type="button"
              title={subtaskCount ? (isExpanded ? 'Collapse subtasks' : 'Expand subtasks') : 'No subtasks'}
              disabled={!subtaskCount}
              onClick={onToggleExpand}
              className={cn(
                'w-4 h-4 rounded flex items-center justify-center shrink-0 transition-opacity',
                subtaskCount
                  ? 'text-label-tertiary hover:text-label-primary hover:bg-surface-secondary cursor-pointer opacity-70 group-hover:opacity-100'
                  : 'opacity-0 pointer-events-none'
              )}
            >
              {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          ) : (
            <span className="w-4 shrink-0" />
          )}

          <div className="relative shrink-0 flex items-center">
            {isSubtask ? (
              <span
                title="Status subtask otomatis mengikuti Main Task"
                className="p-1 rounded-md flex items-center justify-center cursor-default"
              >
                <StatusCircle status="backlog" />
              </span>
            ) : (
              <InlineStatusPicker
                status={status}
                roleStatuses={roleStatuses}
                isUiUxRoom={isUiUxRoom}
                onChange={(nextStatus) => onPatch({ status: nextStatus })}
              />
            )}
          </div>

          {isRenaming ? (
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {code && (
                <span className="font-mono-code text-[11px] font-medium text-label-tertiary shrink-0">
                  {code}
                </span>
              )}
              <input
                type="text"
                autoFocus
                aria-label="Rename task title"
                value={renameDraft}
                onChange={(e) => setRenameDraft(e.target.value)}
                onBlur={commitRename}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename();
                  else if (e.key === 'Escape') setIsRenaming(false);
                }}
                className="w-full bg-transparent text-[13px] font-medium text-label-primary focus:outline-none border-b border-sys-blue pb-0.5"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={onSelect}
              className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-none"
            >
              {code && (
                <span className="font-mono-code text-[11px] font-medium text-label-tertiary shrink-0">
                  {code}
                </span>
              )}
              <span className="text-[13px] font-medium text-label-primary truncate hover:text-sys-blue transition-colors">
                {title}
              </span>
            </button>
          )}

          {!isSubtask && typeof subtaskCount === 'number' && subtaskCount > 0 && (
            <button
              type="button"
              onClick={onToggleExpand}
              className="hidden sm:inline-flex items-center gap-0.5 text-[11px] text-label-tertiary hover:text-label-primary tabular-nums shrink-0 cursor-pointer"
              title={`${subtaskCount} subtasks`}
            >
              <CornerDownRight className="w-3 h-3" />
              {subtaskCount}
            </button>
          )}

          {!isSubtask && showProject && productName && (
            <span className="hidden sm:inline-flex items-center px-1.5 py-0.2 rounded text-[10.5px] font-semibold bg-sys-blue/12 text-sys-blue whitespace-nowrap shrink-0">
              {productName}
            </span>
          )}

          {!isSubtask && isStale && (
            <span className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10.5px] font-semibold bg-sys-orange/14 text-sys-orange tabular-nums whitespace-nowrap shrink-0">
              <Clock className="w-2.5 h-2.5" /> {daysStale}d
            </span>
          )}
        </div>

        {/* Assignee Column */}
        <div className="relative flex items-center justify-center">
          <InlineAssigneePicker
            assignees={assignees}
            users={users}
            onChange={(assigneeIds) => onPatch({ assigneeIds })}
          />
        </div>

        {/* Due Date Column */}
        <div className="relative flex items-center justify-center">
          <DateRangePicker
            variant="compact"
            startDate={dateMeta.startDate}
            dueDate={dueDate ? dueDate.slice(0, 10) : null}
            recurring={dateMeta.recurring}
            statusOptions={roleStatuses.map((st) => ({
              value: st,
              label: getStatusMeta(st).label,
            }))}
            onChange={({ startDate: nextStart, dueDate: nextDue }) => {
              saveTaskDateMeta(dateEntityKey, { ...dateMeta, startDate: nextStart });
              setDateMetaTick((v) => v + 1);
              const currentCleanDue = dueDate ? dueDate.slice(0, 10) : null;
              if (nextDue !== currentCleanDue) {
                onPatch({ due_date: nextDue });
              }
            }}
            onRecurringSave={(nextRec) => {
              saveTaskDateMeta(dateEntityKey, { ...dateMeta, recurring: nextRec });
              setDateMetaTick((v) => v + 1);
            }}
          />
        </div>

        {/* Priority Column */}
        <div className="relative flex items-center justify-end">
          <InlinePriorityPicker
            priority={priority}
            onChange={(nextPriority) => onPatch({ priority: nextPriority })}
          />
        </div>

        {/* Points Column */}
        <div className="relative flex items-center justify-end">
          <InlinePointsPicker
            points={points}
            subtasksPoints={subtasksPoints}
            isSubtask={isSubtask}
            onChange={(total_points) => onPatch({ total_points })}
          />
        </div>

        {/* Actions Column */}
        <div className="relative flex items-center justify-end" data-row-key={rowKey}>
          <RowActionsMenu
            title={title}
            onCopyLink={onCopyLink}
            onRename={() => {
              setRenameDraft(title);
              setIsRenaming(true);
            }}
            onDuplicate={onDuplicate}
            onDelete={onRequestDelete}
          />
        </div>
      </div>
    </motion.div>
  );
});
