import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bug,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDot,
  ExternalLink,
  FileText,
  Flag,
  FlaskConical,
  GitBranch,
  GitPullRequest,
  Layers,
  Link2,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sparkles,
  Tag,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { taskApi, userApi } from '../../lib/api';
import type {
  BugResponse,
  TaskActivityResponse,
  TaskResponse,
  TestCaseResponse,
  UserResponse,
} from '../../types/api';
import {
  DEFAULT_TASK_STATUSES,
  UIUX_TASK_STATUSES,
  getPriorityMeta,
  getStatusMeta,
} from '../../lib/status';
import { cn, formatDate, formatRelativeTime } from '../../lib/utils';
import {
  Avatar,
  Button,
  PriorityBadge,
  Skeleton,
  StatusPill,
  inputClass,
  textareaClass,
} from '../ui/Primitives';
import { useToast } from '../../context/ToastContext';

type MetaEditor = 'status' | 'assignee' | 'priority' | 'points' | null;
type CollapsibleKey = 'description' | 'acceptance' | 'subtasks' | 'testCases' | 'bugs' | 'git';

const PRIORITY_OPTIONS = ['urgent', 'high', 'normal', 'low'] as const;

export function TaskInspectorDrawer({
  taskId,
  onClose,
  onUpdated,
  isUiUxRoom = false,
}: {
  taskId: number | null;
  onClose: () => void;
  onUpdated?: () => void;
  isUiUxRoom?: boolean;
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [activities, setActivities] = useState<TaskActivityResponse[]>([]);
  const [testCases, setTestCases] = useState<TestCaseResponse[]>([]);
  const [bugs, setBugs] = useState<BugResponse[]>([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [busy, setBusy] = useState(false);

  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState('');
  const [collapsed, setCollapsed] = useState<Record<CollapsibleKey, boolean>>({
    description: false,
    acceptance: false,
    subtasks: false,
    testCases: true,
    bugs: true,
    git: true,
  });

  const [openMeta, setOpenMeta] = useState<MetaEditor>(null);
  const [metaSearch, setMetaSearch] = useState('');
  const [pointsDraft, setPointsDraft] = useState('');
  const metaRef = useRef<HTMLDivElement>(null);

  const toggleSection = (key: CollapsibleKey) => {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const loadAll = useCallback(
    async (id: number) => {
      setLoading(true);
      try {
        const [t, acts, tcs, bgs, usrs] = await Promise.all([
          taskApi.get(id),
          taskApi.listActivities(id).catch(() => []),
          taskApi.listTestCases(id).catch(() => ({ items: [], total: 0 })),
          taskApi.listBugs(id).catch(() => []),
          userApi.list().catch(() => []),
        ]);
        setTask(t);
        setActivities(acts);
        setTestCases(tcs.items);
        setBugs(bgs);
        setUsers(usrs);
      } catch (err) {
        toast('Failed to load task', 'error', err instanceof Error ? err.message : '');
        onClose();
      } finally {
        setLoading(false);
      }
    },
    [toast, onClose]
  );

  useEffect(() => {
    if (!taskId) return;
    setOpenMeta(null);
    setEditingDesc(false);
    setAddingSubtask(false);
    loadAll(taskId);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openMeta) setOpenMeta(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [taskId, loadAll, onClose, openMeta]);

  useEffect(() => {
    if (!openMeta) return;
    const onDown = (e: MouseEvent) => {
      if (metaRef.current && !metaRef.current.contains(e.target as Node)) {
        setOpenMeta(null);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [openMeta]);

  // Determine role-appropriate status list (UI/UX room vs Dev/QA/PM)
  const useUiUxStatuses = useMemo(() => {
    if (isUiUxRoom) return true;
    const st = (task?.status || '').toLowerCase();
    return ['design request', 'design proses', 'review pm/apm', 'complete task'].includes(st);
  }, [isUiUxRoom, task?.status]);

  const roleStatuses = useMemo(
    () => (useUiUxStatuses ? [...UIUX_TASK_STATUSES] : [...DEFAULT_TASK_STATUSES]),
    [useUiUxStatuses]
  );

  if (!taskId) return null;

  const handleStatusChange = async (nextStatus: string) => {
    if (!task) return;
    try {
      await taskApi.updateStatus(task.id, nextStatus);
      toast('Status updated', 'success', `${task.task_code} → ${getStatusMeta(nextStatus).label}`);
      setOpenMeta(null);
      await loadAll(task.id);
      onUpdated?.();
    } catch (err) {
      toast('Status update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleTaskFieldUpdate = async (patch: Partial<TaskResponse>, successLabel: string) => {
    if (!task) return;
    try {
      await taskApi.update(task.id, patch);
      toast(successLabel, 'success');
      setOpenMeta(null);
      await loadAll(task.id);
      onUpdated?.();
    } catch (err) {
      toast('Update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleToggleAssignee = async (u: UserResponse) => {
    if (!task) return;
    const current = task.assignees || [];
    const exists = current.some((a) => a.user_id === u.id);
    const nextAssignees = exists
      ? current.filter((a) => a.user_id !== u.id)
      : [
          ...current,
          {
            id: Date.now(),
            user_id: u.id,
            user_name: u.name,
            profile_picture: u.profile_picture,
            role_name: u.role_name,
            points: 0,
          },
        ];
    await handleTaskFieldUpdate({ assignees: nextAssignees }, 'Assignees updated');
  };

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !newSubtask.trim()) return;
    setBusy(true);
    try {
      await taskApi.createSubtask(task.id, {
        title: newSubtask.trim(),
        status: useUiUxStatuses ? 'design request' : 'backlog',
      });
      setNewSubtask('');
      await loadAll(task.id);
      onUpdated?.();
      toast('Subtask added', 'success');
    } catch (err) {
      toast('Could not add subtask', 'error', err instanceof Error ? err.message : '');
    } finally {
      setBusy(false);
    }
  };

  const handleSubtaskStatus = async (subId: number, status: string) => {
    if (!task) return;
    try {
      await taskApi.updateSubtask(task.id, subId, { status });
      await loadAll(task.id);
      onUpdated?.();
    } catch (err) {
      toast('Failed updating subtask', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !newComment.trim()) return;
    setBusy(true);
    try {
      await taskApi.addActivity(task.id, newComment.trim());
      setNewComment('');
      await loadAll(task.id);
    } catch (err) {
      toast('Failed posting comment', 'error', err instanceof Error ? err.message : '');
    } finally {
      setBusy(false);
    }
  };

  const handleRunTest = async (tcId: number, status: 'passed' | 'failed') => {
    if (!task) return;
    try {
      await taskApi.addTestResult(tcId, { environment: 'development', status });
      toast(`Test marked ${status}`, status === 'passed' ? 'success' : 'error');
      await loadAll(task.id);
    } catch (err) {
      toast('Could not save test result', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleBugStatus = async (bugId: number, status: string) => {
    if (!task) return;
    try {
      await taskApi.updateBug(bugId, { status });
      toast('Bug updated', 'success', `Status → ${status}`);
      await loadAll(task.id);
    } catch (err) {
      toast('Could not update bug', 'error', err instanceof Error ? err.message : '');
    }
  };

  const assignedIds = new Set((task?.assignees || []).map((a) => a.user_id));
  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(metaSearch.toLowerCase()) ||
      (u.role_name || '').toLowerCase().includes(metaSearch.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/40 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Task Detail Popup"
        className="w-full max-w-[1120px] h-[88vh] rounded-[20px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* ── TOP POPUP BAR (ClickUp Breadcrumb + Close) ── */}
        <div className="px-5 py-3 border-b border-[var(--separator)] flex items-center justify-between gap-3 shrink-0 bg-[var(--bg-surface)]">
          <div className="flex items-center gap-2 min-w-0 text-[12.5px] text-[var(--label-secondary)]">
            <Layers className="w-3.5 h-3.5 text-[var(--sys-blue)] shrink-0" />
            <span className="truncate font-medium">{task?.product_name || 'Workspace'}</span>
            <span>/</span>
            {task && <StatusPill status={task.status} size="xs" />}
            {task?.task_code && (
              <>
                <span>/</span>
                <span className="font-mono-code text-[12px] font-semibold text-[var(--label-primary)]">
                  {task.task_code}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="w-7 h-7 rounded-full bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-tertiary)] flex items-center justify-center text-[var(--label-secondary)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── MAIN 2-COLUMN SPLIT BODY ── */}
        {loading && !task ? (
          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
            <div className="lg:col-span-8 space-y-4">
              <Skeleton className="h-8 w-2/3" />
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-44 w-full" />
            </div>
            <div className="lg:col-span-4 space-y-3">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        ) : task ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0">
            {/* ── LEFT PANE (~65%): Title + 2-Col Editable Metadata + Tabs Content ── */}
            <div className="lg:col-span-8 flex flex-col min-h-0 overflow-y-auto p-6 space-y-5">
              {/* Task Code + Display Title */}
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[var(--label-secondary)]">
                    <CircleDot className="w-3 h-3 text-[var(--sys-blue)]" /> Task
                  </span>
                  <span className="font-mono-code text-[12px] font-semibold text-[var(--label-tertiary)]">
                    {task.task_code}
                  </span>
                </div>
                <h2 className="text-[21px] font-semibold text-[var(--label-primary)] font-display leading-snug">
                  {task.title}
                </h2>
              </div>

              {/* ── 2-COLUMN INLINE-EDITABLE METADATA GRID (Backend-Backed Fields Only) ── */}
              <div
                ref={metaRef}
                className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 py-4 border-y border-[var(--separator)] text-[13px]"
              >
                {/* Status (Role-Aware Popover) */}
                <div className="relative flex items-center gap-3">
                  <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                    <CircleDot className="w-3.5 h-3.5" /> Status
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMetaSearch('');
                      setOpenMeta(openMeta === 'status' ? null : 'status');
                    }}
                    className="cursor-pointer hover:opacity-85 transition-opacity"
                  >
                    <StatusPill status={task.status} />
                  </button>

                  {openMeta === 'status' && (
                    <div className="absolute left-28 top-full mt-1.5 z-40 w-[230px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-2 space-y-1">
                      <div className="px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                        {useUiUxStatuses ? 'UI/UX Room Statuses' : 'Workflow Statuses'}
                      </div>
                      <div className="max-h-[220px] overflow-y-auto space-y-0.5">
                        {roleStatuses.map((s) => {
                          const m = getStatusMeta(s);
                          const active = s.toLowerCase() === task.status.toLowerCase();
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => handleStatusChange(s)}
                              className={cn(
                                'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer',
                                active
                                  ? 'bg-[var(--bg-active)] text-[var(--sys-blue)] font-medium'
                                  : 'hover:bg-[var(--bg-hover)] text-[var(--label-primary)]'
                              )}
                            >
                              <span className="flex items-center gap-2">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: m.dotColor }}
                                />
                                <span>{m.label}</span>
                              </span>
                              {active && <Check className="w-3.5 h-3.5" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Assignees (Searchable Picker Popover) */}
                <div className="relative flex items-center gap-3">
                  <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                    <Users className="w-3.5 h-3.5" /> Assignees
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMetaSearch('');
                      setOpenMeta(openMeta === 'assignee' ? null : 'assignee');
                    }}
                    className="flex items-center gap-1.5 px-2 py-1 -ml-2 rounded-lg hover:bg-[var(--bg-hover)] cursor-pointer min-w-0"
                  >
                    {task.assignees && task.assignees.length > 0 ? (
                      <>
                        <div className="flex -space-x-1.5">
                          {task.assignees.slice(0, 3).map((a) => (
                            <Avatar
                              key={a.user_id}
                              name={a.user_name}
                              src={a.profile_picture}
                              size="xs"
                              className="ring-2 ring-[var(--bg-surface)]"
                            />
                          ))}
                        </div>
                        <span className="text-[12.5px] font-medium text-[var(--label-primary)] truncate">
                          {task.assignees.map((a) => a.user_name.split(' ')[0]).join(', ')}
                        </span>
                      </>
                    ) : (
                      <span className="text-[12.5px] text-[var(--label-tertiary)]">Unassigned</span>
                    )}
                  </button>

                  {openMeta === 'assignee' && (
                    <div className="absolute left-28 top-full mt-1.5 z-40 w-[240px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-2 space-y-1.5">
                      <div className="relative flex items-center">
                        <Search className="w-3.5 h-3.5 text-[var(--label-tertiary)] absolute left-2.5 pointer-events-none" />
                        <input
                          type="text"
                          autoFocus
                          value={metaSearch}
                          onChange={(e) => setMetaSearch(e.target.value)}
                          placeholder="Search people…"
                          className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12px] text-[var(--label-primary)] focus:outline-none focus:border-[var(--sys-blue)]"
                        />
                      </div>
                      <div className="max-h-[200px] overflow-y-auto space-y-0.5">
                        {filteredUsers.map((u) => {
                          const assigned = assignedIds.has(u.id);
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => handleToggleAssignee(u)}
                              className={cn(
                                'w-full px-2 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 cursor-pointer',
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
                              {assigned && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Due Date (Inline Date Picker) */}
                <div className="flex items-center gap-3">
                  <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                    <Calendar className="w-3.5 h-3.5" /> Due date
                  </span>
                  <input
                    type="date"
                    aria-label="Due date"
                    value={task.due_date ? task.due_date.slice(0, 10) : ''}
                    onChange={(e) =>
                      handleTaskFieldUpdate({ due_date: e.target.value || null }, 'Due date updated')
                    }
                    className="h-7 px-2 -ml-2 rounded-lg bg-transparent hover:bg-[var(--bg-hover)] focus:bg-[var(--bg-surface-secondary)] border border-transparent focus:border-[var(--sys-blue)] text-[12.5px] font-medium text-[var(--label-primary)] tabular-nums cursor-pointer focus:outline-none"
                  />
                </div>

                {/* Priority (Inline Picker Popover) */}
                <div className="relative flex items-center gap-3">
                  <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                    <Flag className="w-3.5 h-3.5" /> Priority
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpenMeta(openMeta === 'priority' ? null : 'priority')}
                    className="cursor-pointer hover:opacity-85 transition-opacity"
                  >
                    <PriorityBadge priority={task.priority} />
                  </button>

                  {openMeta === 'priority' && (
                    <div className="absolute left-28 top-full mt-1.5 z-40 w-[160px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1.5 space-y-0.5">
                      {PRIORITY_OPTIONS.map((p) => {
                        const pm = getPriorityMeta(p);
                        const active = (task.priority || '').toLowerCase() === p;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => handleTaskFieldUpdate({ priority: p }, 'Priority updated')}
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

                {/* Sprint Points (Inline Number Edit) */}
                <div className="flex items-center gap-3">
                  <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                    <Sparkles className="w-3.5 h-3.5" /> Sprint points
                  </span>
                  {openMeta === 'points' ? (
                    <input
                      type="number"
                      min={0}
                      max={100}
                      autoFocus
                      value={pointsDraft}
                      onChange={(e) => setPointsDraft(e.target.value)}
                      onBlur={() => {
                        const n = Number(pointsDraft);
                        if (!Number.isNaN(n) && n >= 0 && n !== task.total_points) {
                          handleTaskFieldUpdate({ total_points: n }, 'Points updated');
                        } else {
                          setOpenMeta(null);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const n = Number(pointsDraft);
                          if (!Number.isNaN(n) && n >= 0) {
                            handleTaskFieldUpdate({ total_points: n }, 'Points updated');
                          }
                        }
                      }}
                      className="w-16 h-7 px-2 rounded-lg bg-[var(--bg-surface-secondary)] border border-[var(--sys-blue)] text-[12.5px] tabular-nums text-[var(--label-primary)] focus:outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setPointsDraft(String(task.total_points || 0));
                        setOpenMeta('points');
                      }}
                      className="px-2 py-0.5 -ml-2 rounded-lg hover:bg-[var(--bg-hover)] text-[13px] font-semibold tabular-nums text-[var(--label-primary)] cursor-pointer"
                    >
                      {task.total_points || 0} pts
                    </button>
                  )}
                </div>

                {/* Tags */}
                <div className="flex items-center gap-3">
                  <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                    <Tag className="w-3.5 h-3.5" /> Tags
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {task.tags && task.tags.length > 0 ? (
                      task.tags.map((tg) => (
                        <span
                          key={tg.id}
                          className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--sys-blue)]/12 text-[var(--sys-blue)]"
                        >
                          {tg.name}
                        </span>
                      ))
                    ) : (
                      <span className="text-[12.5px] text-[var(--label-tertiary)]">—</span>
                    )}
                  </div>
                </div>
              </div>

              {/* ── VERTICAL COLLAPSIBLE SECTIONS (ClickUp + Existing SDLC) ── */}

              {/* 1. Description (Inline Click-to-Edit) */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => toggleSection('description')}
                  className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-pointer"
                >
                  {collapsed.description ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  <span>Description</span>
                </button>
                {!collapsed.description && (
                  editingDesc ? (
                    <div className="space-y-2">
                      <textarea
                        rows={3}
                        autoFocus
                        value={descDraft}
                        onChange={(e) => setDescDraft(e.target.value)}
                        placeholder="Write task description…"
                        className={textareaClass}
                      />
                      <div className="flex items-center justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setEditingDesc(false)}>
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={async () => {
                            await handleTaskFieldUpdate({ description: descDraft }, 'Description updated');
                            setEditingDesc(false);
                          }}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setDescDraft(task.description || '');
                        setEditingDesc(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          setDescDraft(task.description || '');
                          setEditingDesc(true);
                        }
                      }}
                      className="p-3.5 rounded-xl bg-[var(--bg-surface-secondary)]/45 border border-[var(--separator)] hover:border-[var(--sys-blue)]/40 cursor-pointer transition-colors"
                    >
                      <p className="text-[13.5px] text-[var(--label-primary)] leading-relaxed whitespace-pre-wrap">
                        {task.description || (
                          <span className="text-[var(--label-tertiary)]">Click to add description…</span>
                        )}
                      </p>
                    </div>
                  )
                )}
              </div>

              {/* 2. Acceptance Criteria / Linked PRDs (from SDLC Image 4) */}
              <div className="space-y-2 pt-1 border-t border-[var(--separator)]/70">
                <div className="flex items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => toggleSection('acceptance')}
                    className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-pointer"
                  >
                    {collapsed.acceptance ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    <FileText className="w-3.5 h-3.5" />
                    <span>Acceptance Criteria</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[10.5px] bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)] tabular-nums">
                      {task.prds?.length || 0}
                    </span>
                  </button>
                  <Link
                    to={task.product_id ? `/prds?product_id=${task.product_id}` : '/prds'}
                    onClick={onClose}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--sys-blue)] hover:underline"
                  >
                    <Link2 className="w-3.5 h-3.5" /> Link From PRD
                  </Link>
                </div>

                {!collapsed.acceptance && (
                  (task.prds && task.prds.length > 0) ? (
                    <div className="space-y-1.5">
                      {task.prds.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[var(--bg-surface-secondary)]/50 border border-[var(--separator)] text-[13px]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="w-4 h-4 text-[var(--sys-blue)] shrink-0" />
                            <span className="font-medium text-[var(--label-primary)] truncate">{p.feature}</span>
                          </div>
                          {p.product_name && (
                            <span className="text-[11px] px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--separator)] text-[var(--label-secondary)] shrink-0">
                              {p.product_name}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-5 px-4 rounded-xl bg-[var(--bg-surface-secondary)]/35 border border-dashed border-[var(--separator)] text-center space-y-2">
                      <p className="text-[12.5px] text-[var(--label-secondary)]">
                        Belum ada acceptance criteria
                      </p>
                      <Link
                        to={task.product_id ? `/prds?product_id=${task.product_id}` : '/prds'}
                        onClick={onClose}
                      >
                        <Button size="sm" variant="secondary">
                          <Link2 className="w-3.5 h-3.5" /> Link Scenario Dari PRD
                        </Button>
                      </Link>
                    </div>
                  )
                )}
              </div>

              {/* 3. Subtasks (SDLC Table + ClickUp Inline Add) */}
              <div className="space-y-2 pt-1 border-t border-[var(--separator)]/70">
                <div className="flex items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => toggleSection('subtasks')}
                    className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-pointer"
                  >
                    {collapsed.subtasks ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    <span>Subtasks</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[10.5px] bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)] tabular-nums">
                      {(task.subtasks || []).length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCollapsed((prev) => ({ ...prev, subtasks: false }));
                      setAddingSubtask(true);
                    }}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--sys-blue)] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Task
                  </button>
                </div>

                {!collapsed.subtasks && (
                  <div className="border border-[var(--separator)] rounded-xl overflow-hidden bg-[var(--bg-surface)]">
                    {/* Table Header */}
                    <div className="grid grid-cols-[minmax(0,1fr)_125px_56px_76px_76px] items-center gap-2 px-3 py-2 bg-[var(--bg-surface-secondary)]/55 border-b border-[var(--separator)] text-[10.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                      <span>Name</span>
                      <span>Status</span>
                      <span className="text-right">Points</span>
                      <span className="text-center">Assignee</span>
                      <span className="text-right">Priority</span>
                    </div>

                    {(task.subtasks || []).length === 0 && !addingSubtask ? (
                      <p className="text-[12.5px] text-[var(--label-tertiary)] text-center py-4">
                        Belum ada subtask. Klik + Add Task untuk menambahkan.
                      </p>
                    ) : (
                      <div className="divide-y divide-[var(--separator)]/60">
                        {(task.subtasks || []).map((sub) => (
                          <div
                            key={sub.id}
                            className="grid grid-cols-[minmax(0,1fr)_125px_56px_76px_76px] items-center gap-2 px-3 py-2 hover:bg-[var(--bg-hover)] text-[12.5px]"
                          >
                            <div className="min-w-0 flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: getStatusMeta(sub.status).dotColor }}
                              />
                              <span className="truncate font-medium text-[var(--label-primary)]">
                                {sub.title}
                              </span>
                            </div>

                            <select
                              aria-label={`Status for ${sub.title}`}
                              value={sub.status}
                              onChange={(e) => handleSubtaskStatus(sub.id, e.target.value)}
                              className="h-6.5 px-1.5 rounded-md bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[11.5px] text-[var(--label-primary)] cursor-pointer truncate"
                            >
                              {roleStatuses.map((s) => (
                                <option key={s} value={s}>
                                  {getStatusMeta(s).label}
                                </option>
                              ))}
                            </select>

                            <span className="text-right tabular-nums text-[12px] text-[var(--label-secondary)]">
                              {sub.total_points || 0}
                            </span>

                            <div className="flex justify-center">
                              {sub.assignees && sub.assignees.length > 0 ? (
                                <div className="flex -space-x-1">
                                  {sub.assignees.slice(0, 2).map((a) => (
                                    <Avatar key={a.user_id} name={a.user_name} src={a.profile_picture} size="xs" />
                                  ))}
                                </div>
                              ) : (
                                <span className="text-[11px] text-[var(--label-quaternary)]">—</span>
                              )}
                            </div>

                            <div className="flex justify-end">
                              <PriorityBadge priority={sub.priority} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Inline ClickUp "+ Add Task" Composer */}
                    {addingSubtask && (
                      <form
                        onSubmit={async (e) => {
                          await handleAddSubtask(e);
                          setAddingSubtask(false);
                        }}
                        className="p-2.5 border-t border-[var(--separator)] bg-[var(--bg-surface-secondary)]/35 flex items-center gap-2"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={newSubtask}
                          onChange={(e) => setNewSubtask(e.target.value)}
                          placeholder="Task Name…"
                          className={inputClass}
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setAddingSubtask(false);
                            setNewSubtask('');
                          }}
                        >
                          Cancel
                        </Button>
                        <Button type="submit" size="sm" loading={busy}>
                          Save
                        </Button>
                      </form>
                    )}
                  </div>
                )}
              </div>

              {/* 4. Test Cases (Collapsible) */}
              <div className="space-y-2 pt-1 border-t border-[var(--separator)]/70">
                <button
                  type="button"
                  onClick={() => toggleSection('testCases')}
                  className="pt-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-pointer"
                >
                  {collapsed.testCases ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>Test Cases</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10.5px] bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)] tabular-nums">
                    {testCases.length}
                  </span>
                </button>
                {!collapsed.testCases && (
                  testCases.length === 0 ? (
                    <p className="text-[12.5px] text-[var(--label-tertiary)] pl-5">No test cases linked.</p>
                  ) : (
                    <div className="space-y-2">
                      {testCases.map((tc) => (
                        <div
                          key={tc.id}
                          className="p-3 rounded-xl bg-[var(--bg-surface-secondary)]/50 border border-[var(--separator)] flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-[13px] font-medium text-[var(--label-primary)] truncate">
                              {tc.title}
                            </div>
                            <div className="mt-1">
                              <StatusPill
                                status={
                                  tc.latest_results?.development ||
                                  tc.latest_results?.staging ||
                                  Object.values(tc.latest_results || {})[0] ||
                                  'untested'
                                }
                                size="xs"
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button size="sm" variant="secondary" onClick={() => handleRunTest(tc.id, 'passed')}>
                              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sys-green)]" /> Pass
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => handleRunTest(tc.id, 'failed')}>
                              <XCircle className="w-3.5 h-3.5" /> Fail
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </div>

              {/* 5. Bugs (Collapsible) */}
              <div className="space-y-2 pt-1 border-t border-[var(--separator)]/70">
                <button
                  type="button"
                  onClick={() => toggleSection('bugs')}
                  className="pt-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-pointer"
                >
                  {collapsed.bugs ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  <Bug className="w-3.5 h-3.5" />
                  <span>Bugs</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10.5px] bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)] tabular-nums">
                    {bugs.length}
                  </span>
                </button>
                {!collapsed.bugs && (
                  bugs.length === 0 ? (
                    <p className="text-[12.5px] text-[var(--label-tertiary)] pl-5">No bugs reported.</p>
                  ) : (
                    <div className="space-y-2">
                      {bugs.map((b) => (
                        <div
                          key={b.id}
                          className="p-3 rounded-xl bg-[var(--bg-surface-secondary)]/50 border border-[var(--separator)] flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-[13px] font-medium text-[var(--label-primary)] truncate">
                              {b.title}
                            </div>
                            <div className="mt-1 flex items-center gap-2">
                              <StatusPill status={b.status} size="xs" />
                              <PriorityBadge priority={b.severity} />
                            </div>
                          </div>
                          <select
                            aria-label={`Bug status for ${b.title}`}
                            value={b.status}
                            onChange={(e) => handleBugStatus(b.id, e.target.value)}
                            className="h-7 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--separator)] text-[12px] cursor-pointer"
                          >
                            {['open', 'fixing', 'fixed', 'closed'].map((s) => (
                              <option key={s} value={s}>
                                {getStatusMeta(s).label}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </div>

              {/* 6. Git Branches & Merge Requests (Collapsible) */}
              <div className="space-y-2 pt-1 border-t border-[var(--separator)]/70">
                <button
                  type="button"
                  onClick={() => toggleSection('git')}
                  className="pt-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-pointer"
                >
                  {collapsed.git ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>Git</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10.5px] bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)] tabular-nums">
                    {(task.git_links?.length || 0) + (task.merge_requests?.length || 0)}
                  </span>
                </button>
                {!collapsed.git && (
                  <div className="space-y-2 pl-1">
                    {(task.git_links || []).length === 0 && (task.merge_requests || []).length === 0 ? (
                      <p className="text-[12.5px] text-[var(--label-tertiary)] pl-4">
                        No git branches or merge requests linked.
                      </p>
                    ) : (
                      <>
                        {(task.git_links || []).map((g) => (
                          <a
                            key={g.id}
                            href={g.repo_url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--bg-surface-secondary)]/55 border border-[var(--separator)] hover:border-[var(--sys-blue)]/40"
                          >
                            <div className="min-w-0">
                              <div className="text-[12.5px] font-medium text-[var(--label-primary)]">{g.service_name}</div>
                              <div className="font-mono-code text-[11px] text-[var(--label-secondary)] truncate">
                                {g.branch_name}
                              </div>
                            </div>
                            <ExternalLink className="w-3.5 h-3.5 text-[var(--label-tertiary)] shrink-0" />
                          </a>
                        ))}
                        {(task.merge_requests || []).map((mr) => (
                          <a
                            key={mr.id}
                            href={mr.web_url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--bg-surface-secondary)]/55 border border-[var(--separator)] hover:border-[var(--sys-blue)]/40"
                          >
                            <div className="min-w-0 flex items-center gap-2">
                              <GitPullRequest className="w-3.5 h-3.5 text-[var(--sys-blue)] shrink-0" />
                              <div className="min-w-0">
                                <div className="text-[12.5px] font-medium text-[var(--label-primary)] truncate">
                                  {mr.title}
                                </div>
                                <div className="font-mono-code text-[11px] text-[var(--label-secondary)] truncate">
                                  {mr.source_branch} → {mr.target_branch}
                                </div>
                              </div>
                            </div>
                            <StatusPill status={mr.state} size="xs" />
                          </a>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Footer Metadata (SDLC Image 4: # Code · Created by · Created · Updated) */}
              <div className="pt-3 border-t border-[var(--separator)] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[var(--label-tertiary)]">
                <span className="font-mono-code font-medium"># {task.task_code}</span>
                {task.created_by_name && <span>Created by {task.created_by_name}</span>}
                <span>Created {formatDate(task.created_at)}</span>
                <span>Updated {formatDate(task.updated_at)}</span>
              </div>
            </div>

            {/* ── RIGHT PANE (~35%): Permanent ClickUp Comments & Activity Feed ── */}
            <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[var(--separator)] bg-[var(--bg-surface-secondary)]/30 flex flex-col min-h-0">
              <div className="px-4 py-3 border-b border-[var(--separator)] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[var(--label-secondary)]" />
                  <h3 className="text-[14px] font-semibold text-[var(--label-primary)]">Comments</h3>
                  <span className="px-1.5 py-0.2 rounded-full text-[11px] font-semibold bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)] tabular-nums">
                    {activities.length}
                  </span>
                </div>
                <span className="text-[11.5px] text-[var(--label-tertiary)]">
                  Created {formatDate(task.created_at)}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {activities.length === 0 ? (
                  <p className="text-[12.5px] text-[var(--label-tertiary)] text-center py-8">
                    No activity or comments yet.
                  </p>
                ) : (
                  activities.map((a) => (
                    <div
                      key={a.id}
                      className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--separator)] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar name={a.user_name} src={a.profile_picture} size="xs" />
                          <span className="text-[12.5px] font-semibold text-[var(--label-primary)] truncate">
                            {a.user_name}
                          </span>
                        </div>
                        <span className="text-[11px] text-[var(--label-tertiary)] shrink-0">
                          {formatRelativeTime(a.created_at)}
                        </span>
                      </div>
                      <p className="text-[12.5px] text-[var(--label-secondary)] leading-relaxed whitespace-pre-wrap">
                        {a.content}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {/* Bottom Comment Composer */}
              <form
                onSubmit={handleComment}
                className="p-3 border-t border-[var(--separator)] bg-[var(--bg-surface)] flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Write a comment…"
                  className={inputClass}
                />
                <Button type="submit" size="md" loading={busy} aria-label="Send comment">
                  <Send className="w-3.5 h-3.5" />
                </Button>
              </form>
            </aside>
          </div>
        ) : null}
      </div>
    </div>
  );
}
