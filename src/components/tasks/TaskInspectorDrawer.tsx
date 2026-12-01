import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bug,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CircleDot,
  CornerDownRight,
  ExternalLink,
  FileText,
  Flag,
  FlaskConical,
  GitBranch,
  GitPullRequest,
  Layers,
  Link2,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { productApi, taskApi, userApi } from '../../lib/api';
import type {
  BugResponse,
  ProductResponse,
  SubtaskResponse,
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
  SegmentedControl,
  SheetModal,
  Skeleton,
  StatusPill,
  inputClass,
  textareaClass,
} from '../ui/Primitives';
import { useToast } from '../../context/ToastContext';

type MetaEditor = 'status' | 'assignee' | 'priority' | 'points' | 'product' | null;
type CollapsibleKey = 'acceptance' | 'subtasks' | 'testCases' | 'bugs' | 'git';

const PRIORITY_OPTIONS = ['urgent', 'high', 'normal', 'low'] as const;
const URL_REGEX = /(https?:\/\/[^\s]+)/g;

function extractUrls(text: string): string[] {
  return Array.from(new Set(text.match(URL_REGEX) || []));
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function TaskInspectorDrawer({
  taskId,
  initialSubtaskId = null,
  orderedTaskIds = [],
  onNavigateTask,
  onClose,
  onUpdated,
  isUiUxRoom = false,
}: {
  taskId: number | null;
  initialSubtaskId?: number | null;
  orderedTaskIds?: number[];
  onNavigateTask?: (taskId: number) => void;
  onClose: () => void;
  onUpdated?: () => void;
  isUiUxRoom?: boolean;
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [activeSubtaskId, setActiveSubtaskId] = useState<number | null>(initialSubtaskId);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [activities, setActivities] = useState<TaskActivityResponse[]>([]);
  const [testCases, setTestCases] = useState<TestCaseResponse[]>([]);
  const [bugs, setBugs] = useState<BugResponse[]>([]);
  const [rightTab, setRightTab] = useState<'comments' | 'activity'>('comments');
  const [linkPreviews, setLinkPreviews] = useState<Record<string, { url: string; title: string }>>({});
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionSearch, setMentionSearch] = useState('');
  const commentInputRef = useRef<HTMLInputElement>(null);

  // Inline creation states
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [newSubtask, setNewSubtask] = useState('');

  const [addingTestCase, setAddingTestCase] = useState(false);
  const [newTcTitle, setNewTcTitle] = useState('');
  const [newTcBehavior, setNewTcBehavior] = useState<'positive' | 'negative'>('positive');

  const [addingBug, setAddingBug] = useState(false);
  const [newBugTitle, setNewBugTitle] = useState('');
  const [newBugSeverity, setNewBugSeverity] = useState<'critical' | 'major' | 'normal' | 'minor'>('major');

  const [newComment, setNewComment] = useState('');
  const [busy, setBusy] = useState(false);

  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState('');
  const [collapsed, setCollapsed] = useState<Record<CollapsibleKey, boolean>>({
    acceptance: false,
    subtasks: false,
    testCases: false,
    bugs: false,
    git: true,
  });

  const [openMeta, setOpenMeta] = useState<MetaEditor>(null);
  const [metaSearch, setMetaSearch] = useState('');
  const [pointsDraft, setPointsDraft] = useState('');
  const [subtaskMenuId, setSubtaskMenuId] = useState<number | null>(null);
  const [deleteSubConfirm, setDeleteSubConfirm] = useState<{ id: number; title: string } | null>(null);
  const [closing, setClosing] = useState(false);
  const metaRef = useRef<HTMLDivElement>(null);

  const requestClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(() => {
      setClosing(false);
      onClose();
    }, 210);
  }, [closing, onClose]);

  const toggleSection = (key: CollapsibleKey) => {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const loadAll = useCallback(
    async (id: number) => {
      setLoading(true);
      try {
        const [t, acts, tcs, bgs, usrs, prods] = await Promise.all([
          taskApi.get(id),
          taskApi.listActivities(id).catch(() => []),
          taskApi.listTestCases(id).catch(() => ({ items: [], total: 0 })),
          taskApi.listBugs(id).catch(() => []),
          userApi.list().catch(() => []),
          productApi.list().catch(() => []),
        ]);
        setTask(t);
        setActivities(acts);
        setTestCases(tcs.items);
        setBugs(bgs);
        setUsers(usrs);
        setProducts(prods);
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
    setActiveSubtaskId(initialSubtaskId ?? null);
  }, [initialSubtaskId, taskId]);

  useEffect(() => {
    if (!taskId) return;
    setOpenMeta(null);
    setSubtaskMenuId(null);
    setEditingDesc(false);
    setAddingSubtask(false);
    setAddingTestCase(false);
    setAddingBug(false);
    loadAll(taskId);
  }, [taskId, loadAll]);

  useEffect(() => {
    if (!taskId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openMeta) setOpenMeta(null);
        else if (subtaskMenuId !== null) setSubtaskMenuId(null);
        else requestClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [taskId, openMeta, subtaskMenuId, requestClose]);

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

  useEffect(() => {
    const urls = activities.flatMap((a) => extractUrls(a.content || ''));
    const missing = urls.filter((u) => !linkPreviews[u]);
    if (missing.length === 0) return;
    missing.slice(0, 8).forEach((u) => {
      taskApi
        .linkPreview(u)
        .then((res) => setLinkPreviews((prev) => ({ ...prev, [u]: res })))
        .catch(() => setLinkPreviews((prev) => ({ ...prev, [u]: { url: u, title: '' } })));
    });
  }, [activities, linkPreviews]);

  const useUiUxStatuses = useMemo(() => {
    if (isUiUxRoom) return true;
    const st = (task?.status || '').toLowerCase();
    return ['design request', 'design proses', 'review pm/apm', 'complete task'].includes(st);
  }, [isUiUxRoom, task?.status]);

  const roleStatuses = useMemo(
    () => (useUiUxStatuses ? [...UIUX_TASK_STATUSES] : [...DEFAULT_TASK_STATUSES]),
    [useUiUxStatuses]
  );

  const subtasks = task?.subtasks || [];
  const activeSubtask: SubtaskResponse | null = useMemo(
    () => (activeSubtaskId ? subtasks.find((s) => s.id === activeSubtaskId) || null : null),
    [subtasks, activeSubtaskId]
  );

  // ── Up / Down Chevron Navigation (Subtasks when inside subtask, Main Tasks when in main task) ──
  const navState = useMemo(() => {
    if (activeSubtask && subtasks.length > 0) {
      const idx = subtasks.findIndex((s) => s.id === activeSubtask.id);
      return {
        canUp: idx > 0,
        canDown: idx >= 0 && idx < subtasks.length - 1,
        onUp: () => {
          if (idx > 0) setActiveSubtaskId(subtasks[idx - 1].id);
        },
        onDown: () => {
          if (idx >= 0 && idx < subtasks.length - 1) setActiveSubtaskId(subtasks[idx + 1].id);
        },
        labelUp: 'Previous subtask',
        labelDown: 'Next subtask',
      };
    }

    if (taskId && orderedTaskIds.length > 1 && onNavigateTask) {
      const idx = orderedTaskIds.indexOf(taskId);
      return {
        canUp: idx > 0,
        canDown: idx >= 0 && idx < orderedTaskIds.length - 1,
        onUp: () => {
          if (idx > 0) onNavigateTask(orderedTaskIds[idx - 1]);
        },
        onDown: () => {
          if (idx >= 0 && idx < orderedTaskIds.length - 1) onNavigateTask(orderedTaskIds[idx + 1]);
        },
        labelUp: 'Previous task',
        labelDown: 'Next task',
      };
    }

    return {
      canUp: false,
      canDown: false,
      onUp: () => {},
      onDown: () => {},
      labelUp: 'Previous task',
      labelDown: 'Next task',
    };
  }, [activeSubtask, subtasks, taskId, orderedTaskIds, onNavigateTask]);

  if (!taskId) return null;

  const handleStatusChange = async (nextStatus: string) => {
    if (!task) return;
    try {
      if (activeSubtask) {
        await taskApi.updateSubtask(task.id, activeSubtask.id, { status: nextStatus });
        toast('Subtask status updated', 'success', `${activeSubtask.subtask_code} → ${getStatusMeta(nextStatus).label}`);
      } else {
        await taskApi.updateStatus(task.id, nextStatus);
        toast('Status updated', 'success', `${task.task_code} → ${getStatusMeta(nextStatus).label}`);
      }
      setOpenMeta(null);
      await loadAll(task.id);
      onUpdated?.();
    } catch (err) {
      toast('Status update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleFieldUpdate = async (
    patch: {
      description?: string;
      priority?: string;
      due_date?: string | null;
      total_points?: number;
      product_id?: number;
      product_name?: string;
      assignees?: TaskResponse['assignees'];
    },
    successLabel: string
  ) => {
    if (!task) return;
    try {
      if (activeSubtask) {
        await taskApi.updateSubtask(task.id, activeSubtask.id, {
          ...(patch.description !== undefined ? { description: patch.description } : {}),
          ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
          ...(patch.due_date !== undefined ? { due_date: patch.due_date } : {}),
          ...(patch.total_points !== undefined ? { total_points: patch.total_points } : {}),
          ...(patch.assignees !== undefined
            ? {
                assignees: patch.assignees.map((a) => ({
                  id: a.id,
                  user_id: a.user_id,
                  user_name: a.user_name,
                  profile_picture: a.profile_picture,
                  points: a.points,
                })),
              }
            : {}),
        });
      } else {
        await taskApi.update(task.id, patch);
      }
      toast(successLabel, 'success');
      setOpenMeta(null);
      await loadAll(task.id);
      onUpdated?.();
    } catch (err) {
      toast('Update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const currentStatus = activeSubtask ? activeSubtask.status : task?.status || 'backlog';
  const currentDescription = activeSubtask ? activeSubtask.description || '' : task?.description || '';
  const currentPriority = activeSubtask ? activeSubtask.priority : task?.priority;
  const currentDueDate = activeSubtask ? activeSubtask.due_date : task?.due_date;
  const currentPoints = activeSubtask ? activeSubtask.total_points || 0 : task?.total_points || 0;
  const currentAssignees = activeSubtask ? activeSubtask.assignees || [] : task?.assignees || [];

  const handleToggleAssignee = async (u: UserResponse) => {
    const exists = currentAssignees.some((a) => a.user_id === u.id);
    const nextAssignees = exists
      ? currentAssignees.filter((a) => a.user_id !== u.id)
      : [
          ...currentAssignees,
          {
            id: Date.now(),
            user_id: u.id,
            user_name: u.name,
            profile_picture: u.profile_picture,
            role_name: u.role_name,
            points: 0,
          },
        ];
    await handleFieldUpdate({ assignees: nextAssignees }, 'Assignees updated');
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
      setAddingSubtask(false);
      await loadAll(task.id);
      onUpdated?.();
      toast('Subtask added', 'success');
    } catch (err) {
      toast('Could not add subtask', 'error', err instanceof Error ? err.message : '');
    } finally {
      setBusy(false);
    }
  };

  const handleAddTestCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !newTcTitle.trim()) return;
    setBusy(true);
    try {
      await taskApi.createTestCase(task.id, {
        title: newTcTitle.trim(),
        behavior: newTcBehavior,
        type: 'functional',
        priority: 'normal',
      });
      setNewTcTitle('');
      setAddingTestCase(false);
      await loadAll(task.id);
      onUpdated?.();
      toast('Test case added', 'success');
    } catch (err) {
      toast('Could not add test case', 'error', err instanceof Error ? err.message : '');
    } finally {
      setBusy(false);
    }
  };

  const handleAddBug = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !newBugTitle.trim()) return;
    setBusy(true);
    try {
      await taskApi.createBug({
        task_id: task.id,
        title: newBugTitle.trim(),
        severity: newBugSeverity,
      });
      setNewBugTitle('');
      setAddingBug(false);
      await loadAll(task.id);
      onUpdated?.();
      toast('Bug reported', 'success');
    } catch (err) {
      toast('Could not add bug', 'error', err instanceof Error ? err.message : '');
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

  const handleSubtaskPatch = async (
    subId: number,
    patch: { total_points?: number; priority?: string }
  ) => {
    if (!task) return;
    try {
      await taskApi.updateSubtask(task.id, subId, patch);
      await loadAll(task.id);
      onUpdated?.();
      toast('Subtask updated', 'success');
    } catch (err) {
      toast('Failed updating subtask', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleDeleteSubtask = async (subId: number) => {
    if (!task) return;
    try {
      await taskApi.deleteSubtask(task.id, subId);
      if (activeSubtaskId === subId) setActiveSubtaskId(null);
      setDeleteSubConfirm(null);
      await loadAll(task.id);
      onUpdated?.();
      toast('Subtask deleted', 'success');
    } catch (err) {
      toast('Delete failed', 'error', err instanceof Error ? err.message : '');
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

  const assignedIds = new Set(currentAssignees.map((a) => a.user_id));
  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(metaSearch.toLowerCase()) ||
      (u.role_name || '').toLowerCase().includes(metaSearch.toLowerCase())
  );

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/40 backdrop-blur-xs',
        closing ? 'animate-backdrop-fade-out pointer-events-none' : 'animate-backdrop-fade'
      )}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={activeSubtask ? 'Subtask Detail Popup' : 'Task Detail Popup'}
        className={cn(
          'w-full max-w-[1120px] h-[88vh] rounded-[20px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl flex flex-col overflow-hidden',
          closing ? 'animate-popup-bounce-out' : 'animate-popup-bounce'
        )}
      >
        {/* ── TOP POPUP BAR: Up/Down Chevrons (Top-Left) + Breadcrumb + Close ── */}
        <div className="px-4 py-3 border-b border-[var(--separator)] flex items-center justify-between gap-3 shrink-0 bg-[var(--bg-surface)]">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Prev / Next Chevrons (disabled at top/bottom boundary) */}
            <div className="inline-flex items-center rounded-lg border border-[var(--separator)] bg-[var(--bg-surface-secondary)]/60 p-0.5 shrink-0">
              <button
                type="button"
                aria-label={navState.labelUp}
                title={navState.labelUp}
                disabled={!navState.canUp}
                onClick={navState.onUp}
                className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--label-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--label-primary)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label={navState.labelDown}
                title={navState.labelDown}
                disabled={!navState.canDown}
                onClick={navState.onDown}
                className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--label-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--label-primary)] disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2 min-w-0 text-[12.5px] text-[var(--label-secondary)]">
              <Layers className="w-3.5 h-3.5 text-[var(--sys-blue)] shrink-0" />
              <span className="truncate font-medium">{task?.product_name || 'Workspace'}</span>
              <span>/</span>
              {task && <StatusPill status={currentStatus} size="xs" />}
              {activeSubtask ? (
                <>
                  <span>/</span>
                  <button
                    type="button"
                    onClick={() => setActiveSubtaskId(null)}
                    className="font-mono-code text-[12px] text-[var(--label-tertiary)] hover:text-[var(--sys-blue)] cursor-pointer truncate"
                  >
                    {task?.task_code}
                  </button>
                  <span>/</span>
                  <span className="font-mono-code text-[12px] font-semibold text-[var(--label-primary)] shrink-0">
                    {activeSubtask.subtask_code}
                  </span>
                </>
              ) : (
                task?.task_code && (
                  <>
                    <span>/</span>
                    <span className="font-mono-code text-[12px] font-semibold text-[var(--label-primary)] shrink-0">
                      {task.task_code}
                    </span>
                  </>
                )
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={requestClose}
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
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-28 w-full" />
            </div>
            <div className="lg:col-span-4 space-y-3">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        ) : task ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0">
            {/* ── LEFT PANE (~65%): Header + Title + Description + 2-Col Metadata + Collapsible SDLC Sections ── */}
            <div className="lg:col-span-8 flex flex-col min-h-0 overflow-y-auto p-6 space-y-5">
              {/* Header Badge ("Subtask" vs "Task") + Subtask Parent Breadcrumb + Title */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {activeSubtask ? (
                    <>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--sys-indigo)]/14 text-[var(--sys-indigo)] border border-[var(--sys-indigo)]/25">
                        <CornerDownRight className="w-3 h-3" /> Subtask
                      </span>
                      <span className="font-mono-code text-[12px] font-semibold text-[var(--label-tertiary)]">
                        {activeSubtask.subtask_code}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveSubtaskId(null)}
                        className="inline-flex items-center gap-1 text-[12px] text-[var(--label-secondary)] hover:text-[var(--sys-blue)] cursor-pointer ml-1"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        <span>Subtask of {task.title}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[var(--label-secondary)]">
                        <CircleDot className="w-3 h-3 text-[var(--sys-blue)]" /> Task
                      </span>
                      <span className="font-mono-code text-[12px] font-semibold text-[var(--label-tertiary)]">
                        {task.task_code}
                      </span>
                    </>
                  )}
                </div>

                <h2 className="text-[21px] font-semibold text-[var(--label-primary)] font-display leading-snug">
                  {activeSubtask ? activeSubtask.title : task.title}
                </h2>

                {/* ── DESCRIPTION DIRECTLY UNDER TITLE (Both Main Task & Subtask) ── */}
                {editingDesc ? (
                  <div className="space-y-2 pt-1">
                    <textarea
                      rows={3}
                      autoFocus
                      value={descDraft}
                      onChange={(e) => setDescDraft(e.target.value)}
                      placeholder={activeSubtask ? 'Write subtask description…' : 'Write task description…'}
                      className={textareaClass}
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button size="sm" variant="ghost" onClick={() => setEditingDesc(false)}>
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={async () => {
                          await handleFieldUpdate({ description: descDraft }, 'Description updated');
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
                      setDescDraft(currentDescription);
                      setEditingDesc(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setDescDraft(currentDescription);
                        setEditingDesc(true);
                      }
                    }}
                    className="px-3 py-2 -mx-3 rounded-xl hover:bg-[var(--bg-surface-secondary)]/55 cursor-pointer transition-colors"
                  >
                    <p className="text-[13.5px] text-[var(--label-secondary)] leading-relaxed whitespace-pre-wrap">
                      {currentDescription || (
                        <span className="text-[var(--label-tertiary)]">Add description…</span>
                      )}
                    </p>
                  </div>
                )}
              </div>

              {/* ── 2-COLUMN INLINE-EDITABLE METADATA GRID ── */}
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
                    <StatusPill status={currentStatus} />
                  </button>

                  {openMeta === 'status' && (
                    <div className="absolute left-28 top-full mt-1.5 z-40 w-[230px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-2 space-y-1">
                      <div className="px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                        {useUiUxStatuses ? 'UI/UX Room Statuses' : 'Workflow Statuses'}
                      </div>
                      <div className="max-h-[220px] overflow-y-auto space-y-0.5">
                        {roleStatuses.map((s) => {
                          const m = getStatusMeta(s);
                          const active = s.toLowerCase() === currentStatus.toLowerCase();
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

                {/* Assignees (Stacked Avatars with Hover × Remove + Multi-Select Picker) */}
                <div className="relative flex items-center gap-3">
                  <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                    <Users className="w-3.5 h-3.5" /> Assignees
                  </span>
                  <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                    {currentAssignees.length > 0 && (
                      <div className="flex items-center -space-x-1.5">
                        {currentAssignees.map((a) => (
                          <div key={a.user_id} className="relative group/av hover:z-10">
                            <Avatar
                              name={a.user_name}
                              src={a.profile_picture}
                              size="xs"
                              className="ring-2 ring-[var(--bg-surface)]"
                            />
                            <button
                              type="button"
                              title={`Hapus ${a.user_name}`}
                              aria-label={`Remove ${a.user_name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                const nextAssignees = currentAssignees.filter((x) => x.user_id !== a.user_id);
                                handleFieldUpdate({ assignees: nextAssignees }, 'Assignee removed');
                              }}
                              className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[var(--label-primary)] text-[var(--bg-surface)] flex items-center justify-center opacity-0 group-hover/av:opacity-100 transition-opacity cursor-pointer shadow-xs"
                            >
                              <X className="w-2.5 h-2.5 stroke-[2.5]" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMetaSearch('');
                        setOpenMeta(openMeta === 'assignee' ? null : 'assignee');
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-[var(--bg-hover)] text-[12px] text-[var(--label-secondary)] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{currentAssignees.length === 0 ? 'Assign' : ''}</span>
                    </button>
                  </div>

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
                    value={currentDueDate ? currentDueDate.slice(0, 10) : ''}
                    onChange={(e) =>
                      handleFieldUpdate({ due_date: e.target.value || null }, 'Due date updated')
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
                    <PriorityBadge priority={currentPriority} />
                  </button>

                  {openMeta === 'priority' && (
                    <div className="absolute left-28 top-full mt-1.5 z-40 w-[160px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1.5 space-y-0.5">
                      {PRIORITY_OPTIONS.map((p) => {
                        const pm = getPriorityMeta(p);
                        const active = (currentPriority || '').toLowerCase() === p;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => handleFieldUpdate({ priority: p }, 'Priority updated')}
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
                        if (!Number.isNaN(n) && n >= 0 && n !== currentPoints) {
                          handleFieldUpdate({ total_points: n }, 'Points updated');
                        } else {
                          setOpenMeta(null);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const n = Number(pointsDraft);
                          if (!Number.isNaN(n) && n >= 0) {
                            handleFieldUpdate({ total_points: n }, 'Points updated');
                          }
                        }
                      }}
                      className="w-16 h-7 px-2 rounded-lg bg-[var(--bg-surface-secondary)] border border-[var(--sys-blue)] text-[12.5px] tabular-nums text-[var(--label-primary)] focus:outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setPointsDraft(String(currentPoints));
                        setOpenMeta('points');
                      }}
                      className="px-2 py-0.5 -ml-2 rounded-lg hover:bg-[var(--bg-hover)] text-[13px] font-semibold tabular-nums text-[var(--label-primary)] cursor-pointer"
                    >
                      {currentPoints} pts
                    </button>
                  )}
                </div>

                {/* Product (Replaces Tags — reads from existing Products) */}
                {!activeSubtask && (
                  <div className="relative flex items-center gap-3">
                    <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                      <Layers className="w-3.5 h-3.5" /> Product
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpenMeta(openMeta === 'product' ? null : 'product')}
                      className="px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-[var(--sys-blue)]/12 text-[var(--sys-blue)] hover:bg-[var(--sys-blue)]/20 cursor-pointer transition-colors"
                    >
                      {task.product_name || 'Select product'}
                    </button>

                    {openMeta === 'product' && (
                      <div className="absolute left-28 top-full mt-1.5 z-40 w-[200px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1.5 space-y-0.5">
                        {products.map((prod) => {
                          const active = prod.id === task.product_id;
                          return (
                            <button
                              key={prod.id}
                              type="button"
                              onClick={() =>
                                handleFieldUpdate(
                                  { product_id: prod.id, product_name: prod.name },
                                  `Product → ${prod.name}`
                                )
                              }
                              className={cn(
                                'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer',
                                active
                                  ? 'bg-[var(--bg-active)] text-[var(--sys-blue)] font-medium'
                                  : 'hover:bg-[var(--bg-hover)] text-[var(--label-primary)]'
                              )}
                            >
                              <span className="truncate">{prod.name}</span>
                              {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* ── MAIN TASK COLLAPSIBLE SECTIONS (Hidden when inside Subtask Detail View) ── */}
              {activeSubtask ? (
                <div className="p-4 rounded-xl bg-[var(--bg-surface-secondary)]/45 border border-[var(--separator)] flex items-center justify-between gap-3">
                  <div className="text-[12.5px] text-[var(--label-secondary)]">
                    Sedang melihat detail subtask dari <strong className="text-[var(--label-primary)]">{task.title}</strong>.
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => setActiveSubtaskId(null)}>
                    <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Main Task
                  </Button>
                </div>
              ) : (
                <>
                  {/* 1. Acceptance Criteria / Linked PRDs */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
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
                      task.prds && task.prds.length > 0 ? (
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
                        <div className="py-4 px-4 rounded-xl bg-[var(--bg-surface-secondary)]/35 border border-dashed border-[var(--separator)] text-center space-y-2">
                          <p className="text-[12.5px] text-[var(--label-secondary)]">Belum ada acceptance criteria</p>
                          <Link to={task.product_id ? `/prds?product_id=${task.product_id}` : '/prds'} onClick={onClose}>
                            <Button size="sm" variant="secondary">
                              <Link2 className="w-3.5 h-3.5" /> Link Scenario Dari PRD
                            </Button>
                          </Link>
                        </div>
                      )
                    )}
                  </div>

                  {/* 2. Subtasks (Clickable row to open Subtask Detail View + Inline Add) */}
                  <div className="space-y-2 pt-2 border-t border-[var(--separator)]/70">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSection('subtasks')}
                        className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-pointer"
                      >
                        {collapsed.subtasks ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        <span>Subtasks</span>
                        <span className="px-1.5 py-0.2 rounded-full text-[10.5px] bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)] tabular-nums">
                          {subtasks.length}
                        </span>
                      </button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setCollapsed((prev) => ({ ...prev, subtasks: false }));
                          setAddingSubtask(true);
                        }}
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Subtask
                      </Button>
                    </div>

                    {!collapsed.subtasks && (
                      <div className="border border-[var(--separator)] rounded-xl overflow-visible bg-[var(--bg-surface)]">
                        <div className="grid grid-cols-[minmax(0,1fr)_125px_56px_72px_84px_28px] items-center gap-2 px-3 py-2 bg-[var(--bg-surface-secondary)]/55 border-b border-[var(--separator)] rounded-t-xl text-[10.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                          <span>Name</span>
                          <span>Status</span>
                          <span className="text-right">Points</span>
                          <span className="text-center">Assignee</span>
                          <span className="text-right">Priority</span>
                          <span aria-hidden="true" />
                        </div>

                        {subtasks.length === 0 && !addingSubtask ? (
                          <div className="py-5 text-center space-y-2">
                            <p className="text-[12.5px] text-[var(--label-secondary)]">Belum ada subtask</p>
                            <Button size="sm" variant="secondary" onClick={() => setAddingSubtask(true)}>
                              <Plus className="w-3.5 h-3.5" /> Add Subtask
                            </Button>
                          </div>
                        ) : (
                          <div className="divide-y divide-[var(--separator)]/60">
                            {subtasks.map((sub) => (
                              <div
                                key={sub.id}
                                className="group/sub relative grid grid-cols-[minmax(0,1fr)_125px_56px_72px_84px_28px] items-center gap-2 px-3 py-2 hover:bg-[var(--bg-hover)] text-[12.5px]"
                              >
                                <button
                                  type="button"
                                  onClick={() => setActiveSubtaskId(sub.id)}
                                  className="min-w-0 flex items-center gap-1.5 text-left cursor-pointer hover:text-[var(--sys-blue)]"
                                >
                                  <span
                                    className="w-2 h-2 rounded-full shrink-0"
                                    style={{ backgroundColor: getStatusMeta(sub.status).dotColor }}
                                  />
                                  <span className="truncate font-medium text-[var(--label-primary)] hover:text-[var(--sys-blue)]">
                                    {sub.title}
                                  </span>
                                </button>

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

                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  aria-label={`Points for ${sub.title}`}
                                  defaultValue={sub.total_points || 0}
                                  onBlur={(e) => {
                                    const n = Number(e.target.value);
                                    if (!Number.isNaN(n) && n >= 0 && n !== (sub.total_points || 0)) {
                                      handleSubtaskPatch(sub.id, { total_points: n });
                                    }
                                  }}
                                  className="w-12 ml-auto h-6.5 px-1.5 rounded-md bg-transparent hover:bg-[var(--bg-surface-secondary)] focus:bg-[var(--bg-surface-secondary)] border border-transparent focus:border-[var(--sys-blue)] text-right tabular-nums text-[12px] text-[var(--label-secondary)] focus:outline-none"
                                />

                                <div className="flex justify-center">
                                  {sub.assignees && sub.assignees.length > 0 ? (
                                    <div className="flex -space-x-1">
                                      {sub.assignees.slice(0, 2).map((a) => (
                                        <Avatar key={a.user_id} name={a.user_name} src={a.profile_picture} size="xs" />
                                      ))}
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setActiveSubtaskId(sub.id)}
                                      className="text-[11px] text-[var(--label-quaternary)] hover:text-[var(--sys-blue)] cursor-pointer"
                                      title="Assign di detail subtask"
                                    >
                                      —
                                    </button>
                                  )}
                                </div>

                                <select
                                  aria-label={`Priority for ${sub.title}`}
                                  value={(sub.priority || 'normal').toLowerCase()}
                                  onChange={(e) => handleSubtaskPatch(sub.id, { priority: e.target.value })}
                                  className="h-6.5 px-1.5 rounded-md bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[11.5px] text-[var(--label-primary)] cursor-pointer"
                                >
                                  {PRIORITY_OPTIONS.map((p) => (
                                    <option key={p} value={p}>
                                      {getPriorityMeta(p).label}
                                    </option>
                                  ))}
                                </select>

                                {/* Hover ⋯ Action Menu for Subtask Row */}
                                <div className="relative flex items-center justify-end">
                                  <button
                                    type="button"
                                    aria-label={`Actions for ${sub.title}`}
                                    onClick={() => setSubtaskMenuId(subtaskMenuId === sub.id ? null : sub.id)}
                                    className={cn(
                                      'w-6 h-6 rounded-md flex items-center justify-center text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer transition-opacity',
                                      subtaskMenuId === sub.id
                                        ? 'opacity-100 bg-[var(--bg-surface-secondary)] text-[var(--label-primary)]'
                                        : 'opacity-0 group-hover/sub:opacity-100 focus:opacity-100'
                                    )}
                                  >
                                    <MoreHorizontal className="w-3.5 h-3.5" />
                                  </button>

                                  {subtaskMenuId === sub.id && (
                                    <div className="absolute right-0 top-full mt-1 z-40 w-[140px] rounded-[12px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSubtaskMenuId(null);
                                          setDeleteSubConfirm({ id: sub.id, title: sub.title });
                                        }}
                                        className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] text-[var(--sys-red)] hover:bg-[var(--sys-red)]/10 flex items-center gap-2 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>Delete</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {addingSubtask && (
                          <form
                            onSubmit={handleAddSubtask}
                            className="p-2.5 border-t border-[var(--separator)] bg-[var(--bg-surface-secondary)]/35 flex items-center gap-2"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={newSubtask}
                              onChange={(e) => setNewSubtask(e.target.value)}
                              placeholder="Subtask name…"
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

                  {/* 3. Test Cases (+ Inline Add Case) */}
                  <div className="space-y-2 pt-2 border-t border-[var(--separator)]/70">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSection('testCases')}
                        className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-pointer"
                      >
                        {collapsed.testCases ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        <FlaskConical className="w-3.5 h-3.5" />
                        <span>Test Cases</span>
                        <span className="px-1.5 py-0.2 rounded-full text-[10.5px] bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)] tabular-nums">
                          {testCases.length}
                        </span>
                      </button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setCollapsed((prev) => ({ ...prev, testCases: false }));
                          setAddingTestCase(true);
                        }}
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Case
                      </Button>
                    </div>

                    {!collapsed.testCases && (
                      <div className="space-y-2">
                        {testCases.length === 0 && !addingTestCase ? (
                          <div className="py-4 px-4 rounded-xl bg-[var(--bg-surface-secondary)]/35 border border-dashed border-[var(--separator)] text-center space-y-2">
                            <p className="text-[12.5px] text-[var(--label-secondary)]">Belum ada test case</p>
                            <Button size="sm" variant="secondary" onClick={() => setAddingTestCase(true)}>
                              <Plus className="w-3.5 h-3.5" /> Add Case
                            </Button>
                          </div>
                        ) : (
                          testCases.map((tc) => (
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
                          ))
                        )}

                        {addingTestCase && (
                          <form
                            onSubmit={handleAddTestCase}
                            className="p-2.5 rounded-xl bg-[var(--bg-surface-secondary)]/45 border border-[var(--separator)] flex flex-wrap sm:flex-nowrap items-center gap-2"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={newTcTitle}
                              onChange={(e) => setNewTcTitle(e.target.value)}
                              placeholder="Test case title…"
                              className={inputClass}
                            />
                            <select
                              aria-label="Test case behavior"
                              value={newTcBehavior}
                              onChange={(e) => setNewTcBehavior(e.target.value as 'positive' | 'negative')}
                              className="h-9.5 px-2.5 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--separator)] text-[12.5px] text-[var(--label-primary)] shrink-0"
                            >
                              <option value="positive">Positive</option>
                              <option value="negative">Negative</option>
                            </select>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setAddingTestCase(false);
                                setNewTcTitle('');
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

                  {/* 4. Bugs (+ Inline Add Bug) */}
                  <div className="space-y-2 pt-2 border-t border-[var(--separator)]/70">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSection('bugs')}
                        className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-pointer"
                      >
                        {collapsed.bugs ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        <Bug className="w-3.5 h-3.5" />
                        <span>Bugs</span>
                        <span className="px-1.5 py-0.2 rounded-full text-[10.5px] bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)] tabular-nums">
                          {bugs.length}
                        </span>
                      </button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setCollapsed((prev) => ({ ...prev, bugs: false }));
                          setAddingBug(true);
                        }}
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Bug
                      </Button>
                    </div>

                    {!collapsed.bugs && (
                      <div className="space-y-2">
                        {bugs.length === 0 && !addingBug ? (
                          <div className="py-4 px-4 rounded-xl bg-[var(--bg-surface-secondary)]/35 border border-dashed border-[var(--separator)] text-center space-y-2">
                            <p className="text-[12.5px] text-[var(--label-secondary)]">Belum ada bug</p>
                            <Button size="sm" variant="secondary" onClick={() => setAddingBug(true)}>
                              <Plus className="w-3.5 h-3.5" /> Add Bug
                            </Button>
                          </div>
                        ) : (
                          bugs.map((b) => (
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
                          ))
                        )}

                        {addingBug && (
                          <form
                            onSubmit={handleAddBug}
                            className="p-2.5 rounded-xl bg-[var(--bg-surface-secondary)]/45 border border-[var(--separator)] flex flex-wrap sm:flex-nowrap items-center gap-2"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={newBugTitle}
                              onChange={(e) => setNewBugTitle(e.target.value)}
                              placeholder="Bug title…"
                              className={inputClass}
                            />
                            <select
                              aria-label="Bug severity"
                              value={newBugSeverity}
                              onChange={(e) =>
                                setNewBugSeverity(e.target.value as 'critical' | 'major' | 'normal' | 'minor')
                              }
                              className="h-9.5 px-2.5 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--separator)] text-[12.5px] text-[var(--label-primary)] shrink-0"
                            >
                              <option value="critical">Critical</option>
                              <option value="major">Major</option>
                              <option value="normal">Normal</option>
                              <option value="minor">Minor</option>
                            </select>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setAddingBug(false);
                                setNewBugTitle('');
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

                  {/* 5. Git Branches & Merge Requests */}
                  <div className="space-y-2 pt-2 border-t border-[var(--separator)]/70">
                    <button
                      type="button"
                      onClick={() => toggleSection('git')}
                      className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-pointer"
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
                </>
              )}

              {/* Footer Metadata */}
              <div className="pt-3 border-t border-[var(--separator)] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[var(--label-tertiary)]">
                <span className="font-mono-code font-medium">
                  # {activeSubtask ? activeSubtask.subtask_code : task.task_code}
                </span>
                {task.created_by_name && <span>Created by {task.created_by_name}</span>}
                <span>Created {formatDate(task.created_at)}</span>
                <span>Updated {formatDate(task.updated_at)}</span>
              </div>
            </div>

            {/* ── RIGHT PANE (~35%): 2 Tabs (Comments | Activity) + @Mentions + Link Preview ── */}
            <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[var(--separator)] bg-[var(--bg-surface-secondary)]/30 flex flex-col min-h-0">
              <div className="px-4 py-2.5 border-b border-[var(--separator)] flex items-center justify-between gap-2 shrink-0">
                <SegmentedControl
                  size="sm"
                  value={rightTab}
                  onChange={setRightTab}
                  options={[
                    {
                      value: 'comments',
                      label: 'Comments',
                      badge: activities.filter((a) => (a.activity_type || 'comment') === 'comment').length,
                    },
                    {
                      value: 'activity',
                      label: 'Activity',
                      badge: activities.filter((a) => a.activity_type && a.activity_type !== 'comment').length,
                    },
                  ]}
                />
                <span className="text-[11px] text-[var(--label-tertiary)] hidden sm:inline">
                  {formatDate(task.created_at)}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {(() => {
                  const tabItems =
                    rightTab === 'comments'
                      ? activities.filter((a) => (a.activity_type || 'comment') === 'comment')
                      : activities.filter((a) => a.activity_type && a.activity_type !== 'comment');

                  if (tabItems.length === 0) {
                    return (
                      <p className="text-[12.5px] text-[var(--label-tertiary)] text-center py-8">
                        {rightTab === 'comments' ? 'Belum ada komentar.' : 'Belum ada log aktivitas.'}
                      </p>
                    );
                  }

                  return tabItems.map((a) => {
                    const urls = extractUrls(a.content || '');
                    const parts = (a.content || '').split(URL_REGEX);

                    return (
                      <div
                        key={a.id}
                        className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--separator)] space-y-2"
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

                        <p className="text-[12.5px] text-[var(--label-secondary)] leading-relaxed whitespace-pre-wrap break-words">
                          {parts.map((part, idx) =>
                            part.match(/^https?:\/\//) ? (
                              <a
                                key={idx}
                                href={part}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[var(--sys-blue)] hover:underline font-medium"
                              >
                                {part}
                              </a>
                            ) : (
                              <React.Fragment key={idx}>
                                {part.split(/(@[A-Za-z0-9_.\- ]+)/g).map((seg, j) =>
                                  seg.startsWith('@') && seg.length > 1 ? (
                                    <span key={j} className="text-[var(--sys-blue)] font-semibold">
                                      {seg}
                                    </span>
                                  ) : (
                                    seg
                                  )
                                )}
                              </React.Fragment>
                            )
                          )}
                        </p>

                        {/* Clickable Link Preview Cards with 24×24px (Avatar-sized) Web Image */}
                        {urls.length > 0 && (
                          <div className="space-y-1.5 pt-0.5">
                            {urls.map((u) => {
                              const host = getHostname(u);
                              const previewTitle = linkPreviews[u]?.title;
                              return (
                                <a
                                  key={u}
                                  href={u}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center gap-2.5 p-2 rounded-lg bg-[var(--bg-surface-secondary)]/65 border border-[var(--separator)] hover:border-[var(--sys-blue)]/45 transition-colors"
                                >
                                  <img
                                    src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`}
                                    alt={host}
                                    className="w-6 h-6 rounded-md object-cover bg-[var(--bg-surface)] border border-[var(--separator)] shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[12px] font-medium text-[var(--sys-blue)] truncate">
                                      {previewTitle || host}
                                    </p>
                                    <p className="text-[10.5px] text-[var(--label-tertiary)] truncate">{u}</p>
                                  </div>
                                  <ExternalLink className="w-3.5 h-3.5 text-[var(--label-tertiary)] shrink-0" />
                                </a>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  });
                })()}
              </div>

              {/* Comment Composer with @ Mention Searchable Member List */}
              <div className="relative p-3 border-t border-[var(--separator)] bg-[var(--bg-surface)] shrink-0">
                {mentionOpen && (
                  <div className="absolute left-3 right-3 bottom-full mb-1.5 z-40 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-2 space-y-1.5">
                    <div className="relative flex items-center">
                      <Search className="w-3.5 h-3.5 text-[var(--label-tertiary)] absolute left-2.5 pointer-events-none" />
                      <input
                        type="text"
                        value={mentionSearch}
                        onChange={(e) => setMentionSearch(e.target.value)}
                        placeholder="Cari member untuk mention…"
                        className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12px] text-[var(--label-primary)] focus:outline-none focus:border-[var(--sys-blue)]"
                      />
                    </div>
                    <div className="max-h-[170px] overflow-y-auto space-y-0.5">
                      {users
                        .filter(
                          (u) =>
                            u.name.toLowerCase().includes(mentionSearch.toLowerCase()) ||
                            (u.role_name || '').toLowerCase().includes(mentionSearch.toLowerCase())
                        )
                        .map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => {
                              const replaced = newComment.replace(/@([^\s@]*)$/, `@${u.name} `);
                              setNewComment(replaced.includes(`@${u.name}`) ? replaced : `${newComment}@${u.name} `);
                              setMentionOpen(false);
                              setMentionSearch('');
                              commentInputRef.current?.focus();
                            }}
                            className="w-full px-2 py-1.5 rounded-lg text-left flex items-center gap-2 hover:bg-[var(--bg-hover)] cursor-pointer"
                          >
                            <Avatar name={u.name} src={u.profile_picture} size="xs" />
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-medium text-[var(--label-primary)] truncate leading-tight">
                                {u.name}
                              </p>
                              <p className="text-[10.5px] text-[var(--label-tertiary)] truncate">{u.role_name}</p>
                            </div>
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    setMentionOpen(false);
                    handleComment(e);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    ref={commentInputRef}
                    type="text"
                    value={newComment}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewComment(val);
                      const m = val.match(/@([^\s@]*)$/);
                      if (m) {
                        setMentionOpen(true);
                        setMentionSearch(m[1] || '');
                      } else {
                        setMentionOpen(false);
                      }
                    }}
                    placeholder="Write a comment… (ketik @ untuk mention)"
                    className={inputClass}
                  />
                  <Button type="submit" size="md" loading={busy} aria-label="Send comment">
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </form>
              </div>
            </aside>
          </div>
        ) : null}
      </div>

      {/* Confirm Delete Subtask Popup */}
      <SheetModal
        open={Boolean(deleteSubConfirm)}
        onClose={() => setDeleteSubConfirm(null)}
        title="Delete Subtask"
        subtitle="Tindakan ini tidak dapat dibatalkan."
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-[13.5px] text-[var(--label-secondary)] leading-relaxed">
            Apakah kamu yakin ingin menghapus subtask{' '}
            <strong className="text-[var(--label-primary)]">{deleteSubConfirm?.title}</strong>?
          </p>
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--separator)]">
            <Button type="button" variant="secondary" onClick={() => setDeleteSubConfirm(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => deleteSubConfirm && handleDeleteSubtask(deleteSubConfirm.id)}
            >
              Delete
            </Button>
          </div>
        </div>
      </SheetModal>
    </div>
  );
}
