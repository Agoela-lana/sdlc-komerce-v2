import React, { useCallback, useEffect, useState } from 'react';
import {
  X,
  Plus,
  GitBranch,
  GitPullRequest,
  FileText,
  Bug,
  FlaskConical,
  MessageSquare,
  Send,
  Calendar,
  Sparkles,
  CheckCircle2,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { taskApi } from '../../lib/api';
import type { BugResponse, TaskActivityResponse, TaskResponse, TestCaseResponse } from '../../types/api';
import { DEFAULT_TASK_STATUSES, getStatusMeta } from '../../lib/status';
import { formatDate, formatRelativeTime } from '../../lib/utils';
import {
  Avatar,
  Button,
  PriorityBadge,
  SegmentedControl,
  Skeleton,
  StatusPill,
  inputClass,
} from '../ui/Primitives';
import { useToast } from '../../context/ToastContext';

type DrawerTab = 'overview' | 'subtasks' | 'qa' | 'git' | 'activity';

export function TaskInspectorDrawer({
  taskId,
  onClose,
  onUpdated,
}: {
  taskId: number | null;
  onClose: () => void;
  onUpdated?: () => void;
}) {
  const { toast } = useToast();
  const [tab, setTab] = useState<DrawerTab>('overview');
  const [loading, setLoading] = useState(false);
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [activities, setActivities] = useState<TaskActivityResponse[]>([]);
  const [testCases, setTestCases] = useState<TestCaseResponse[]>([]);
  const [bugs, setBugs] = useState<BugResponse[]>([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [newComment, setNewComment] = useState('');
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async (id: number) => {
    setLoading(true);
    try {
      const [t, acts, tcs, bgs] = await Promise.all([
        taskApi.get(id),
        taskApi.listActivities(id).catch(() => []),
        taskApi.listTestCases(id).catch(() => ({ items: [], total: 0 })),
        taskApi.listBugs(id).catch(() => []),
      ]);
      setTask(t);
      setActivities(acts);
      setTestCases(tcs.items);
      setBugs(bgs);
    } catch (err) {
      toast('Failed to load task', 'error', err instanceof Error ? err.message : '');
      onClose();
    } finally {
      setLoading(false);
    }
  }, [toast, onClose]);

  useEffect(() => {
    if (!taskId) return;
    setTab('overview');
    loadAll(taskId);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [taskId, loadAll, onClose]);

  if (!taskId) return null;

  const handleStatusChange = async (nextStatus: string) => {
    if (!task) return;
    try {
      await taskApi.updateStatus(task.id, nextStatus);
      toast('Status updated', 'success', `${task.task_code} → ${getStatusMeta(nextStatus).label}`);
      await loadAll(task.id);
      onUpdated?.();
    } catch (err) {
      toast('Status update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !newSubtask.trim()) return;
    setBusy(true);
    try {
      await taskApi.createSubtask(task.id, { title: newSubtask.trim(), status: 'backlog' });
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

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/25 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-label="Task Inspector"
        className="w-full max-w-[560px] h-full bg-[var(--bg-surface)] border-l border-[var(--separator)] shadow-2xl flex flex-col"
      >
        {/* Inspector Header */}
        <div className="px-5 py-3.5 border-b border-[var(--separator)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono-code text-[12px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)] border border-[var(--separator)]">
              {task?.task_code || '…'}
            </span>
            {task?.product_name && (
              <span className="text-[12.5px] text-[var(--label-secondary)] truncate">
                {task.product_name}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="w-7 h-7 rounded-full bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-tertiary)] flex items-center justify-center text-[var(--label-secondary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading || !task ? (
          <div className="p-6 space-y-4">
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : (
          <>
            {/* Title + Inline Status Bar */}
            <div className="px-5 pt-4 pb-3 border-b border-[var(--separator)] space-y-3">
              <h2 className="text-[17px] font-semibold text-[var(--label-primary)] font-display leading-snug">
                {task.title}
              </h2>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Task status"
                  value={task.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="h-8 px-2.5 rounded-full bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12.5px] font-medium text-[var(--label-primary)] focus:outline-none focus:border-[var(--sys-blue)] cursor-pointer"
                >
                  {DEFAULT_TASK_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {getStatusMeta(st).label}
                    </option>
                  ))}
                </select>
                <PriorityBadge priority={task.priority} />
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] font-semibold tabular-nums bg-[var(--sys-blue)]/10 text-[var(--sys-blue)]">
                  <Sparkles className="w-3 h-3" />
                  {task.total_points} pts
                </span>
                {task.due_date && (
                  <span className="inline-flex items-center gap-1 text-[12px] text-[var(--label-secondary)]">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDate(task.due_date)}
                  </span>
                )}
              </div>

              <div className="pt-1 overflow-x-auto">
                <SegmentedControl<DrawerTab>
                  size="sm"
                  value={tab}
                  onChange={setTab}
                  options={[
                    { value: 'overview', label: 'Overview' },
                    { value: 'subtasks', label: 'Subtasks', badge: task.subtasks?.length || 0 },
                    { value: 'qa', label: 'QA & Bugs', badge: testCases.length + bugs.length },
                    { value: 'git', label: 'Git & PRDs', badge: (task.git_links?.length || 0) + (task.prds?.length || 0) },
                    { value: 'activity', label: 'Activity', badge: activities.length },
                  ]}
                />
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {tab === 'overview' && (
                <>
                  <div>
                    <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] mb-1.5">
                      Description
                    </h4>
                    <p className="text-[13.5px] text-[var(--label-primary)] leading-relaxed whitespace-pre-wrap bg-[var(--bg-surface-secondary)]/60 rounded-xl p-3.5 border border-[var(--separator)]">
                      {task.description || 'No description added yet.'}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] mb-2">
                      Assignees & Points
                    </h4>
                    {task.assignees && task.assignees.length > 0 ? (
                      <div className="space-y-2">
                        {task.assignees.map((a) => (
                          <div
                            key={a.id}
                            className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--bg-surface-secondary)]/60 border border-[var(--separator)]"
                          >
                            <div className="flex items-center gap-2.5">
                              <Avatar name={a.user_name} src={a.profile_picture} size="sm" />
                              <div>
                                <div className="text-[13px] font-medium text-[var(--label-primary)]">{a.user_name}</div>
                                {a.role_name && <div className="text-[11.5px] text-[var(--label-secondary)]">{a.role_name}</div>}
                              </div>
                            </div>
                            <span className="font-mono-code text-[12.5px] font-semibold text-[var(--sys-blue)]">
                              {a.points} pts
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[13px] text-[var(--label-tertiary)]">Unassigned</p>
                    )}
                  </div>

                  {task.tags && task.tags.length > 0 && (
                    <div>
                      <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] mb-2">
                        Tags
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {task.tags.map((tg) => (
                          <span
                            key={tg.id}
                            className="px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)] border border-[var(--separator)]"
                          >
                            #{tg.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--separator)] text-[12px] text-[var(--label-secondary)]">
                    <div>Created: <span className="text-[var(--label-primary)]">{formatDate(task.created_at)}</span></div>
                    <div>Updated: <span className="text-[var(--label-primary)]">{formatRelativeTime(task.updated_at)}</span></div>
                  </div>
                </>
              )}

              {tab === 'subtasks' && (
                <div className="space-y-3">
                  <form onSubmit={handleAddSubtask} className="flex gap-2">
                    <input
                      value={newSubtask}
                      onChange={(e) => setNewSubtask(e.target.value)}
                      placeholder="Add a subtask…"
                      className={inputClass}
                    />
                    <Button type="submit" size="md" loading={busy}>
                      <Plus className="w-4 h-4" /> Add
                    </Button>
                  </form>

                  {task.subtasks && task.subtasks.length > 0 ? (
                    <div className="space-y-2">
                      {task.subtasks.map((s) => (
                        <div
                          key={s.id}
                          className="p-3 rounded-xl bg-[var(--bg-surface-secondary)]/60 border border-[var(--separator)] flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              {s.subtask_code && (
                                <span className="font-mono-code text-[11px] text-[var(--label-tertiary)]">
                                  {s.subtask_code}
                                </span>
                              )}
                              <span className="text-[13.5px] font-medium text-[var(--label-primary)] truncate">
                                {s.title}
                              </span>
                            </div>
                          </div>
                          <select
                            value={s.status}
                            onChange={(e) => handleSubtaskStatus(s.id, e.target.value)}
                            className="h-7 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--separator)] text-[11.5px] text-[var(--label-primary)] cursor-pointer"
                          >
                            {DEFAULT_TASK_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {getStatusMeta(st).label}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[13px] text-[var(--label-secondary)] text-center py-6">
                      No subtasks yet. Break this task down to track per-role points and QA status.
                    </p>
                  )}
                </div>
              )}

              {tab === 'qa' && (
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] mb-2">
                      <FlaskConical className="w-3.5 h-3.5" /> Test Cases ({testCases.length})
                    </div>
                    {testCases.length > 0 ? (
                      <div className="space-y-2">
                        {testCases.map((tc) => (
                          <div
                            key={tc.id}
                            className="p-3 rounded-xl bg-[var(--bg-surface-secondary)]/60 border border-[var(--separator)] space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-[13px] font-medium text-[var(--label-primary)]">{tc.title}</p>
                              <StatusPill status={tc.latest_results?.development || 'untested'} size="xs" />
                            </div>
                            <div className="flex items-center justify-between text-[11.5px] text-[var(--label-secondary)]">
                              <span>
                                {tc.behavior} · {tc.type} · {tc.priority}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleRunTest(tc.id, 'passed')}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--sys-green)]/12 text-[var(--sys-green)] hover:bg-[var(--sys-green)]/20 cursor-pointer font-medium"
                                >
                                  <CheckCircle2 className="w-3 h-3" /> Pass
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRunTest(tc.id, 'failed')}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--sys-red)]/12 text-[var(--sys-red)] hover:bg-[var(--sys-red)]/20 cursor-pointer font-medium"
                                >
                                  <XCircle className="w-3 h-3" /> Fail
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[13px] text-[var(--label-secondary)]">No test cases linked to this task.</p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] mb-2">
                      <Bug className="w-3.5 h-3.5" /> Linked Bugs ({bugs.length})
                    </div>
                    {bugs.length > 0 ? (
                      <div className="space-y-2">
                        {bugs.map((b) => (
                          <div
                            key={b.id}
                            className="p-3 rounded-xl bg-[var(--sys-red)]/5 border border-[var(--sys-red)]/20 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-[13px] font-medium text-[var(--label-primary)]">{b.title}</p>
                              <select
                                value={b.status}
                                onChange={(e) => handleBugStatus(b.id, e.target.value)}
                                className="h-7 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--separator)] text-[11.5px] cursor-pointer"
                              >
                                {['open', 'fixing', 'fixed', 'closed', 'notes'].map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <p className="text-[12px] text-[var(--label-secondary)]">
                              {b.category} · {b.severity} · {b.environment} · Reported by {b.reported_by_name}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[13px] text-[var(--label-secondary)]">Zero open bugs on this task.</p>
                    )}
                  </div>
                </div>
              )}

              {tab === 'git' && (
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] mb-2">
                      <GitBranch className="w-3.5 h-3.5" /> Git Branches ({task.git_links?.length || 0})
                    </div>
                    {task.git_links && task.git_links.length > 0 ? (
                      <div className="space-y-2">
                        {task.git_links.map((g) => (
                          <div
                            key={g.id}
                            className="p-3 rounded-xl bg-[var(--bg-surface-secondary)]/60 border border-[var(--separator)] flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-[12.5px] font-semibold text-[var(--label-primary)]">{g.service_name}</div>
                              <div className="font-mono-code text-[12px] text-[var(--sys-blue)] truncate">{g.branch_name}</div>
                            </div>
                            <a
                              href={g.repo_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[var(--label-tertiary)] hover:text-[var(--sys-blue)]"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[13px] text-[var(--label-secondary)]">No Git branches linked.</p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] mb-2">
                      <GitPullRequest className="w-3.5 h-3.5" /> Merge Requests ({task.merge_requests?.length || 0})
                    </div>
                    {task.merge_requests && task.merge_requests.length > 0 ? (
                      <div className="space-y-2">
                        {task.merge_requests.map((mr) => (
                          <a
                            key={mr.id}
                            href={mr.web_url}
                            target="_blank"
                            rel="noreferrer"
                            className="block p-3 rounded-xl bg-[var(--bg-surface-secondary)]/60 border border-[var(--separator)] hover:border-[var(--sys-blue)]/40 transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[13px] font-medium text-[var(--label-primary)]">{mr.title}</span>
                              <StatusPill status={mr.state === 'merged' ? 'live' : 'active'} size="xs" />
                            </div>
                            <div className="font-mono-code text-[11.5px] text-[var(--label-secondary)] mt-1">
                              {mr.source_branch} → {mr.target_branch}
                            </div>
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[13px] text-[var(--label-secondary)]">No merge requests linked.</p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] mb-2">
                      <FileText className="w-3.5 h-3.5" /> Linked PRDs ({task.prds?.length || 0})
                    </div>
                    {task.prds && task.prds.length > 0 ? (
                      <div className="space-y-1.5">
                        {task.prds.map((p) => (
                          <div
                            key={p.id}
                            className="px-3 py-2 rounded-xl bg-[var(--bg-surface-secondary)]/60 border border-[var(--separator)] text-[13px] text-[var(--label-primary)]"
                          >
                            {p.feature}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[13px] text-[var(--label-secondary)]">No PRDs linked yet.</p>
                    )}
                  </div>
                </div>
              )}

              {tab === 'activity' && (
                <div className="space-y-4">
                  <form onSubmit={handleComment} className="flex gap-2">
                    <input
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Write a comment or status update…"
                      className={inputClass}
                    />
                    <Button type="submit" loading={busy}>
                      <Send className="w-3.5 h-3.5" /> Post
                    </Button>
                  </form>

                  <div className="space-y-3">
                    {activities.length === 0 ? (
                      <div className="text-center py-6 text-[13px] text-[var(--label-secondary)]">
                        <MessageSquare className="w-6 h-6 mx-auto mb-1.5 opacity-40" />
                        No activity logged yet.
                      </div>
                    ) : (
                      activities.map((a) => (
                        <div key={a.id} className="flex gap-2.5">
                          <Avatar name={a.user_name} src={a.profile_picture} size="xs" className="mt-0.5" />
                          <div className="flex-1 min-w-0 bg-[var(--bg-surface-secondary)]/60 rounded-xl px-3.5 py-2.5 border border-[var(--separator)]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[12.5px] font-semibold text-[var(--label-primary)]">{a.user_name}</span>
                              <span className="text-[11px] text-[var(--label-tertiary)]">{formatRelativeTime(a.created_at)}</span>
                            </div>
                            <p className="text-[13px] text-[var(--label-primary)] mt-1 leading-relaxed">{a.content}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
