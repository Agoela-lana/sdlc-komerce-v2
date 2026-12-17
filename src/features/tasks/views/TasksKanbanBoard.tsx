import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, GripVertical, Plus } from 'lucide-react';
import { getListItemMotion } from '@/config';
import { Avatar, PriorityBadge } from '@/components/shared';
import { getMarketingTaskPoints, parseMarketingMeta } from '@/lib/marketing';
import { getStatusMeta } from '@/lib/status';
import { cn, formatShortDate } from '@/lib/utils';
import type { BoardColumnResponse, TaskResponse } from '@/types';

export function TasksKanbanBoard({
  boardScrollRef,
  justDraggedRef,
  boardStatuses,
  board,
  selectedProductId,
  isMarketingMode = false,
  canCreateTasks = true,
  draggingTaskId,
  justDroppedTaskId,
  justDroppedStatus,
  draggingSourceStatus,
  dragOverStatus,
  dragOverIndex,
  onClearDragOverStatus,
  onOpenCreateTask,
  onOpenTaskInspector,
  onDragStart,
  onDragEnd,
  onColumnDragOver,
  onCardDragOver,
  onDropOnStatus,
}: {
  boardScrollRef: React.RefObject<HTMLDivElement | null>;
  justDraggedRef: React.RefObject<boolean>;
  boardStatuses: string[];
  board: Record<string, BoardColumnResponse>;
  selectedProductId: string;
  isMarketingMode?: boolean;
  canCreateTasks?: boolean;
  draggingTaskId: number | null;
  justDroppedTaskId: number | null;
  justDroppedStatus: string | null;
  draggingSourceStatus: string | null;
  dragOverStatus: string | null;
  dragOverIndex: number | null;
  onClearDragOverStatus: (status: string) => void;
  onOpenCreateTask: (productId?: number, status?: string) => void;
  onOpenTaskInspector: (taskId: number) => void;
  onDragStart: (e: React.DragEvent<HTMLElement>, task: TaskResponse, sourceStatus: string) => void;
  onDragEnd: () => void;
  onColumnDragOver: (
    e: React.DragEvent<HTMLElement>,
    targetStatus: string,
    columnTaskCount: number
  ) => void;
  onCardDragOver: (
    e: React.DragEvent<HTMLElement>,
    targetStatus: string,
    cardIndex: number
  ) => void;
  onDropOnStatus: (e: React.DragEvent<HTMLElement>, targetStatus: string) => Promise<void>;
}) {
  return (
    <div ref={boardScrollRef} className="flex gap-4 overflow-x-auto pb-4 -mx-1 px-1">
      {boardStatuses.map((st) => {
        const col = board[st] || { tasks: [], total: 0, page: 1, limit: 20 };
        const meta = getStatusMeta(st);
        const isOverColumn = dragOverStatus === st && draggingTaskId !== null;
        const isCrossColumnDrop = isOverColumn && draggingSourceStatus !== st;

        return (
          <div
            key={st}
            onDragOver={(e) => onColumnDragOver(e, st, col.tasks.length)}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                onClearDragOverStatus(st);
              }
            }}
            onDrop={(e) => void onDropOnStatus(e, st)}
            className={cn(
              'relative overflow-hidden w-[300px] shrink-0 rounded-2xl border flex flex-col max-h-[calc(100vh-195px)] transition-all duration-150',
              isOverColumn
                ? 'bg-sys-blue/[0.05] border-sys-blue ring-2 ring-sys-blue/20'
                : 'bg-surface-secondary/65 border-separator'
            )}
          >
            {justDroppedStatus === st && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 w-[420px] h-[420px] rounded-full animate-column-water-ripple z-10"
              />
            )}

            <div className="px-3.5 py-3 flex items-center justify-between border-b border-separator shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: meta.dotColor }}
                />
                <span className="text-[13px] font-semibold text-label-primary truncate">
                  {meta.label}
                </span>
                <span className="text-[11.5px] font-semibold tabular-nums px-1.5 py-0.2 rounded-full bg-surface text-label-secondary border border-separator shrink-0">
                  {col.total}
                </span>
              </div>
              {canCreateTasks && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenCreateTask(selectedProductId ? Number(selectedProductId) : undefined, st)
                  }
                  aria-label={`Add task in ${meta.label}`}
                  className="p-1 rounded-lg text-label-tertiary hover:text-sys-blue hover:bg-surface cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1 min-h-[120px]">
              {col.tasks.length === 0 ? (
                <div
                  className={cn(
                    'py-8 px-3 rounded-xl border border-dashed text-center text-[12px] transition-colors',
                    isCrossColumnDrop
                      ? 'border-sys-blue bg-sys-blue/8 text-sys-blue font-medium'
                      : 'border-transparent text-label-tertiary'
                  )}
                >
                  {isCrossColumnDrop ? `Drop to move → ${meta.label}` : `No tasks in ${meta.label}`}
                </div>
              ) : (
                <>
                  {col.tasks.map((task, idx) => {
                    const isDragging = draggingTaskId === task.id;
                    const showDropLineBefore = isOverColumn && dragOverIndex === idx;
                    const marketingCategories = isMarketingMode
                      ? parseMarketingMeta(task.description).meta?.categories ?? []
                      : [];
                    const displayPoints = isMarketingMode
                      ? getMarketingTaskPoints(task)
                      : task.total_points;

                    return (
                      <React.Fragment key={task.id}>
                        {showDropLineBefore && (
                          <motion.div
                            layout
                            initial={{ opacity: 0, scaleX: 0.6 }}
                            animate={{ opacity: 1, scaleX: 1 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                            className="h-1 rounded-full bg-sys-blue mx-1"
                          />
                        )}
                        <motion.div
                          layout="position"
                          {...(() => {
                            const cascade = getListItemMotion(idx);
                            return {
                              initial: cascade.initial,
                              animate: cascade.animate,
                              transition: {
                                ...cascade.transition,
                                layout: { type: 'spring', stiffness: 460, damping: 34, mass: 0.8 },
                              },
                            };
                          })()}
                        >
                          <div
                            draggable
                            onDragStart={(e) => onDragStart(e, task, st)}
                            onDragEnd={onDragEnd}
                            onDragOver={(e) => onCardDragOver(e, st, idx)}
                            onDrop={(e) => void onDropOnStatus(e, st)}
                            onClick={() => {
                              if (!justDraggedRef.current) onOpenTaskInspector(task.id);
                            }}
                            className={cn(
                              'group apple-card p-3.5 space-y-2.5 hover:border-sys-blue/45 transition-all cursor-grab active:cursor-grabbing select-none',
                              isDragging &&
                                'opacity-55 ring-2 ring-accent-amber/60 animate-card-drag-wobble',
                              justDroppedTaskId === task.id && 'animate-card-drop-glow'
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 font-mono-code text-[11px] font-medium text-label-tertiary min-w-0">
                                <GripVertical className="w-3.5 h-3.5 -ml-1 text-label-quaternary opacity-60 group-hover:opacity-100 transition-opacity shrink-0" />
                                <span className="truncate">
                                  {isMarketingMode
                                    ? task.task_code
                                    : `${task.task_code} · ${task.product_name}`}
                                </span>
                              </span>
                              <span className="font-mono-code text-[11.5px] font-semibold text-sys-blue tabular-nums shrink-0">
                                {displayPoints} pts
                              </span>
                            </div>

                            <h4 className="text-[13.5px] font-medium text-label-primary leading-snug">
                              {task.title}
                            </h4>

                            {isMarketingMode && marketingCategories.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1">
                                {marketingCategories.slice(0, 2).map((cat) => (
                                  <span
                                    key={cat.key}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-surface-secondary border border-separator text-[10.5px] font-medium text-label-secondary max-w-[140px]"
                                  >
                                    <span className="truncate">{cat.label}</span>
                                    <span className="text-sys-blue font-semibold tabular-nums">
                                      ×{cat.qty}
                                    </span>
                                  </span>
                                ))}
                                {marketingCategories.length > 2 && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-surface-secondary text-[10.5px] font-semibold text-label-tertiary">
                                    +{marketingCategories.length - 2}
                                  </span>
                                )}
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <div className="flex items-center gap-1.5">
                                <PriorityBadge priority={task.priority} />
                                {task.due_date && (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-label-tertiary">
                                    <Calendar className="w-3 h-3" /> {formatShortDate(task.due_date)}
                                  </span>
                                )}
                              </div>
                              <div className="flex -space-x-1.5">
                                {(task.assignees || []).slice(0, 3).map((a) => (
                                  <Avatar
                                    key={a.id}
                                    name={a.user_name}
                                    src={a.profile_picture}
                                    size="xs"
                                  />
                                ))}
                              </div>
                            </div>

                            {!isMarketingMode &&
                              Boolean(
                                task.test_cases_count || task.bugs_count || task.subtasks?.length
                              ) && (
                              <div className="pt-2 border-t border-separator flex items-center gap-3 text-[11px] text-label-tertiary">
                                {task.subtasks && task.subtasks.length > 0 ? (
                                  <span>{task.subtasks.length} subtasks</span>
                                ) : null}
                                {task.test_cases_count ? (
                                  <span>TC: {task.test_cases_count}</span>
                                ) : null}
                                {task.bugs_count ? (
                                  <span className="text-sys-red">
                                    Bugs: {task.bugs_count}
                                  </span>
                                ) : null}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      </React.Fragment>
                    );
                  })}
                  {isOverColumn && dragOverIndex !== null && dragOverIndex >= col.tasks.length && (
                    <div className="h-1 rounded-full bg-sys-blue mx-1 transition-all" />
                  )}
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
