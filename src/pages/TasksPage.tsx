import React, { useCallback, useEffect, useState } from 'react';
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
} from 'lucide-react';
import { productApi, taskApi } from '../lib/api';
import type { BoardColumnResponse, ProductResponse, TaskResponse } from '../types/api';
import type { WorkspaceOutletContext } from '../components/layout/AppShell';
import { DEFAULT_TASK_STATUSES, getStatusMeta } from '../lib/status';
import { formatShortDate } from '../lib/utils';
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

export function TasksPage() {
  const { openTaskInspector, openCreateTask, refreshTrigger } = useOutletContext<WorkspaceOutletContext>();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [viewMode, setViewMode] = useState<TaskViewMode>('list');
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [board, setBoard] = useState<Record<string, BoardColumnResponse>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const selectedProductId = searchParams.get('product_id') || '';

  useEffect(() => {
    productApi.list().then(setProducts).catch(() => {});
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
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
      setLoading(false);
    }
  }, [viewMode, selectedProductId, priority, search, toast]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTrigger]);

  const handleQuickStatus = async (task: TaskResponse, nextStatus: string) => {
    try {
      await taskApi.updateStatus(task.id, nextStatus);
      toast('Status updated', 'success', `${task.task_code} → ${getStatusMeta(nextStatus).label}`);
      loadData();
    } catch (err) {
      toast('Status update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const toggleGroup = (st: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [st]: !prev[st] }));
  };

  // Group tasks by canonical status order for ClickUp-style List View
  const groupedList = DEFAULT_TASK_STATUSES.map((st) => ({
    status: st,
    items: tasks.filter((t) => t.status.toLowerCase() === st),
  })).filter((g) => g.items.length > 0);

  // Include any custom product statuses not in default list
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
            <option value="">All Product Spaces</option>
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
        /* CLICKUP-STYLE GROUPED LIST VIEW */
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
              return (
                <section key={group.status} className="apple-card overflow-hidden">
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
                              onClick={() => openTaskInspector(task.id)}
                              className="hover:bg-[var(--bg-hover)] transition-colors cursor-pointer group"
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
        /* CLICKUP-STYLE KANBAN BOARD VIEW (/tasks/board) */
        <div className="flex gap-4 overflow-x-auto pb-4 -mx-1 px-1">
          {DEFAULT_TASK_STATUSES.map((st) => {
            const col = board[st] || { tasks: [], total: 0, page: 1, limit: 20 };
            const meta = getStatusMeta(st);
            return (
              <div
                key={st}
                className="w-[300px] shrink-0 rounded-2xl bg-[var(--bg-surface-secondary)]/65 border border-[var(--separator)] flex flex-col max-h-[calc(100vh-195px)]"
              >
                <div className="px-3.5 py-3 flex items-center justify-between border-b border-[var(--separator)]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: meta.dotColor }} />
                    <span className="text-[13px] font-semibold text-[var(--label-primary)]">{meta.label}</span>
                    <span className="text-[11.5px] font-semibold tabular-nums px-1.5 py-0.2 rounded-full bg-[var(--bg-surface)] text-[var(--label-secondary)] border border-[var(--separator)]">
                      {col.total}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateTask(selectedProductId ? Number(selectedProductId) : undefined, st)}
                    aria-label={`Add task in ${meta.label}`}
                    className="p-1 rounded-lg text-[var(--label-tertiary)] hover:text-[var(--sys-blue)] hover:bg-[var(--bg-surface)] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                  {col.tasks.length === 0 ? (
                    <div className="py-8 text-center text-[12px] text-[var(--label-tertiary)]">
                      No tasks in {meta.label}
                    </div>
                  ) : (
                    col.tasks.map((task) => (
                      <div
                        key={task.id}
                        onClick={() => openTaskInspector(task.id)}
                        className="apple-card p-3.5 space-y-2.5 hover:border-[var(--sys-blue)]/45 transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-code text-[11px] font-medium text-[var(--label-tertiary)]">
                            {task.task_code} · {task.product_name}
                          </span>
                          <span className="font-mono-code text-[11.5px] font-semibold text-[var(--sys-blue)] tabular-nums">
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

                        <div
                          className="pt-2 border-t border-[var(--separator)] flex items-center justify-between"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center gap-2 text-[11px] text-[var(--label-tertiary)]">
                            {task.test_cases_count ? <span>TC: {task.test_cases_count}</span> : null}
                            {task.bugs_count ? (
                              <span className="text-[var(--sys-red)]">Bugs: {task.bugs_count}</span>
                            ) : null}
                          </div>
                          <select
                            aria-label={`Move ${task.task_code}`}
                            value={task.status}
                            onChange={(e) => handleQuickStatus(task, e.target.value)}
                            className="h-6 px-1.5 rounded-md bg-[var(--bg-surface-secondary)] text-[11px] text-[var(--label-secondary)] border border-[var(--separator)] cursor-pointer"
                          >
                            {DEFAULT_TASK_STATUSES.map((opt) => (
                              <option key={opt} value={opt}>
                                Move → {getStatusMeta(opt).label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))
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
