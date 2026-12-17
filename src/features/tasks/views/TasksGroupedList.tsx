import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckSquare, ChevronDown, Plus } from 'lucide-react';
import { accordionVariants, getListItemMotion } from '@/config';
import { Button, EmptyState, StatusPill } from '@/components/shared';
import { TaskQueueList } from '@/features/dashboard/queue/TaskQueueList';
import type { TaskQueuePatch } from '@/features/dashboard/queue/types';
import { cn } from '@/lib/utils';
import type { TaskResponse, UserResponse } from '@/types';
import { mapTasksToQueueItems } from './useTasksBoardActions';

export interface GroupedTaskBucket {
  status: string;
  items: TaskResponse[];
}

export function TasksGroupedList({
  groupedList,
  users,
  selectedProductId,
  isMarketingMode = false,
  canCreateTasks = true,
  canDeleteTasks = true,
  draggingTaskId,
  draggingSourceStatus,
  dragOverStatus,
  dragOverIndex,
  onOpenCreateTask,
  onOpenTaskInspector,
  onInlineUpdateTask,
  onInlineUpdateSubtask,
  onDuplicateTask,
  onDeleteTask,
  onCopyLink,
  onDragStart,
  onDragEnd,
  onColumnDragOver,
  onDropOnStatus,
}: {
  groupedList: GroupedTaskBucket[];
  users: UserResponse[];
  selectedProductId: string;
  isMarketingMode?: boolean;
  canCreateTasks?: boolean;
  canDeleteTasks?: boolean;
  draggingTaskId: number | null;
  draggingSourceStatus: string | null;
  dragOverStatus: string | null;
  dragOverIndex: number | null;
  onOpenCreateTask: (productId?: number, status?: string) => void;
  onOpenTaskInspector: (
    taskId: number,
    options?: { subtaskId?: number; orderedTaskIds?: number[] }
  ) => void;
  onInlineUpdateTask: (taskId: number, patch: TaskQueuePatch) => Promise<void>;
  onInlineUpdateSubtask: (taskId: number, subtaskId: number, patch: TaskQueuePatch) => Promise<void>;
  onDuplicateTask: (taskId: number, subtaskId?: number) => Promise<void>;
  onDeleteTask: (taskId: number, subtaskId?: number) => Promise<void>;
  onCopyLink: (taskId: number) => void;
  onDragStart: (e: React.DragEvent<HTMLElement>, task: TaskResponse, sourceStatus: string) => void;
  onDragEnd: () => void;
  onColumnDragOver: (
    e: React.DragEvent<HTMLElement>,
    targetStatus: string,
    columnTaskCount: number
  ) => void;
  onDropOnStatus: (
    e: React.DragEvent<HTMLElement>,
    targetStatus: string,
    explicitInsertIndex?: number
  ) => Promise<void>;
}) {
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  if (groupedList.length === 0) {
    return (
      <EmptyState
        icon={<CheckSquare className="w-6 h-6" />}
        title="No tasks match these filters"
        description="Adjust your product or priority filters, or create a new task to kick off work in this space."
        action={
          canCreateTasks ? (
            <Button
              onClick={() =>
                onOpenCreateTask(selectedProductId ? Number(selectedProductId) : undefined)
              }
            >
              <Plus className="w-4 h-4" /> Create First Task
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {groupedList.map((group, groupIdx) => {
        const isCollapsed = collapsedGroups[group.status];
        const isDropTarget =
          dragOverStatus === group.status && draggingSourceStatus !== group.status;
        return (
          <motion.section
            key={group.status}
            {...getListItemMotion(groupIdx)}
            onDragOver={(e) => onColumnDragOver(e, group.status, group.items.length)}
            onDrop={(e) => void onDropOnStatus(e, group.status)}
            className={cn(
              'apple-card overflow-hidden transition-all',
              isDropTarget &&
                'ring-2 ring-sys-blue border-sys-blue bg-sys-blue/[0.03]'
            )}
          >
            <div className="px-4 py-2.5 bg-surface-secondary/55 border-b border-separator flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  setCollapsedGroups((prev) => ({ ...prev, [group.status]: !prev[group.status] }))
                }
                className="flex items-center gap-2 cursor-pointer"
              >
                <ChevronDown
                  className={cn(
                    'w-4 h-4 text-label-tertiary transition-transform duration-200',
                    isCollapsed && '-rotate-90'
                  )}
                />
                <StatusPill status={group.status} />
                <span className="text-[12px] font-semibold tabular-nums text-label-tertiary">
                  {group.items.length}
                </span>
              </button>

              {canCreateTasks && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenCreateTask(
                      selectedProductId ? Number(selectedProductId) : undefined,
                      group.status
                    )
                  }
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-label-secondary hover:text-sys-blue cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Task
                </button>
              )}
            </div>

            <AnimatePresence initial={false}>
              {!isCollapsed && (
                <motion.div
                  key={`grp-${group.status}`}
                  variants={accordionVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="overflow-hidden"
                >
                  <TaskQueueList
                    tasks={mapTasksToQueueItems(group.items, { isMarketingMode })}
                    users={users}
                    isMarketingMode={isMarketingMode}
                    showProject={isMarketingMode || !selectedProductId}
                    scrollHeightClass="h-auto"
                    onSelectTask={(taskId, subtaskId) =>
                      onOpenTaskInspector(taskId, {
                        subtaskId,
                        orderedTaskIds: group.items.map((t) => t.id),
                      })
                    }
                    onInlineUpdateTask={onInlineUpdateTask}
                    onInlineUpdateSubtask={isMarketingMode ? undefined : onInlineUpdateSubtask}
                    onDuplicateTask={canCreateTasks ? onDuplicateTask : undefined}
                    onDeleteTask={canDeleteTasks ? onDeleteTask : undefined}
                    onCopyLink={onCopyLink}
                    draggingTaskId={draggingTaskId}
                    dropIndicatorIndex={dragOverStatus === group.status ? dragOverIndex : null}
                    onTaskDragStart={(e, taskId) => {
                      const found = group.items.find((t) => t.id === taskId);
                      if (found) onDragStart(e, found, group.status);
                    }}
                    onTaskDragOver={(e, insertIndex) =>
                      onColumnDragOver(e, group.status, insertIndex)
                    }
                    onTaskDrop={(e, insertIndex) =>
                      void onDropOnStatus(e, group.status, insertIndex)
                    }
                    onTaskDragEnd={onDragEnd}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.section>
        );
      })}
    </div>
  );
}
