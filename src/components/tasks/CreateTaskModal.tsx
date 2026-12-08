import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bug,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  CircleDot,
  CornerDownRight,
  FileText,
  Flag,
  FlaskConical,
  GitBranch,
  Globe,
  Heading1,
  Heading2,
  Heading3,
  Layers,
  Link2,
  List,
  ListOrdered,
  Minus,
  Paperclip,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { prdApi, productApi, taskApi, userApi } from '../../lib/api';
import { emitAppNotification, extractMentionTargets } from '../../lib/notificationSound';
import type { PrdResponse, ProductResponse, TaskResponse, UserResponse } from '../../types/api';
import {
  DEFAULT_TASK_STATUSES,
  UIUX_TASK_STATUSES,
  getPriorityMeta,
  getStatusMeta,
} from '../../lib/status';
import { cn } from '../../lib/utils';
import {
  Avatar,
  Button,
  DateRangePicker,
  PriorityBadge,
  SegmentedControl,
  StatusPill,
  inputClass,
  saveTaskDateMeta,
  textareaClass,
  type TaskRecurringConfig,
} from '../ui/Primitives';
import { useToast } from '../../context/ToastContext';

type MetaEditor = 'status' | 'assignee' | 'priority' | 'points' | 'product' | null;
type SectionTab = 'acceptance' | 'subtasks' | 'testCases' | 'bugs' | 'git';
type DescSlashAction = 'h1' | 'h2' | 'h3' | 'link' | 'file' | 'bullet' | 'number' | 'divider';

const PRIORITY_OPTIONS = ['urgent', 'high', 'normal', 'low'] as const;
const FIBONACCI_POINTS = [1, 2, 3, 5, 8, 13] as const;
const DESC_SLASH_ITEMS: { id: DescSlashAction; label: string; hint: string }[] = [
  { id: 'h1', label: 'Heading 1', hint: '#' },
  { id: 'h2', label: 'Heading 2', hint: '##' },
  { id: 'h3', label: 'Heading 3', hint: '###' },
  { id: 'link', label: 'Add link', hint: 'url' },
  { id: 'file', label: 'Add file', hint: '/' },
  { id: 'bullet', label: 'Bulleted list', hint: '-' },
  { id: 'number', label: 'Numbered list', hint: '1.' },
  { id: 'divider', label: 'Divider', hint: '---' },
];

function formatDescLinkLabel(url: string): string {
  const clean = url.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  return clean.length > 15 ? `${clean.slice(0, 15)}…` : clean;
}

function getWebsiteFavicon(url: string): string | null {
  try {
    const host = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=32`;
  } catch {
    return null;
  }
}

function renderCreateTaskDescription(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    if (line.trim() === '---') {
      return <hr key={lineIdx} className="my-2 border-[var(--separator)]" />;
    }
    const h1 = line.match(/^#\s+(.*)$/);
    const h2 = line.match(/^##\s+(.*)$/);
    const h3 = line.match(/^###\s+(.*)$/);
    const headingText = h1?.[1] ?? h2?.[1] ?? h3?.[1];
    const headingClass = h1
      ? 'text-[18px] font-bold text-[var(--label-primary)] mt-1.5 mb-0.5 leading-snug'
      : h2
        ? 'text-[15.5px] font-semibold text-[var(--label-primary)] mt-1 mb-0.5 leading-snug'
        : h3
          ? 'text-[14px] font-semibold text-[var(--label-primary)] mt-1 mb-0.5 leading-snug'
          : '';

    const rawLine = headingText ?? line;
    const parts = rawLine.split(/(https?:\/\/[^\s]+)/g);

    const renderedParts = parts.map((part, idx) => {
      if (/^https?:\/\//.test(part)) {
        const favicon = getWebsiteFavicon(part);
        return (
          <a
            key={idx}
            href={part}
            target="_blank"
            rel="noreferrer"
            title={part}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 mx-0.5 rounded-[7px] bg-[var(--sys-blue)]/12 text-[var(--sys-blue)] hover:bg-[var(--sys-blue)]/20 text-[12px] font-medium align-baseline transition-colors"
          >
            {favicon ? (
              <img src={favicon} alt="" className="w-3.5 h-3.5 rounded-xs shrink-0" />
            ) : (
              <Globe className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{formatDescLinkLabel(part)}</span>
          </a>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });

    if (headingText !== undefined) {
      return (
        <div key={lineIdx} className={headingClass}>
          {renderedParts}
        </div>
      );
    }

    const isNumberedLine = /^\s*\d+\.\s+/.test(line);

    return (
      <div
        key={lineIdx}
        className={cn(
          line === '' ? 'h-2' : 'leading-relaxed',
          isNumberedLine && 'font-semibold text-[var(--label-primary)]'
        )}
      >
        {renderedParts}
      </div>
    );
  });
}

function autoGrowEl(el: HTMLTextAreaElement | null, minHeight = 96) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${Math.max(minHeight, el.scrollHeight)}px`;
}

function keepCaretCentered(el: HTMLTextAreaElement | null) {
  if (!el) return;
  const scroller = el.closest('.overflow-y-auto') as HTMLElement | null;
  if (!scroller) return;
  const cursor = el.selectionStart ?? el.value.length;
  const totalLines = Math.max(1, el.value.split('\n').length);
  const currentLine = el.value.slice(0, cursor).split('\n').length;
  const ratio = currentLine / totalLines;
  const elRect = el.getBoundingClientRect();
  const scrollerRect = scroller.getBoundingClientRect();
  const caretOffsetInScroller =
    elRect.top - scrollerRect.top + scroller.scrollTop + elRect.height * ratio;
  const targetScrollTop = Math.max(0, caretOffsetInScroller - scroller.clientHeight * 0.5);
  scroller.scrollTo({ top: targetScrollTop, behavior: 'auto' });
}

interface DraftAssignee {
  user_id: number;
  user_name: string;
  profile_picture?: string;
  role_name?: string;
  points: number;
}

export function CreateTaskModal({
  open,
  onClose,
  defaultProductId,
  defaultStatus,
  isUiUxRoom = false,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  defaultProductId?: number;
  defaultStatus?: string;
  isUiUxRoom?: boolean;
  onCreated?: (task: TaskResponse) => void;
}) {
  const { toast } = useToast();
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [availablePrds, setAvailablePrds] = useState<PrdResponse[]>([]);

  // Core draft fields — ALL default empty / unset (matching Assign, Due, Points)
  const [productId, setProductId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState('');
  const [descExpanded, setDescExpanded] = useState(false);
  const [descLinkInputOpen, setDescLinkInputOpen] = useState(false);
  const [descLinkUrl, setDescLinkUrl] = useState('');
  const [descHeadingInput, setDescHeadingInput] = useState<{ level: 1 | 2 | 3; text: string } | null>(null);
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [startDate, setStartDate] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [recurring, setRecurring] = useState<TaskRecurringConfig | null>(null);
  const [assignees, setAssignees] = useState<DraftAssignee[]>([]);
  const [totalPoints, setTotalPoints] = useState<number>(0);

  // Draft Acceptance Criteria, subtasks & initial comments
  const [draftACs, setDraftACs] = useState<{ id: number; feature: string; product_name?: string }[]>([]);
  const [addingAC, setAddingAC] = useState(false);
  const [newACTitle, setNewACTitle] = useState('');
  const [linkingPrdOpen, setLinkingPrdOpen] = useState(false);
  const [draftSubtasks, setDraftSubtasks] = useState<{ id: number; title: string }[]>([]);
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [draftComments, setDraftComments] = useState<{ id: number; content: string }[]>([]);
  const [commentInput, setCommentInput] = useState('');

  // UI states matching TaskInspectorDrawer
  const [activeSectionTab, setActiveSectionTab] = useState<SectionTab>('acceptance');
  const [rightTab, setRightTab] = useState<'comments' | 'activity'>('comments');
  const [openMeta, setOpenMeta] = useState<MetaEditor>(null);
  const [metaSearch, setMetaSearch] = useState('');
  const [pendingAssignee, setPendingAssignee] = useState<UserResponse | null>(null);
  const [editingAssigneePtsId, setEditingAssigneePtsId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [closing, setClosing] = useState(false);
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const [slashActiveIdx, setSlashActiveIdx] = useState(0);

  const titleInputRef = useRef<HTMLInputElement>(null);
  const descTextareaRef = useRef<HTMLTextAreaElement>(null);
  const descFileInputRef = useRef<HTMLInputElement>(null);
  const descCursorRef = useRef<number | null>(null);

  const roleStatuses = useMemo(
    () => (isUiUxRoom ? [...UIUX_TASK_STATUSES] : [...DEFAULT_TASK_STATUSES]),
    [isUiUxRoom]
  );

  const resetDraft = useCallback(() => {
    setProductId(null);
    setTitle('');
    setDescription('');
    setEditingDesc(false);
    setDescDraft('');
    setDescExpanded(false);
    setDescLinkInputOpen(false);
    setDescLinkUrl('');
    setStatus('');
    setPriority('');
    setStartDate(null);
    setDueDate(null);
    setRecurring(null);
    setAssignees([]);
    setTotalPoints(0);
    setDraftACs([]);
    setAddingAC(false);
    setNewACTitle('');
    setLinkingPrdOpen(false);
    setDraftSubtasks([]);
    setAddingSubtask(false);
    setNewSubtaskTitle('');
    setDraftComments([]);
    setCommentInput('');
    setActiveSectionTab('acceptance');
    setRightTab('comments');
    setOpenMeta(null);
    setMetaSearch('');
    setPendingAssignee(null);
    setEditingAssigneePtsId(null);
    setSlashMenuOpen(false);
    setSlashActiveIdx(0);
  }, []);

  const requestClose = useCallback(() => {
    if (closing || submitting) return;
    setClosing(true);
    window.setTimeout(() => {
      setClosing(false);
      resetDraft();
      onClose();
    }, 220);
  }, [closing, submitting, resetDraft, onClose]);

  useEffect(() => {
    if (!open) return;
    setClosing(false);
    // Header "New Task" opens fully empty; column "+" buttons pre-fill status (and product if scoped)
    setStatus(defaultStatus || '');
    setProductId(defaultStatus && defaultProductId ? defaultProductId : null);
    Promise.all([
      productApi.list(),
      userApi.list(),
      prdApi.list().catch(() => ({ items: [], total: 0, page: 1, total_pages: 1 })),
    ])
      .then(([p, u, prdsRes]) => {
        setProducts(p);
        setUsers(u);
        setAvailablePrds(prdsRes.items || []);
      })
      .catch(() => {});
    window.setTimeout(() => titleInputRef.current?.focus(), 60);
  }, [open, defaultProductId, defaultStatus]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (slashMenuOpen) {
          setSlashMenuOpen(false);
        } else if (openMeta) {
          setOpenMeta(null);
          setPendingAssignee(null);
          setEditingAssigneePtsId(null);
        } else {
          requestClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, openMeta, slashMenuOpen, requestClose]);

  useEffect(() => {
    if (open) {
      autoGrowEl(descTextareaRef.current);
    }
  }, [description, open]);

  useEffect(() => {
    if (!openMeta && !slashMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-popover-root]')) return;
      setOpenMeta(null);
      setPendingAssignee(null);
      setEditingAssigneePtsId(null);
      setSlashMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [openMeta, slashMenuOpen]);

  if (!open && !closing) return null;

  const selectedProduct = products.find((p) => p.id === productId);
  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(metaSearch.toLowerCase()) ||
      (u.role_name || '').toLowerCase().includes(metaSearch.toLowerCase())
  );

  const handleToggleAssignee = (u: UserResponse) => {
    const exists = assignees.some((a) => a.user_id === u.id);
    if (exists) {
      setPendingAssignee(null);
      setEditingAssigneePtsId((prev) => (prev === u.id ? null : u.id));
      return;
    }
    if (assignees.length >= 1) {
      setEditingAssigneePtsId(null);
      setPendingAssignee((prev) => (prev?.id === u.id ? null : u));
      return;
    }
    setAssignees([
      {
        user_id: u.id,
        user_name: u.name,
        profile_picture: u.profile_picture,
        role_name: u.role_name,
        points: totalPoints,
      },
    ]);
  };

  const handleConfirmPendingAssignee = (pts: number) => {
    if (!pendingAssignee) return;
    const next = [
      ...assignees,
      {
        user_id: pendingAssignee.id,
        user_name: pendingAssignee.name,
        profile_picture: pendingAssignee.profile_picture,
        role_name: pendingAssignee.role_name,
        points: pts,
      },
    ];
    setAssignees(next);
    setTotalPoints(next.reduce((acc, item) => acc + (item.points || 0), 0));
    setPendingAssignee(null);
  };

  const handleUpdateMemberPoints = (userId: number, pts: number) => {
    const next = assignees.map((a) => (a.user_id === userId ? { ...a, points: pts } : a));
    setAssignees(next);
    setTotalPoints(next.reduce((acc, item) => acc + (item.points || 0), 0));
    setEditingAssigneePtsId(null);
  };

  const handleRemoveAssignee = (userId: number) => {
    const next = assignees.filter((a) => a.user_id !== userId);
    setAssignees(next);
    setTotalPoints(next.reduce((acc, item) => acc + (item.points || 0), 0));
    if (editingAssigneePtsId === userId) setEditingAssigneePtsId(null);
  };

  const handleCreate = async () => {
    if (!title.trim()) {
      toast('Judul task wajib diisi', 'info');
      titleInputRef.current?.focus();
      return;
    }
    const resolvedProductId = productId ?? products[0]?.id;
    if (!resolvedProductId) {
      toast('Pilih Product terlebih dahulu', 'info');
      setOpenMeta('product');
      return;
    }
    const resolvedStatus = status || (isUiUxRoom ? 'design request' : 'backlog');
    const resolvedPriority = priority || 'normal';
    const pendingAcList =
      newACTitle.trim()
        ? [
            ...draftACs,
            {
              id: Date.now(),
              feature: newACTitle.trim(),
              product_name: selectedProduct?.name,
            },
          ]
        : draftACs;

    setSubmitting(true);
    try {
      const created = await taskApi.create({
        product_id: Number(resolvedProductId),
        title: title.trim(),
        description: (editingDesc ? descDraft : description).trim() || undefined,
        status: resolvedStatus,
        priority: resolvedPriority,
        due_date: dueDate || undefined,
        assignees:
          assignees.length > 0
            ? assignees.map((a) => ({ user_id: a.user_id, points: a.points }))
            : undefined,
        prds: pendingAcList.length > 0 ? pendingAcList : undefined,
      });

      if (pendingAcList.length > 0) {
        try {
          const raw = window.localStorage.getItem('kpi_task_ac_v1');
          const map = raw ? (JSON.parse(raw) as Record<string, { id: number; feature: string; product_name?: string }[]>) : {};
          map[String(created.id)] = pendingAcList;
          window.localStorage.setItem('kpi_task_ac_v1', JSON.stringify(map));
        } catch {
          // ignore storage quota errors
        }
      }

      if (startDate || recurring) {
        saveTaskDateMeta(`task-${created.id}`, { startDate, recurring });
      }

      for (const sub of draftSubtasks) {
        await taskApi.createSubtask(created.id, { title: sub.title, status: 'backlog' }).catch(() => {});
      }

      for (const cmt of draftComments) {
        await taskApi.addActivity(created.id, cmt.content).catch(() => {});
        const { targets } = extractMentionTargets(cmt.content, users);
        if (targets.length > 0) {
          emitAppNotification({
            kind: 'mention',
            mentionSource: 'task',
            title: `Mention ${targets.map((t) => `@${t}`).join(', ')} di #${created.task_code}`,
            subtitle: `New Task Comment · ${created.product_name || 'SDLC'}`,
            body: cmt.content,
            taskId: created.id,
          });
        }
      }

      emitAppNotification(
        {
          kind: 'task',
          title: `Task baru #${created.task_code}`,
          subtitle: created.product_name || 'SDLC Workspace',
          body: `${created.title} ditambahkan ke ${getStatusMeta(created.status).label}.`,
          taskId: created.id,
        },
        { playSound: false, showSystem: false }
      );

      toast('Task created', 'success', `${created.task_code} added to ${getStatusMeta(created.status).label}`);
      onCreated?.(created);
      resetDraft();
      onClose();
    } catch (err) {
      toast('Could not create task', 'error', err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-xs',
        closing ? 'animate-backdrop-fade-out pointer-events-none' : 'animate-backdrop-fade'
      )}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Create Task Drawer"
        className={cn(
          'w-full max-w-[1040px] h-full sm:rounded-l-[20px] bg-[var(--bg-surface)] border-l border-[var(--separator)] shadow-[-12px_0_40px_rgba(0,0,0,0.16)] flex flex-col overflow-hidden',
          closing ? 'animate-drawer-slide-right-out' : 'animate-drawer-slide-right'
        )}
      >
        {/* ── TOP DRAWER BAR (Identical Breadcrumb + Cancel & Create Task Buttons) ── */}
        <div className="px-4 py-3 border-b border-[var(--separator)] flex items-center justify-between gap-3 shrink-0 bg-[var(--bg-surface)]">
          <div className="flex items-center gap-2 min-w-0 text-[12.5px] text-[var(--label-secondary)]">
            <Layers className="w-3.5 h-3.5 text-[var(--sys-blue)] shrink-0" />
            <span className="truncate font-medium">{selectedProduct?.name || 'Workspace'}</span>
            {status && (
              <>
                <span>/</span>
                <StatusPill status={status} size="xs" />
              </>
            )}
            <span>/</span>
            <span className="font-mono-code text-[12px] font-semibold text-[var(--label-primary)] shrink-0">
              New Task
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button type="button" size="sm" variant="secondary" disabled={submitting} onClick={requestClose}>
              Cancel
            </Button>
            <Button type="button" size="sm" loading={submitting} onClick={handleCreate}>
              <Plus className="w-3.5 h-3.5" /> Create Task
            </Button>
            <button
              type="button"
              onClick={requestClose}
              aria-label="Close create task drawer"
              className="w-7 h-7 rounded-full bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-tertiary)] flex items-center justify-center text-[var(--label-secondary)] cursor-pointer shrink-0 ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── MAIN 2-COLUMN SPLIT BODY (Identical to TaskInspectorDrawer) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0">
          {/* ── LEFT PANE (~65%) ── */}
          <div className="lg:col-span-8 flex flex-col min-h-0 overflow-y-auto p-6 space-y-5">
            {/* Header Badge + Editable Hero Title */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[var(--label-secondary)]">
                  <CircleDot className="w-3 h-3 text-[var(--sys-blue)]" /> Task
                </span>
                <span className="font-mono-code text-[12px] font-semibold text-[var(--label-tertiary)]">
                  DRAFT
                </span>
              </div>

              <input
                ref={titleInputRef}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    handleCreate();
                  }
                }}
                placeholder="Task Name…"
                className="w-full bg-transparent text-[21px] font-semibold text-[var(--label-primary)] placeholder:text-[var(--label-quaternary)] font-display leading-snug focus:outline-none"
              />
            </div>

            {/* ── 2-COLUMN INLINE-EDITABLE METADATA GRID ── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 py-4 border-y border-[var(--separator)] text-[13px]">
              {/* Status */}
              <div data-popover-root className="relative flex items-center gap-3">
                <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                  <CircleDot className="w-3.5 h-3.5" /> Status
                </span>
                <button
                  type="button"
                  onClick={() => setOpenMeta(openMeta === 'status' ? null : 'status')}
                  className="cursor-pointer hover:opacity-85 transition-opacity"
                >
                  {status ? (
                    <StatusPill status={status} />
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 -ml-1 rounded-lg hover:bg-[var(--bg-hover)] text-[12.5px] text-[var(--label-tertiary)]">
                      Select status
                    </span>
                  )}
                </button>

                {openMeta === 'status' && (
                  <div className="absolute left-28 top-full mt-1.5 z-40 w-[230px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-2 space-y-1">
                    <div className="px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                      {isUiUxRoom ? 'UI/UX Room Statuses' : 'Workflow Statuses'}
                    </div>
                    <div className="max-h-[220px] overflow-y-auto space-y-0.5">
                      {roleStatuses.map((s) => {
                        const m = getStatusMeta(s);
                        const active = s.toLowerCase() === status.toLowerCase();
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => {
                              setStatus(s);
                              setOpenMeta(null);
                            }}
                            className={cn(
                              'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer',
                              active
                                ? 'bg-[var(--bg-active)] text-[var(--sys-blue)] font-medium'
                                : 'hover:bg-[var(--bg-hover)] text-[var(--label-primary)]'
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: m.dotColor }} />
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

              {/* Assignees (Multi-Select + Pure Fibonacci Points) */}
              <div data-popover-root className="relative flex items-center gap-3">
                <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                  <Users className="w-3.5 h-3.5" /> Assignees
                </span>
                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                  {assignees.length > 0 && (
                    <div className="flex items-center -space-x-1.5">
                      {assignees.map((a) => (
                        <div key={a.user_id} className="relative group/av hover:z-10">
                          <button
                            type="button"
                            title={`${a.user_name} (${a.points} pts)`}
                            onClick={() => {
                              setMetaSearch('');
                              setPendingAssignee(null);
                              setEditingAssigneePtsId(a.user_id);
                              setOpenMeta('assignee');
                            }}
                            className="block rounded-full cursor-pointer"
                          >
                            <Avatar
                              name={a.user_name}
                              src={a.profile_picture}
                              size="xs"
                              className="ring-2 ring-[var(--bg-surface)]"
                            />
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${a.user_name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveAssignee(a.user_id);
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
                    <span>{assignees.length === 0 ? 'Assign' : ''}</span>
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
                    <div className="max-h-[240px] overflow-y-auto space-y-1">
                      {filteredUsers.map((u) => {
                        const assignedEntry = assignees.find((a) => a.user_id === u.id);
                        const assigned = Boolean(assignedEntry);
                        const isEditingPts = assigned && editingAssigneePtsId === u.id;
                        const isPending = pendingAssignee?.id === u.id;
                        return (
                          <div
                            key={u.id}
                            className={cn(
                              'w-full px-2 py-1.5 rounded-lg space-y-1.5',
                              assigned
                                ? 'bg-[var(--bg-active)] text-[var(--sys-blue)]'
                                : isPending
                                  ? 'bg-[var(--bg-surface-secondary)] border border-[var(--sys-blue)]/50'
                                  : 'hover:bg-[var(--bg-hover)] text-[var(--label-primary)]'
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => handleToggleAssignee(u)}
                                className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <Avatar name={u.name} src={u.profile_picture} size="xs" />
                                <div className="min-w-0">
                                  <p className="text-[12.5px] font-medium truncate leading-tight">{u.name}</p>
                                  <p className="text-[10.5px] text-[var(--label-tertiary)] truncate">{u.role_name}</p>
                                </div>
                              </button>
                              {assigned && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPendingAssignee(null);
                                    setEditingAssigneePtsId(isEditingPts ? null : u.id);
                                  }}
                                  className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--separator)] hover:border-[var(--sys-blue)] text-[11.5px] font-semibold tabular-nums text-[var(--label-primary)] cursor-pointer shrink-0"
                                >
                                  {assignedEntry?.points ?? 0} pts
                                </button>
                              )}
                            </div>

                            {isEditingPts && (
                              <div className="space-y-1.5 pt-1.5 border-t border-[var(--separator)]/70">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                                    Pilih Point Fibonacci
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveAssignee(u.id)}
                                    className="text-[10.5px] font-medium text-[var(--sys-red)] hover:underline cursor-pointer"
                                  >
                                    Unassign
                                  </button>
                                </div>
                                <div className="grid grid-cols-6 gap-1">
                                  {FIBONACCI_POINTS.map((fp) => (
                                    <button
                                      key={fp}
                                      type="button"
                                      onClick={() => handleUpdateMemberPoints(u.id, fp)}
                                      className={cn(
                                        'h-7 rounded-md text-[11.5px] font-semibold tabular-nums cursor-pointer border',
                                        (assignedEntry?.points ?? 0) === fp
                                          ? 'bg-[var(--sys-blue)] text-white border-[var(--sys-blue)]'
                                          : 'bg-[var(--bg-surface)] text-[var(--label-primary)] border-[var(--separator)] hover:border-[var(--sys-blue)]'
                                      )}
                                    >
                                      {fp}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            {isPending && (
                              <div className="space-y-1.5 pt-1.5 border-t border-[var(--separator)]/70">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                                    Pilih Point untuk Assign
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setPendingAssignee(null)}
                                    className="w-5 h-5 rounded-md hover:bg-[var(--bg-hover)] flex items-center justify-center text-[var(--label-tertiary)] cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                                <div className="grid grid-cols-6 gap-1">
                                  {FIBONACCI_POINTS.map((fp) => (
                                    <button
                                      key={fp}
                                      type="button"
                                      onClick={() => handleConfirmPendingAssignee(fp)}
                                      className="h-7 rounded-md bg-[var(--bg-surface)] border border-[var(--separator)] hover:bg-[var(--sys-blue)] hover:text-white text-[11.5px] font-semibold tabular-nums text-[var(--label-primary)] cursor-pointer"
                                    >
                                      {fp}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Due Date (Start -> Due + Set Recurring) */}
              <div data-popover-root className="flex items-center gap-3">
                <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                  <Calendar className="w-3.5 h-3.5" /> Due date
                </span>
                <DateRangePicker
                  startDate={startDate}
                  dueDate={dueDate}
                  recurring={recurring}
                  statusOptions={roleStatuses.map((st) => ({
                    value: st,
                    label: getStatusMeta(st).label,
                  }))}
                  onChange={({ startDate: s, dueDate: d }) => {
                    setStartDate(s);
                    setDueDate(d);
                  }}
                  onRecurringSave={setRecurring}
                />
              </div>

              {/* Priority */}
              <div data-popover-root className="relative flex items-center gap-3">
                <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                  <Flag className="w-3.5 h-3.5" /> Priority
                </span>
                <button
                  type="button"
                  onClick={() => setOpenMeta(openMeta === 'priority' ? null : 'priority')}
                  className="cursor-pointer hover:opacity-85 transition-opacity"
                >
                  {priority ? (
                    <PriorityBadge priority={priority} />
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 -ml-1 rounded-lg hover:bg-[var(--bg-hover)] text-[12.5px] text-[var(--label-tertiary)]">
                      Set priority
                    </span>
                  )}
                </button>

                {openMeta === 'priority' && (
                  <div className="absolute left-28 top-full mt-1.5 z-40 w-[160px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1.5 space-y-0.5">
                    {PRIORITY_OPTIONS.map((p) => {
                      const pm = getPriorityMeta(p);
                      const active = priority === p;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            setPriority(p);
                            setOpenMeta(null);
                          }}
                          className={cn(
                            'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer',
                            active
                              ? 'bg-[var(--bg-active)] text-[var(--sys-blue)] font-medium'
                              : 'hover:bg-[var(--bg-hover)] text-[var(--label-primary)]'
                          )}
                        >
                          <span style={{ color: pm.color }} className="font-medium">
                            {pm.label}
                          </span>
                          {active && <Check className="w-3.5 h-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Sprint Points (Fibonacci 1-13 + Per-Member Display) */}
              <div data-popover-root className="relative flex items-center gap-3">
                <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                  <Sparkles className="w-3.5 h-3.5" /> Sprint points
                </span>

                {assignees.length > 1 ? (
                  <div className="flex flex-wrap items-center gap-1.5 text-[13px] tabular-nums">
                    {assignees.map((a, idx) => (
                      <React.Fragment key={a.user_id}>
                        {idx > 0 && <span className="text-[var(--label-quaternary)]">|</span>}
                        <div className="relative group/pt-mem inline-flex items-center">
                          <button
                            type="button"
                            onClick={() => setOpenMeta('assignee')}
                            className="px-1 py-0.5 rounded-md hover:bg-[var(--bg-hover)] font-semibold text-[var(--label-primary)] cursor-pointer"
                          >
                            {a.points}
                          </button>
                          <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-0.5 rounded-md bg-[var(--label-primary)] text-[var(--bg-surface)] text-[10.5px] font-medium whitespace-nowrap opacity-0 group-hover/pt-mem:opacity-100 transition-opacity duration-75 shadow-sm z-30">
                            {a.points} ({a.user_name.split(' ')[0]})
                          </span>
                        </div>
                      </React.Fragment>
                    ))}
                    <span className="ml-1 text-[12.5px] text-[var(--label-secondary)]">
                      total : <strong className="text-[var(--sys-blue)] font-semibold">{totalPoints}</strong>
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setOpenMeta(openMeta === 'points' ? null : 'points')}
                    className="px-2 py-0.5 -ml-2 rounded-lg hover:bg-[var(--bg-hover)] text-[13px] font-semibold tabular-nums text-[var(--label-primary)] cursor-pointer"
                  >
                    {totalPoints} pts
                  </button>
                )}

                {openMeta === 'points' && (
                  <div className="absolute left-28 top-full mt-1.5 z-40 w-[228px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl p-2 space-y-2">
                    <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] px-0.5">
                      Fibonacci Points (Max 13)
                    </div>
                    <div className="grid grid-cols-6 gap-1">
                      {FIBONACCI_POINTS.map((fp) => (
                        <button
                          key={fp}
                          type="button"
                          onClick={() => {
                            setTotalPoints(fp);
                            if (assignees.length === 1) {
                              setAssignees([{ ...assignees[0], points: fp }]);
                            }
                            setOpenMeta(null);
                          }}
                          className={cn(
                            'h-7 rounded-lg text-[12px] font-semibold tabular-nums cursor-pointer border',
                            totalPoints === fp
                              ? 'bg-[var(--sys-blue)] text-white border-[var(--sys-blue)]'
                              : 'bg-[var(--bg-surface-secondary)] text-[var(--label-primary)] border-[var(--separator)] hover:border-[var(--sys-blue)]'
                          )}
                        >
                          {fp}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Product */}
              <div data-popover-root className="relative flex items-center gap-3">
                <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                  <Layers className="w-3.5 h-3.5" /> Product
                </span>
                <button
                  type="button"
                  onClick={() => setOpenMeta(openMeta === 'product' ? null : 'product')}
                  className={cn(
                    'cursor-pointer transition-colors',
                    selectedProduct
                      ? 'px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-[var(--sys-blue)]/12 text-[var(--sys-blue)] hover:bg-[var(--sys-blue)]/20'
                      : 'inline-flex items-center gap-1 px-2 py-0.5 -ml-1 rounded-lg hover:bg-[var(--bg-hover)] text-[12.5px] text-[var(--label-tertiary)]'
                  )}
                >
                  {selectedProduct?.name || 'Select product'}
                </button>

                {openMeta === 'product' && (
                  <div className="absolute left-28 top-full mt-1.5 z-40 w-[200px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1.5 space-y-0.5">
                    {products.map((prod) => {
                      const active = prod.id === productId;
                      return (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => {
                            setProductId(prod.id);
                            setOpenMeta(null);
                          }}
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
            </div>

            {/* ── DESCRIPTION (Auto-Grow + Notion "/" Slash Blocks + Save/Cancel) ── */}
            {(() => {
              const enterDescEdit = () => {
                setDescDraft(description);
                setEditingDesc(true);
                window.setTimeout(() => {
                  const ta = descTextareaRef.current;
                  if (ta) {
                    ta.focus();
                    const end = ta.value.length;
                    ta.setSelectionRange(end, end);
                    autoGrowEl(ta);
                  }
                }, 0);
              };

              const applySlashAction = (action: DescSlashAction) => {
                const el = descTextareaRef.current;
                const cursor = el?.selectionStart ?? descDraft.length;
                const before = descDraft.slice(0, cursor).replace(/\/$/, '');
                const after = descDraft.slice(cursor);
                setSlashMenuOpen(false);
                setSlashActiveIdx(0);

                if (action === 'file') {
                  descCursorRef.current = before.length;
                  setDescDraft(`${before}${after}`);
                  descFileInputRef.current?.click();
                  return;
                }

                if (action === 'link') {
                  descCursorRef.current = before.length;
                  setDescDraft(`${before}${after}`);
                  setDescLinkUrl('');
                  setDescLinkInputOpen(true);
                  return;
                }

                if (action === 'h1' || action === 'h2' || action === 'h3') {
                  const level = action === 'h1' ? 1 : action === 'h2' ? 2 : 3;
                  descCursorRef.current = before.length;
                  setDescDraft(`${before}${after}`);
                  setDescHeadingInput({ level, text: '' });
                  return;
                }

                const needsLeadingNewline = before.length > 0 && !before.endsWith('\n');
                const snippet =
                  action === 'bullet'
                    ? `${needsLeadingNewline ? '\n' : ''}• `
                    : action === 'number'
                      ? `${needsLeadingNewline ? '\n' : ''}1. `
                      : `${needsLeadingNewline ? '\n' : ''}---\n`;

                const nextVal = `${before}${snippet}${after}`;
                const nextCursor = before.length + snippet.length;
                setDescDraft(nextVal);
                window.setTimeout(() => {
                  const ta = descTextareaRef.current;
                  if (ta) {
                    ta.focus();
                    ta.setSelectionRange(nextCursor, nextCursor);
                    autoGrowEl(ta);
                  }
                }, 0);
              };

              return (
                <div data-popover-root className="relative space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                      Description
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (!editingDesc) {
                          setDescDraft(description);
                          setEditingDesc(true);
                          descCursorRef.current = description.length;
                        } else if (descTextareaRef.current) {
                          descCursorRef.current = descTextareaRef.current.selectionStart ?? descDraft.length;
                        }
                        descFileInputRef.current?.click();
                      }}
                    >
                      <Paperclip className="w-3.5 h-3.5" /> Add File
                    </Button>
                  </div>

                  <input
                    ref={descFileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      e.target.value = '';
                      if (files.length === 0) return;
                      const tokens = files.map((f) => `[file:${f.name}]`).join(' ');
                      const baseText = editingDesc ? descDraft : description;
                      const pos = descCursorRef.current ?? baseText.length;
                      descCursorRef.current = null;
                      const before = baseText.slice(0, pos).trimEnd();
                      const after = baseText.slice(pos).trimStart();
                      const inserted = before ? `${before}\n${tokens}\n` : `${tokens}\n`;
                      const nextVal = after ? `${inserted}${after}` : inserted;
                      const nextCursor = inserted.length;
                      setDescDraft(nextVal);
                      setEditingDesc(true);
                      window.setTimeout(() => {
                        const ta = descTextareaRef.current;
                        if (ta) {
                          ta.focus();
                          ta.setSelectionRange(nextCursor, nextCursor);
                          autoGrowEl(ta);
                        }
                      }, 0);
                    }}
                  />

                  {editingDesc ? (
                    <div className="space-y-2">
                      <textarea
                        ref={descTextareaRef}
                        rows={3}
                        value={descDraft}
                        onChange={(e) => {
                          const val = e.target.value;
                          const cursor = e.target.selectionStart ?? val.length;
                          setDescDraft(val);
                          autoGrowEl(e.currentTarget);
                          keepCaretCentered(e.currentTarget);
                          const openSlash = /\/$/.test(val.slice(0, cursor));
                          if (openSlash && !slashMenuOpen) setSlashActiveIdx(0);
                          setSlashMenuOpen(openSlash);
                        }}
                        onKeyDown={(e) => {
                          if (slashMenuOpen) {
                            if (e.key === 'ArrowDown') {
                              e.preventDefault();
                              setSlashActiveIdx((prev) => (prev + 1) % DESC_SLASH_ITEMS.length);
                              return;
                            }
                            if (e.key === 'ArrowUp') {
                              e.preventDefault();
                              setSlashActiveIdx(
                                (prev) => (prev - 1 + DESC_SLASH_ITEMS.length) % DESC_SLASH_ITEMS.length
                              );
                              return;
                            }
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              e.stopPropagation();
                              applySlashAction(DESC_SLASH_ITEMS[slashActiveIdx]?.id || 'file');
                              return;
                            }
                            if (e.key === 'Escape') {
                              e.preventDefault();
                              e.stopPropagation();
                              setSlashMenuOpen(false);
                              return;
                            }
                          }

                          // Smart list continuation & exit on Shift+Enter and Enter
                          if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey) {
                            const el = e.currentTarget;
                            const start = el.selectionStart ?? descDraft.length;
                            const end = el.selectionEnd ?? start;
                            const lineStart = descDraft.lastIndexOf('\n', start - 1) + 1;
                            const lineEndIdx = descDraft.indexOf('\n', end);
                            const lineEnd = lineEndIdx === -1 ? descDraft.length : lineEndIdx;
                            const beforeCursorOnLine = descDraft.slice(lineStart, start);
                            const afterCursorOnLine = descDraft.slice(end, lineEnd);
                            const bulletLine =
                              beforeCursorOnLine.match(/^(\s*)(•|-)\s(.*)$/) ||
                              beforeCursorOnLine.match(/^(\s*)(•)()$/);
                            const numLine =
                              beforeCursorOnLine.match(/^(\s*)(\d+)\.\s(.*)$/) ||
                              beforeCursorOnLine.match(/^(\s*)(\d+)\.()$/);
                            if (bulletLine) {
                              e.preventDefault();
                              if (!(bulletLine[3] || '').trim() && !afterCursorOnLine.trim()) {
                                const nextVal = `${descDraft.slice(0, lineStart)}${descDraft.slice(lineEnd)}`;
                                setDescDraft(nextVal);
                                window.setTimeout(() => {
                                  el.setSelectionRange(lineStart, lineStart);
                                  autoGrowEl(el);
                                }, 0);
                              } else {
                                const ins = `\n${bulletLine[1]}${bulletLine[2]} `;
                                const nextVal = `${descDraft.slice(0, start)}${ins}${descDraft.slice(end)}`;
                                const nextPos = start + ins.length;
                                setDescDraft(nextVal);
                                window.setTimeout(() => {
                                  el.setSelectionRange(nextPos, nextPos);
                                  autoGrowEl(el);
                                }, 0);
                              }
                            } else if (numLine) {
                              e.preventDefault();
                              if (!(numLine[3] || '').trim() && !afterCursorOnLine.trim()) {
                                const nextVal = `${descDraft.slice(0, lineStart)}${descDraft.slice(lineEnd)}`;
                                setDescDraft(nextVal);
                                window.setTimeout(() => {
                                  el.setSelectionRange(lineStart, lineStart);
                                  autoGrowEl(el);
                                }, 0);
                              } else {
                                const ins = `\n${numLine[1]}${Number(numLine[2]) + 1}. `;
                                const nextVal = `${descDraft.slice(0, start)}${ins}${descDraft.slice(end)}`;
                                const nextPos = start + ins.length;
                                setDescDraft(nextVal);
                                window.setTimeout(() => {
                                  el.setSelectionRange(nextPos, nextPos);
                                  autoGrowEl(el);
                                }, 0);
                              }
                            }
                          }
                        }}
                        placeholder='Add description… (ketik "/" untuk menu blok)'
                        className={cn(textareaClass, 'resize-none overflow-hidden min-h-[96px]')}
                      />

                      {descHeadingInput && (
                        <input
                          type="text"
                          autoFocus
                          value={descHeadingInput.text}
                          onChange={(e) =>
                            setDescHeadingInput((prev) => (prev ? { ...prev, text: e.target.value } : null))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const trimmed = descHeadingInput.text.trim();
                              if (trimmed) {
                                const prefix = '#'.repeat(descHeadingInput.level);
                                const pos = descCursorRef.current ?? descDraft.length;
                                const before = descDraft.slice(0, pos);
                                const after = descDraft.slice(pos);
                                const lead = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
                                const trail = after.length > 0 && !after.startsWith('\n') ? '\n' : '';
                                setDescDraft(`${before}${lead}${prefix} ${trimmed}${trail}${after}`);
                              }
                              setDescHeadingInput(null);
                              window.setTimeout(() => descTextareaRef.current?.focus(), 0);
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              setDescHeadingInput(null);
                              window.setTimeout(() => descTextareaRef.current?.focus(), 0);
                            }
                          }}
                          placeholder={`Heading ${descHeadingInput.level}`}
                          className={cn(
                            'w-full bg-transparent border-0 focus:outline-none px-1 py-0.5 text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)]',
                            descHeadingInput.level === 1
                              ? 'text-[18px] font-bold'
                              : descHeadingInput.level === 2
                                ? 'text-[15.5px] font-semibold'
                                : 'text-[14px] font-semibold'
                          )}
                        />
                      )}

                      {descLinkInputOpen && (
                        <div className="flex items-center gap-2 p-2 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)]">
                          <Link2 className="w-3.5 h-3.5 text-[var(--sys-blue)] shrink-0" />
                          <input
                            type="url"
                            autoFocus
                            value={descLinkUrl}
                            onChange={(e) => setDescLinkUrl(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const raw = descLinkUrl.trim();
                                if (!raw) return;
                                const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
                                const pos = descCursorRef.current ?? descDraft.length;
                                const before = descDraft.slice(0, pos);
                                const after = descDraft.slice(pos);
                                const spacer = before && !before.endsWith(' ') && !before.endsWith('\n') ? ' ' : '';
                                setDescDraft(`${before}${spacer}${normalized} ${after}`);
                                setDescLinkInputOpen(false);
                                setDescLinkUrl('');
                                window.setTimeout(() => descTextareaRef.current?.focus(), 0);
                              } else if (e.key === 'Escape') {
                                e.preventDefault();
                                setDescLinkInputOpen(false);
                              }
                            }}
                            placeholder="Tempel URL (https://…) lalu Enter"
                            className="flex-1 bg-transparent text-[12.5px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none"
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              const raw = descLinkUrl.trim();
                              if (!raw) return;
                              const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
                              const pos = descCursorRef.current ?? descDraft.length;
                              const before = descDraft.slice(0, pos);
                              const after = descDraft.slice(pos);
                              const spacer = before && !before.endsWith(' ') && !before.endsWith('\n') ? ' ' : '';
                              setDescDraft(`${before}${spacer}${normalized} ${after}`);
                              setDescLinkInputOpen(false);
                              setDescLinkUrl('');
                              window.setTimeout(() => descTextareaRef.current?.focus(), 0);
                            }}
                          >
                            Insert
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setDescLinkInputOpen(false)}
                          >
                            Cancel
                          </Button>
                        </div>
                      )}

                      <div className="flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setSlashMenuOpen(false);
                            setDescDraft(description);
                            setEditingDesc(false);
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setSlashMenuOpen(false);
                            setDescription(descDraft.trim());
                            setEditingDesc(false);
                          }}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={enterDescEdit}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            enterDescEdit();
                          }
                        }}
                        className={cn(
                          'relative min-h-[44px] py-1.5 rounded-[10px] hover:bg-[var(--bg-hover)]/60 transition-colors cursor-text break-words text-[13.5px]',
                          !descExpanded && description.split('\n').length > 5 && 'max-h-[120px] overflow-hidden'
                        )}
                      >
                        {description.trim() ? (
                          <div className="text-[var(--label-primary)]">
                            {renderCreateTaskDescription(description)}
                          </div>
                        ) : (
                          <span className="text-[var(--label-tertiary)]">
                            Add description… (klik untuk menulis)
                          </span>
                        )}
                        {!descExpanded && description.split('\n').length > 5 && (
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[var(--bg-surface)] to-transparent" />
                        )}
                      </div>
                      {description.split('\n').length > 5 && (
                        <button
                          type="button"
                          onClick={() => setDescExpanded((v) => !v)}
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--sys-blue)] hover:underline cursor-pointer"
                        >
                          {descExpanded ? (
                            <>
                              <ChevronUp className="w-3.5 h-3.5" /> Sembunyikan
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-3.5 h-3.5" /> Tampilkan semua ({description.split('\n').length} baris)
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}

                  {slashMenuOpen && (
                    <div className="absolute left-0 top-full mt-1 z-40 w-[240px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl overflow-hidden">
                      <div className="px-3 pt-2.5 pb-1 text-[11px] font-semibold text-[var(--label-tertiary)]">
                        Basic blocks
                      </div>
                      <div className="p-1 space-y-0.5 max-h-[168px] overflow-y-auto">
                        {DESC_SLASH_ITEMS.map((item, idx) => {
                          const active = idx === slashActiveIdx;
                          const Icon =
                            item.id === 'h1'
                              ? Heading1
                              : item.id === 'h2'
                                ? Heading2
                                : item.id === 'h3'
                                  ? Heading3
                                  : item.id === 'link'
                                    ? Link2
                                    : item.id === 'file'
                                      ? Paperclip
                                      : item.id === 'bullet'
                                        ? List
                                        : item.id === 'number'
                                          ? ListOrdered
                                          : Minus;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onMouseEnter={() => setSlashActiveIdx(idx)}
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => applySlashAction(item.id)}
                              className={cn(
                                'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer transition-colors',
                                active
                                  ? 'bg-[var(--bg-hover)] text-[var(--label-primary)] font-medium'
                                  : 'text-[var(--label-secondary)] hover:bg-[var(--bg-hover)]'
                              )}
                            >
                              <span className="flex items-center gap-2.5">
                                <Icon className="w-3.5 h-3.5 text-[var(--label-secondary)] shrink-0" />
                                <span>{item.label}</span>
                              </span>
                              <span className="text-[11px] font-mono-code text-[var(--label-tertiary)]">
                                {item.hint}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setSlashMenuOpen(false)}
                        className="w-full px-3 py-2 border-t border-[var(--separator)] flex items-center justify-between text-[12px] text-[var(--label-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                      >
                        <span>Close menu</span>
                        <span className="text-[11px] font-mono-code text-[var(--label-tertiary)]">esc</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* ── 5 SECTION TABS (Identical to TaskInspectorDrawer) ── */}
            <div className="space-y-3.5">
              <div className="overflow-x-auto pb-0.5">
                <SegmentedControl<SectionTab>
                  size="sm"
                  value={activeSectionTab}
                  onChange={setActiveSectionTab}
                  options={[
                    { value: 'acceptance', label: 'Acceptance Criteria', icon: <FileText className="w-3.5 h-3.5" />, badge: draftACs.length },
                    { value: 'subtasks', label: 'Subtasks', icon: <CornerDownRight className="w-3.5 h-3.5" />, badge: draftSubtasks.length },
                    { value: 'testCases', label: 'Test Cases', icon: <FlaskConical className="w-3.5 h-3.5" />, badge: 0 },
                    { value: 'bugs', label: 'Bugs', icon: <Bug className="w-3.5 h-3.5" />, badge: 0 },
                    { value: 'git', label: 'Git', icon: <GitBranch className="w-3.5 h-3.5" />, badge: 0 },
                  ]}
                />
              </div>

              {activeSectionTab === 'acceptance' ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-[var(--label-secondary)]">
                      Acceptance Criteria ({draftACs.length})
                    </span>
                    <div className="flex items-center gap-1.5">
                      {availablePrds.length > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setLinkingPrdOpen((v) => !v)}
                        >
                          <Link2 className="w-3.5 h-3.5" /> Link From PRD
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setAddingAC(true)}
                      >
                        <Plus className="w-3.5 h-3.5" /> Add AC
                      </Button>
                    </div>
                  </div>

                  {/* Optional Quick Picker to Link Existing PRD */}
                  {linkingPrdOpen && availablePrds.length > 0 && (
                    <div className="p-2 rounded-xl bg-[var(--bg-surface-secondary)]/55 border border-[var(--separator)] space-y-1 max-h-[160px] overflow-y-auto">
                      <div className="flex items-center justify-between px-1.5 pb-1">
                        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                          Pilih dari PRD Existing
                        </span>
                        <button
                          type="button"
                          onClick={() => setLinkingPrdOpen(false)}
                          className="text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {availablePrds
                        .filter((p) => !productId || p.product_id === productId)
                        .map((p) => {
                          const alreadyAdded = draftACs.some((a) => a.id === p.id);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                if (alreadyAdded) {
                                  setDraftACs((prev) => prev.filter((x) => x.id !== p.id));
                                } else {
                                  setDraftACs((prev) => [
                                    ...prev,
                                    { id: p.id, feature: p.feature, product_name: p.product_name },
                                  ]);
                                }
                              }}
                              className={cn(
                                'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer',
                                alreadyAdded
                                  ? 'bg-[var(--bg-active)] text-[var(--sys-blue)] font-medium'
                                  : 'hover:bg-[var(--bg-hover)] text-[var(--label-primary)]'
                              )}
                            >
                              <span className="truncate">{p.feature}</span>
                              {alreadyAdded && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                    </div>
                  )}

                  {/* Draft AC List */}
                  {draftACs.length > 0 ? (
                    <div className="space-y-1.5">
                      {draftACs.map((ac) => (
                        <div
                          key={ac.id}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[var(--bg-surface-secondary)]/50 border border-[var(--separator)] text-[13px]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="w-4 h-4 text-[var(--sys-blue)] shrink-0" />
                            <span className="font-medium text-[var(--label-primary)] truncate">{ac.feature}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {ac.product_name && (
                              <span className="text-[11px] px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--separator)] text-[var(--label-secondary)]">
                                {ac.product_name}
                              </span>
                            )}
                            <button
                              type="button"
                              aria-label="Remove acceptance criteria"
                              onClick={() => setDraftACs((prev) => prev.filter((x) => x.id !== ac.id))}
                              className="w-6 h-6 rounded-md text-[var(--label-tertiary)] hover:text-[var(--sys-red)] hover:bg-[var(--sys-red)]/10 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : !addingAC ? (
                    <div className="py-5 px-4 rounded-xl bg-[var(--bg-surface-secondary)]/35 border border-dashed border-[var(--separator)] text-center space-y-2">
                      <p className="text-[12.5px] text-[var(--label-secondary)]">Belum ada acceptance criteria</p>
                      <Button type="button" size="sm" variant="secondary" onClick={() => setAddingAC(true)}>
                        <Plus className="w-3.5 h-3.5" /> Tambah Acceptance Criteria
                      </Button>
                    </div>
                  ) : null}

                  {/* Direct Inline Add AC Form */}
                  {addingAC && (
                    <div className="p-2.5 rounded-xl border border-[var(--separator)] bg-[var(--bg-surface-secondary)]/35 flex items-center gap-2">
                      <input
                        type="text"
                        autoFocus
                        value={newACTitle}
                        onChange={(e) => setNewACTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && newACTitle.trim()) {
                            e.preventDefault();
                            setDraftACs((prev) => [
                              ...prev,
                              {
                                id: Date.now(),
                                feature: newACTitle.trim(),
                                product_name: selectedProduct?.name,
                              },
                            ]);
                            setNewACTitle('');
                          } else if (e.key === 'Escape') {
                            setAddingAC(false);
                            setNewACTitle('');
                          }
                        }}
                        placeholder="Tulis acceptance criteria… (Enter untuk tambah)"
                        className={inputClass}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setAddingAC(false);
                          setNewACTitle('');
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          if (!newACTitle.trim()) return;
                          setDraftACs((prev) => [
                            ...prev,
                            {
                              id: Date.now(),
                              feature: newACTitle.trim(),
                              product_name: selectedProduct?.name,
                            },
                          ]);
                          setNewACTitle('');
                        }}
                      >
                        Add
                      </Button>
                    </div>
                  )}
                </div>
              ) : activeSectionTab === 'subtasks' ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-[var(--label-secondary)]">
                      Subtasks ({draftSubtasks.length})
                    </span>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setAddingSubtask(true)}>
                      <Plus className="w-3.5 h-3.5" /> Add Subtask
                    </Button>
                  </div>

                  <div className="border border-[var(--separator)] rounded-xl bg-[var(--bg-surface)] overflow-hidden">
                    {draftSubtasks.length === 0 && !addingSubtask ? (
                      <div className="py-5 text-center space-y-2">
                        <p className="text-[12.5px] text-[var(--label-secondary)]">Belum ada subtask</p>
                        <Button type="button" size="sm" variant="secondary" onClick={() => setAddingSubtask(true)}>
                          <Plus className="w-3.5 h-3.5" /> Add Subtask
                        </Button>
                      </div>
                    ) : (
                      <div className="divide-y divide-[var(--separator)]/60">
                        {draftSubtasks.map((sub) => (
                          <div
                            key={sub.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 text-[12.5px] hover:bg-[var(--bg-hover)]"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full border-[1.5px] border-dashed shrink-0"
                                style={{ borderColor: getStatusMeta('backlog').dotColor }}
                              />
                              <span className="truncate font-medium text-[var(--label-primary)]">{sub.title}</span>
                            </span>
                            <button
                              type="button"
                              aria-label="Remove draft subtask"
                              onClick={() => setDraftSubtasks((prev) => prev.filter((x) => x.id !== sub.id))}
                              className="w-6 h-6 rounded-md text-[var(--label-tertiary)] hover:text-[var(--sys-red)] hover:bg-[var(--sys-red)]/10 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {addingSubtask && (
                      <div className="p-2.5 border-t border-[var(--separator)] bg-[var(--bg-surface-secondary)]/35 flex items-center gap-2">
                        <input
                          type="text"
                          autoFocus
                          value={newSubtaskTitle}
                          onChange={(e) => setNewSubtaskTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && newSubtaskTitle.trim()) {
                              e.preventDefault();
                              setDraftSubtasks((prev) => [...prev, { id: Date.now(), title: newSubtaskTitle.trim() }]);
                              setNewSubtaskTitle('');
                              setAddingSubtask(false);
                            }
                          }}
                          placeholder="Subtask name…"
                          className={inputClass}
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setAddingSubtask(false);
                            setNewSubtaskTitle('');
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            if (!newSubtaskTitle.trim()) return;
                            setDraftSubtasks((prev) => [...prev, { id: Date.now(), title: newSubtaskTitle.trim() }]);
                            setNewSubtaskTitle('');
                            setAddingSubtask(false);
                          }}
                        >
                          Add
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-5 px-4 rounded-xl bg-[var(--bg-surface-secondary)]/35 border border-dashed border-[var(--separator)] text-center">
                  <p className="text-[12.5px] text-[var(--label-secondary)]">
                    Tersedia setelah task dibuat (klik <strong>Create Task</strong>).
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* ── RIGHT PANE (~35%): Comments | Activity (Identical to TaskInspectorDrawer) ── */}
          <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[var(--separator)] bg-[var(--bg-surface-secondary)]/30 flex flex-col min-h-0">
            <div className="px-4 py-2.5 border-b border-[var(--separator)] flex items-center justify-between gap-2 shrink-0">
              <SegmentedControl
                size="sm"
                value={rightTab}
                onChange={setRightTab}
                options={[
                  { value: 'comments', label: 'Comments', badge: draftComments.length },
                  { value: 'activity', label: 'Activity', badge: 0 },
                ]}
              />
              <span className="text-[11px] text-[var(--label-tertiary)]">Draft</span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {rightTab === 'comments' ? (
                draftComments.length === 0 ? (
                  <p className="text-[12.5px] text-[var(--label-tertiary)] text-center py-8">
                    Belum ada komentar.
                  </p>
                ) : (
                  draftComments.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--separator)] flex items-start justify-between gap-2"
                    >
                      <p className="text-[12.5px] text-[var(--label-secondary)] whitespace-pre-wrap break-words">
                        {c.content}
                      </p>
                      <button
                        type="button"
                        onClick={() => setDraftComments((prev) => prev.filter((x) => x.id !== c.id))}
                        className="text-[var(--label-tertiary)] hover:text-[var(--sys-red)] cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )
              ) : (
                <p className="text-[12.5px] text-[var(--label-tertiary)] text-center py-8">
                  Log aktivitas akan tercatat setelah task dibuat.
                </p>
              )}
            </div>

            {/* Draft Comment Composer */}
            <div className="p-3 border-t border-[var(--separator)] bg-[var(--bg-surface)] shrink-0">
              <div className="rounded-[14px] border border-[var(--separator)] bg-[var(--bg-surface-secondary)]/45 focus-within:border-[var(--sys-blue)] transition-colors overflow-hidden">
                <textarea
                  rows={2}
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      if (commentInput.trim()) {
                        setDraftComments((prev) => [...prev, { id: Date.now(), content: commentInput.trim() }]);
                        setCommentInput('');
                      }
                    }
                  }}
                  placeholder="Write an initial comment…"
                  className="w-full px-3 pt-2.5 pb-1.5 bg-transparent text-[13px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] resize-none focus:outline-none"
                />
                <div className="px-2 pb-2 flex items-center justify-end">
                  <Button
                    type="button"
                    size="sm"
                    disabled={!commentInput.trim()}
                    onClick={() => {
                      if (!commentInput.trim()) return;
                      setDraftComments((prev) => [...prev, { id: Date.now(), content: commentInput.trim() }]);
                      setCommentInput('');
                    }}
                    aria-label="Add draft comment"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
