import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, CheckCircle2 } from 'lucide-react';
import { accordionVariants } from '@/config';
import { EmptyState } from '@/components/shared';
import { useConfirm } from '@/context/ConfirmContext';
import { DEFAULT_TASK_STATUSES, MARKETING_TASK_STATUSES, UIUX_TASK_STATUSES } from '@/lib/status';
import { cn } from '@/lib/utils';
import { TaskQueueRow } from './TaskQueueRow';
import type { TaskQueueListProps, TaskQueuePatch } from './types';

export function TaskQueueList({
  tasks,
  users = [],
  isUiUxRoom = false,
  isMarketingMode = false,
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
}: TaskQueueListProps) {
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [internalSelectedIds, setInternalSelectedIds] = useState<Record<string, boolean>>({});
  const selectedIds = controlledSelectedIds ?? internalSelectedIds;
  const setSelectedIds = (updater: (prev: Record<string, boolean>) => Record<string, boolean>) => {
    const next = updater(selectedIds);
    if (onSelectedIdsChange) onSelectedIdsChange(next);
    else setInternalSelectedIds(next);
  };

  const confirm = useConfirm();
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

  const roleStatuses = useMemo(
    () =>
      isMarketingMode
        ? [...MARKETING_TASK_STATUSES]
        : isUiUxRoom
          ? [...UIUX_TASK_STATUSES]
          : [...DEFAULT_TASK_STATUSES],
    [isMarketingMode, isUiUxRoom]
  );

  const applyPatch = (taskId: number, subtaskId: number | undefined, patch: TaskQueuePatch) => {
    if (subtaskId) onInlineUpdateSubtask?.(taskId, subtaskId, patch);
    else onInlineUpdateTask?.(taskId, patch);
  };

  if (tasks.length === 0) {
    return (
      <div className={cn('px-5 flex items-center justify-center', scrollHeightClass)}>
        <EmptyState
          borderless
          illustration={emptyIllustration}
          icon={
            emptyIllustration ? undefined : (
              <CheckCircle2 className="w-6 h-6 text-sys-green" />
            )
          }
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      </div>
    );
  }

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

  const requestDelete = async (target: {
    taskId: number;
    subtaskId?: number;
    title: string;
    code?: string;
  }) => {
    const rowKey = target.subtaskId
      ? `sub-${target.taskId}-${target.subtaskId}`
      : `task-${target.taskId}`;

    await confirm({
      title: 'Hapus Task?',
      description: `Apakah kamu yakin ingin menghapus task "${target.title}"? ${
        target.code ? `(${target.code}) ` : ''
      }`,
      confirmLabel: 'Hapus',
      destructive: true,
      onConfirm: async () => {
        setBreakingRowKeys((prev) => ({ ...prev, [rowKey]: true }));
        await new Promise((r) => window.setTimeout(r, 320));
        try {
          await onDeleteTask?.(target.taskId, target.subtaskId);
        } finally {
          setBreakingRowKeys((prev) => {
            const next = { ...prev };
            delete next[rowKey];
            return next;
          });
        }
      },
      onUndo: () => {
        setBreakingRowKeys((prev) => {
          const next = { ...prev };
          delete next[rowKey];
          return next;
        });
      },
    });
  };

  return (
    <>
      <div className={cn('overflow-y-auto overflow-x-auto', scrollHeightClass)}>
        <div className="min-w-[640px]">
        <div className="sticky top-0 z-10 grid grid-cols-[minmax(0,1fr)_82px_84px_86px_58px_28px] items-center gap-2 px-3 py-2 bg-surface/95 backdrop-blur-xs border-b border-separator text-[11px] font-semibold text-label-tertiary">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={allTasksSelected ? 'Unselect all tasks' : 'Select all tasks'}
              onClick={toggleSelectAll}
              className={cn(
                'w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors cursor-pointer shrink-0',
                allTasksSelected || someTasksSelected
                  ? 'bg-sys-blue border-sys-blue text-white'
                  : 'border-separator-strong hover:border-sys-blue bg-transparent'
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

        <div className="divide-y divide-separator/60">
          {tasks.map((task, idx) => {
            const isExpanded = Boolean(expandedIds[task.id]);
            const subtasks = task.subtasks || [];
            const parentKey = `task-${task.id}`;

            return (
              <React.Fragment key={task.id}>
                <TaskQueueRow
                  rowKey={parentKey}
                  taskId={task.id}
                  code={task.taskCode}
                  title={task.title}
                  status={task.status}
                  priority={task.priority}
                  dueDate={task.dueDate}
                  points={task.points}
                  subtasksPoints={subtasks.reduce((sum, s) => sum + (s.points || 0), 0)}
                  productName={task.productName}
                  daysStale={task.daysStale}
                  assignees={task.assignees}
                  subtaskCount={subtasks.length}
                  isExpanded={isExpanded}
                  checked={Boolean(selectedIds[parentKey])}
                  isBreaking={Boolean(breakingRowKeys[parentKey])}
                  isNewlyAdded={Boolean(newTaskIds[task.id])}
                  showProject={showProject}
                  isUiUxRoom={isUiUxRoom}
                  roleStatuses={roleStatuses}
                  users={users}
                  parentIdx={idx}
                  totalParentCount={tasks.length}
                  draggingTaskId={draggingTaskId}
                  dropIndicatorIndex={dropIndicatorIndex}
                  onToggleSelect={(c) => setSelectedIds((prev) => ({ ...prev, [parentKey]: c }))}
                  onToggleExpand={() =>
                    setExpandedIds((prev) => ({ ...prev, [task.id]: !prev[task.id] }))
                  }
                  onSelect={() => onSelectTask(task.id)}
                  onPatch={(patch) => applyPatch(task.id, undefined, patch)}
                  onCopyLink={() => onCopyLink?.(task.id)}
                  onDuplicate={() => void onDuplicateTask?.(task.id)}
                  onRequestDelete={() =>
                    void requestDelete({ taskId: task.id, title: task.title, code: task.taskCode })
                  }
                  onTaskDragStart={onTaskDragStart}
                  onTaskDragEnd={onTaskDragEnd}
                  onTaskDragOver={onTaskDragOver}
                  onTaskDrop={onTaskDrop}
                />

                <AnimatePresence initial={false}>
                  {isExpanded && subtasks.length > 0 && (
                    <motion.div
                      key={`subs-${task.id}`}
                      variants={accordionVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="overflow-hidden divide-y divide-separator/60"
                    >
                      {subtasks.map((sub) => {
                        const subKey = `sub-${task.id}-${sub.id}`;
                        return (
                          <TaskQueueRow
                            key={subKey}
                            rowKey={subKey}
                            taskId={task.id}
                            subtaskId={sub.id}
                            code={sub.subtaskCode}
                            title={sub.title}
                            status={sub.status}
                            priority={sub.priority}
                            dueDate={sub.dueDate}
                            points={sub.points}
                            assignees={sub.assignees}
                            isSubtask
                            checked={Boolean(selectedIds[subKey])}
                            isBreaking={Boolean(breakingRowKeys[subKey])}
                            isNewlyAdded={false}
                            showProject={showProject}
                            isUiUxRoom={isUiUxRoom}
                            roleStatuses={roleStatuses}
                            users={users}
                            parentIdx={-1}
                            totalParentCount={tasks.length}
                            onToggleSelect={(c) => setSelectedIds((prev) => ({ ...prev, [subKey]: c }))}
                            onSelect={() => onSelectTask(task.id, sub.id)}
                            onPatch={(patch) => applyPatch(task.id, sub.id, patch)}
                            onCopyLink={() => onCopyLink?.(task.id)}
                            onDuplicate={() => void onDuplicateTask?.(task.id, sub.id)}
                            onRequestDelete={() =>
                              void requestDelete({
                                taskId: task.id,
                                subtaskId: sub.id,
                                title: sub.title,
                                code: sub.subtaskCode,
                              })
                            }
                          />
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </React.Fragment>
            );
          })}
        </div>
        </div>
      </div>
    </>
  );
}
