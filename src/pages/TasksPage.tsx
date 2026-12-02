import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { productApi, taskApi } from '../lib/api';
import type { BoardColumnResponse, ProductResponse, TaskResponse } from '../types/api';
import type { WorkspaceOutletContext } from '../components/layout/AppShell';
import { DEFAULT_TASK_STATUSES, getStatusMeta } from '../lib/status';
import { cn, formatShortDate } from '../lib/utils';
import {
  Avatar,
  Button,
  EmptyState,
  PriorityBadge,
  SearchField,
  SegmentedControl,
  Skeleton,
  StatusPill,
} from '../components/ui/Primitives';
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
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [board, setBoard] = useState<Record<string, BoardColumnResponse>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Drag & Drop state (Board & List views)
  const [draggingTaskId, setDraggingTaskId] = useState<number | null>(null);
  const [draggingSourceStatus, setDraggingSourceStatus] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const dragTaskRef = useRef<{ task: TaskResponse; sourceStatus: string } | null>(null);
  const justDraggedRef = useRef(false);
  const boardScrollRef = useRef<HTMLDivElement>(null);

  const selectedProductId = searchParams.get('product_id') || '';

  useEffect(() => {
    productApi.list().then(setProducts).catch(() => {});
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
          setTasks(res.tasks);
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

      // 2. Optimistically update List tasks state
      if (statusChanged) {
        setTasks((curr) =>
          curr.map((t) =>
            t.id === task.id ? { ...t, status: normTarget, updated_at: new Date().toISOString() } : t
          )
        );
      }

      // 3. Persist to backend without skeleton flash
      try {
        if (statusChanged) {
          await taskApi.updateStatus(task.id, normTarget);
          toast('Status updated', 'success', `${task.task_code} → ${getStatusMeta(normTarget).label}`);
        }
        if (targetColumnTasksAfter.length > 0) {
          await taskApi
            .reorder(targetColumnTasksAfter.map((t, idx) => ({ id: t.id, order_index: idx })))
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

  const handleDropOnStatus = async (e: React.DragEvent<HTMLElement>, targetStatus: string) => {
    e.preventDefault();
    e.stopPropagation();
    const payload = dragTaskRef.current;
    const insertIdx = dragOverStatus === targetStatus ? dragOverIndex ?? undefined : undefined;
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

      {/* Loading State */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      ) : viewMode === 'list' ? (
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
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[var(--separator)] text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                            <th className="py-2 pl-4 pr-3 w-28">Code</th>
                            <th className="py-2 px-3">Task Name</th>
                            <th className="py-2 px-3 w-36">Assignee</th>
                            <th className="py-2 px-3 w-28">Priority</th>
                            <th className="py-2 px-3 w-28">Due</th>
                            <th className="py-2 px-3 w-20 text-right">Points</th>
                            <th className="py-2 pl-3 pr-4 w-40 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--separator)] text-[13.5px]">
                          {group.items.map((task) => (
                            <tr
                              key={task.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, task, group.status)}
                              onDragEnd={handleDragEnd}
                              onClick={() => {
                                if (!justDraggedRef.current) openTaskInspector(task.id);
                              }}
                              className={cn(
                                'hover:bg-[var(--bg-hover)] transition-colors cursor-grab active:cursor-grabbing group',
                                draggingTaskId === task.id && 'opacity-45'
                              )}
                            >
                              <td className="py-2.5 pl-4 pr-3 font-mono-code text-[12px] text-[var(--label-secondary)] whitespace-nowrap">
                                {task.task_code}
                              </td>
                              <td className="py-2.5 px-3 min-w-[260px]">
                                <div className="font-medium text-[var(--label-primary)] group-hover:text-[var(--sys-blue)] transition-colors">
                                  {task.title}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11.5px] text-[var(--label-tertiary)]">
                                  {task.product_name && <span>{task.product_name}</span>}
                                  {task.subtasks && task.subtasks.length > 0 && (
                                    <span>· {task.subtasks.length} subtasks</span>
                                  )}
                                  {task.test_cases_count ? (
                                    <span className="inline-flex items-center gap-0.5">
                                      · <FlaskConical className="w-3 h-3" /> {task.test_cases_count}
                                    </span>
                                  ) : null}
                                  {task.bugs_count ? (
                                    <span className="inline-flex items-center gap-0.5 text-[var(--sys-red)]">
                                      · <Bug className="w-3 h-3" /> {task.bugs_count}
                                    </span>
                                  ) : null}
                                  {task.git_links && task.git_links.length > 0 && (
                                    <span className="inline-flex items-center gap-0.5">
                                      · <GitBranch className="w-3 h-3" /> {task.git_links.length}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="flex -space-x-1.5">
                                  {task.assignees && task.assignees.length > 0 ? (
                                    task.assignees.slice(0, 3).map((a) => (
                                      <Avatar key={a.id} name={a.user_name} src={a.profile_picture} size="xs" />
                                    ))
                                  ) : (
                                    <span className="text-[12px] text-[var(--label-tertiary)]">—</span>
                                  )}
                                </div>
                              </td>
                              <td className="py-2.5 px-3">
                                <PriorityBadge priority={task.priority} />
                              </td>
                              <td className="py-2.5 px-3 text-[12.5px] text-[var(--label-secondary)] whitespace-nowrap">
                                {task.due_date ? formatShortDate(task.due_date) : '—'}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono-code text-[13px] font-semibold tabular-nums text-[var(--label-primary)]">
                                {task.total_points}
                              </td>
                              <td
                                className="py-2.5 pl-3 pr-4 text-right"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <select
                                  aria-label={`Change status for ${task.task_code}`}
                                  value={task.status}
                                  onChange={(e) => handleQuickStatus(task, e.target.value)}
                                  className="h-7 px-2.5 rounded-lg bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12px] text-[var(--label-primary)] whitespace-nowrap min-w-[148px] cursor-pointer"
                                >
                                  {DEFAULT_TASK_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {getStatusMeta(st).label}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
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
                  'w-[300px] shrink-0 rounded-2xl border flex flex-col max-h-[calc(100vh-195px)] transition-all duration-150',
                  isOverColumn
                    ? 'bg-[var(--sys-blue)]/[0.05] border-[var(--sys-blue)] ring-2 ring-[var(--sys-blue)]/20'
                    : 'bg-[var(--bg-surface-secondary)]/65 border-[var(--separator)]'
                )}
              >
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
                              <div className="h-1 rounded-full bg-[var(--sys-blue)] mx-1 transition-all" />
                            )}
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
                                isDragging && 'opacity-40 scale-[0.98] ring-2 ring-[var(--sys-blue)]/40'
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
    </div>
  );
}
