import React, { useCallback, useRef, useState } from 'react';
import { taskApi } from '@/services/api';
import { getStatusMeta } from '@/lib/status';
import { useToast } from '@/context/ToastContext';
import type { BoardColumnResponse, TaskResponse } from '@/types';

export function useTasksDragAndDrop({
  board,
  tasks,
  setBoardCache,
  setTasksCache,
  invalidateTasks,
}: {
  board: Record<string, BoardColumnResponse>;
  tasks: TaskResponse[];
  setBoardCache: (
    updater: (curr: Record<string, BoardColumnResponse>) => Record<string, BoardColumnResponse>
  ) => void;
  setTasksCache?: (updater: (prev: TaskResponse[]) => TaskResponse[]) => void;
  invalidateTasks: () => Promise<void>;
}) {
  const { toast } = useToast();
  const [draggingTaskId, setDraggingTaskId] = useState<number | null>(null);
  const [justDroppedTaskId, setJustDroppedTaskId] = useState<number | null>(null);
  const [justDroppedStatus, setJustDroppedStatus] = useState<string | null>(null);
  const [draggingSourceStatus, setDraggingSourceStatus] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const dragTaskRef = useRef<{ task: TaskResponse; sourceStatus: string } | null>(null);
  const justDraggedRef = useRef(false);
  const boardScrollRef = useRef<HTMLDivElement>(null);

  const moveTaskOptimistically = useCallback(
    async (
      task: TaskResponse,
      sourceStatus: string,
      targetStatus: string,
      targetInsertIndex?: number
    ) => {
      const normSource = sourceStatus.toLowerCase();
      const normTarget = targetStatus.toLowerCase();
      const statusChanged = normSource !== normTarget;

      const prevBoard = structuredClone(board);
      const prevTasks = [...tasks];

      let targetColumnTasksAfter: TaskResponse[] = [];
      setBoardCache((curr) => {
        const next: Record<string, BoardColumnResponse> = { ...curr };
        const srcCol = next[normSource] || { tasks: [], total: 0, page: 1, limit: 20 };
        const dstCol = next[normTarget] || { tasks: [], total: 0, page: 1, limit: 20 };
        const srcIndex = srcCol.tasks.findIndex((t) => t.id === task.id);

        if (!statusChanged) {
          if (typeof targetInsertIndex !== 'number' || srcIndex === -1) return curr;
          const copy = [...srcCol.tasks];
          const [removed] = copy.splice(srcIndex, 1);
          const adjustedIdx = targetInsertIndex > srcIndex ? targetInsertIndex - 1 : targetInsertIndex;
          const clamped = Math.max(0, Math.min(copy.length, adjustedIdx));
          if (clamped === srcIndex) return curr;
          copy.splice(clamped, 0, removed);
          targetColumnTasksAfter = copy;
          next[normSource] = { ...srcCol, tasks: copy };
          return next;
        }

        const updatedSrcTasks = srcCol.tasks.filter((t) => t.id !== task.id);
        const movedTask: TaskResponse = {
          ...task,
          status: normTarget,
          updated_at: new Date().toISOString(),
        };
        const updatedDstTasks = [...dstCol.tasks.filter((t) => t.id !== task.id)];
        const insertAt =
          typeof targetInsertIndex === 'number'
            ? Math.max(0, Math.min(updatedDstTasks.length, targetInsertIndex))
            : updatedDstTasks.length;
        updatedDstTasks.splice(insertAt, 0, movedTask);
        targetColumnTasksAfter = updatedDstTasks;

        next[normSource] = {
          ...srcCol,
          tasks: updatedSrcTasks,
          total: Math.max(0, (srcCol.total || srcCol.tasks.length) - (srcIndex !== -1 ? 1 : 0)),
        };
        next[normTarget] = {
          ...dstCol,
          tasks: updatedDstTasks,
          total: (dstCol.total || dstCol.tasks.length) + 1,
        };
        return next;
      });

      let reorderedGroupAfter: TaskResponse[] = [];
      setTasksCache?.((curr) => {
        const movedTask: TaskResponse = statusChanged
          ? { ...task, status: normTarget, updated_at: new Date().toISOString() }
          : curr.find((t) => t.id === task.id) || task;

        const targetGroupBefore = curr.filter((t) => t.status.toLowerCase() === normTarget);
        const srcIdxInGroup = targetGroupBefore.findIndex((t) => t.id === task.id);
        const targetWithout = targetGroupBefore.filter((t) => t.id !== task.id);

        let insertAt = targetWithout.length;
        if (typeof targetInsertIndex === 'number') {
          const adjusted =
            !statusChanged && srcIdxInGroup !== -1 && targetInsertIndex > srcIdxInGroup
              ? targetInsertIndex - 1
              : targetInsertIndex;
          insertAt = Math.max(0, Math.min(targetWithout.length, adjusted));
        }

        const nextTargetGroup = [...targetWithout];
        nextTargetGroup.splice(insertAt, 0, movedTask);
        reorderedGroupAfter = nextTargetGroup.map((t, idx) => ({ ...t, order_index: idx }));

        const others = curr.filter(
          (t) => t.id !== task.id && t.status.toLowerCase() !== normTarget
        );
        return [...others, ...reorderedGroupAfter];
      });

      try {
        if (statusChanged) {
          await taskApi.updateStatus(task.id, normTarget);
          const suffix = normTarget === 'editing' ? ' · Start date otomatis diisi hari ini' : '';
          toast(
            'Status updated',
            'success',
            `${task.task_code} → ${getStatusMeta(normTarget).label}${suffix}`
          );
        }
        const reorderPayload =
          targetColumnTasksAfter.length > 0 ? targetColumnTasksAfter : reorderedGroupAfter;
        if (reorderPayload.length > 0) {
          await taskApi
            .reorder(reorderPayload.map((t, idx) => ({ id: t.id, order_index: idx + 1 })))
            .catch(() => {});
        }
        await invalidateTasks();
      } catch (err) {
        setBoardCache(() => prevBoard);
        setTasksCache?.(() => prevTasks);
        toast('Status update failed', 'error', err instanceof Error ? err.message : '');
      }
    },
    [board, tasks, setBoardCache, setTasksCache, invalidateTasks, toast]
  );

  const resetDragState = () => {
    dragTaskRef.current = null;
    setDraggingTaskId(null);
    setDraggingSourceStatus(null);
    setDragOverStatus(null);
    setDragOverIndex(null);
  };

  const handleDragStart = (
    e: React.DragEvent<HTMLElement>,
    task: TaskResponse,
    sourceStatus: string
  ) => {
    dragTaskRef.current = { task, sourceStatus: sourceStatus.toLowerCase() };
    setDraggingTaskId(task.id);
    setDraggingSourceStatus(sourceStatus.toLowerCase());
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(task.id));
  };

  const handleDragEnd = () => {
    justDraggedRef.current = true;
    window.setTimeout(() => {
      justDraggedRef.current = false;
    }, 140);
    resetDragState();
  };

  const handleBoardAutoScroll = (clientX: number) => {
    const el = boardScrollRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const edgeThreshold = 84;
    if (clientX - rect.left < edgeThreshold) el.scrollLeft -= 16;
    else if (rect.right - clientX < edgeThreshold) el.scrollLeft += 16;
  };

  const handleColumnDragOver = (
    e: React.DragEvent<HTMLElement>,
    targetStatus: string,
    columnTaskCount: number
  ) => {
    if (!dragTaskRef.current) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    handleBoardAutoScroll(e.clientX);
    if (dragOverStatus !== targetStatus) setDragOverStatus(targetStatus);
    if (dragOverIndex !== columnTaskCount) setDragOverIndex(columnTaskCount);
  };

  const handleCardDragOver = (
    e: React.DragEvent<HTMLElement>,
    targetStatus: string,
    cardIndex: number
  ) => {
    if (!dragTaskRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    handleBoardAutoScroll(e.clientX);

    const rect = e.currentTarget.getBoundingClientRect();
    const isAfter = e.clientY > rect.top + rect.height / 2;
    const nextIdx = isAfter ? cardIndex + 1 : cardIndex;

    if (dragOverStatus !== targetStatus) setDragOverStatus(targetStatus);
    if (dragOverIndex !== nextIdx) setDragOverIndex(nextIdx);
  };

  const handleDropOnStatus = async (
    e: React.DragEvent<HTMLElement>,
    targetStatus: string,
    explicitInsertIndex?: number
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const payload = dragTaskRef.current;
    setJustDroppedStatus(targetStatus);
    window.setTimeout(
      () => setJustDroppedStatus((curr) => (curr === targetStatus ? null : curr)),
      750
    );
    if (payload?.task?.id) {
      const droppedId = payload.task.id;
      setJustDroppedTaskId(droppedId);
      window.setTimeout(
        () => setJustDroppedTaskId((curr) => (curr === droppedId ? null : curr)),
        700
      );
    }
    const insertIdx =
      typeof explicitInsertIndex === 'number'
        ? explicitInsertIndex
        : dragOverStatus === targetStatus
          ? (dragOverIndex ?? undefined)
          : undefined;
    resetDragState();
    if (!payload) return;

    await moveTaskOptimistically(payload.task, payload.sourceStatus, targetStatus, insertIdx);
  };

  return {
    boardScrollRef,
    justDraggedRef,
    draggingTaskId,
    justDroppedTaskId,
    justDroppedStatus,
    draggingSourceStatus,
    dragOverStatus,
    dragOverIndex,
    setDragOverStatus,
    handleDragStart,
    handleDragEnd,
    handleColumnDragOver,
    handleCardDragOver,
    handleDropOnStatus,
  };
}
