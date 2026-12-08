import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bug,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Copy,
  CornerDownRight,
  Download,
  ExternalLink,
  FileText,
  Film,
  Flag,
  FlaskConical,
  GitBranch,
  GitPullRequest,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Layers,
  Link2,
  List,
  ListOrdered,
  Minus,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Send,
  Smile,
  Sparkles,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { productApi, taskApi, userApi } from '../../lib/api';
import { emitAppNotification, extractMentionTargets } from '../../lib/notificationSound';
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
  DateRangePicker,
  PriorityBadge,
  SegmentedControl,
  SelectField,
  SheetModal,
  Skeleton,
  StatusPill,
  getTaskDateMeta,
  inputClass,
  saveTaskDateMeta,
  textareaClass,
} from '../ui/Primitives';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

type MetaEditor = 'status' | 'assignee' | 'priority' | 'points' | 'product' | null;
type SectionTab = 'acceptance' | 'subtasks' | 'testCases' | 'bugs' | 'git';

const PRIORITY_OPTIONS = ['urgent', 'high', 'normal', 'low'] as const;
const FIBONACCI_POINTS = [1, 2, 3, 5, 8, 13] as const;
const COMMENT_EMOJIS = ['👍', '🔥', '🎉', '✅', '❤️', '😂', '🚀', '👀', '🙌', '💡', '⚠️', '🐛', '📌', '🎯', '💯', '🙏'] as const;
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

type LocalFileMeta = {
  url: string;
  mime: string;
  file: File;
};

const URL_SPLIT_REGEX = /(https?:\/\/[^\s]+)/g;
const FILE_TOKEN_SPLIT_REGEX = /(\[file:[^\]]+\])/g;
const FILE_TOKEN_SINGLE_REGEX = /^\[file:([^\]]+)\]$/;

type DescBlock =
  | { type: 'text'; content: string }
  | { type: 'files'; items: { name: string; fileIndex: number }[] };

function formatLinkLabel15(url: string): string {
  const clean = url.replace(/^https?:\/\/(www\.)?/i, '');
  return clean.length > 15 ? `${clean.slice(0, 15)}…` : clean;
}

function parseDescriptionBlocks(raw: string): {
  blocks: DescBlock[];
  allFiles: { name: string; fileIndex: number }[];
} {
  const blocks: DescBlock[] = [];
  const allFiles: { name: string; fileIndex: number }[] = [];
  if (!raw) return { blocks, allFiles };

  const segments = raw.split(FILE_TOKEN_SPLIT_REGEX);
  let fileIndex = 0;

  for (const seg of segments) {
    if (!seg) continue;
    const match = seg.match(FILE_TOKEN_SINGLE_REGEX);
    if (match) {
      const name = match[1].trim();
      if (!name) continue;
      const entry = { name, fileIndex: fileIndex++ };
      allFiles.push(entry);
      const last = blocks[blocks.length - 1];
      if (last && last.type === 'files') {
        last.items.push(entry);
      } else {
        blocks.push({ type: 'files', items: [entry] });
      }
    } else {
      const cleaned = seg.replace(/^\n+|\n+$/g, '');
      if (cleaned.trim()) {
        blocks.push({ type: 'text', content: cleaned });
      }
    }
  }

  return { blocks, allFiles };
}

function removeFileTokenAtIndex(raw: string, targetIndex: number): string {
  let idx = 0;
  return raw
    .replace(/\[file:[^\]]+\]/g, (match) => {
      const current = idx++;
      return current === targetIndex ? '' : match;
    })
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function getFileExt(name: string): string {
  const parts = name.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toUpperCase().slice(0, 5) : 'FILE';
}

function getFileVisualMeta(name: string, mime?: string): {
  kind: 'image' | 'video' | 'other';
  ext: string;
  badgeClass: string;
} {
  const ext = getFileExt(name);
  const lower = name.toLowerCase();
  if (mime?.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/.test(lower)) {
    return { kind: 'image', ext, badgeClass: 'bg-[var(--sys-blue)]/15 text-[var(--sys-blue)]' };
  }
  if (mime?.startsWith('video/') || /\.(mp4|webm|mov|ogg|mkv)$/.test(lower)) {
    return { kind: 'video', ext, badgeClass: 'bg-[var(--sys-indigo)]/15 text-[var(--sys-indigo)]' };
  }
  if (ext === 'PDF') {
    return { kind: 'other', ext, badgeClass: 'bg-[var(--sys-red)]/14 text-[var(--sys-red)]' };
  }
  if (['XLS', 'XLSX', 'CSV'].includes(ext)) {
    return { kind: 'other', ext, badgeClass: 'bg-[var(--sys-green)]/14 text-[var(--sys-green)]' };
  }
  if (['DOC', 'DOCX', 'MD', 'TXT'].includes(ext)) {
    return { kind: 'other', ext, badgeClass: 'bg-[var(--sys-blue)]/14 text-[var(--sys-blue)]' };
  }
  if (['ZIP', 'RAR', '7Z', 'TAR', 'GZ'].includes(ext)) {
    return { kind: 'other', ext, badgeClass: 'bg-[var(--sys-orange)]/15 text-[var(--sys-orange)]' };
  }
  return { kind: 'other', ext, badgeClass: 'bg-[var(--bg-surface-tertiary)] text-[var(--label-secondary)]' };
}

function renderDescriptionTextWithLinks(text: string): React.ReactNode {
  const parts = text.split(URL_SPLIT_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^https?:\/\/[^\s]+$/i.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noreferrer"
          title={part}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 px-2 py-0.5 mx-0.5 rounded-md bg-[var(--sys-blue)]/10 text-[var(--sys-blue)] hover:bg-[var(--sys-blue)]/18 font-medium align-middle transition-colors"
        >
          <Link2 className="w-3 h-3 shrink-0" />
          <span className="max-w-[130px] truncate">{formatLinkLabel15(part)}</span>
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderRichDescriptionBlock(text: string): React.ReactNode {
  const lines = text.split('\n');
  return (
    <div className="space-y-1 text-[13.5px] text-[var(--label-secondary)] leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (trimmed === '---') {
          return <hr key={i} className="my-2 border-t border-[var(--separator)]" />;
        }
        const h1 = line.match(/^#\s+(.*)$/);
        if (h1) {
          return (
            <div key={i} className="text-[18px] font-bold text-[var(--label-primary)] mt-1.5 mb-0.5 leading-snug break-words">
              {renderDescriptionTextWithLinks(h1[1])}
            </div>
          );
        }
        const h2 = line.match(/^##\s+(.*)$/);
        if (h2) {
          return (
            <div key={i} className="text-[15.5px] font-semibold text-[var(--label-primary)] mt-1 mb-0.5 leading-snug break-words">
              {renderDescriptionTextWithLinks(h2[1])}
            </div>
          );
        }
        const h3 = line.match(/^###\s+(.*)$/);
        if (h3) {
          return (
            <div key={i} className="text-[14px] font-semibold text-[var(--label-primary)] mt-1 mb-0.5 leading-snug break-words">
              {renderDescriptionTextWithLinks(h3[1])}
            </div>
          );
        }
        const bulletMatch = line.match(/^\s*(?:•|-)\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-[var(--label-tertiary)] select-none shrink-0">•</span>
              <span className="flex-1 break-words">{renderDescriptionTextWithLinks(bulletMatch[1])}</span>
            </div>
          );
        }
        const numMatch = line.match(/^\s*(\d+)\.\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1 font-semibold text-[var(--label-primary)]">
              <span className="text-[var(--label-secondary)] tabular-nums select-none shrink-0">
                {numMatch[1]}.
              </span>
              <span className="flex-1 break-words">{renderDescriptionTextWithLinks(numMatch[2])}</span>
            </div>
          );
        }
        if (!trimmed) {
          return <div key={i} className="h-2" />;
        }
        return (
          <p key={i} className="whitespace-pre-wrap break-words">
            {renderDescriptionTextWithLinks(line)}
          </p>
        );
      })}
    </div>
  );
}

type DescSlashAction = 'h1' | 'h2' | 'h3' | 'link' | 'file' | 'bullet' | 'number' | 'divider';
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
  const { user } = useAuth();
  const canEditDescription = useMemo(() => {
    const r = (user?.role_name || '').toLowerCase();
    return (
      r.includes('lead') ||
      r.includes('product manager') ||
      r === 'pm' ||
      r === 'apm' ||
      r.includes('admin')
    );
  }, [user?.role_name]);
  const [loading, setLoading] = useState(false);
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [activeSubtaskId, setActiveSubtaskId] = useState<number | null>(initialSubtaskId);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [activities, setActivities] = useState<TaskActivityResponse[]>([]);
  const [subtaskActivitiesMap, setSubtaskActivitiesMap] = useState<Record<number, TaskActivityResponse[]>>({});
  const [testCases, setTestCases] = useState<TestCaseResponse[]>([]);
  const [bugs, setBugs] = useState<BugResponse[]>([]);
  const [rightTab, setRightTab] = useState<'comments' | 'activity'>('comments');
  const [linkPreviews, setLinkPreviews] = useState<Record<string, { url: string; title: string }>>({});
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionSearch, setMentionSearch] = useState('');
  const [commentMenuId, setCommentMenuId] = useState<number | null>(null);
  const [commentSlashOpen, setCommentSlashOpen] = useState(false);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const commentInputRef = useRef<HTMLTextAreaElement>(null);
  const commentFileInputRef = useRef<HTMLInputElement>(null);
  const commentCursorRef = useRef<number | null>(null);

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
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editCommentDraft, setEditCommentDraft] = useState('');
  const [editCommentSlashOpen, setEditCommentSlashOpen] = useState(false);
  const [editedCommentIds, setEditedCommentIds] = useState<Record<number, boolean>>({});
  const [deleteCommentConfirm, setDeleteCommentConfirm] = useState<{ id: number; preview: string } | null>(null);
  const editCommentTextareaRef = useRef<HTMLTextAreaElement>(null);
  const editCommentFileInputRef = useRef<HTMLInputElement>(null);
  const editCommentCursorRef = useRef<number | null>(null);
  const [busy, setBusy] = useState(false);

  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState('');
  const [descExpanded, setDescExpanded] = useState(false);
  const [descLinkInputOpen, setDescLinkInputOpen] = useState(false);
  const [descLinkUrl, setDescLinkUrl] = useState('');
  const [descHeadingInput, setDescHeadingInput] = useState<{ level: 1 | 2 | 3; text: string } | null>(null);
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const [slashActiveIdx, setSlashActiveIdx] = useState(0);
  const [localFiles, setLocalFiles] = useState<Record<string, LocalFileMeta>>({});
  const [openFileMenuKey, setOpenFileMenuKey] = useState<string | null>(null);
  const [previewFileName, setPreviewFileName] = useState<string | null>(null);
  const descTextareaRef = useRef<HTMLTextAreaElement>(null);
  const descFileInputRef = useRef<HTMLInputElement>(null);
  const descCursorRef = useRef<number | null>(null);
  const [activeSectionTab, setActiveSectionTab] = useState<SectionTab>('acceptance');

  const [openMeta, setOpenMeta] = useState<MetaEditor>(null);
  const [metaSearch, setMetaSearch] = useState('');
  const [pointsDraft, setPointsDraft] = useState('');
  const [pendingAssignee, setPendingAssignee] = useState<UserResponse | null>(null);
  const [editingAssigneePtsId, setEditingAssigneePtsId] = useState<number | null>(null);
  const [dateMetaTick, setDateMetaTick] = useState(0);
  const [subtaskMenuId, setSubtaskMenuId] = useState<number | null>(null);
  const [subtaskPriorityId, setSubtaskPriorityId] = useState<number | null>(null);
  const [deleteSubConfirm, setDeleteSubConfirm] = useState<{ id: number; title: string } | null>(null);
  const [closing, setClosing] = useState(false);
  const metaRef = useRef<HTMLDivElement>(null);

  const requestClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(() => {
      setClosing(false);
      onClose();
    }, 230);
  }, [closing, onClose]);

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
    setEditingDesc(false);
    setSlashMenuOpen(false);
    setOpenFileMenuKey(null);
    setPreviewFileName(null);
    setOpenMeta(null);
    setPendingAssignee(null);
    setEditingAssigneePtsId(null);
  }, [activeSubtaskId]);

  useEffect(() => {
    if (!editingDesc) return;
    const el = descTextareaRef.current;
    if (el) {
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
      autoGrowEl(el);
    }
  }, [editingDesc]);

  useEffect(() => {
    if (editingDesc) {
      autoGrowEl(descTextareaRef.current);
    }
  }, [descDraft, editingDesc]);

  useEffect(() => {
    if (!taskId) return;
    setOpenMeta(null);
    setSubtaskMenuId(null);
    setOpenFileMenuKey(null);
    setPreviewFileName(null);
    setSlashMenuOpen(false);
    setEditingDesc(false);
    setEditingCommentId(null);
    setEditCommentSlashOpen(false);
    setDeleteCommentConfirm(null);
    setCommentMenuId(null);
    setCommentSlashOpen(false);
    setEmojiPickerOpen(false);
    setAddingSubtask(false);
    setAddingTestCase(false);
    setAddingBug(false);
    loadAll(taskId);
  }, [taskId, loadAll]);

  useEffect(() => {
    if (!taskId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewFileName !== null) setPreviewFileName(null);
        else if (openMeta) setOpenMeta(null);
        else if (subtaskMenuId !== null) setSubtaskMenuId(null);
        else if (subtaskPriorityId !== null) setSubtaskPriorityId(null);
        else if (openFileMenuKey !== null) setOpenFileMenuKey(null);
        else requestClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [taskId, previewFileName, openMeta, subtaskMenuId, subtaskPriorityId, openFileMenuKey, requestClose]);

  useEffect(() => {
    const anyPopoverOpen =
      openMeta !== null ||
      subtaskMenuId !== null ||
      subtaskPriorityId !== null ||
      openFileMenuKey !== null ||
      commentMenuId !== null ||
      slashMenuOpen ||
      commentSlashOpen ||
      editCommentSlashOpen ||
      emojiPickerOpen ||
      mentionOpen;
    if (!anyPopoverOpen) return;

    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-popover-root]')) return;
      setOpenMeta(null);
      setPendingAssignee(null);
      setEditingAssigneePtsId(null);
      setSubtaskMenuId(null);
      setSubtaskPriorityId(null);
      setOpenFileMenuKey(null);
      setCommentMenuId(null);
      setSlashMenuOpen(false);
      setCommentSlashOpen(false);
      setEditCommentSlashOpen(false);
      setEmojiPickerOpen(false);
      setMentionOpen(false);
    };

    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [
    openMeta,
    subtaskMenuId,
    subtaskPriorityId,
    openFileMenuKey,
    commentMenuId,
    slashMenuOpen,
    commentSlashOpen,
    editCommentSlashOpen,
    emojiPickerOpen,
    mentionOpen,
  ]);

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
        emitAppNotification(
          {
            kind: 'task',
            title: `Subtask #${activeSubtask.subtask_code} diperbarui`,
            subtitle: task.task_code,
            body: `Status diubah ke ${getStatusMeta(nextStatus).label}.`,
            taskId: task.id,
          },
          { playSound: false, showSystem: false }
        );
      } else {
        await taskApi.updateStatus(task.id, nextStatus);
        toast('Status updated', 'success', `${task.task_code} → ${getStatusMeta(nextStatus).label}`);
        emitAppNotification(
          {
            kind: 'task',
            title: `Task #${task.task_code} diperbarui`,
            subtitle: task.product_name || 'Task Activity',
            body: `Status diubah ke ${getStatusMeta(nextStatus).label}.`,
            taskId: task.id,
          },
          { playSound: false, showSystem: false }
        );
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
    successLabel: string,
    options?: { keepPopoverOpen?: boolean }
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
      emitAppNotification(
        {
          kind: 'task',
          title: `Task #${activeSubtask ? activeSubtask.subtask_code : task.task_code} diperbarui`,
          subtitle: task.product_name || 'Task Activity',
          body: `${successLabel} — ${activeSubtask ? activeSubtask.title : task.title}`,
          taskId: task.id,
        },
        { playSound: false, showSystem: false }
      );
      if (!options?.keepPopoverOpen) {
        setOpenMeta(null);
      }
      await loadAll(task.id);
      onUpdated?.();
    } catch (err) {
      toast('Update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const currentStatus = task?.status || 'backlog';
  const currentDescription = activeSubtask ? activeSubtask.description || '' : task?.description || '';
  const currentPriority = activeSubtask ? activeSubtask.priority : task?.priority;
  const currentDueDate = activeSubtask ? activeSubtask.due_date : task?.due_date;
  const currentPoints = activeSubtask ? activeSubtask.total_points || 0 : task?.total_points || 0;
  const subtasksPointsTotal = subtasks.reduce((sum, s) => sum + (s.total_points || 0), 0);
  const grandTotalPoints = (task?.total_points || 0) + subtasksPointsTotal;
  const currentAssignees = activeSubtask ? activeSubtask.assignees || [] : task?.assignees || [];

  const handleToggleAssignee = async (u: UserResponse) => {
    const exists = currentAssignees.some((a) => a.user_id === u.id);
    if (exists) {
      // Clicking an already-assigned profile toggles its Fibonacci points selector
      setPendingAssignee(null);
      setEditingAssigneePtsId((prev) => (prev === u.id ? null : u.id));
      return;
    }

    // If already has >= 1 assignee (adding 2nd+ member), show Fibonacci point selector first before assigning
    if (currentAssignees.length >= 1) {
      setEditingAssigneePtsId(null);
      setPendingAssignee((prev) => (prev?.id === u.id ? null : u));
      return;
    }

    // First assignee (1 person): assign immediately and inherit currentPoints if any
    const nextAssignees = [
      {
        id: Date.now(),
        user_id: u.id,
        user_name: u.name,
        profile_picture: u.profile_picture,
        role_name: u.role_name,
        points: currentPoints,
      },
    ];
    await handleFieldUpdate({ assignees: nextAssignees }, 'Assignee updated', { keepPopoverOpen: true });
  };

  const handleConfirmPendingAssignee = async (pts: number) => {
    if (!pendingAssignee) return;
    const nextAssignees = [
      ...currentAssignees,
      {
        id: Date.now(),
        user_id: pendingAssignee.id,
        user_name: pendingAssignee.name,
        profile_picture: pendingAssignee.profile_picture,
        role_name: pendingAssignee.role_name,
        points: pts,
      },
    ];
    const sumPoints = nextAssignees.reduce((acc, item) => acc + (item.points || 0), 0);
    const assignedName = pendingAssignee.name;
    setPendingAssignee(null);
    await handleFieldUpdate(
      { assignees: nextAssignees, total_points: sumPoints },
      `${assignedName} assigned (${pts} pts)`,
      { keepPopoverOpen: true }
    );
  };

  const handleAssigneePointsChange = async (userId: number, pts: number) => {
    if (Number.isNaN(pts) || pts < 0) return;
    const nextAssignees = currentAssignees.map((a) =>
      a.user_id === userId ? { ...a, points: pts } : a
    );
    const sumPoints = nextAssignees.reduce((acc, item) => acc + (item.points || 0), 0);
    await handleFieldUpdate(
      { assignees: nextAssignees, total_points: sumPoints },
      'Member points updated',
      { keepPopoverOpen: true }
    );
  };

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !newSubtask.trim()) return;
    setBusy(true);
    try {
      await taskApi.createSubtask(task.id, {
        title: newSubtask.trim(),
        status: 'backlog',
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
    const content = newComment.trim();

    if (activeSubtask) {
      const subId = activeSubtask.id;
      const newSubComment: TaskActivityResponse = {
        id: Date.now(),
        task_id: task.id,
        user_id: users[0]?.id || 0,
        user_name: users[0]?.name || 'You',
        profile_picture: users[0]?.profile_picture,
        activity_type: 'comment',
        content,
        created_at: new Date().toISOString(),
      };
      setSubtaskActivitiesMap((prev) => ({
        ...prev,
        [subId]: [...(prev[subId] || []), newSubComment],
      }));
      setNewComment('');
      const { targets } = extractMentionTargets(content, users);
      if (targets.length > 0) {
        emitAppNotification({
          kind: 'mention',
          mentionSource: 'task',
          title: `${users[0]?.name || 'Team Member'} menyebut ${targets.map((t) => `@${t}`).join(', ')} di #${activeSubtask.subtask_code}`,
          subtitle: `Task Comment · ${task.task_code}`,
          body: content,
          taskId: task.id,
        });
      } else {
        emitAppNotification(
          {
            kind: 'task',
            title: `Komentar baru di #${activeSubtask.subtask_code}`,
            subtitle: task.task_code,
            body: content,
            taskId: task.id,
          },
          { playSound: false, showSystem: false }
        );
      }
      return;
    }

    setBusy(true);
    try {
      await taskApi.addActivity(task.id, content);
      setNewComment('');
      const { targets } = extractMentionTargets(content, users);
      if (targets.length > 0) {
        emitAppNotification({
          kind: 'mention',
          mentionSource: 'task',
          title: `${users[0]?.name || 'Team Member'} menyebut ${targets.map((t) => `@${t}`).join(', ')} di #${task.task_code}`,
          subtitle: `Task Comment · ${task.product_name || 'SDLC'}`,
          body: content,
          taskId: task.id,
        });
      } else {
        emitAppNotification(
          {
            kind: 'task',
            title: `Komentar baru di #${task.task_code}`,
            subtitle: task.product_name || 'Task Activity',
            body: content,
            taskId: task.id,
          },
          { playSound: false, showSystem: false }
        );
      }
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
        aria-label={activeSubtask ? 'Subtask Detail Drawer' : 'Task Detail Drawer'}
        className={cn(
          'w-full max-w-[1040px] h-full sm:rounded-l-[20px] bg-[var(--bg-surface)] border-l border-[var(--separator)] shadow-[-12px_0_40px_rgba(0,0,0,0.16)] flex flex-col overflow-hidden',
          closing ? 'animate-drawer-slide-right-out' : 'animate-drawer-slide-right'
        )}
      >
        {/* ── TOP DRAWER BAR: Up/Down Chevrons (Top-Left) + Breadcrumb + Close ── */}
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
            aria-label="Close drawer"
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
            {/* ── LEFT PANE (~65%): Header + Title + 2-Col Metadata + Description + 5 Section Tabs ── */}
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
              </div>

              {/* ── 2-COLUMN INLINE-EDITABLE METADATA GRID ── */}
              <div
                ref={metaRef}
                className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 py-4 border-y border-[var(--separator)] text-[13px]"
              >
                {/* Status (Role-Aware Popover) */}
                <div data-popover-root className="relative flex items-center gap-3">
                  <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                    <CircleDot className="w-3.5 h-3.5" /> Status
                  </span>
                  {activeSubtask ? (
                    <span
                      title="Status subtask otomatis mengikuti Main Task"
                      className="inline-flex items-center cursor-default"
                    >
                      <StatusPill status={currentStatus} />
                    </span>
                  ) : (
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
                  )}

                  {!activeSubtask && openMeta === 'status' && (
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

                {/* Assignees (Stacked Avatars with Click-to-Open Popover & Hover × Remove) */}
                <div data-popover-root className="relative flex items-center gap-3">
                  <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                    <Users className="w-3.5 h-3.5" /> Assignees
                  </span>
                  <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                    {currentAssignees.length > 0 && (
                      <div className="flex items-center -space-x-1.5">
                        {currentAssignees.map((a) => (
                          <div key={a.user_id} className="relative group/av hover:z-10">
                            <button
                              type="button"
                              title={`${a.user_name} (${a.points || 0} pts) — klik untuk atur`}
                              onClick={() => {
                                setMetaSearch('');
                                setPendingAssignee(null);
                                setEditingAssigneePtsId(a.user_id);
                                setOpenMeta('assignee');
                              }}
                              className="block rounded-full cursor-pointer focus:outline-none"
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
                              title={`Hapus ${a.user_name}`}
                              aria-label={`Remove ${a.user_name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                const nextAssignees = currentAssignees.filter((x) => x.user_id !== a.user_id);
                                const sumPoints = nextAssignees.reduce((acc, item) => acc + (item.points || 0), 0);
                                handleFieldUpdate(
                                  {
                                    assignees: nextAssignees,
                                    total_points: sumPoints,
                                  },
                                  'Assignee removed',
                                  { keepPopoverOpen: openMeta === 'assignee' }
                                );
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
                      <div className="max-h-[260px] overflow-y-auto space-y-1">
                        {filteredUsers.map((u) => {
                          const assignedEntry = currentAssignees.find((a) => a.user_id === u.id);
                          const assigned = Boolean(assignedEntry);
                          const isEditingPts = assigned && editingAssigneePtsId === u.id;
                          const isPending = pendingAssignee?.id === u.id;
                          return (
                            <div
                              key={u.id}
                              className={cn(
                                'w-full px-2 py-1.5 rounded-lg space-y-1.5 transition-colors',
                                assigned
                                  ? 'bg-[var(--bg-active)] text-[var(--sys-blue)]'
                                  : isPending
                                    ? 'bg-[var(--bg-surface-secondary)] border border-[var(--sys-blue)]/50 text-[var(--label-primary)]'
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
                                    className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--separator)] hover:border-[var(--sys-blue)] text-[11.5px] font-semibold tabular-nums text-[var(--label-primary)] cursor-pointer shrink-0 transition-colors"
                                  >
                                    {assignedEntry?.points ?? 0} pts
                                  </button>
                                )}
                              </div>

                              {/* Fibonacci Point Picker when clicking an already-assigned member */}
                              {isEditingPts && (
                                <div
                                  className="space-y-1.5 pt-1.5 border-t border-[var(--separator)]/70"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                                      Pilih Point Fibonacci
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextAssignees = currentAssignees.filter((a) => a.user_id !== u.id);
                                        const sumPoints = nextAssignees.reduce((acc, item) => acc + (item.points || 0), 0);
                                        setEditingAssigneePtsId(null);
                                        handleFieldUpdate(
                                          {
                                            assignees: nextAssignees,
                                            total_points: sumPoints,
                                          },
                                          'Assignee removed',
                                          { keepPopoverOpen: true }
                                        );
                                      }}
                                      className="text-[10.5px] font-medium text-[var(--sys-red)] hover:underline cursor-pointer"
                                    >
                                      Unassign
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-6 gap-1">
                                    {FIBONACCI_POINTS.map((fp) => {
                                      const activePt = (assignedEntry?.points ?? 0) === fp;
                                      return (
                                        <button
                                          key={fp}
                                          type="button"
                                          onClick={() => {
                                            handleAssigneePointsChange(u.id, fp);
                                            setEditingAssigneePtsId(null);
                                          }}
                                          className={cn(
                                            'h-7 rounded-md text-[11.5px] font-semibold tabular-nums cursor-pointer transition-colors border',
                                            activePt
                                              ? 'bg-[var(--sys-blue)] text-white border-[var(--sys-blue)]'
                                              : 'bg-[var(--bg-surface)] text-[var(--label-primary)] border-[var(--separator)] hover:border-[var(--sys-blue)] hover:text-[var(--sys-blue)]'
                                          )}
                                        >
                                          {fp}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {/* Fibonacci Point Picker when assigning a 2nd+ member (no manual number input) */}
                              {isPending && (
                                <div
                                  className="space-y-1.5 pt-1.5 border-t border-[var(--separator)]/70"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                                      Pilih Point untuk Assign
                                    </span>
                                    <button
                                      type="button"
                                      aria-label="Cancel assign"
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
                                        className="h-7 rounded-md bg-[var(--bg-surface)] border border-[var(--separator)] hover:bg-[var(--sys-blue)] hover:text-white hover:border-[var(--sys-blue)] text-[11.5px] font-semibold tabular-nums text-[var(--label-primary)] cursor-pointer transition-colors"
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

                {/* Due Date (ClickUp-style Start -> Due + Set Recurring Popover) */}
                {(() => {
                  void dateMetaTick;
                  const dateEntityKey = activeSubtask
                    ? `sub-${task.id}-${activeSubtask.id}`
                    : `task-${task.id}`;
                  const dateMeta = getTaskDateMeta(dateEntityKey);

                  return (
                    <div data-popover-root className="flex items-center gap-3">
                      <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                        <Calendar className="w-3.5 h-3.5" /> Due date
                      </span>
                      <DateRangePicker
                        startDate={dateMeta.startDate}
                        dueDate={currentDueDate ? currentDueDate.slice(0, 10) : null}
                        recurring={dateMeta.recurring}
                        statusOptions={roleStatuses.map((st) => ({
                          value: st,
                          label: getStatusMeta(st).label,
                        }))}
                        onChange={({ startDate: nextStart, dueDate: nextDue }) => {
                          saveTaskDateMeta(dateEntityKey, {
                            ...dateMeta,
                            startDate: nextStart,
                          });
                          setDateMetaTick((v) => v + 1);
                          const currentCleanDue = currentDueDate ? currentDueDate.slice(0, 10) : null;
                          if (nextDue !== currentCleanDue) {
                            handleFieldUpdate({ due_date: nextDue }, 'Due date updated');
                          } else {
                            toast('Start date updated', 'success');
                          }
                        }}
                        onRecurringSave={(nextRec) => {
                          saveTaskDateMeta(dateEntityKey, {
                            ...dateMeta,
                            recurring: nextRec,
                          });
                          setDateMetaTick((v) => v + 1);
                          toast(
                            nextRec ? `Recurring (${nextRec.frequency}) saved` : 'Recurring cleared',
                            'success'
                          );
                        }}
                      />
                    </div>
                  );
                })()}

                {/* Priority (Inline Picker Popover) */}
                <div data-popover-root className="relative flex items-center gap-3">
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
                <div data-popover-root className="flex items-center gap-3">
                  <span className="w-28 text-[var(--label-tertiary)] flex items-center gap-1.5 shrink-0">
                    <Sparkles className="w-3.5 h-3.5" /> Sprint points
                  </span>
                  {openMeta === 'points' ? (
                    <div className="relative">
                      <div className="absolute left-0 top-0 z-40 w-[228px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl p-2 space-y-2">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] px-0.5">
                          Fibonacci Points (Max 13)
                        </div>
                        <div className="grid grid-cols-6 gap-1">
                          {FIBONACCI_POINTS.map((fp) => {
                            const active = currentPoints === fp;
                            return (
                              <button
                                key={fp}
                                type="button"
                                onClick={() => {
                                  const syncedAssignees =
                                    currentAssignees.length === 1
                                      ? [{ ...currentAssignees[0], points: fp }]
                                      : undefined;
                                  handleFieldUpdate(
                                    { total_points: fp, ...(syncedAssignees ? { assignees: syncedAssignees } : {}) },
                                    `Points → ${fp} pts`
                                  );
                                }}
                                className={cn(
                                  'h-7 rounded-lg text-[12px] font-semibold tabular-nums cursor-pointer transition-colors border',
                                  active
                                    ? 'bg-[var(--sys-blue)] text-white border-[var(--sys-blue)]'
                                    : 'bg-[var(--bg-surface-secondary)] text-[var(--label-primary)] border-[var(--separator)] hover:border-[var(--sys-blue)] hover:text-[var(--sys-blue)]'
                                )}
                              >
                                {fp}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <span className="text-[13px] font-semibold tabular-nums text-[var(--label-primary)]">
                        {currentPoints} pts
                      </span>
                    </div>
                  ) : currentAssignees.length > 1 ? (
                    /* Multi-Assignee Points Display: 1 | 1 | 1  total : 3 with instant hover "1 (Name)" */
                    <div className="flex flex-wrap items-center gap-1.5 text-[13px] tabular-nums">
                      {currentAssignees.map((a, idx) => {
                        const firstName = (a.user_name || 'Member').split(' ')[0];
                        const pts = a.points || 0;
                        return (
                          <React.Fragment key={a.user_id}>
                            {idx > 0 && <span className="text-[var(--label-quaternary)]">|</span>}
                            <div className="relative group/pt-mem inline-flex items-center">
                              <button
                                type="button"
                                onClick={() => {
                                  setMetaSearch('');
                                  setOpenMeta('assignee');
                                }}
                                className="px-1 py-0.5 rounded-md hover:bg-[var(--bg-hover)] font-semibold text-[var(--label-primary)] cursor-pointer"
                              >
                                {pts}
                              </button>
                              <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-0.5 rounded-md bg-[var(--label-primary)] text-[var(--bg-surface)] text-[10.5px] font-medium whitespace-nowrap opacity-0 group-hover/pt-mem:opacity-100 transition-opacity duration-75 shadow-sm z-30">
                                {pts} ({firstName})
                              </span>
                            </div>
                          </React.Fragment>
                        );
                      })}

                      {!activeSubtask && (subtasks.length > 0 || subtasksPointsTotal > 0) && (
                        <>
                          <span className="text-[var(--label-quaternary)]">|</span>
                          <div className="relative group/pt-sub inline-flex items-center">
                            <span className="px-1 py-0.5 rounded-md hover:bg-[var(--bg-hover)] font-semibold text-[var(--label-primary)] cursor-default">
                              {subtasksPointsTotal}
                            </span>
                            <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-0.5 rounded-md bg-[var(--label-primary)] text-[var(--bg-surface)] text-[10.5px] font-medium whitespace-nowrap opacity-0 group-hover/pt-sub:opacity-100 transition-opacity duration-75 shadow-sm z-30">
                              Subtask
                            </span>
                          </div>
                        </>
                      )}

                      <span className="ml-1 text-[12.5px] text-[var(--label-secondary)]">
                        total :{' '}
                        <strong className="text-[var(--sys-blue)] font-semibold">
                          {!activeSubtask && (subtasks.length > 0 || subtasksPointsTotal > 0)
                            ? currentAssignees.reduce((s, a) => s + (a.points || 0), 0) + subtasksPointsTotal
                            : currentAssignees.reduce((s, a) => s + (a.points || 0), 0)}
                        </strong>
                      </span>
                    </div>
                  ) : activeSubtask ? (
                    <div className="relative group/pt-single inline-flex items-center">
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
                      {currentAssignees.length === 1 && (
                        <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-0.5 rounded-md bg-[var(--label-primary)] text-[var(--bg-surface)] text-[10.5px] font-medium whitespace-nowrap opacity-0 group-hover/pt-single:opacity-100 transition-opacity duration-75 shadow-sm z-30">
                          {currentPoints} ({currentAssignees[0].user_name.split(' ')[0]})
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 text-[13px] tabular-nums">
                      {/* Main Task Points with Instant Hover Tooltip ("Main" or "X (Name)") */}
                      <div className="relative group/pt-main inline-flex items-center">
                        <button
                          type="button"
                          onClick={() => {
                            setPointsDraft(String(currentPoints));
                            setOpenMeta('points');
                          }}
                          className="px-1.5 py-0.5 -ml-1.5 rounded-md hover:bg-[var(--bg-hover)] font-semibold text-[var(--label-primary)] cursor-pointer"
                        >
                          {currentPoints}
                        </button>
                        <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-0.5 rounded-md bg-[var(--label-primary)] text-[var(--bg-surface)] text-[10.5px] font-medium whitespace-nowrap opacity-0 group-hover/pt-main:opacity-100 transition-opacity duration-75 shadow-sm z-30">
                          {currentAssignees.length === 1
                            ? `${currentPoints} (${currentAssignees[0].user_name.split(' ')[0]})`
                            : 'Main'}
                        </span>
                      </div>

                      {(subtasks.length > 0 || subtasksPointsTotal > 0) && (
                        <>
                          <span className="text-[var(--label-quaternary)]">|</span>

                          {/* Subtask Points with Instant Hover Tooltip ("Subtask") */}
                          <div className="relative group/pt-sub inline-flex items-center">
                            <span className="px-1 py-0.5 rounded-md hover:bg-[var(--bg-hover)] font-semibold text-[var(--label-primary)] cursor-default">
                              {subtasksPointsTotal}
                            </span>
                            <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-0.5 rounded-md bg-[var(--label-primary)] text-[var(--bg-surface)] text-[10.5px] font-medium whitespace-nowrap opacity-0 group-hover/pt-sub:opacity-100 transition-opacity duration-75 shadow-sm z-30">
                              Subtask
                            </span>
                          </div>

                          <span className="ml-1 text-[12.5px] text-[var(--label-secondary)]">
                            total : <strong className="text-[var(--sys-blue)] font-semibold">{grandTotalPoints}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Product (Replaces Tags — reads from existing Products) */}
                <div data-popover-root className="relative flex items-center gap-3">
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
              </div>

              {/* ── DESCRIPTION (Above Section Tabs — Interleaved Text & Square File Previews) ── */}
              {(() => {
                const parsedView = parseDescriptionBlocks(currentDescription);
                const parsedEdit = parseDescriptionBlocks(descDraft);

                const applyDescSlashAction = (action: DescSlashAction) => {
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

                const triggerSlashAddFile = () => applyDescSlashAction('file');

                const handleRemoveDescFile = async (fileIndex: number) => {
                  setOpenFileMenuKey(null);
                  if (editingDesc) {
                    setDescDraft((prev) => removeFileTokenAtIndex(prev, fileIndex));
                  } else {
                    const nextDesc = removeFileTokenAtIndex(currentDescription, fileIndex);
                    await handleFieldUpdate({ description: nextDesc }, 'File dihapus');
                  }
                };

                const handleCopyDescFile = async (fileName: string) => {
                  setOpenFileMenuKey(null);
                  const meta = localFiles[fileName];
                  try {
                    if (
                      meta &&
                      meta.mime.startsWith('image/') &&
                      typeof ClipboardItem !== 'undefined' &&
                      navigator.clipboard?.write
                    ) {
                      const blob =
                        meta.mime === 'image/png'
                          ? meta.file
                          : await new Promise<Blob>((resolve, reject) => {
                              const img = new window.Image();
                              img.onload = () => {
                                const canvas = document.createElement('canvas');
                                canvas.width = img.naturalWidth || 256;
                                canvas.height = img.naturalHeight || 256;
                                const ctx = canvas.getContext('2d');
                                if (!ctx) return reject(new Error('Canvas unavailable'));
                                ctx.drawImage(img, 0, 0);
                                canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Blob failed'))), 'image/png');
                              };
                              img.onerror = () => reject(new Error('Image load failed'));
                              img.src = meta.url;
                            });
                      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                      toast('File disalin ke clipboard', 'success', fileName);
                      return;
                    }
                    await navigator.clipboard.writeText(meta?.url || fileName);
                    toast('File disalin ke clipboard', 'success', fileName);
                  } catch {
                    try {
                      await navigator.clipboard.writeText(fileName);
                      toast('Nama file disalin', 'info', fileName);
                    } catch {
                      toast('Tidak dapat menyalin file', 'error');
                    }
                  }
                };

                const handleDownloadDescFile = (fileName: string) => {
                  setOpenFileMenuKey(null);
                  const meta = localFiles[fileName];
                  if (!meta?.url) {
                    toast('File tidak tersedia untuk diunduh', 'info', 'Upload ulang file pada sesi ini untuk mengunduh.');
                    return;
                  }
                  const a = document.createElement('a');
                  a.href = meta.url;
                  a.download = fileName;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  toast('Mengunduh file…', 'success', fileName);
                };

                const renderSquareFileGrid = (items: { name: string; fileIndex: number }[]) => (
                  <div className="flex flex-wrap gap-2.5 py-1">
                    {items.map(({ name: fileName, fileIndex }) => {
                      const fileKey = `${fileName}-${fileIndex}`;
                      const meta = localFiles[fileName];
                      const visual = getFileVisualMeta(fileName, meta?.mime);
                      const menuOpen = openFileMenuKey === fileKey;

                      return (
                        <div
                          key={fileKey}
                          className="group/file relative w-[104px] h-[104px] shrink-0"
                        >
                          {/* Square Preview Card (Click to Open File Preview Popup) */}
                          <div
                            role="button"
                            tabIndex={0}
                            title={`Preview ${fileName}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenFileMenuKey(null);
                              setPreviewFileName(fileName);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                e.stopPropagation();
                                setOpenFileMenuKey(null);
                                setPreviewFileName(fileName);
                              }
                            }}
                            className="w-full h-full rounded-[14px] border border-[var(--separator)] hover:border-[var(--sys-blue)]/50 bg-[var(--bg-surface-secondary)]/65 overflow-hidden relative flex flex-col items-center justify-center shadow-2xs cursor-pointer transition-colors"
                          >
                            {visual.kind === 'image' && meta?.url ? (
                              <>
                                <img
                                  src={meta.url}
                                  alt={fileName}
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-x-0 bottom-0 px-1.5 py-1 bg-gradient-to-t from-black/75 via-black/40 to-transparent">
                                  <span className="block text-[10px] font-medium text-white truncate">
                                    {fileName}
                                  </span>
                                </div>
                              </>
                            ) : visual.kind === 'video' && meta?.url ? (
                              <>
                                <video
                                  src={meta.url}
                                  muted
                                  playsInline
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-x-0 bottom-0 px-1.5 py-1 bg-gradient-to-t from-black/75 via-black/40 to-transparent flex items-center gap-1">
                                  <Film className="w-2.5 h-2.5 text-white shrink-0" />
                                  <span className="block text-[10px] font-medium text-white truncate">
                                    {fileName}
                                  </span>
                                </div>
                              </>
                            ) : (
                              <div className="w-full h-full p-2.5 flex flex-col items-center justify-between">
                                <div className="flex-1 flex flex-col items-center justify-center gap-1.5">
                                  {visual.kind === 'image' ? (
                                    <ImageIcon className="w-5 h-5 text-[var(--sys-blue)]" />
                                  ) : visual.kind === 'video' ? (
                                    <Film className="w-5 h-5 text-[var(--sys-indigo)]" />
                                  ) : (
                                    <FileText className="w-5 h-5 text-[var(--label-secondary)]" />
                                  )}
                                  <span
                                    className={cn(
                                      'px-1.5 py-0.5 rounded text-[9.5px] font-bold tracking-wider uppercase',
                                      visual.badgeClass
                                    )}
                                  >
                                    {visual.ext}
                                  </span>
                                </div>
                                <span className="w-full text-center text-[10px] font-medium text-[var(--label-secondary)] truncate">
                                  {fileName}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Hover Controls: ⋯ (More) & × (Remove) */}
                          <div
                            data-popover-root
                            className={cn(
                              'absolute top-1.5 right-1.5 z-20 flex items-center gap-1 transition-opacity',
                              menuOpen
                                ? 'opacity-100'
                                : 'opacity-0 group-hover/file:opacity-100 focus-within:opacity-100'
                            )}
                          >
                            <button
                              type="button"
                              aria-label={`More actions for ${fileName}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenFileMenuKey(menuOpen ? null : fileKey);
                              }}
                              className="w-5.5 h-5.5 rounded-md bg-black/65 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer backdrop-blur-xs shadow-xs"
                            >
                              <MoreHorizontal className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${fileName}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveDescFile(fileIndex);
                              }}
                              className="w-5.5 h-5.5 rounded-md bg-black/65 hover:bg-[var(--sys-red)] text-white flex items-center justify-center cursor-pointer backdrop-blur-xs shadow-xs transition-colors"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>

                          {/* More Popover: Copy file & Download file */}
                          {menuOpen && (
                            <div
                              data-popover-root
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-0 top-8 z-50 w-[148px] rounded-[12px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1 space-y-0.5"
                            >
                              <button
                                type="button"
                                onClick={() => handleCopyDescFile(fileName)}
                                className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] text-[var(--label-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5 text-[var(--label-secondary)]" />
                                <span>Copy file</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadDescFile(fileName)}
                                className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] text-[var(--label-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5 text-[var(--label-secondary)]" />
                                <span>Download file</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );

                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                        Description
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          if (editingDesc && descTextareaRef.current) {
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
                      onChange={async (e) => {
                        const selected = Array.from(e.target.files || []);
                        e.target.value = '';
                        if (selected.length === 0) return;

                        const nextMeta: Record<string, LocalFileMeta> = {};
                        const addedTokens: string[] = [];
                        for (const file of selected) {
                          nextMeta[file.name] = {
                            url: URL.createObjectURL(file),
                            mime: file.type || '',
                            file,
                          };
                          addedTokens.push(`[file:${file.name}]`);
                        }
                        setLocalFiles((prev) => ({ ...prev, ...nextMeta }));
                        const tokenBlock = addedTokens.join(' ');

                        if (editingDesc) {
                          const pos = descCursorRef.current ?? descDraft.length;
                          descCursorRef.current = null;
                          const before = descDraft.slice(0, pos).trimEnd();
                          const after = descDraft.slice(pos).trimStart();
                          const inserted = before ? `${before}\n${tokenBlock}\n` : `${tokenBlock}\n`;
                          const nextDraft = after ? `${inserted}${after}` : inserted;
                          const nextCursor = inserted.length;
                          setDescDraft(nextDraft);
                          setSlashMenuOpen(false);
                          window.setTimeout(() => {
                            const el = descTextareaRef.current;
                            if (el) {
                              el.focus();
                              el.setSelectionRange(nextCursor, nextCursor);
                            }
                          }, 0);
                        } else {
                          const nextDesc = currentDescription.trim()
                            ? `${currentDescription.trimEnd()}\n${tokenBlock}`
                            : tokenBlock;
                          await handleFieldUpdate(
                            { description: nextDesc },
                            selected.length === 1
                              ? `File "${selected[0].name}" ditambahkan`
                              : `${selected.length} file ditambahkan`
                          );
                        }
                      }}
                    />

                    {editingDesc && canEditDescription ? (
                      <div data-popover-root className="relative space-y-2">
                        <textarea
                          ref={descTextareaRef}
                          rows={3}
                          autoFocus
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
                                applyDescSlashAction(DESC_SLASH_ITEMS[slashActiveIdx]?.id || 'file');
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
                          placeholder={
                            activeSubtask
                              ? 'Write subtask description… (ketik "/" untuk menu blok)'
                              : 'Write task description… (ketik "/" untuk menu blok)'
                          }
                          className={cn(textareaClass, 'resize-none overflow-hidden min-h-[96px]')}
                        />

                        {slashMenuOpen && (
                          <div className="absolute left-0 top-full -mt-9 z-40 w-[240px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl overflow-hidden">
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
                                    onClick={() => applyDescSlashAction(item.id)}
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

                        {parsedEdit.allFiles.length > 0 && renderSquareFileGrid(parsedEdit.allFiles)}

                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSlashMenuOpen(false);
                              setEditingDesc(false);
                            }}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            onClick={async () => {
                              setSlashMenuOpen(false);
                              await handleFieldUpdate({ description: descDraft.trim() }, 'Description updated');
                              setEditingDesc(false);
                            }}
                          >
                            Save
                          </Button>
                        </div>
                      </div>
                    ) : (
                      /* View Mode: Borderless Interleaved Text & Square File Preview Blocks */
                        <div className="space-y-1.5">
                          <div
                            role={canEditDescription ? 'button' : undefined}
                            tabIndex={canEditDescription ? 0 : undefined}
                            onClick={
                              canEditDescription
                                ? () => {
                                    setDescDraft(currentDescription);
                                    setSlashMenuOpen(false);
                                    setEditingDesc(true);
                                  }
                                : undefined
                            }
                            onKeyDown={
                              canEditDescription
                                ? (e) => {
                                    if (e.key === 'Enter') {
                                      setDescDraft(currentDescription);
                                      setSlashMenuOpen(false);
                                      setEditingDesc(true);
                                    }
                                  }
                                : undefined
                            }
                            className={cn(
                              'relative py-1 space-y-2',
                              canEditDescription ? 'cursor-text' : 'cursor-default',
                              !descExpanded && currentDescription.split('\n').length > 5 && 'max-h-[120px] overflow-hidden'
                            )}
                          >
                            {parsedView.blocks.length === 0 ? (
                              <p className="text-[13.5px] text-[var(--label-tertiary)] leading-relaxed">
                                Add description…
                              </p>
                            ) : (
                              parsedView.blocks.map((block, bIdx) =>
                                block.type === 'text' ? (
                                  <div key={`text-${bIdx}`}>{renderRichDescriptionBlock(block.content)}</div>
                                ) : (
                                  <div key={`files-${bIdx}`}>{renderSquareFileGrid(block.items)}</div>
                                )
                              )
                            )}
                            {!descExpanded && currentDescription.split('\n').length > 5 && (
                              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[var(--bg-surface)] to-transparent" />
                            )}
                          </div>
                          {currentDescription.split('\n').length > 5 && (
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
                                  <ChevronDown className="w-3.5 h-3.5" /> Tampilkan semua ({currentDescription.split('\n').length} baris)
                                </>
                              )}
                            </button>
                          )}
                        </div>
                    )}
                    {/* File Preview Popup Modal */}
                    {previewFileName && (() => {
                      const meta = localFiles[previewFileName];
                      const visual = getFileVisualMeta(previewFileName, meta?.mime);
                      const isPdf = meta?.mime === 'application/pdf' || visual.ext === 'PDF';
                      const isAudio = meta?.mime.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac)$/i.test(previewFileName);

                      return (
                        <div
                          className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs animate-backdrop-fade"
                          onMouseDown={(e) => {
                            if (e.target === e.currentTarget) setPreviewFileName(null);
                          }}
                        >
                          <div
                            role="dialog"
                            aria-modal="true"
                            aria-label={`File Preview: ${previewFileName}`}
                            className="w-full max-w-[820px] max-h-[88vh] rounded-[20px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl flex flex-col overflow-hidden animate-popup-bounce"
                          >
                            {/* Header: File Name + Copy File + Download + Close */}
                            <div className="px-4 py-3 border-b border-[var(--separator)] flex items-center justify-between gap-3 shrink-0 bg-[var(--bg-surface)]">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={cn(
                                    'px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase shrink-0',
                                    visual.badgeClass
                                  )}
                                >
                                  {visual.ext}
                                </span>
                                <span className="text-[13.5px] font-semibold text-[var(--label-primary)] truncate">
                                  {previewFileName}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => handleCopyDescFile(previewFileName)}
                                >
                                  <Copy className="w-3.5 h-3.5" /> Copy file
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => handleDownloadDescFile(previewFileName)}
                                >
                                  <Download className="w-3.5 h-3.5" /> Download
                                </Button>
                                <button
                                  type="button"
                                  onClick={() => setPreviewFileName(null)}
                                  aria-label="Close file preview"
                                  className="w-7 h-7 rounded-full bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-tertiary)] flex items-center justify-center text-[var(--label-secondary)] cursor-pointer ml-1"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Preview Body */}
                            <div className="flex-1 min-h-0 overflow-auto p-5 bg-[var(--bg-surface-secondary)]/35 flex items-center justify-center">
                              {visual.kind === 'image' && meta?.url ? (
                                <img
                                  src={meta.url}
                                  alt={previewFileName}
                                  className="max-w-full max-h-[70vh] rounded-xl object-contain shadow-sm"
                                />
                              ) : visual.kind === 'video' && meta?.url ? (
                                <video
                                  src={meta.url}
                                  controls
                                  autoPlay
                                  playsInline
                                  className="max-w-full max-h-[70vh] rounded-xl shadow-sm bg-black"
                                />
                              ) : isPdf && meta?.url ? (
                                <iframe
                                  src={meta.url}
                                  title={previewFileName}
                                  className="w-full h-[70vh] rounded-xl border border-[var(--separator)] bg-white"
                                />
                              ) : isAudio && meta?.url ? (
                                <div className="w-full max-w-[420px] p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--separator)] text-center space-y-4">
                                  <div className="text-[14px] font-medium text-[var(--label-primary)] truncate">
                                    {previewFileName}
                                  </div>
                                  <audio src={meta.url} controls className="w-full" />
                                </div>
                              ) : (
                                <div className="w-full max-w-[360px] p-8 rounded-2xl bg-[var(--bg-surface)] border border-[var(--separator)] text-center space-y-3">
                                  <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--bg-surface-secondary)] flex items-center justify-center">
                                    <FileText className="w-6 h-6 text-[var(--label-secondary)]" />
                                  </div>
                                  <div className="space-y-1">
                                    <div className="text-[14px] font-semibold text-[var(--label-primary)] break-all">
                                      {previewFileName}
                                    </div>
                                    <p className="text-[12px] text-[var(--label-tertiary)]">
                                      {meta?.url
                                        ? 'Pratinjau langsung tidak tersedia untuk format ini.'
                                        : 'File dari sesi sebelumnya — upload ulang untuk pratinjau penuh.'}
                                    </p>
                                  </div>
                                  {meta?.url && (
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() => handleDownloadDescFile(previewFileName)}
                                    >
                                      <Download className="w-3.5 h-3.5" /> Download file
                                    </Button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })()}

              {/* ── SECTION TABS (Shared Layout; Values Scoped Strictly to Active Task vs Active Subtask) ── */}
              {(() => {
                let localACs: { id: number; feature: string; product_name?: string }[] = [];
                if (!activeSubtask) {
                  try {
                    const raw = window.localStorage.getItem('kpi_task_ac_v1');
                    if (raw) {
                      const map = JSON.parse(raw) as Record<string, { id: number; feature: string; product_name?: string }[]>;
                      localACs = map[String(task.id)] || [];
                    }
                  } catch {
                    localACs = [];
                  }
                }
                const mergedPrds = activeSubtask
                  ? []
                  : [
                      ...(task.prds || []),
                      ...localACs.filter((lac) => !(task.prds || []).some((p) => p.id === lac.id && p.feature === lac.feature)),
                    ];
                const scopedPrds = mergedPrds;
                const scopedSubtasks = activeSubtask ? [] : subtasks;
                const scopedTestCases = activeSubtask ? [] : testCases;
                const scopedBugs = activeSubtask ? [] : bugs;
                const scopedGitLinks = activeSubtask ? [] : task.git_links || [];
                const scopedMergeRequests = activeSubtask ? [] : task.merge_requests || [];
                const scopedGitCount = scopedGitLinks.length + scopedMergeRequests.length;

                return (
                  <div className="space-y-3.5">
                    <div className="overflow-x-auto pb-0.5">
                      <SegmentedControl<SectionTab>
                        size="sm"
                        value={activeSectionTab}
                        onChange={setActiveSectionTab}
                        options={[
                          {
                            value: 'acceptance',
                            label: 'Acceptance Criteria',
                            icon: <FileText className="w-3.5 h-3.5" />,
                            badge: scopedPrds.length,
                          },
                          {
                            value: 'subtasks',
                            label: 'Subtasks',
                            icon: <CornerDownRight className="w-3.5 h-3.5" />,
                            badge: scopedSubtasks.length,
                          },
                          {
                            value: 'testCases',
                            label: 'Test Cases',
                            icon: <FlaskConical className="w-3.5 h-3.5" />,
                            badge: scopedTestCases.length,
                          },
                          {
                            value: 'bugs',
                            label: 'Bugs',
                            icon: <Bug className="w-3.5 h-3.5" />,
                            badge: scopedBugs.length,
                          },
                          {
                            value: 'git',
                            label: 'Git',
                            icon: <GitBranch className="w-3.5 h-3.5" />,
                            badge: scopedGitCount,
                          },
                        ]}
                      />
                    </div>

                    {/* 1. Acceptance Criteria / Linked PRDs */}
                    {activeSectionTab === 'acceptance' && (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-semibold text-[var(--label-secondary)]">
                            Linked PRDs & Scenarios ({scopedPrds.length})
                          </span>
                          <Link
                            to={task.product_id ? `/prds?product_id=${task.product_id}` : '/prds'}
                            onClick={onClose}
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--sys-blue)] hover:underline"
                          >
                            <Link2 className="w-3.5 h-3.5" /> Link From PRD
                          </Link>
                        </div>

                        {scopedPrds.length > 0 ? (
                          <div className="space-y-1.5">
                            {scopedPrds.map((p) => (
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
                            <p className="text-[12.5px] text-[var(--label-secondary)]">Belum ada acceptance criteria</p>
                            <Link to={task.product_id ? `/prds?product_id=${task.product_id}` : '/prds'} onClick={onClose}>
                              <Button size="sm" variant="secondary">
                                <Link2 className="w-3.5 h-3.5" /> Link Scenario Dari PRD
                              </Button>
                            </Link>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 2. Subtasks (Clickable row to open Subtask Detail View + Inline Add) */}
                    {activeSectionTab === 'subtasks' && (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-semibold text-[var(--label-secondary)]">
                            Subtasks ({scopedSubtasks.length})
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setAddingSubtask(true)}
                          >
                            <Plus className="w-3.5 h-3.5" /> Add Subtask
                          </Button>
                        </div>

                        <div className="border border-[var(--separator)] rounded-xl overflow-visible bg-[var(--bg-surface)]">
                          <div className="grid grid-cols-[minmax(0,1fr)_125px_56px_72px_84px_28px] items-center gap-2 px-3 py-2 bg-[var(--bg-surface-secondary)]/55 border-b border-[var(--separator)] rounded-t-xl text-[10.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                            <span>Name</span>
                            <span>Status</span>
                            <span className="text-right">Points</span>
                            <span className="text-center">Assignee</span>
                            <span className="text-right">Priority</span>
                            <span aria-hidden="true" />
                          </div>

                          {scopedSubtasks.length === 0 && !addingSubtask ? (
                            <div className="py-5 text-center space-y-2">
                              <p className="text-[12.5px] text-[var(--label-secondary)]">Belum ada subtask</p>
                              <Button size="sm" variant="secondary" onClick={() => setAddingSubtask(true)}>
                                <Plus className="w-3.5 h-3.5" /> Add Subtask
                              </Button>
                            </div>
                          ) : (
                            <div className="divide-y divide-[var(--separator)]/60">
                              {scopedSubtasks.map((sub) => (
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
                                    className="w-2.5 h-2.5 rounded-full border-[1.5px] border-dashed shrink-0"
                                    style={{ borderColor: getStatusMeta('backlog').dotColor }}
                                    title="Subtask status mengikuti Main Task"
                                  />
                                  <span className="truncate font-medium text-[var(--label-primary)] hover:text-[var(--sys-blue)]">
                                    {sub.title}
                                  </span>
                                </button>

                                <span
                                  title="Status subtask otomatis mengikuti Main Task"
                                  className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--label-secondary)] truncate"
                                >
                                  <StatusPill status={task.status || 'backlog'} size="xs" />
                                </span>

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

                                <div data-popover-root className="relative flex items-center justify-start">
                                  <button
                                    type="button"
                                    aria-label={`Priority for ${sub.title}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSubtaskMenuId(null);
                                      setSubtaskPriorityId(subtaskPriorityId === sub.id ? null : sub.id);
                                    }}
                                    className="cursor-pointer hover:opacity-85 transition-opacity"
                                  >
                                    <PriorityBadge priority={sub.priority || 'normal'} />
                                  </button>

                                  {subtaskPriorityId === sub.id && (
                                    <div className="absolute right-0 top-full mt-1.5 z-40 w-[160px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1.5 space-y-0.5">
                                      {PRIORITY_OPTIONS.map((p) => {
                                        const pm = getPriorityMeta(p);
                                        const active = (sub.priority || 'normal').toLowerCase() === p;
                                        return (
                                          <button
                                            key={p}
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setSubtaskPriorityId(null);
                                              handleSubtaskPatch(sub.id, { priority: p });
                                            }}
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

                                {/* Hover ⋯ Action Menu for Subtask Row */}
                                <div data-popover-root className="relative flex items-center justify-end">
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
                    </div>
                  )}

                  {/* 3. Test Cases (+ Inline Add Case) */}
                  {activeSectionTab === 'testCases' && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-[var(--label-secondary)]">
                          Test Cases ({scopedTestCases.length})
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setAddingTestCase(true)}
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Case
                        </Button>
                      </div>

                      <div className="space-y-2">
                        {scopedTestCases.length === 0 && !addingTestCase ? (
                          <div className="py-5 px-4 rounded-xl bg-[var(--bg-surface-secondary)]/35 border border-dashed border-[var(--separator)] text-center space-y-2">
                            <p className="text-[12.5px] text-[var(--label-secondary)]">Belum ada test case</p>
                            <Button size="sm" variant="secondary" onClick={() => setAddingTestCase(true)}>
                              <Plus className="w-3.5 h-3.5" /> Add Case
                            </Button>
                          </div>
                        ) : (
                          scopedTestCases.map((tc) => (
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
                            <SelectField
                              size="sm"
                              ariaLabel="Test case behavior"
                              value={newTcBehavior}
                              onChange={(val) => setNewTcBehavior(val as 'positive' | 'negative')}
                              options={[
                                { value: 'positive', label: 'Positive' },
                                { value: 'negative', label: 'Negative' },
                              ]}
                              className="w-[116px] shrink-0"
                            />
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
                    </div>
                  )}

                  {/* 4. Bugs (+ Inline Add Bug) */}
                  {activeSectionTab === 'bugs' && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-[var(--label-secondary)]">
                          Bugs ({scopedBugs.length})
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setAddingBug(true)}
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Bug
                        </Button>
                      </div>

                      <div className="space-y-2">
                        {scopedBugs.length === 0 && !addingBug ? (
                          <div className="py-5 px-4 rounded-xl bg-[var(--bg-surface-secondary)]/35 border border-dashed border-[var(--separator)] text-center space-y-2">
                            <p className="text-[12.5px] text-[var(--label-secondary)]">Belum ada bug</p>
                            <Button size="sm" variant="secondary" onClick={() => setAddingBug(true)}>
                              <Plus className="w-3.5 h-3.5" /> Add Bug
                            </Button>
                          </div>
                        ) : (
                          scopedBugs.map((b) => (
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
                              <SelectField
                                size="sm"
                                ariaLabel={`Bug status for ${b.title}`}
                                value={b.status}
                                onChange={(val) => handleBugStatus(b.id, val)}
                                options={['open', 'fixing', 'fixed', 'closed'].map((s) => ({
                                  value: s,
                                  label: getStatusMeta(s).label,
                                }))}
                                className="w-[110px] shrink-0"
                              />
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
                            <SelectField
                              size="sm"
                              ariaLabel="Bug severity"
                              value={newBugSeverity}
                              onChange={(val) => setNewBugSeverity(val as 'critical' | 'major' | 'normal' | 'minor')}
                              options={[
                                { value: 'critical', label: 'Critical' },
                                { value: 'major', label: 'Major' },
                                { value: 'normal', label: 'Normal' },
                                { value: 'minor', label: 'Minor' },
                              ]}
                              className="w-[116px] shrink-0"
                            />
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
                    </div>
                  )}

                  {/* 5. Git Branches & Merge Requests */}
                  {activeSectionTab === 'git' && (
                    <div className="space-y-2.5">
                      <span className="block text-[12px] font-semibold text-[var(--label-secondary)]">
                        Git Branches & Merge Requests ({scopedGitCount})
                      </span>
                      <div className="space-y-2">
                        {scopedGitCount === 0 ? (
                          <div className="py-5 px-4 rounded-xl bg-[var(--bg-surface-secondary)]/35 border border-dashed border-[var(--separator)] text-center">
                            <p className="text-[12.5px] text-[var(--label-tertiary)]">
                              No git branches or merge requests linked.
                            </p>
                          </div>
                        ) : (
                          <>
                            {scopedGitLinks.map((g) => (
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
                            {scopedMergeRequests.map((mr) => (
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
                    </div>
                  )}
                </div>
                );
              })()}

              {/* Footer Metadata */}
              <div className="pt-3 border-t border-[var(--separator)] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[var(--label-tertiary)]">
                <span className="font-mono-code font-medium">
                  # {activeSubtask ? activeSubtask.subtask_code : task.task_code}
                </span>
                {task.created_by_name && <span>Created by {task.created_by_name}</span>}
                <span>Created {formatDate(activeSubtask?.created_at || task.created_at)}</span>
                <span>Updated {formatDate(activeSubtask?.updated_at || task.updated_at)}</span>
              </div>
            </div>

            {/* ── RIGHT PANE (~35%): 2 Tabs (Comments | Activity) — Scoped to Active Task or Active Subtask ── */}
            {(() => {
              const scopedActivities = activeSubtask
                ? subtaskActivitiesMap[activeSubtask.id] || []
                : activities;

              const updateScopedActivities = (
                updater: (prev: TaskActivityResponse[]) => TaskActivityResponse[]
              ) => {
                if (activeSubtask) {
                  const subId = activeSubtask.id;
                  setSubtaskActivitiesMap((prev) => ({
                    ...prev,
                    [subId]: updater(prev[subId] || []),
                  }));
                } else {
                  setActivities(updater);
                }
              };

              return (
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
                      badge: scopedActivities.filter((a) => (a.activity_type || 'comment') === 'comment').length,
                    },
                    {
                      value: 'activity',
                      label: 'Activity',
                      badge: scopedActivities.filter((a) => a.activity_type && a.activity_type !== 'comment').length,
                    },
                  ]}
                />
                <span className="text-[11px] text-[var(--label-tertiary)] hidden sm:inline">
                  {formatDate(activeSubtask?.created_at || task.created_at)}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {(() => {
                  const tabItems =
                    rightTab === 'comments'
                      ? scopedActivities.filter((a) => (a.activity_type || 'comment') === 'comment')
                      : scopedActivities.filter((a) => a.activity_type && a.activity_type !== 'comment');

                  if (tabItems.length === 0) {
                    return (
                      <p className="text-[12.5px] text-[var(--label-tertiary)] text-center py-8">
                        {rightTab === 'comments' ? 'Belum ada komentar.' : 'Belum ada log aktivitas.'}
                      </p>
                    );
                  }

                  return tabItems.map((a) => {
                    const isCommentTab = rightTab === 'comments';
                    const isEditingThis = isCommentTab && editingCommentId === a.id;
                    const isEdited = Boolean(editedCommentIds[a.id]);
                    const urls = extractUrls(a.content || '');

                    const saveEditedComment = () => {
                      const trimmed = editCommentDraft.trim();
                      if (!trimmed) return;
                      if (trimmed !== (a.content || '').trim()) {
                        updateScopedActivities((prev) =>
                          prev.map((item) =>
                            item.id === a.id ? { ...item, content: trimmed } : item
                          )
                        );
                        setEditedCommentIds((prev) => ({ ...prev, [a.id]: true }));
                        toast('Comment updated', 'success');
                      }
                      setEditingCommentId(null);
                    };

                    return (
                      <div
                        key={a.id}
                        className="group/cmt p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--separator)] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar name={a.user_name} src={a.profile_picture} size="xs" />
                            <span className="text-[12.5px] font-semibold text-[var(--label-primary)] truncate">
                              {a.user_name}
                            </span>
                          </div>

                          <div data-popover-root className="relative flex items-center shrink-0">
                            {isCommentTab && !isEditingThis ? (
                              <>
                                <span
                                  className={cn(
                                    'text-[11px] text-[var(--label-tertiary)]',
                                    commentMenuId === a.id ? 'hidden' : 'group-hover/cmt:hidden'
                                  )}
                                >
                                  {isEdited
                                    ? `edited | ${formatRelativeTime(a.created_at)}`
                                    : formatRelativeTime(a.created_at)}
                                </span>
                                <button
                                  type="button"
                                  aria-label="More comment actions"
                                  title="More actions"
                                  onClick={() => setCommentMenuId(commentMenuId === a.id ? null : a.id)}
                                  className={cn(
                                    'items-center justify-center w-6 h-6 rounded-md text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer transition-colors',
                                    commentMenuId === a.id
                                      ? 'inline-flex bg-[var(--bg-surface-secondary)] text-[var(--label-primary)]'
                                      : 'hidden group-hover/cmt:inline-flex'
                                  )}
                                >
                                  <MoreHorizontal className="w-3.5 h-3.5" />
                                </button>

                                {commentMenuId === a.id && (
                                  <div className="absolute right-0 top-full mt-1 z-40 w-[156px] rounded-[12px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1 space-y-0.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCommentMenuId(null);
                                        setEditingCommentId(a.id);
                                        setEditCommentDraft(a.content || '');
                                        setEditCommentSlashOpen(false);
                                      }}
                                      className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] text-[var(--label-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5 text-[var(--label-secondary)]" />
                                      <span>Edit comment</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCommentMenuId(null);
                                        const cleanPreview = parseDescriptionBlocks(a.content || '')
                                          .blocks.filter((b) => b.type === 'text')
                                          .map((b) => b.content)
                                          .join(' ')
                                          .trim();
                                        setDeleteCommentConfirm({
                                          id: a.id,
                                          preview: cleanPreview ? cleanPreview.slice(0, 80) : 'komentar ini',
                                        });
                                      }}
                                      className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] text-[var(--sys-red)] hover:bg-[var(--sys-red)]/10 flex items-center gap-2 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Delete comment</span>
                                    </button>
                                  </div>
                                )}
                              </>
                            ) : (
                              <span className="text-[11px] text-[var(--label-tertiary)]">
                                {isEdited
                                  ? `edited | ${formatRelativeTime(a.created_at)}`
                                  : formatRelativeTime(a.created_at)}
                              </span>
                            )}
                          </div>
                        </div>

                        {isEditingThis ? (
                          <div className="relative space-y-2">
                            <input
                              ref={editCommentFileInputRef}
                              type="file"
                              multiple
                              className="hidden"
                              onChange={(e) => {
                                const selected = Array.from(e.target.files || []);
                                e.target.value = '';
                                if (selected.length === 0) return;

                                const nextMeta: Record<string, LocalFileMeta> = {};
                                const tokens: string[] = [];
                                for (const file of selected) {
                                  nextMeta[file.name] = {
                                    url: URL.createObjectURL(file),
                                    mime: file.type || '',
                                    file,
                                  };
                                  tokens.push(`[file:${file.name}]`);
                                }
                                setLocalFiles((prev) => ({ ...prev, ...nextMeta }));
                                const tokenBlock = tokens.join(' ');
                                const pos = editCommentCursorRef.current ?? editCommentDraft.length;
                                editCommentCursorRef.current = null;
                                const before = editCommentDraft.slice(0, pos).trimEnd();
                                const after = editCommentDraft.slice(pos).trimStart();
                                const inserted = before ? `${before}\n${tokenBlock}\n` : `${tokenBlock}\n`;
                                const nextVal = after ? `${inserted}${after}` : inserted;
                                const nextCursor = inserted.length;
                                setEditCommentDraft(nextVal);
                                setEditCommentSlashOpen(false);
                                window.setTimeout(() => {
                                  const el = editCommentTextareaRef.current;
                                  if (el) {
                                    el.focus();
                                    el.setSelectionRange(nextCursor, nextCursor);
                                  }
                                }, 0);
                              }}
                            />

                            <textarea
                              ref={editCommentTextareaRef}
                              rows={2}
                              autoFocus
                              value={editCommentDraft}
                              onFocus={(e) => {
                                const len = e.currentTarget.value.length;
                                e.currentTarget.setSelectionRange(len, len);
                              }}
                              onChange={(e) => {
                                const val = e.target.value;
                                const cursor = e.target.selectionStart ?? val.length;
                                setEditCommentDraft(val);
                                setEditCommentSlashOpen(/(?:^|\s)\/$/.test(val.slice(0, cursor)));
                              }}
                              onKeyDown={(e) => {
                                if (editCommentSlashOpen && e.key === 'Enter') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  const el = editCommentTextareaRef.current;
                                  const cursor = el?.selectionStart ?? editCommentDraft.length;
                                  const before = editCommentDraft.slice(0, cursor).replace(/\/$/, '');
                                  const after = editCommentDraft.slice(cursor);
                                  editCommentCursorRef.current = before.length;
                                  setEditCommentDraft(`${before}${after}`);
                                  setEditCommentSlashOpen(false);
                                  editCommentFileInputRef.current?.click();
                                  return;
                                }
                                if (e.key === 'Escape') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  if (editCommentSlashOpen) setEditCommentSlashOpen(false);
                                  else setEditingCommentId(null);
                                } else if (e.key === 'Enter' && !e.shiftKey) {
                                  e.preventDefault();
                                  setEditCommentSlashOpen(false);
                                  saveEditedComment();
                                }
                              }}
                              placeholder='Edit comment… (ketik "/" untuk Add File)'
                              className={textareaClass}
                            />

                            {editCommentSlashOpen && (
                              <div className="absolute left-0 top-[68px] z-40 w-[190px] rounded-[12px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1">
                                <button
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => {
                                    const el = editCommentTextareaRef.current;
                                    const cursor = el?.selectionStart ?? editCommentDraft.length;
                                    const before = editCommentDraft.slice(0, cursor).replace(/\/$/, '');
                                    const after = editCommentDraft.slice(cursor);
                                    editCommentCursorRef.current = before.length;
                                    setEditCommentDraft(`${before}${after}`);
                                    setEditCommentSlashOpen(false);
                                    editCommentFileInputRef.current?.click();
                                  }}
                                  className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] text-[var(--label-primary)] bg-[var(--bg-hover)] hover:bg-[var(--bg-active)] flex items-center justify-between gap-2 cursor-pointer"
                                >
                                  <span className="flex items-center gap-2 font-medium">
                                    <Paperclip className="w-3.5 h-3.5 text-[var(--sys-blue)]" />
                                    <span>Add file</span>
                                  </span>
                                  <span className="text-[10.5px] font-mono-code px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--separator)] text-[var(--label-tertiary)]">
                                    ↵
                                  </span>
                                </button>
                              </div>
                            )}

                            {/* File Previews while Editing Comment */}
                            {parseDescriptionBlocks(editCommentDraft).allFiles.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {parseDescriptionBlocks(editCommentDraft).allFiles.map(({ name: fileName, fileIndex }) => {
                                  const fileKey = `ec-${a.id}-${fileName}-${fileIndex}`;
                                  const meta = localFiles[fileName];
                                  const visual = getFileVisualMeta(fileName, meta?.mime);
                                  const menuOpen = openFileMenuKey === fileKey;
                                  return (
                                    <div key={fileKey} className="group/file relative w-[84px] h-[84px] shrink-0">
                                      <div
                                        role="button"
                                        tabIndex={0}
                                        title={`Preview ${fileName}`}
                                        onClick={() => {
                                          setOpenFileMenuKey(null);
                                          setPreviewFileName(fileName);
                                        }}
                                        className="w-full h-full rounded-[12px] border border-[var(--separator)] hover:border-[var(--sys-blue)]/50 bg-[var(--bg-surface-secondary)]/65 overflow-hidden relative flex flex-col items-center justify-center cursor-pointer"
                                      >
                                        {visual.kind === 'image' && meta?.url ? (
                                          <img src={meta.url} alt={fileName} className="w-full h-full object-cover" />
                                        ) : visual.kind === 'video' && meta?.url ? (
                                          <video src={meta.url} muted playsInline className="w-full h-full object-cover" />
                                        ) : (
                                          <div className="w-full h-full p-2 flex flex-col items-center justify-between">
                                            <div className="flex-1 flex flex-col items-center justify-center gap-1">
                                              <FileText className="w-4 h-4 text-[var(--label-secondary)]" />
                                              <span className={cn('px-1.5 py-0.5 rounded text-[9px] font-bold uppercase', visual.badgeClass)}>
                                                {visual.ext}
                                              </span>
                                            </div>
                                            <span className="w-full text-center text-[9.5px] text-[var(--label-secondary)] truncate">
                                              {fileName}
                                            </span>
                                          </div>
                                        )}
                                      </div>

                                      <div
                                        className={cn(
                                          'absolute top-1 right-1 z-20 flex items-center gap-0.5 transition-opacity',
                                          menuOpen ? 'opacity-100' : 'opacity-0 group-hover/file:opacity-100'
                                        )}
                                      >
                                        <button
                                          type="button"
                                          aria-label={`More actions for ${fileName}`}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setOpenFileMenuKey(menuOpen ? null : fileKey);
                                          }}
                                          className="w-5 h-5 rounded-md bg-black/65 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer"
                                        >
                                          <MoreHorizontal className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          aria-label={`Remove ${fileName}`}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setOpenFileMenuKey(null);
                                            setEditCommentDraft((prev) => removeFileTokenAtIndex(prev, fileIndex));
                                          }}
                                          className="w-5 h-5 rounded-md bg-black/65 hover:bg-[var(--sys-red)] text-white flex items-center justify-center cursor-pointer"
                                        >
                                          <X className="w-2.5 h-2.5" />
                                        </button>
                                      </div>

                                      {menuOpen && (
                                        <div
                                          onClick={(e) => e.stopPropagation()}
                                          className="absolute right-0 top-7 z-50 w-[142px] rounded-[12px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1 space-y-0.5"
                                        >
                                          <button
                                            type="button"
                                            onClick={async () => {
                                              setOpenFileMenuKey(null);
                                              try {
                                                await navigator.clipboard.writeText(meta?.url || fileName);
                                                toast('File disalin ke clipboard', 'success', fileName);
                                              } catch {
                                                toast('Tidak dapat menyalin file', 'error');
                                              }
                                            }}
                                            className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] text-[var(--label-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
                                          >
                                            <Copy className="w-3.5 h-3.5 text-[var(--label-secondary)]" />
                                            <span>Copy file</span>
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setOpenFileMenuKey(null);
                                              if (!meta?.url) {
                                                toast('File tidak tersedia untuk diunduh', 'info');
                                                return;
                                              }
                                              const link = document.createElement('a');
                                              link.href = meta.url;
                                              link.download = fileName;
                                              document.body.appendChild(link);
                                              link.click();
                                              document.body.removeChild(link);
                                              toast('Mengunduh file…', 'success', fileName);
                                            }}
                                            className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] text-[var(--label-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
                                          >
                                            <Download className="w-3.5 h-3.5 text-[var(--label-secondary)]" />
                                            <span>Download file</span>
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-1.5">
                              <button
                                type="button"
                                aria-label="Add file to edited comment"
                                title="Add file (/)"
                                onClick={() => {
                                  if (editCommentTextareaRef.current) {
                                    editCommentCursorRef.current =
                                      editCommentTextareaRef.current.selectionStart ?? editCommentDraft.length;
                                  }
                                  editCommentFileInputRef.current?.click();
                                }}
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                              >
                                <Paperclip className="w-3.5 h-3.5" />
                              </button>
                              <div className="flex items-center gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setEditCommentSlashOpen(false);
                                    setEditingCommentId(null);
                                  }}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => {
                                    setEditCommentSlashOpen(false);
                                    saveEditedComment();
                                  }}
                                  disabled={!editCommentDraft.trim()}
                                >
                                  Save
                                </Button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {parseDescriptionBlocks(a.content || '').blocks.map((block, bIdx) =>
                              block.type === 'text' ? (
                                <p
                                  key={`ct-${bIdx}`}
                                  className="text-[12.5px] text-[var(--label-secondary)] leading-relaxed whitespace-pre-wrap break-words"
                                >
                                  {block.content.split(URL_REGEX).map((part, idx) =>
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
                              ) : (
                                <div key={`cf-${bIdx}`} className="flex flex-wrap gap-2">
                                  {block.items.map(({ name: fileName, fileIndex }) => {
                                    const fileKey = `cm-${a.id}-${fileName}-${fileIndex}`;
                                    const meta = localFiles[fileName];
                                    const visual = getFileVisualMeta(fileName, meta?.mime);
                                    const menuOpen = openFileMenuKey === fileKey;
                                    return (
                                      <div key={fileKey} className="group/file relative w-[84px] h-[84px] shrink-0">
                                        <div
                                          role="button"
                                          tabIndex={0}
                                          title={`Preview ${fileName}`}
                                          onClick={() => {
                                            setOpenFileMenuKey(null);
                                            setPreviewFileName(fileName);
                                          }}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                              e.preventDefault();
                                              setOpenFileMenuKey(null);
                                              setPreviewFileName(fileName);
                                            }
                                          }}
                                          className="w-full h-full rounded-[12px] border border-[var(--separator)] hover:border-[var(--sys-blue)]/50 bg-[var(--bg-surface-secondary)]/65 overflow-hidden relative flex flex-col items-center justify-center cursor-pointer transition-colors"
                                        >
                                          {visual.kind === 'image' && meta?.url ? (
                                            <>
                                              <img
                                                src={meta.url}
                                                alt={fileName}
                                                className="w-full h-full object-cover"
                                              />
                                              <div className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-gradient-to-t from-black/75 to-transparent">
                                                <span className="block text-[9.5px] font-medium text-white truncate">
                                                  {fileName}
                                                </span>
                                              </div>
                                            </>
                                          ) : visual.kind === 'video' && meta?.url ? (
                                            <video
                                              src={meta.url}
                                              muted
                                              playsInline
                                              className="w-full h-full object-cover"
                                            />
                                          ) : (
                                            <div className="w-full h-full p-2 flex flex-col items-center justify-between">
                                              <div className="flex-1 flex flex-col items-center justify-center gap-1">
                                                <FileText className="w-4 h-4 text-[var(--label-secondary)]" />
                                                <span
                                                  className={cn(
                                                    'px-1.5 py-0.5 rounded text-[9px] font-bold uppercase',
                                                    visual.badgeClass
                                                  )}
                                                >
                                                  {visual.ext}
                                                </span>
                                              </div>
                                              <span className="w-full text-center text-[9.5px] text-[var(--label-secondary)] truncate">
                                                {fileName}
                                              </span>
                                            </div>
                                          )}
                                        </div>

                                        {/* Hover Overlay: ⋯ (More) & × (Delete File) */}
                                        <div
                                          className={cn(
                                            'absolute top-1 right-1 z-20 flex items-center gap-0.5 transition-opacity',
                                            menuOpen ? 'opacity-100' : 'opacity-0 group-hover/file:opacity-100'
                                          )}
                                        >
                                          <button
                                            type="button"
                                            aria-label={`More actions for ${fileName}`}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setOpenFileMenuKey(menuOpen ? null : fileKey);
                                            }}
                                            className="w-5 h-5 rounded-md bg-black/65 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer"
                                          >
                                            <MoreHorizontal className="w-3 h-3" />
                                          </button>
                                          <button
                                            type="button"
                                            aria-label={`Remove ${fileName}`}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setOpenFileMenuKey(null);
                                              const nextContent = removeFileTokenAtIndex(a.content || '', fileIndex);
                                              updateScopedActivities((prev) =>
                                                prev.map((item) =>
                                                  item.id === a.id ? { ...item, content: nextContent } : item
                                                )
                                              );
                                              setEditedCommentIds((prev) => ({ ...prev, [a.id]: true }));
                                              toast('File dihapus dari komentar', 'success');
                                            }}
                                            className="w-5 h-5 rounded-md bg-black/65 hover:bg-[var(--sys-red)] text-white flex items-center justify-center cursor-pointer"
                                          >
                                            <X className="w-2.5 h-2.5" />
                                          </button>
                                        </div>

                                        {menuOpen && (
                                          <div
                                            onClick={(e) => e.stopPropagation()}
                                            className="absolute right-0 top-7 z-50 w-[142px] rounded-[12px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1 space-y-0.5"
                                          >
                                            <button
                                              type="button"
                                              onClick={async () => {
                                                setOpenFileMenuKey(null);
                                                try {
                                                  await navigator.clipboard.writeText(meta?.url || fileName);
                                                  toast('File disalin ke clipboard', 'success', fileName);
                                                } catch {
                                                  toast('Tidak dapat menyalin file', 'error');
                                                }
                                              }}
                                              className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] text-[var(--label-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
                                            >
                                              <Copy className="w-3.5 h-3.5 text-[var(--label-secondary)]" />
                                              <span>Copy file</span>
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setOpenFileMenuKey(null);
                                                if (!meta?.url) {
                                                  toast('File tidak tersedia untuk diunduh', 'info');
                                                  return;
                                                }
                                                const link = document.createElement('a');
                                                link.href = meta.url;
                                                link.download = fileName;
                                                document.body.appendChild(link);
                                                link.click();
                                                document.body.removeChild(link);
                                                toast('Mengunduh file…', 'success', fileName);
                                              }}
                                              className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] text-[var(--label-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2 cursor-pointer"
                                            >
                                              <Download className="w-3.5 h-3.5 text-[var(--label-secondary)]" />
                                              <span>Download file</span>
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )
                            )}
                          </div>
                        )}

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
              <div data-popover-root className="relative p-3 border-t border-[var(--separator)] bg-[var(--bg-surface)] shrink-0">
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

                {/* Slash "/" Add File Popover for Comments */}
                {commentSlashOpen && (
                  <div className="absolute left-3 bottom-full mb-1.5 z-40 w-[200px] rounded-[12px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1">
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        const el = commentInputRef.current;
                        const cursor = el?.selectionStart ?? newComment.length;
                        const before = newComment.slice(0, cursor).replace(/\/$/, '');
                        const after = newComment.slice(cursor);
                        commentCursorRef.current = before.length;
                        setNewComment(`${before}${after}`);
                        setCommentSlashOpen(false);
                        commentFileInputRef.current?.click();
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] text-[var(--label-primary)] bg-[var(--bg-hover)] hover:bg-[var(--bg-active)] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <Paperclip className="w-3.5 h-3.5 text-[var(--sys-blue)]" />
                        <span>Add file</span>
                      </span>
                      <span className="text-[10.5px] font-mono-code px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--separator)] text-[var(--label-tertiary)]">
                        ↵
                      </span>
                    </button>
                  </div>
                )}

                {/* Emoji Picker Popover */}
                {emojiPickerOpen && (
                  <div className="absolute left-3 bottom-full mb-1.5 z-40 w-[240px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-2">
                    <div className="grid grid-cols-8 gap-1">
                      {COMMENT_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => {
                            const el = commentInputRef.current;
                            const pos = el?.selectionStart ?? newComment.length;
                            const next = `${newComment.slice(0, pos)}${emoji}${newComment.slice(pos)}`;
                            setNewComment(next);
                            setEmojiPickerOpen(false);
                            window.setTimeout(() => {
                              if (el) {
                                el.focus();
                                const nextPos = pos + emoji.length;
                                el.setSelectionRange(nextPos, nextPos);
                              }
                            }, 0);
                          }}
                          className="w-7 h-7 rounded-lg hover:bg-[var(--bg-hover)] flex items-center justify-center text-[15px] cursor-pointer transition-transform hover:scale-110"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <input
                  ref={commentFileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const selected = Array.from(e.target.files || []);
                    e.target.value = '';
                    if (selected.length === 0) return;

                    const nextMeta: Record<string, LocalFileMeta> = {};
                    const tokens: string[] = [];
                    for (const file of selected) {
                      nextMeta[file.name] = {
                        url: URL.createObjectURL(file),
                        mime: file.type || '',
                        file,
                      };
                      tokens.push(`[file:${file.name}]`);
                    }
                    setLocalFiles((prev) => ({ ...prev, ...nextMeta }));
                    const tokenBlock = tokens.join(' ');
                    const pos = commentCursorRef.current ?? newComment.length;
                    commentCursorRef.current = null;
                    const before = newComment.slice(0, pos).trimEnd();
                    const after = newComment.slice(pos).trimStart();
                    const inserted = before ? `${before}\n${tokenBlock}\n` : `${tokenBlock}\n`;
                    const nextVal = after ? `${inserted}${after}` : inserted;
                    const nextCursor = inserted.length;
                    setNewComment(nextVal);
                    setCommentSlashOpen(false);
                    window.setTimeout(() => {
                      const el = commentInputRef.current;
                      if (el) {
                        el.focus();
                        el.setSelectionRange(nextCursor, nextCursor);
                      }
                    }, 0);
                  }}
                />

                <form
                  onSubmit={(e) => {
                    setMentionOpen(false);
                    setCommentSlashOpen(false);
                    setEmojiPickerOpen(false);
                    handleComment(e);
                  }}
                  className="rounded-[14px] border border-[var(--separator)] bg-[var(--bg-surface-secondary)]/45 focus-within:border-[var(--sys-blue)] transition-colors overflow-hidden"
                >
                  <textarea
                    ref={commentInputRef}
                    rows={2}
                    value={newComment}
                    onChange={(e) => {
                      const val = e.target.value;
                      const cursor = e.target.selectionStart ?? val.length;
                      setNewComment(val);
                      const beforeCursor = val.slice(0, cursor);
                      setCommentSlashOpen(/(?:^|\s)\/$/.test(beforeCursor));
                      const m = beforeCursor.match(/@([^\s@]*)$/);
                      if (m) {
                        setMentionOpen(true);
                        setMentionSearch(m[1] || '');
                      } else {
                        setMentionOpen(false);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (commentSlashOpen && e.key === 'Enter') {
                        e.preventDefault();
                        e.stopPropagation();
                        const el = commentInputRef.current;
                        const cursor = el?.selectionStart ?? newComment.length;
                        const before = newComment.slice(0, cursor).replace(/\/$/, '');
                        const after = newComment.slice(cursor);
                        commentCursorRef.current = before.length;
                        setNewComment(`${before}${after}`);
                        setCommentSlashOpen(false);
                        commentFileInputRef.current?.click();
                        return;
                      }
                      if (e.key === 'Escape' && (commentSlashOpen || emojiPickerOpen || mentionOpen)) {
                        e.preventDefault();
                        e.stopPropagation();
                        setCommentSlashOpen(false);
                        setEmojiPickerOpen(false);
                        setMentionOpen(false);
                        return;
                      }
                      if (e.key === 'Enter' && !e.shiftKey && !mentionOpen) {
                        e.preventDefault();
                        if (newComment.trim()) {
                          e.currentTarget.form?.requestSubmit();
                        }
                      }
                    }}
                    placeholder="Write a comment… (@ mention, / add file)"
                    className="w-full px-3 pt-2.5 pb-1.5 bg-transparent text-[13px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] resize-none focus:outline-none"
                  />

                  <div className="px-2 pb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Add file to comment"
                        title="Add file (/)"
                        onClick={() => {
                          if (commentInputRef.current) {
                            commentCursorRef.current = commentInputRef.current.selectionStart ?? newComment.length;
                          }
                          setEmojiPickerOpen(false);
                          commentFileInputRef.current?.click();
                        }}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Add emoji"
                        title="Add emoji"
                        onClick={() => {
                          setCommentSlashOpen(false);
                          setEmojiPickerOpen((v) => !v);
                        }}
                        className={cn(
                          'w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors',
                          emojiPickerOpen
                            ? 'bg-[var(--bg-active)] text-[var(--sys-blue)]'
                            : 'text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)]'
                        )}
                      >
                        <Smile className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10.5px] text-[var(--label-quaternary)] hidden sm:inline">
                        Shift+Enter baris baru
                      </span>
                      <Button type="submit" size="sm" loading={busy} aria-label="Send comment">
                        <Send className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </form>
              </div>
            </aside>
              );
            })()}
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

      {/* Confirm Delete Comment Popup */}
      <SheetModal
        open={Boolean(deleteCommentConfirm)}
        onClose={() => setDeleteCommentConfirm(null)}
        title="Delete Comment"
        subtitle="Tindakan ini tidak dapat dibatalkan."
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-[13.5px] text-[var(--label-secondary)] leading-relaxed">
            Apakah kamu yakin ingin menghapus komentar{' '}
            <strong className="text-[var(--label-primary)]">"{deleteCommentConfirm?.preview}"</strong>?
          </p>
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--separator)]">
            <Button type="button" variant="secondary" onClick={() => setDeleteCommentConfirm(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (!deleteCommentConfirm) return;
                const targetId = deleteCommentConfirm.id;
                if (activeSubtask) {
                  const subId = activeSubtask.id;
                  setSubtaskActivitiesMap((prev) => ({
                    ...prev,
                    [subId]: (prev[subId] || []).filter((item) => item.id !== targetId),
                  }));
                } else {
                  setActivities((prev) => prev.filter((item) => item.id !== targetId));
                }
                if (editingCommentId === targetId) setEditingCommentId(null);
                setDeleteCommentConfirm(null);
                toast('Comment deleted', 'success');
              }}
            >
              Delete
            </Button>
          </div>
        </div>
      </SheetModal>
    </div>
  );
}
