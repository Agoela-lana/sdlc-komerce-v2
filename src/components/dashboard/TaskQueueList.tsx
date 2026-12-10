import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  CornerDownRight,
  Flag,
  GripVertical,
  Link2,
  MoreHorizontal,
  Pencil,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { DEFAULT_TASK_STATUSES, UIUX_TASK_STATUSES, getPriorityMeta, getStatusMeta } from '../../lib/status';
import type { UserResponse } from '../../types/api';
import {
  Avatar,
  Button,
  DateRangePicker,
  EmptyState,
  PriorityBadge,
  SheetModal,
  getTaskDateMeta,
  saveTaskDateMeta,
} from '../ui/Primitives';

export interface TaskQueueSubtask {
  id: number;
  subtaskCode?: string;
  title: string;
  status: string;
  priority?: string | null;
  dueDate?: string | null;
  points?: number;
  assignees: { userId: number; name: string; profilePicture?: string }[];
}

export interface TaskQueueItem {
  id: number;
  taskCode?: string;
  title: string;
  status: string;
  priority?: string | null;
  dueDate?: string | null;
  productName?: string;
  sprintTitle?: string;
  points?: number;
  daysStale?: number;
  isUrgent?: boolean;
  assignees: { userId: number; name: string; profilePicture?: string; roleName?: string }[];
  subtasks?: TaskQueueSubtask[];
}

type ActivePopover =
  | { kind: 'status'; taskId: number; subtaskId?: number }
  | { kind: 'assignee'; taskId: number; subtaskId?: number }
  | { kind: 'priority'; taskId: number; subtaskId?: number }
  | { kind: 'points'; taskId: number; subtaskId?: number }
  | { kind: 'actions'; taskId: number; subtaskId?: number }
  | null;

const PRIORITY_OPTIONS = ['urgent', 'high', 'normal', 'low'] as const;
const FIBONACCI_POINTS = [1, 2, 3, 5, 8, 13] as const;

function StatusCircle({ status, size = 14 }: { status: string; size?: number }) {
  const key = (status || 'backlog').toLowerCase().trim();
  const meta = getStatusMeta(status);
  const isNotStarted = key === 'backlog' || key === 'design request';
  const isDone = key === 'live' || key === 'completed' || key === 'complete task';

  if (isNotStarted) {
    return (
      <span
        style={{ width: size, height: size, borderColor: meta.dotColor }}
        className="inline-block rounded-full border-[1.75px] border-dashed shrink-0"
      />
    );
  }
  if (isDone) {
    return (
      <span
        style={{ width: size, height: size, backgroundColor: meta.dotColor }}
        className="inline-flex items-center justify-center rounded-full text-white shrink-0"
      >
        <Check className="w-2.5 h-2.5 stroke-[3]" />
      </span>
    );
  }
  return (
    <span
      style={{
        width: size,
        height: size,
        backgroundColor: meta.dotColor,
        boxShadow: `0 0 0 2px ${meta.dotColor}28`,
      }}
      className="inline-block rounded-full shrink-0"
    />
  );
}

export function TaskQueueList({
  tasks,
  users = [],
  isUiUxRoom = false,
  onSelectTask,
  onInlineUpdateTask,
  onInlineUpdateSubtask,
  onDuplicateTask,
  onDeleteTask,
  onCopyLink,
  selectedIds: controlledSelectedIds,
  onSelectedIdsChange,
  emptyTitle = 'Semua task bersih',
  emptyDescription = 'Tidak ada task aktif yang perlu tindakan saat ini.',
  emptyIllustration,
  emptyAction,
  showProject = true,
  scrollHeightClass = 'h-[396px]',
  onTaskDragStart,
  onTaskDragEnd,
  onTaskDragOver,
  onTaskDrop,
  draggingTaskId,
  dropIndicatorIndex,
}: {
  tasks: TaskQueueItem[];
  users?: UserResponse[];
  isUiUxRoom?: boolean;
  onSelectTask: (taskId: number, subtaskId?: number) => void;
  onInlineUpdateTask?: (
    taskId: number,
    patch: {
      title?: string;
      status?: string;
      priority?: string;
      due_date?: string | null;
      total_points?: number;
      assigneeIds?: number[];
    }
  ) => Promise<void> | void;
  onInlineUpdateSubtask?: (
    taskId: number,
    subtaskId: number,
    patch: {
      title?: string;
      status?: string;
      priority?: string;
      due_date?: string | null;
      total_points?: number;
      assigneeIds?: number[];
    }
  ) => Promise<void> | void;
  onDuplicateTask?: (taskId: number, subtaskId?: number) => Promise<void> | void;
  onDeleteTask?: (taskId: number, subtaskId?: number) => Promise<void> | void;
  onCopyLink?: (taskId: number) => void;
  selectedIds?: Record<string, boolean>;
  onSelectedIdsChange?: (next: Record<string, boolean>) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIllustration?: React.ReactNode;
  emptyAction?: React.ReactNode;
  showProject?: boolean;
  scrollHeightClass?: string;
  onTaskDragStart?: (e: React.DragEvent<HTMLElement>, taskId: number) => void;
  onTaskDragEnd?: () => void;
  onTaskDragOver?: (e: React.DragEvent<HTMLElement>, insertIndex: number) => void;
  onTaskDrop?: (e: React.DragEvent<HTMLElement>, insertIndex: number) => void;
  draggingTaskId?: number | null;
  dropIndicatorIndex?: number | null;
}) {
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [internalSelectedIds, setInternalSelectedIds] = useState<Record<string, boolean>>({});
  const selectedIds = controlledSelectedIds ?? internalSelectedIds;
  const setSelectedIds = (updater: (prev: Record<string, boolean>) => Record<string, boolean>) => {
    const next = updater(selectedIds);
    if (onSelectedIdsChange) onSelectedIdsChange(next);
    else setInternalSelectedIds(next);
  };
  const [popover, setPopover] = useState<ActivePopover>(null);
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFibUserId, setActiveFibUserId] = useState<number | null>(null);
  const [pointsDraft, setPointsDraft] = useState('');
  const [renamingRow, setRenamingRow] = useState<{ taskId: number; subtaskId?: number } | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<{ taskId: number; subtaskId?: number; title: string; code?: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [breakingRowKeys, setBreakingRowKeys] = useState<Record<string, boolean>>({});
  const [newTaskIds, setNewTaskIds] = useState<Record<number, boolean>>({});
  const seenTaskIdsRef = useRef<Set<number> | null>(null);

  useEffect(() => {
    const currentIds = tasks.map((t) => t.id);
    if (seenTaskIdsRef.current === null) {
      seenTaskIdsRef.current = new Set(currentIds);
      return;
    }
    const added = currentIds.filter((id) => !seenTaskIdsRef.current!.has(id));
    for (const id of currentIds) seenTaskIdsRef.current.add(id);
    if (added.length > 0) {
      setNewTaskIds((prev) => {
        const next = { ...prev };
        for (const id of added) next[id] = true;
        return next;
      });
      const timer = window.setTimeout(() => {
        setNewTaskIds((prev) => {
          const next = { ...prev };
          for (const id of added) delete next[id];
          return next;
        });
      }, 450);
      return () => window.clearTimeout(timer);
    }
  }, [tasks]);
  const [dateMetaTick, setDateMetaTick] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const roleStatuses = useMemo(
    () => (isUiUxRoom ? [...UIUX_TASK_STATUSES] : [...DEFAULT_TASK_STATUSES]),
    [isUiUxRoom]
  );

  useEffect(() => {
    if (!popover) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-taskqueue-popover]')) return;
      if (rootRef.current && !rootRef.current.contains(target)) {
        setPopover(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopover(null);
    };
    const onScrollOrResize = () => setPopover(null);
    const scroller = rootRef.current;
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onScrollOrResize);
    scroller?.addEventListener('scroll', onScrollOrResize, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onScrollOrResize);
      scroller?.removeEventListener('scroll', onScrollOrResize);
    };
  }, [popover]);

  const openPopover = (
    next: ActivePopover,
    triggerEl?: HTMLElement | null,
    align: 'left' | 'right' = 'left',
    estimatedHeight = 290,
    initialPoints?: number
  ) => {
    setSearchTerm('');
    if (typeof initialPoints === 'number') setPointsDraft(String(initialPoints));
    const isSame =
      popover &&
      next &&
      popover.kind === next.kind &&
      popover.taskId === next.taskId &&
      popover.subtaskId === next.subtaskId;
    if (isSame) {
      setPopover(null);
      return;
    }

    if (triggerEl) {
      const rect = triggerEl.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

      const style: React.CSSProperties = {
        position: 'fixed',
        zIndex: 60,
        ...(openUpward
          ? { bottom: Math.max(12, window.innerHeight - rect.top + 6) }
          : { top: Math.min(window.innerHeight - 12, rect.bottom + 6) }),
        ...(align === 'left'
          ? { left: Math.max(12, rect.left) }
          : { right: Math.max(12, window.innerWidth - rect.right) }),
      };
      setPopoverStyle(style);
    }

    setPopover(next);
  };

  const applyPatch = (
    taskId: number,
    subtaskId: number | undefined,
    patch: {
      title?: string;
      status?: string;
      priority?: string;
      due_date?: string | null;
      total_points?: number;
      assigneeIds?: number[];
    }
  ) => {
    if (subtaskId) {
      onInlineUpdateSubtask?.(taskId, subtaskId, patch);
    } else {
      onInlineUpdateTask?.(taskId, patch);
    }
  };

  if (tasks.length === 0) {
    return (
      <div className={cn('px-5 flex items-center justify-center', scrollHeightClass)}>
        <EmptyState
          borderless
          illustration={emptyIllustration}
          icon={emptyIllustration ? undefined : <CheckCircle2 className="w-6 h-6 text-[var(--sys-green)]" />}
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      </div>
    );
  }

  const renderInlineRow = ({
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
  }: {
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
  }) => {
    const meta = getStatusMeta(status);
    const isStale = typeof daysStale === 'number' && daysStale >= 3;
    const checked = Boolean(selectedIds[rowKey]);

    const isStatusOpen = popover?.kind === 'status' && popover.taskId === taskId && popover.subtaskId === subtaskId;
    const isAssigneeOpen = popover?.kind === 'assignee' && popover.taskId === taskId && popover.subtaskId === subtaskId;
    const isPriorityOpen = popover?.kind === 'priority' && popover.taskId === taskId && popover.subtaskId === subtaskId;
    const isPointsOpen = popover?.kind === 'points' && popover.taskId === taskId && popover.subtaskId === subtaskId;
    const isActionsOpen = popover?.kind === 'actions' && popover.taskId === taskId && popover.subtaskId === subtaskId;
    const isRenaming = renamingRow?.taskId === taskId && renamingRow?.subtaskId === subtaskId;

    const filteredStatuses = roleStatuses.filter((s) =>
      getStatusMeta(s).label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const filteredUsers = users.filter(
      (u) =>
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.role_name || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const assignedIdSet = new Set(assignees.map((a) => a.userId));

    const isDraggable = !isSubtask && Boolean(onTaskDragStart);
    const parentIdx = !isSubtask ? tasks.findIndex((t) => t.id === taskId) : -1;
    const showLineAbove = !isSubtask && parentIdx !== -1 && dropIndicatorIndex === parentIdx;
    const showLineBelow =
      !isSubtask && parentIdx === tasks.length - 1 && dropIndicatorIndex === tasks.length;

    const getPlacementIndex = (e: React.DragEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      return e.clientY < midY ? parentIdx : parentIdx + 1;
    };

    const isBreaking = Boolean(breakingRowKeys[rowKey]);
    const isNewlyAdded = !isSubtask && Boolean(newTaskIds[taskId]);

    return (
      <motion.div
        key={rowKey}
        layout="position"
        transition={{ type: 'spring', stiffness: 460, damping: 34, mass: 0.8 }}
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
          'group relative grid grid-cols-[minmax(0,1fr)_82px_84px_86px_58px_28px] items-center gap-2 px-3 py-2 hover:bg-[var(--bg-hover)] transition-colors',
          isSubtask && 'bg-[var(--bg-surface-secondary)]/30',
          checked && 'bg-[var(--bg-active)]/50',
          isDraggable && 'cursor-grab active:cursor-grabbing',
          !isSubtask && draggingTaskId === taskId && 'opacity-50 scale-[0.99] shadow-lg ring-1 ring-[var(--accent-amber)]/50 bg-[var(--bg-surface-secondary)]/80',
          isBreaking && 'animate-task-break',
          isNewlyAdded && 'animate-task-slide-top'
        )}
      >
        {/* LED Strip Drop Indicator (Expands from Center — Above) */}
        {showLineAbove && (
          <div className="pointer-events-none absolute -top-[1.5px] inset-x-3 z-20 flex items-center">
            <div className="w-full led-drop-strip" />
          </div>
        )}
        {/* LED Strip Drop Indicator (Expands from Center — Below Last Row) */}
        {showLineBelow && (
          <div className="pointer-events-none absolute -bottom-[1.5px] inset-x-3 z-20 flex items-center">
            <div className="w-full led-drop-strip" />
          </div>
        )}
        {/* ── NAME COLUMN: 6-Dot Drag Handle + Hover Checkbox + Expand Subtasks + Status Circle + Title ── */}
        <div className={cn('flex items-center gap-1.5 min-w-0', isSubtask && 'pl-6')}>
          {/* 6-Dot Drag Handle (left of checkbox, shown on hover/dragging) */}
          {isDraggable && (
            <span
              title="Drag untuk memindahkan posisi atau status task"
              className={cn(
                'inline-flex items-center justify-center w-3.5 h-4 text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-grab active:cursor-grabbing shrink-0 transition-opacity',
                draggingTaskId === taskId ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              )}
            >
              <GripVertical className="w-3.5 h-3.5" />
            </span>
          )}

          {/* Hover Checkbox */}
          <input
            type="checkbox"
            aria-label={`Select ${title}`}
            checked={checked}
            onChange={(e) =>
              setSelectedIds((prev) => ({ ...prev, [rowKey]: e.target.checked }))
            }
            className={cn(
              'w-3.5 h-3.5 rounded accent-[var(--sys-blue)] cursor-pointer shrink-0 transition-opacity',
              checked ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
            )}
          />

          {/* Expand Subtasks Toggle (shown on hover or when expanded/has subtasks) */}
          {!isSubtask ? (
            <button
              type="button"
              title={subtaskCount ? (isExpanded ? 'Collapse subtasks' : 'Expand subtasks') : 'No subtasks'}
              disabled={!subtaskCount}
              onClick={() =>
                setExpandedIds((prev) => ({ ...prev, [taskId]: !prev[taskId] }))
              }
              className={cn(
                'w-4 h-4 rounded flex items-center justify-center shrink-0 transition-opacity',
                subtaskCount
                  ? 'text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer opacity-70 group-hover:opacity-100'
                  : 'opacity-0 pointer-events-none'
              )}
            >
              {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          ) : (
            <span className="w-4 shrink-0" />
          )}

          {/* Role-Aware Status Circle (Subtask always displays read-only backlog dashed icon) */}
          <div className="relative shrink-0 flex items-center">
            {isSubtask ? (
              <span
                title="Status subtask otomatis mengikuti Main Task"
                className="p-1 rounded-md flex items-center justify-center cursor-default"
              >
                <StatusCircle status="backlog" />
              </span>
            ) : (
              <button
                type="button"
                title={`Status: ${meta.label} (klik untuk ubah)`}
                onClick={(e) => openPopover({ kind: 'status', taskId, subtaskId }, e.currentTarget, 'left', 300)}
                className="p-1 rounded-md hover:bg-[var(--bg-surface-secondary)] cursor-pointer flex items-center justify-center"
              >
                <StatusCircle status={status} />
              </button>
            )}

            {!isSubtask && isStatusOpen && (
              <div
                style={popoverStyle}
                className="w-[230px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-2 space-y-1.5"
              >
                <div className="relative flex items-center">
                  <Search className="w-3.5 h-3.5 text-[var(--label-tertiary)] absolute left-2.5 pointer-events-none" />
                  <input
                    type="text"
                    autoFocus
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search status…"
                    className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12px] text-[var(--label-primary)] focus:outline-none focus:border-[var(--sys-blue)]"
                  />
                </div>
                <div className="px-1.5 pt-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                  {isUiUxRoom ? 'UI/UX Room Statuses' : 'Workflow Statuses'}
                </div>
                <div className="max-h-[210px] overflow-y-auto space-y-0.5">
                  {filteredStatuses.map((s) => {
                    const m = getStatusMeta(s);
                    const active = s.toLowerCase() === status.toLowerCase();
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          applyPatch(taskId, subtaskId, { status: s });
                          setPopover(null);
                        }}
                        className={cn(
                          'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer transition-colors',
                          active
                            ? 'bg-[var(--bg-active)] text-[var(--sys-blue)] font-medium'
                            : 'text-[var(--label-primary)] hover:bg-[var(--bg-hover)]'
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
              </div>
            )}
          </div>

          {/* Clickable Task Code & Title (or borderless inline Rename input) */}
          {isRenaming ? (
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {code && (
                <span className="font-mono-code text-[11px] font-medium text-[var(--label-tertiary)] shrink-0">
                  {code}
                </span>
              )}
              <input
                type="text"
                autoFocus
                aria-label="Rename task title"
                value={renameDraft}
                onChange={(e) => setRenameDraft(e.target.value)}
                onBlur={() => {
                  const trimmed = renameDraft.trim();
                  if (trimmed && trimmed !== title) {
                    applyPatch(taskId, subtaskId, { title: trimmed });
                  }
                  setRenamingRow(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const trimmed = renameDraft.trim();
                    if (trimmed && trimmed !== title) {
                      applyPatch(taskId, subtaskId, { title: trimmed });
                    }
                    setRenamingRow(null);
                  } else if (e.key === 'Escape') {
                    setRenamingRow(null);
                  }
                }}
                className="w-full bg-transparent text-[13px] font-medium text-[var(--label-primary)] focus:outline-none border-b border-[var(--sys-blue)] pb-0.5"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSelectTask(taskId, subtaskId)}
              className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-none"
            >
              {code && (
                <span className="font-mono-code text-[11px] font-medium text-[var(--label-tertiary)] shrink-0">
                  {code}
                </span>
              )}
              <span className="text-[13px] font-medium text-[var(--label-primary)] truncate hover:text-[var(--sys-blue)] transition-colors">
                {title}
              </span>
            </button>
          )}

          {/* Subtask count pill */}
          {!isSubtask && typeof subtaskCount === 'number' && subtaskCount > 0 && (
            <button
              type="button"
              onClick={() => setExpandedIds((prev) => ({ ...prev, [taskId]: !prev[taskId] }))}
              className="hidden sm:inline-flex items-center gap-0.5 text-[11px] text-[var(--label-tertiary)] hover:text-[var(--label-primary)] tabular-nums shrink-0 cursor-pointer"
              title={`${subtaskCount} subtasks`}
            >
              <CornerDownRight className="w-3 h-3" />
              {subtaskCount}
            </button>
          )}

          {/* Product Tag Pill */}
          {!isSubtask && showProject && productName && (
            <span className="hidden sm:inline-flex items-center px-1.5 py-0.2 rounded text-[10.5px] font-semibold bg-[var(--sys-blue)]/12 text-[var(--sys-blue)] whitespace-nowrap shrink-0">
              {productName}
            </span>
          )}

          {/* Stale indicator */}
          {!isSubtask && isStale && (
            <span className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10.5px] font-semibold bg-[var(--sys-orange)]/14 text-[var(--sys-orange)] tabular-nums whitespace-nowrap shrink-0">
              <Clock className="w-2.5 h-2.5" /> {daysStale}d
            </span>
          )}
        </div>

        {/* ── ASSIGNEE COLUMN (Inline Editable Picker) ── */}
        <div className="relative flex items-center justify-center">
          <button
            type="button"
            title="Ubah Assignee"
            onClick={(e) => openPopover({ kind: 'assignee', taskId, subtaskId }, e.currentTarget, 'right', 270)}
            className="px-1.5 py-1 rounded-lg hover:bg-[var(--bg-surface-secondary)] cursor-pointer flex items-center justify-center min-w-[36px]"
          >
            {assignees.length > 0 ? (
              <div className="flex -space-x-1.5 items-center">
                {assignees.slice(0, 2).map((a) => (
                  <Avatar
                    key={a.userId}
                    name={a.name}
                    src={a.profilePicture}
                    size="xs"
                    className="ring-2 ring-[var(--bg-surface)]"
                  />
                ))}
                {assignees.length > 2 && (
                  <span className="w-6 h-6 rounded-full border border-dashed border-[var(--label-tertiary)] bg-[var(--bg-surface-secondary)] text-[10px] font-semibold text-[var(--label-secondary)] flex items-center justify-center ring-2 ring-[var(--bg-surface)] tabular-nums">
                    +{assignees.length - 2}
                  </span>
                )}
              </div>
            ) : (
              <UserPlus className="w-3.5 h-3.5 text-[var(--label-quaternary)] hover:text-[var(--label-secondary)]" />
            )}
          </button>

          {isAssigneeOpen &&
            createPortal(
              <div
                data-taskqueue-popover
                style={popoverStyle}
                className="w-[245px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-2 space-y-1.5"
              >
                <div className="flex items-center justify-between px-1.5 py-1 rounded-lg bg-[var(--bg-surface-secondary)] text-[11px] text-[var(--label-secondary)]">
                  <span>Points Preview</span>
                  <span className="font-semibold text-[var(--label-primary)] tabular-nums">
                    {(points || 0) + subtasksPoints} pts
                    {assignees.length > 0 && ` · ~${Math.round((((points || 0) + subtasksPoints) / assignees.length) * 10) / 10}/org`}
                  </span>
                </div>
                <div className="relative flex items-center">
                  <Search className="w-3.5 h-3.5 text-[var(--label-tertiary)] absolute left-2.5 pointer-events-none" />
                  <input
                    type="text"
                    autoFocus
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search people…"
                    className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12px] text-[var(--label-primary)] focus:outline-none focus:border-[var(--sys-blue)]"
                  />
                </div>
                <div className="max-h-[220px] overflow-y-auto space-y-0.5">
                  {filteredUsers.length === 0 ? (
                    <p className="text-[12px] text-[var(--label-tertiary)] text-center py-3">
                      No members found
                    </p>
                  ) : (
                    [...filteredUsers]
                      .sort((a, b) => Number(assignedIdSet.has(b.id)) - Number(assignedIdSet.has(a.id)))
                      .map((u) => {
                        const assigned = assignedIdSet.has(u.id);
                        const perMemberPts =
                          assigned && assignees.length > 0
                            ? Math.round((((points || 0) + subtasksPoints) / assignees.length) * 10) / 10
                            : 0;
                        const isFibOpen = activeFibUserId === u.id;
                        return (
                          <div key={u.id} className="space-y-1">
                            <button
                              type="button"
                              onClick={() => {
                                const nextIds = assigned
                                  ? Array.from(assignedIdSet).filter((id) => id !== u.id)
                                  : [...Array.from(assignedIdSet), u.id];
                                if (assigned && isFibOpen) setActiveFibUserId(null);
                                applyPatch(taskId, subtaskId, { assigneeIds: nextIds });
                              }}
                              className={cn(
                                'w-full px-2 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 cursor-pointer transition-colors',
                                assigned
                                  ? 'bg-[var(--bg-active)] text-[var(--sys-blue)]'
                                  : 'hover:bg-[var(--bg-hover)] text-[var(--label-primary)]'
                              )}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Avatar name={u.name} src={u.profile_picture} size="xs" />
                                <div className="min-w-0">
                                  <p className="text-[12.5px] font-medium truncate leading-tight">{u.name}</p>
                                  <p className="text-[10.5px] text-[var(--label-tertiary)] truncate">{u.role_name}</p>
                                </div>
                              </div>
                              {assigned && (
                                <span
                                  role="button"
                                  tabIndex={0}
                                  title="Ubah point (Fibonacci)"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveFibUserId(isFibOpen ? null : u.id);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setActiveFibUserId(isFibOpen ? null : u.id);
                                    }
                                  }}
                                  className="px-1.5 py-0.5 rounded-md bg-[var(--sys-blue)]/15 hover:bg-[var(--sys-blue)]/25 text-[11px] font-semibold text-[var(--sys-blue)] tabular-nums shrink-0"
                                >
                                  {perMemberPts} pts
                                </span>
                              )}
                            </button>
                            {assigned && isFibOpen && (
                              <div className="flex items-center gap-1 px-2 pb-1 flex-wrap">
                                {[1, 2, 3, 5, 8, 13, 21].map((fp) => {
                                  const active = (points || 0) === fp;
                                  return (
                                    <button
                                      key={fp}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        applyPatch(taskId, subtaskId, { total_points: fp });
                                        setActiveFibUserId(null);
                                      }}
                                      className={cn(
                                        'px-1.5 py-0.5 rounded text-[10.5px] font-semibold tabular-nums cursor-pointer transition-colors',
                                        active
                                          ? 'bg-[var(--sys-blue)] text-white'
                                          : 'bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-hover)] text-[var(--label-secondary)]'
                                      )}
                                    >
                                      {fp}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })
                  )}
                </div>
              </div>,
              document.body
            )}
        </div>

        {/* ── DUE DATE COLUMN (ClickUp-style Start -> Due + Recurring Popover) ── */}
        <div className="relative flex items-center justify-center">
          {(() => {
            void dateMetaTick;
            const dateEntityKey = subtaskId ? `sub-${taskId}-${subtaskId}` : `task-${taskId}`;
            const dateMeta = getTaskDateMeta(dateEntityKey);
            return (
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
                    applyPatch(taskId, subtaskId, { due_date: nextDue });
                  }
                }}
                onRecurringSave={(nextRec) => {
                  saveTaskDateMeta(dateEntityKey, { ...dateMeta, recurring: nextRec });
                  setDateMetaTick((v) => v + 1);
                }}
              />
            );
          })()}
        </div>

        {/* ── PRIORITY COLUMN (Inline Priority Picker Popover) ── */}
        <div className="relative flex items-center justify-end">
          <button
            type="button"
            title="Ubah Priority"
            onClick={(e) => openPopover({ kind: 'priority', taskId, subtaskId }, e.currentTarget, 'right', 175)}
            className="px-1 py-0.5 rounded-lg hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
          >
            {priority ? (
              <PriorityBadge priority={priority} />
            ) : (
              <Flag className="w-3.5 h-3.5 text-[var(--label-quaternary)] hover:text-[var(--label-secondary)]" />
            )}
          </button>

          {isPriorityOpen && (
            <div
              style={popoverStyle}
              className="w-[160px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1.5 space-y-0.5"
            >
              {PRIORITY_OPTIONS.map((p) => {
                const pm = getPriorityMeta(p);
                const active = (priority || '').toLowerCase() === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      applyPatch(taskId, subtaskId, { priority: p });
                      setPopover(null);
                    }}
                    className={cn(
                      'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer',
                      active
                        ? 'bg-[var(--bg-active)] text-[var(--sys-blue)] font-medium'
                        : 'hover:bg-[var(--bg-hover)] text-[var(--label-primary)]'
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
            </div>
          )}
        </div>

        {/* ── POINTS COLUMN (Fibonacci 1-13 Popover) ── */}
        <div className="relative flex items-center justify-end">
          <button
            type="button"
            title={
              !isSubtask && subtasksPoints > 0
                ? `Main: ${points || 0} pts · Subtasks: ${subtasksPoints} pts · Total: ${(points || 0) + subtasksPoints} pts`
                : 'Ubah Points (Fibonacci max 13)'
            }
            onClick={(e) => openPopover({ kind: 'points', taskId, subtaskId }, e.currentTarget, 'right', 135, points || 0)}
            className="px-1.5 py-1 rounded-lg hover:bg-[var(--bg-surface-secondary)] text-right text-[12px] text-[var(--label-secondary)] tabular-nums cursor-pointer"
          >
            {!isSubtask && subtasksPoints > 0
              ? `${(points || 0) + subtasksPoints} pts`
              : typeof points === 'number' && points > 0
                ? `${points} pts`
                : '—'}
          </button>

          {isPointsOpen && (
            <div
              style={popoverStyle}
              className="w-[216px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl p-2 space-y-2"
            >
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] px-0.5">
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
                        applyPatch(taskId, subtaskId, { total_points: fp });
                        setPopover(null);
                      }}
                      className={cn(
                        'h-7 rounded-lg text-[12px] font-semibold tabular-nums cursor-pointer transition-colors border',
                        active
                          ? 'bg-[var(--sys-blue)] text-white border-[var(--sys-blue)]'
                          : 'bg-[var(--bg-surface-secondary)] text-[var(--label-primary)] border-[var(--separator)] hover:border-[var(--sys-blue)] hover:text-[var(--sys-blue)]'
                      )}
                    >
                      {fp}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── ROW ACTIONS COLUMN (⋯ appears on hover) ── */}
        <div className="relative flex items-center justify-end">
          <button
            type="button"
            aria-label={`Actions for ${title}`}
            title="Actions"
            onClick={(e) => openPopover({ kind: 'actions', taskId, subtaskId }, e.currentTarget, 'right', 190)}
            className={cn(
              'w-6 h-6 rounded-md flex items-center justify-center text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer transition-opacity',
              isActionsOpen ? 'opacity-100 bg-[var(--bg-surface-secondary)] text-[var(--label-primary)]' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
            )}
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>

          {isActionsOpen &&
            createPortal(
              <div
                data-taskqueue-popover
                style={popoverStyle}
                className="w-[190px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl overflow-hidden py-1"
              >
                {/* Top Header Bar: Copy link */}
                <button
                  type="button"
                  onClick={() => {
                    onCopyLink?.(taskId);
                    setPopover(null);
                  }}
                  className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[var(--label-primary)] hover:bg-[var(--bg-hover)] flex items-center justify-center gap-1.5 border-b border-[var(--separator)] cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5 text-[var(--label-secondary)]" />
                  <span>Copy link</span>
                </button>

                <div className="p-1 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setRenameDraft(title);
                      setRenamingRow({ taskId, subtaskId });
                      setPopover(null);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] text-[var(--label-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[var(--label-secondary)]" />
                    <span>Rename</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onDuplicateTask?.(taskId, subtaskId);
                      setPopover(null);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] text-[var(--label-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-[var(--label-secondary)]" />
                    <span>Duplicate</span>
                  </button>

                  <div className="my-1 border-t border-[var(--separator)]" />
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteConfirm({ taskId, subtaskId, title, code });
                      setPopover(null);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] text-[var(--sys-red)] hover:bg-[var(--sys-red)]/10 flex items-center gap-2 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>,
              document.body
            )}
        </div>
        </div>
      </motion.div>
    );
  };

  const allTaskKeys = tasks.map((t) => `task-${t.id}`);
  const selectedTaskCount = allTaskKeys.filter((k) => Boolean(selectedIds[k])).length;
  const allTasksSelected = allTaskKeys.length > 0 && selectedTaskCount === allTaskKeys.length;
  const someTasksSelected = selectedTaskCount > 0 && !allTasksSelected;

  const toggleSelectAll = () => {
    if (allTasksSelected) {
      setSelectedIds(() => ({}));
    } else {
      setSelectedIds(() => {
        const next: Record<string, boolean> = {};
        for (const k of allTaskKeys) next[k] = true;
        return next;
      });
    }
  };

  return (
    <>
      <div ref={rootRef} className={cn('overflow-y-auto', scrollHeightClass)}>
        {/* Sticky ClickUp-style Column Header with Bulk Select-All Checkbox */}
        <div className="sticky top-0 z-10 grid grid-cols-[minmax(0,1fr)_82px_84px_86px_58px_28px] items-center gap-2 px-3 py-2 bg-[var(--bg-surface)]/95 backdrop-blur-xs border-b border-[var(--separator)] text-[11px] font-semibold text-[var(--label-tertiary)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={allTasksSelected ? 'Unselect all tasks' : 'Select all tasks'}
              onClick={toggleSelectAll}
              className={cn(
                'w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors cursor-pointer shrink-0',
                allTasksSelected || someTasksSelected
                  ? 'bg-[var(--sys-blue)] border-[var(--sys-blue)] text-white'
                  : 'border-[var(--separator-strong)] hover:border-[var(--sys-blue)] bg-transparent'
              )}
            >
              {allTasksSelected ? (
                <Check className="w-2.5 h-2.5 stroke-[3]" />
              ) : someTasksSelected ? (
                <span className="w-2 h-[2px] rounded-full bg-white" />
              ) : null}
            </button>
            <span>Name</span>
          </div>
          <span className="text-center">Assignee</span>
          <span className="text-center">Due date</span>
          <span className="text-right">Priority</span>
          <span className="text-right">Points</span>
          <span aria-hidden="true" />
        </div>

      {/* ClickUp Rows + Expandable Subtasks */}
      <div className="divide-y divide-[var(--separator)]/60">
        {tasks.map((task) => {
          const isExpanded = Boolean(expandedIds[task.id]);
          const subtasks = task.subtasks || [];

          return (
            <React.Fragment key={task.id}>
              {renderInlineRow({
                rowKey: `task-${task.id}`,
                taskId: task.id,
                code: task.taskCode,
                title: task.title,
                status: task.status,
                priority: task.priority,
                dueDate: task.dueDate,
                points: task.points,
                subtasksPoints: subtasks.reduce((sum, s) => sum + (s.points || 0), 0),
                productName: task.productName,
                daysStale: task.daysStale,
                assignees: task.assignees,
                subtaskCount: subtasks.length,
                isExpanded,
              })}

              {isExpanded &&
                subtasks.map((sub) =>
                  renderInlineRow({
                    rowKey: `sub-${task.id}-${sub.id}`,
                    taskId: task.id,
                    subtaskId: sub.id,
                    code: sub.subtaskCode,
                    title: sub.title,
                    status: sub.status,
                    priority: sub.priority,
                    dueDate: sub.dueDate,
                    points: sub.points,
                    assignees: sub.assignees,
                    isSubtask: true,
                  })
                )}
            </React.Fragment>
          );
        })}
      </div>
    </div>

    {/* Confirm Delete Task Popup (Reuses SheetModal with bounce open/close) */}
    <SheetModal
      open={Boolean(deleteConfirm)}
      onClose={() => {
        if (!deleting) setDeleteConfirm(null);
      }}
      title="Delete Task"
      subtitle={deleteConfirm?.code ? `${deleteConfirm.code} · Tindakan ini tidak dapat dibatalkan.` : 'Tindakan ini tidak dapat dibatalkan.'}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <p className="text-[13.5px] text-[var(--label-secondary)] leading-relaxed">
          Apakah kamu yakin ingin menghapus task{' '}
          <strong className="text-[var(--label-primary)]">{deleteConfirm?.title}</strong>?
        </p>
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--separator)]">
          <Button
            type="button"
            variant="secondary"
            disabled={deleting}
            onClick={() => setDeleteConfirm(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            loading={deleting}
            onClick={async () => {
              if (!deleteConfirm) return;
              const target = deleteConfirm;
              const rowKey = target.subtaskId
                ? `sub-${target.taskId}-${target.subtaskId}`
                : `task-${target.taskId}`;
              setDeleteConfirm(null);
              setBreakingRowKeys((prev) => ({ ...prev, [rowKey]: true }));
              await new Promise((r) => window.setTimeout(r, 320));
              setDeleting(true);
              try {
                await onDeleteTask?.(target.taskId, target.subtaskId);
              } finally {
                setDeleting(false);
                setBreakingRowKeys((prev) => {
                  const next = { ...prev };
                  delete next[rowKey];
                  return next;
                });
              }
            }}
          >
            Delete
          </Button>
        </div>
      </div>
    </SheetModal>
  </>
  );
}
