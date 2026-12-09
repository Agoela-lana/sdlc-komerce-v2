import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import {
  List,
  Kanban,
  Plus,
  Download,
  ChevronDown,
  ChevronRight,
  GitBranch,
  FlaskConical,
  Bug,
  Calendar,
  CheckSquare,
  GripVertical,
} from 'lucide-react';
import { gooeyToast } from 'goey-toast';
import { productApi, taskApi, userApi } from '../lib/api';
import type { BoardColumnResponse, ProductResponse, TaskResponse, UserResponse } from '../types/api';
import type { WorkspaceOutletContext } from '../components/layout/AppShell';
import { DEFAULT_TASK_STATUSES, getStatusMeta } from '../lib/status';
import { TaskQueueList, type TaskQueueItem } from '../components/dashboard/TaskQueueList';
import { cn, formatShortDate } from '../lib/utils';
import {
  Avatar,
  Button,
  EmptyState,
  PriorityBadge,
  SearchField,
  SegmentedControl,
  SkeletonTransition,
  StatusPill,
} from '../components/ui/Primitives';
import { TasksSkeleton } from '../components/ui/PageSkeletons';
import { useToast } from '../context/ToastContext';

type TaskViewMode = 'list' | 'board';
const VIEW_MODE_STORAGE_KEY = 'kpi_tasks_view_mode_v1';

export function TasksPage() {
  const { openTaskInspector, openCreateTask, refreshTrigger } = useOutletContext<WorkspaceOutletContext>();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [viewMode, setViewModeState] = useState<TaskViewMode>(() => {
    try {
      const saved = sessionStorage.getItem(VIEW_MODE_STORAGE_KEY);
      return saved === 'board' || saved === 'list' ? saved : 'list';
    } catch {
      return 'list';
    }
  });
  const setViewMode = (mode: TaskViewMode) => {
    setViewModeState(mode);
    try {
      sessionStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  };

  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [board, setBoard] = useState<Record<string, BoardColumnResponse>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Drag & Drop state (Board & List views)
  const [draggingTaskId, setDraggingTaskId] = useState<number | null>(null);
  const [justDroppedTaskId, setJustDroppedTaskId] = useState<number | null>(null);
  const [justDroppedStatus, setJustDroppedStatus] = useState<string | null>(null);
  const [draggingSourceStatus, setDraggingSourceStatus] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const dragTaskRef = useRef<{ task: TaskResponse; sourceStatus: string } | null>(null);
  const justDraggedRef = useRef(false);
  const boardScrollRef = useRef<HTMLDivElement>(null);

  // 15-second Undo Delete state (backed by goey-toast morph action)
  interface PendingUndoDelete {
    taskId: number;
    subtaskId?: number;
    label: string;
    taskSnapshot?: TaskResponse;
    originalIndex: number;
    undone: boolean;
  }
  const pendingUndoRef = useRef<PendingUndoDelete | null>(null);

  const selectedProductId = searchParams.get('product_id') || '';

  useEffect(() => {
    productApi.list().then(setProducts).catch(() => {});
    userApi.list().then(setUsers).catch(() => {});
  }, []);

  const loadData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const filters = {
          product_id: selectedProductId || undefined,
          priority: priority || undefined,
          search: search.trim() || undefined,
          limit: 100,
        };
        if (viewMode === 'list') {
          const res = await taskApi.list(filters);
          setTasks((prev) => {
            if (prev.length === 0) return res.tasks;
            const prevIds = new Set(prev.map((t) => t.id));
            const newlyCreated = res.tasks.filter((t) => !prevIds.has(t.id));
            if (newlyCreated.length === 0) return res.tasks;
            const existing = res.tasks.filter((t) => prevIds.has(t.id));
            return [...newlyCreated, ...existing];
          });
        } else {
          const res = await taskApi.board(filters);
          setBoard(res);
        }
      } catch (err) {
        toast('Could not load tasks', 'error', err instanceof Error ? err.message : '');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [viewMode, selectedProductId, priority, search, toast]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData, refreshTrigger]);

  const toQueueItems = useCallback((list: TaskResponse[]): TaskQueueItem[] => {
    return list.map((t) => ({
      id: t.id,
      taskCode: t.task_code,
      title: t.title,
      status: t.status,
      priority: t.priority,
      dueDate: t.due_date,
      productName: t.product_name,
      points: t.total_points,
      assignees: (t.assignees || []).map((a) => ({
        userId: a.user_id,
        name: a.user_name,
        profilePicture: a.profile_picture,
        roleName: a.role_name,
      })),
      subtasks: (t.subtasks || []).map((s) => ({
        id: s.id,
        subtaskCode: s.subtask_code,
        title: s.title,
        status: s.status,
        priority: s.priority,
        dueDate: s.due_date,
        points: s.total_points,
        assignees: (s.assignees || []).map((a) => ({
          userId: a.user_id,
          name: a.user_name,
          profilePicture: a.profile_picture,
        })),
      })),
    }));
  }, []);

  const handleInlineUpdateTask = useCallback(
    async (
      taskId: number,
      patch: {
        title?: string;
        status?: string;
        priority?: string;
        due_date?: string | null;
        total_points?: number;
        assigneeIds?: number[];
      }
    ) => {
      try {
        await taskApi.update(taskId, {
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
          ...(patch.due_date !== undefined ? { due_date: patch.due_date } : {}),
          ...(patch.total_points !== undefined ? { total_points: patch.total_points } : {}),
          ...(patch.assigneeIds !== undefined ? { assignee_ids: patch.assigneeIds } : {}),
        });
        await loadData(true);
      } catch (err) {
        toast('Failed to update task', 'error', err instanceof Error ? err.message : '');
      }
    },
    [loadData, toast]
  );

  const handleInlineUpdateSubtask = useCallback(
    async (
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
    ) => {
      try {
        await taskApi.updateSubtask(taskId, subtaskId, {
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
          ...(patch.due_date !== undefined ? { due_date: patch.due_date } : {}),
          ...(patch.total_points !== undefined ? { total_points: patch.total_points } : {}),
          ...(patch.assigneeIds !== undefined ? { assignee_ids: patch.assigneeIds } : {}),
        });
        await loadData(true);
      } catch (err) {
        toast('Failed to update subtask', 'error', err instanceof Error ? err.message : '');
      }
    },
    [loadData, toast]
  );

  const handleDuplicateTask = useCallback(
    async (taskId: number, subtaskId?: number) => {
      const parent = tasks.find((t) => t.id === taskId);
      if (!parent) return;
      try {
        if (subtaskId) {
          const sub = parent.subtasks?.find((s) => s.id === subtaskId);
          if (!sub) return;
          await taskApi.createSubtask(taskId, {
            title: `${sub.title} (Copy)`,
            status: sub.status,
            priority: sub.priority || undefined,
          });
        } else {
          await taskApi.create({
            product_id: parent.product_id,
            title: `${parent.title} (Copy)`,
            description: parent.description,
            status: parent.status,
            priority: parent.priority || undefined,
            due_date: parent.due_date || undefined,
            assignees: (parent.assignees || []).map((a) => ({
              user_id: a.user_id,
              points: a.points || 0,
            })),
          });
        }
        toast('Task duplicated', 'success');
        await loadData(true);
      } catch (err) {
        toast('Failed to duplicate task', 'error', err instanceof Error ? err.message : '');
      }
    },
    [tasks, loadData, toast]
  );

  const commitDelete = useCallback(
    async (item: PendingUndoDelete) => {
      try {
        if (item.subtaskId) {
          await taskApi.deleteSubtask(item.taskId, item.subtaskId);
        } else {
          await taskApi.delete(item.taskId);
        }
      } catch (err) {
        toast('Failed to delete task', 'error', err instanceof Error ? err.message : '');
        loadData(true);
      }
    },
    [loadData, toast]
  );

  // Commit any pending delete if user leaves the page
  useEffect(() => {
    return () => {
      if (pendingUndoRef.current && !pendingUndoRef.current.undone) {
        commitDelete(pendingUndoRef.current);
      }
    };
  }, [commitDelete]);

  const handleDeleteTask = useCallback(
    async (taskId: number, subtaskId?: number) => {
      // Commit previous pending undo immediately if user deletes another task
      if (pendingUndoRef.current && !pendingUndoRef.current.undone) {
        const prev = pendingUndoRef.current;
        pendingUndoRef.current = null;
        await commitDelete(prev);
      }

      const idx = tasks.findIndex((t) => t.id === taskId);
      const taskSnap = idx !== -1 ? structuredClone(tasks[idx]) : undefined;
      const subSnap = subtaskId ? taskSnap?.subtasks?.find((s) => s.id === subtaskId) : undefined;
      const label = subtaskId
        ? subSnap?.title || `Subtask #${subtaskId}`
        : taskSnap
          ? `${taskSnap.task_code} · ${taskSnap.title}`
          : `Task #${taskId}`;

      // Optimistically remove from UI
      setTasks((prev) => {
        if (subtaskId) {
          return prev.map((t) =>
            t.id === taskId
              ? { ...t, subtasks: (t.subtasks || []).filter((s) => s.id !== subtaskId) }
              : t
          );
        }
        return prev.filter((t) => t.id !== taskId);
      });

      const pendingItem: PendingUndoDelete = {
        taskId,
        subtaskId,
        label,
        taskSnapshot: taskSnap,
        originalIndex: idx >= 0 ? idx : 0,
        undone: false,
      };
      pendingUndoRef.current = pendingItem;

      const finalizeIfNotUndone = () => {
        if (!pendingItem.undone) {
          pendingItem.undone = true; // prevent double-commit
          if (pendingUndoRef.current === pendingItem) {
            pendingUndoRef.current = null;
          }
          commitDelete(pendingItem);
        }
      };

      gooeyToast.info(`${label} dihapus`, {
        description: 'Terhapus permanen dalam 15 detik',
        duration: 15000,
        timing: { displayDuration: 15000 },
        showProgress: true,
        action: {
          label: 'Undo',
          successLabel: 'Task dikembalikan!',
          onClick: () => {
            pendingItem.undone = true;
            if (pendingUndoRef.current === pendingItem) {
              pendingUndoRef.current = null;
            }
            if (pendingItem.taskSnapshot) {
              const snap = pendingItem.taskSnapshot;
              setTasks((prev) => {
                if (prev.some((t) => t.id === snap.id)) {
                  return prev.map((t) => (t.id === snap.id ? snap : t));
                }
                const next = [...prev];
                const insertAt = Math.max(0, Math.min(next.length, pendingItem.originalIndex));
                next.splice(insertAt, 0, snap);
                return next;
              });
            } else {
              loadData(true);
            }
          },
        },
        onAutoClose: finalizeIfNotUndone,
        onDismiss: finalizeIfNotUndone,
      });
    },
    [tasks, commitDelete, loadData]
  );

  const handleCopyLink = useCallback(
    (taskId: number) => {
      const url = `${window.location.origin}/tasks?task_id=${taskId}`;
      navigator.clipboard?.writeText(url).catch(() => {});
      toast('Task link copied', 'success');
    },
    [toast]
  );

  // Optimistic status update (shared by dropdowns & drag-and-drop)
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

      // Snapshot for rollback if API fails
      const prevBoard = structuredClone(board);
      const prevTasks = [...tasks];

      // 1. Optimistically update Board columns
      let targetColumnTasksAfter: TaskResponse[] = [];
      setBoard((curr) => {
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

      // 2. Optimistically update List tasks state (supports both same-status reorder & cross-status insert)
      let reorderedGroupAfter: TaskResponse[] = [];
      setTasks((curr) => {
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

      // 3. Persist to backend without skeleton flash
      try {
        if (statusChanged) {
          await taskApi.updateStatus(task.id, normTarget);
          toast('Status updated', 'success', `${task.task_code} → ${getStatusMeta(normTarget).label}`);
        }
        const reorderPayload =
          targetColumnTasksAfter.length > 0 ? targetColumnTasksAfter : reorderedGroupAfter;
        if (reorderPayload.length > 0) {
          await taskApi
            .reorder(reorderPayload.map((t, idx) => ({ id: t.id, order_index: idx })))
            .catch(() => {});
        }
      } catch (err) {
        setBoard(prevBoard);
        setTasks(prevTasks);
        toast('Status update failed', 'error', err instanceof Error ? err.message : '');
      }
    },
    [board, tasks, toast]
  );

  const handleQuickStatus = async (task: TaskResponse, nextStatus: string) => {
    await moveTaskOptimistically(task, task.status, nextStatus);
  };

  // Drag & Drop handlers
  const handleDragStart = (e: React.DragEvent<HTMLElement>, task: TaskResponse, sourceStatus: string) => {
    dragTaskRef.current = { task, sourceStatus: sourceStatus.toLowerCase() };
    setDraggingTaskId(task.id);
    setDraggingSourceStatus(sourceStatus.toLowerCase());
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(task.id));
  };

  const resetDragState = () => {
    dragTaskRef.current = null;
    setDraggingTaskId(null);
    setDraggingSourceStatus(null);
    setDragOverStatus(null);
    setDragOverIndex(null);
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
    if (clientX - rect.left < edgeThreshold) {
      el.scrollLeft -= 16;
    } else if (rect.right - clientX < edgeThreshold) {
      el.scrollLeft += 16;
    }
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
    if (dragOverStatus !== targetStatus) {
      setDragOverStatus(targetStatus);
    }
    if (dragOverIndex !== columnTaskCount) {
      setDragOverIndex(columnTaskCount);
    }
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
    window.setTimeout(() => setJustDroppedStatus((curr) => (curr === targetStatus ? null : curr)), 750);
    if (payload?.task?.id) {
      const droppedId = payload.task.id;
      setJustDroppedTaskId(droppedId);
      window.setTimeout(() => setJustDroppedTaskId((curr) => (curr === droppedId ? null : curr)), 700);
    }
    const insertIdx =
      typeof explicitInsertIndex === 'number'
        ? explicitInsertIndex
        : dragOverStatus === targetStatus
          ? dragOverIndex ?? undefined
          : undefined;
    resetDragState();
    if (!payload) return;

    await moveTaskOptimistically(payload.task, payload.sourceStatus, targetStatus, insertIdx);
  };

  const toggleGroup = (st: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [st]: !prev[st] }));
  };

  // Board columns: canonical workflow statuses + any custom product statuses present in board response
  const boardStatuses = useMemo(() => {
    const extras = Object.keys(board)
      .map((k) => k.toLowerCase())
      .filter((k) => !(DEFAULT_TASK_STATUSES as readonly string[]).includes(k));
    return [...DEFAULT_TASK_STATUSES, ...extras];
  }, [board]);

  // Group tasks by canonical status order for ClickUp-style List View
  const groupedList = DEFAULT_TASK_STATUSES.map((st) => ({
    status: st,
    items: tasks.filter((t) => t.status.toLowerCase() === st),
  })).filter((g) => g.items.length > 0);

  const extraStatuses = Array.from(
    new Set(
      tasks
        .map((t) => t.status.toLowerCase())
        .filter((st) => !(DEFAULT_TASK_STATUSES as readonly string[]).includes(st))
    )
  );
  extraStatuses.forEach((st) => {
    groupedList.push({
      status: st as (typeof DEFAULT_TASK_STATUSES)[number],
      items: tasks.filter((t) => t.status.toLowerCase() === st),
    });
  });

  return (
    <div className="space-y-4">
      {/* ClickUp-Style View & Filter Toolbar */}
      <div className="apple-card p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl<TaskViewMode>
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: 'list', label: 'List', icon: <List className="w-3.5 h-3.5" /> },
              { value: 'board', label: 'Board', icon: <Kanban className="w-3.5 h-3.5" /> },
            ]}
          />

          <select
            aria-label="Filter by product"
            value={selectedProductId}
            onChange={(e) => {
              const next = new URLSearchParams(searchParams);
              if (e.target.value) next.set('product_id', e.target.value);
              else next.delete('product_id');
              setSearchParams(next);
            }}
            className="h-9 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13px] text-[var(--label-primary)] cursor-pointer"
          >
            <option value="">All Products</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="h-9 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13px] text-[var(--label-primary)] cursor-pointer"
          >
            <option value="">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div className="flex items-center gap-2.5 flex-1 sm:flex-initial justify-end">
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Filter by code or title…"
            className="w-full sm:w-60"
          />
          <a
            href={taskApi.exportUrl({
              product_id: selectedProductId || undefined,
              priority: priority || undefined,
              search: search || undefined,
            })}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-tertiary)] border border-[var(--separator)] text-[13px] font-medium text-[var(--label-primary)] shrink-0"
            title="Export filtered tasks to Excel (.xlsx)"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Export</span>
          </a>
        </div>
      </div>

      {/* Loading State with Pergantian Kulit Transition */}
      <SkeletonTransition loading={loading} skeleton={<TasksSkeleton />}>
      {viewMode === 'list' ? (
        /* CLICKUP-STYLE GROUPED LIST VIEW (with Drag & Drop across status groups) */
        groupedList.length === 0 ? (
          <EmptyState
            icon={<CheckSquare className="w-6 h-6" />}
            title="No tasks match these filters"
            description="Adjust your product or priority filters, or create a new task to kick off work in this space."
            action={
              <Button onClick={() => openCreateTask(selectedProductId ? Number(selectedProductId) : undefined)}>
                <Plus className="w-4 h-4" /> Create First Task
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {groupedList.map((group) => {
              const isCollapsed = collapsedGroups[group.status];
              const isDropTarget =
                dragOverStatus === group.status && draggingSourceStatus !== group.status;
              return (
                <section
                  key={group.status}
                  onDragOver={(e) => handleColumnDragOver(e, group.status, group.items.length)}
                  onDrop={(e) => handleDropOnStatus(e, group.status)}
                  className={cn(
                    'apple-card overflow-hidden transition-all',
                    isDropTarget && 'ring-2 ring-[var(--sys-blue)] border-[var(--sys-blue)] bg-[var(--sys-blue)]/[0.03]'
                  )}
                >
                  {/* Group Header */}
                  <div className="px-4 py-2.5 bg-[var(--bg-surface-secondary)]/55 border-b border-[var(--separator)] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.status)}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4 text-[var(--label-tertiary)]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[var(--label-tertiary)]" />
                      )}
                      <StatusPill status={group.status} />
                      <span className="text-[12px] font-semibold tabular-nums text-[var(--label-tertiary)]">
                        {group.items.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        openCreateTask(selectedProductId ? Number(selectedProductId) : undefined, group.status)
                      }
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--label-secondary)] hover:text-[var(--sys-blue)] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Task
                    </button>
                  </div>

                  {!isCollapsed && (
                    <TaskQueueList
                      tasks={toQueueItems(group.items)}
                      users={users}
                      showProject={!selectedProductId}
                      scrollHeightClass="h-auto"
                      onSelectTask={(taskId, subtaskId) =>
                        openTaskInspector(taskId, {
                          subtaskId,
                          orderedTaskIds: group.items.map((t) => t.id),
                        })
                      }
                      onInlineUpdateTask={handleInlineUpdateTask}
                      onInlineUpdateSubtask={handleInlineUpdateSubtask}
                      onDuplicateTask={handleDuplicateTask}
                      onDeleteTask={handleDeleteTask}
                      onCopyLink={handleCopyLink}
                      draggingTaskId={draggingTaskId}
                      dropIndicatorIndex={
                        dragOverStatus === group.status ? dragOverIndex : null
                      }
                      onTaskDragStart={(e, taskId) => {
                        const found = group.items.find((t) => t.id === taskId);
                        if (found) handleDragStart(e, found, group.status);
                      }}
                      onTaskDragOver={(e, insertIndex) =>
                        handleColumnDragOver(e, group.status, insertIndex)
                      }
                      onTaskDrop={(e, insertIndex) =>
                        handleDropOnStatus(e, group.status, insertIndex)
                      }
                      onTaskDragEnd={handleDragEnd}
                    />
                  )}
                </section>
              );
            })}
          </div>
        )
      ) : (
        /* CLICKUP-STYLE KANBAN BOARD VIEW (/tasks/board) WITH DRAG & DROP */
        <div ref={boardScrollRef} className="flex gap-4 overflow-x-auto pb-4 -mx-1 px-1">
          {boardStatuses.map((st) => {
            const col = board[st] || { tasks: [], total: 0, page: 1, limit: 20 };
            const meta = getStatusMeta(st);
            const isOverColumn = dragOverStatus === st && draggingTaskId !== null;
            const isCrossColumnDrop = isOverColumn && draggingSourceStatus !== st;

            return (
              <div
                key={st}
                onDragOver={(e) => handleColumnDragOver(e, st, col.tasks.length)}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDragOverStatus((curr) => (curr === st ? null : curr));
                  }
                }}
                onDrop={(e) => handleDropOnStatus(e, st)}
                className={cn(
                  'relative overflow-hidden w-[300px] shrink-0 rounded-2xl border flex flex-col max-h-[calc(100vh-195px)] transition-all duration-150',
                  isOverColumn
                    ? 'bg-[var(--sys-blue)]/[0.05] border-[var(--sys-blue)] ring-2 ring-[var(--sys-blue)]/20'
                    : 'bg-[var(--bg-surface-secondary)]/65 border-[var(--separator)]'
                )}
              >
                {justDroppedStatus === st && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 w-[420px] h-[420px] rounded-full animate-column-water-ripple z-10"
                  />
                )}
                {/* Column Header */}
                <div className="px-3.5 py-3 flex items-center justify-between border-b border-[var(--separator)] shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: meta.dotColor }} />
                    <span className="text-[13px] font-semibold text-[var(--label-primary)] truncate">
                      {meta.label}
                    </span>
                    <span className="text-[11.5px] font-semibold tabular-nums px-1.5 py-0.2 rounded-full bg-[var(--bg-surface)] text-[var(--label-secondary)] border border-[var(--separator)] shrink-0">
                      {col.total}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateTask(selectedProductId ? Number(selectedProductId) : undefined, st)}
                    aria-label={`Add task in ${meta.label}`}
                    className="p-1 rounded-lg text-[var(--label-tertiary)] hover:text-[var(--sys-blue)] hover:bg-[var(--bg-surface)] cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Column Drop Body */}
                <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1 min-h-[120px]">
                  {col.tasks.length === 0 ? (
                    <div
                      className={cn(
                        'py-8 px-3 rounded-xl border border-dashed text-center text-[12px] transition-colors',
                        isCrossColumnDrop
                          ? 'border-[var(--sys-blue)] bg-[var(--sys-blue)]/8 text-[var(--sys-blue)] font-medium'
                          : 'border-transparent text-[var(--label-tertiary)]'
                      )}
                    >
                      {isCrossColumnDrop ? `Drop to move → ${meta.label}` : `No tasks in ${meta.label}`}
                    </div>
                  ) : (
                    <>
                      {col.tasks.map((task, idx) => {
                        const isDragging = draggingTaskId === task.id;
                        const showDropLineBefore = isOverColumn && dragOverIndex === idx;

                        return (
                          <React.Fragment key={task.id}>
                            {showDropLineBefore && (
                              <motion.div
                                layout
                                initial={{ opacity: 0, scaleX: 0.6 }}
                                animate={{ opacity: 1, scaleX: 1 }}
                                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                                className="h-1 rounded-full bg-[var(--sys-blue)] mx-1"
                              />
                            )}
                            <motion.div
                              layout="position"
                              transition={{ type: 'spring', stiffness: 460, damping: 34, mass: 0.8 }}
                            >
                              <div
                                draggable
                              onDragStart={(e) => handleDragStart(e, task, st)}
                              onDragEnd={handleDragEnd}
                              onDragOver={(e) => handleCardDragOver(e, st, idx)}
                              onDrop={(e) => handleDropOnStatus(e, st)}
                              onClick={() => {
                                if (!justDraggedRef.current) openTaskInspector(task.id);
                              }}
                              className={cn(
                                'group apple-card p-3.5 space-y-2.5 hover:border-[var(--sys-blue)]/45 transition-all cursor-grab active:cursor-grabbing select-none',
                                isDragging && 'opacity-55 ring-2 ring-[var(--accent-amber)]/60 animate-card-drag-wobble',
                                justDroppedTaskId === task.id && 'animate-card-drop-glow'
                              )}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1 font-mono-code text-[11px] font-medium text-[var(--label-tertiary)] min-w-0">
                                  <GripVertical className="w-3.5 h-3.5 -ml-1 text-[var(--label-quaternary)] opacity-60 group-hover:opacity-100 transition-opacity shrink-0" />
                                  <span className="truncate">
                                    {task.task_code} · {task.product_name}
                                  </span>
                                </span>
                                <span className="font-mono-code text-[11.5px] font-semibold text-[var(--sys-blue)] tabular-nums shrink-0">
                                  {task.total_points} pts
                                </span>
                              </div>

                              <h4 className="text-[13.5px] font-medium text-[var(--label-primary)] leading-snug">
                                {task.title}
                              </h4>

                              <div className="flex items-center justify-between gap-2 pt-1">
                                <div className="flex items-center gap-1.5">
                                  <PriorityBadge priority={task.priority} />
                                  {task.due_date && (
                                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--label-tertiary)]">
                                      <Calendar className="w-3 h-3" /> {formatShortDate(task.due_date)}
                                    </span>
                                  )}
                                </div>
                                <div className="flex -space-x-1.5">
                                  {(task.assignees || []).slice(0, 3).map((a) => (
                                    <Avatar key={a.id} name={a.user_name} src={a.profile_picture} size="xs" />
                                  ))}
                                </div>
                              </div>

                              {Boolean(task.test_cases_count || task.bugs_count || task.subtasks?.length) && (
                                <div className="pt-2 border-t border-[var(--separator)] flex items-center gap-3 text-[11px] text-[var(--label-tertiary)]">
                                  {task.subtasks && task.subtasks.length > 0 ? (
                                    <span>{task.subtasks.length} subtasks</span>
                                  ) : null}
                                  {task.test_cases_count ? <span>TC: {task.test_cases_count}</span> : null}
                                  {task.bugs_count ? (
                                    <span className="text-[var(--sys-red)]">Bugs: {task.bugs_count}</span>
                                  ) : null}
                                </div>
                              )}
                              </div>
                            </motion.div>
                          </React.Fragment>
                        );
                      })}
                      {isOverColumn && dragOverIndex !== null && dragOverIndex >= col.tasks.length && (
                        <div className="h-1 rounded-full bg-[var(--sys-blue)] mx-1 transition-all" />
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      </SkeletonTransition>
    </div>
  );
}
