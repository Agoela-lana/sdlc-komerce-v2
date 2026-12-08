import React, { useEffect, useRef, useState } from 'react';
import {
  AtSign,
  Bold,
  Code,
  FileText,
  Hash,
  Italic,
  Link2,
  List,
  ListOrdered,
  Paperclip,
  Search,
  SendHorizontal,
  Smile,
  Strikethrough,
  Type,
  X,
} from 'lucide-react';
import type { ChatAttachment, ChatLinkedTask, ChatParticipant } from '../../lib/chatData';
import type { TaskResponse } from '../../types/api';
import { Avatar, StatusPill } from '../ui/Primitives';
import { cn } from '../../lib/utils';

const QUICK_EMOJIS = [
  '👍', '🙌', '🔥', '✅', '🚀', '👀', '💡', '🎉',
  '🙏', '😅', '❤️', '⚡', '🐛', '📌', '🤝', '👌',
];

interface ChatComposerProps {
  placeholder: string;
  participants: ChatParticipant[];
  tasks: TaskResponse[];
  activeProductId?: number;
  onSend: (payload: {
    content: string;
    attachments: ChatAttachment[];
    linkedTasks: ChatLinkedTask[];
  }) => void;
}

export function ChatComposer({
  placeholder,
  participants,
  tasks,
  activeProductId,
  onSend,
}: ChatComposerProps) {
  const [text, setText] = useState('');
  const [showToolbar, setShowToolbar] = useState(true);
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [linkedTasks, setLinkedTasks] = useState<ChatLinkedTask[]>([]);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [taskPickerOpen, setTaskPickerOpen] = useState(false);
  const [taskQuery, setTaskQuery] = useState('');
  const [taskStatusFilter, setTaskStatusFilter] = useState<string>('all');

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (composerRef.current && !composerRef.current.contains(e.target as Node)) {
        setEmojiOpen(false);
        setMentionOpen(false);
        setTaskPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const autoResize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  useEffect(() => {
    autoResize();
  }, [text]);

  const handleTextChange = (val: string) => {
    setText(val);
    const cursor = textareaRef.current?.selectionStart ?? val.length;
    const before = val.slice(0, cursor);

    const mentionMatch = before.match(/(?:^|\s)@([^\s@]*)$/);
    if (mentionMatch) {
      setMentionOpen(true);
      setMentionQuery(mentionMatch[1] || '');
      setTaskPickerOpen(false);
      setEmojiOpen(false);
      return;
    }
    setMentionOpen(false);

    const taskMatch = before.match(/(?:^|\s)#([A-Za-z0-9-_]*)$/);
    if (taskMatch) {
      setTaskPickerOpen(true);
      setTaskQuery(taskMatch[1] || '');
      setEmojiOpen(false);
      return;
    }
    setTaskPickerOpen(false);
  };

  const wrapSelection = (prefix: string, suffix = prefix, fallback = 'teks') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = text.slice(start, end) || fallback;
    const next = `${text.slice(0, start)}${prefix}${selected}${suffix}${text.slice(end)}`;
    setText(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  };

  const prependLine = (marker: string) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const lineStart = text.lastIndexOf('\n', start - 1) + 1;
    const next = `${text.slice(0, lineStart)}${marker}${text.slice(lineStart)}`;
    setText(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + marker.length, start + marker.length);
    });
  };

  const insertMention = (person: ChatParticipant) => {
    const el = textareaRef.current;
    const cursor = el?.selectionStart ?? text.length;
    const before = text.slice(0, cursor);
    const after = text.slice(cursor);
    const replaced = before.replace(/(?:^|\s)@([^\s@]*)$/, (m) => {
      const leadingSpace = m.startsWith(' ') ? ' ' : '';
      return `${leadingSpace}@${person.name} `;
    });
    const next = replaced === before ? `${before}${before.endsWith(' ') || !before ? '' : ' '}@${person.name} ${after}` : `${replaced}${after}`;
    setText(next);
    setMentionOpen(false);
    setMentionQuery('');
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const insertTaskLink = (task: TaskResponse) => {
    const el = textareaRef.current;
    const cursor = el?.selectionStart ?? text.length;
    const before = text.slice(0, cursor);
    const after = text.slice(cursor);
    const replaced = before.replace(/(?:^|\s)#([A-Za-z0-9-_]*)$/, (m) => {
      const leadingSpace = m.startsWith(' ') ? ' ' : '';
      return `${leadingSpace}#${task.task_code} `;
    });
    const next =
      replaced === before
        ? `${before}${before.endsWith(' ') || !before ? '' : ' '}#${task.task_code} ${after}`
        : `${replaced}${after}`;
    setText(next);
    setLinkedTasks((prev) => {
      if (prev.some((t) => t.id === task.id)) return prev;
      return [
        ...prev,
        {
          id: task.id,
          task_code: task.task_code,
          title: task.title,
          status: task.status,
          priority: task.priority,
          product_name: task.product_name,
        },
      ];
    });
    setTaskPickerOpen(false);
    setTaskQuery('');
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const added: ChatAttachment[] = files.map((file) => {
      const isImage = file.type.startsWith('image/');
      const sizeKb = file.size / 1024;
      const sizeLabel = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(sizeKb))} KB`;
      return {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        type: isImage ? 'image' : 'file',
        url: URL.createObjectURL(file),
        sizeLabel,
      };
    });
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const canSend = text.trim().length > 0 || attachments.length > 0 || linkedTasks.length > 0;

  const handleSubmit = () => {
    if (!canSend) return;
    onSend({
      content: text.trim(),
      attachments,
      linkedTasks,
    });
    setText('');
    setAttachments([]);
    setLinkedTasks([]);
    setEmojiOpen(false);
    setMentionOpen(false);
    setTaskPickerOpen(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const filteredParticipants = participants
    .filter((p) => {
      const q = mentionQuery.trim().toLowerCase();
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q);
    })
    .slice(0, 8);

  const sortedTasks = [...tasks].sort((a, b) => {
    const aMatch = activeProductId && a.product_id === activeProductId ? 0 : 1;
    const bMatch = activeProductId && b.product_id === activeProductId ? 0 : 1;
    return aMatch - bMatch;
  });

  const availableTaskStatuses = Array.from(
    new Set(tasks.map((t) => t.status).filter(Boolean))
  );

  const filteredTasks = sortedTasks
    .filter((t) => {
      if (taskStatusFilter !== 'all' && t.status.toLowerCase() !== taskStatusFilter.toLowerCase()) {
        return false;
      }
      const q = taskQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        t.task_code.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        (t.product_name || '').toLowerCase().includes(q)
      );
    })
    .slice(0, 12);

  return (
    <div ref={composerRef} className="relative px-4 pb-4 pt-2 shrink-0 bg-[var(--bg-surface)]">
      {/* @Mention Popover */}
      {mentionOpen && (
        <div className="absolute bottom-full left-4 mb-1.5 w-[280px] max-h-[240px] overflow-y-auto rounded-[12px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-1.5 z-30">
          <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
            Mention Stakeholder / Member
          </div>
          {filteredParticipants.length === 0 ? (
            <div className="px-2.5 py-3 text-[12px] text-[var(--label-tertiary)]">Tidak ada member yang cocok.</div>
          ) : (
            filteredParticipants.map((person) => (
              <button
                key={person.id}
                type="button"
                onClick={() => insertMention(person)}
                className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-[8px] hover:bg-[var(--bg-hover)] text-left cursor-pointer transition-colors"
              >
                <Avatar name={person.name} src={person.avatar} size="xs" />
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-medium text-[var(--label-primary)] truncate">{person.name}</div>
                  <div className="text-[11px] text-[var(--label-tertiary)] truncate">{person.role}</div>
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {/* #Task Link Popover */}
      {taskPickerOpen && (
        <div className="absolute bottom-full left-4 mb-1.5 w-[380px] max-w-[calc(100vw-32px)] rounded-[12px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-2 z-30 space-y-2">
          <div className="px-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
            Tautkan Task SDLC (#Kode-Task)
          </div>
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-[var(--label-tertiary)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={taskQuery}
                onChange={(e) => setTaskQuery(e.target.value)}
                placeholder="Cari kode, judul, atau produk…"
                className="w-full h-8 pl-8 pr-2.5 rounded-[8px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)]"
              />
            </div>
            <select
              aria-label="Filter status task"
              value={taskStatusFilter}
              onChange={(e) => setTaskStatusFilter(e.target.value)}
              className="h-8 px-2 rounded-[8px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[11.5px] text-[var(--label-primary)] focus:outline-none focus:border-[var(--sys-blue)] cursor-pointer shrink-0 max-w-[130px]"
            >
              <option value="all">All Status</option>
              {availableTaskStatuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="max-h-[220px] overflow-y-auto space-y-0.5">
            {filteredTasks.length === 0 ? (
              <div className="px-2.5 py-4 text-center text-[12px] text-[var(--label-tertiary)]">
                Task tidak ditemukan.
              </div>
            ) : (
              filteredTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => insertTaskLink(task)}
                  className="w-full flex items-start justify-between gap-2 px-2 py-1.5 rounded-[8px] hover:bg-[var(--bg-hover)] text-left cursor-pointer transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-code text-[11px] font-semibold text-[var(--sys-blue)]">
                        #{task.task_code}
                      </span>
                      {task.product_name && (
                        <span className="text-[10.5px] text-[var(--label-tertiary)] truncate">{task.product_name}</span>
                      )}
                    </div>
                    <div className="text-[12px] text-[var(--label-primary)] truncate">{task.title}</div>
                  </div>
                  <StatusPill status={task.status} size="xs" />
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Emoji Popover */}
      {emojiOpen && (
        <div className="absolute bottom-full left-12 mb-1.5 p-2 rounded-[12px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl grid grid-cols-8 gap-1 z-30">
          {QUICK_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => {
                setText((prev) => `${prev}${em}`);
                setEmojiOpen(false);
                textareaRef.current?.focus();
              }}
              className="w-8 h-8 rounded-lg hover:bg-[var(--bg-hover)] text-[17px] flex items-center justify-center cursor-pointer transition-colors"
            >
              {em}
            </button>
          ))}
        </div>
      )}

      <div className="rounded-[12px] border border-[var(--separator-strong)] bg-[var(--bg-surface-secondary)]/55 focus-within:border-[var(--sys-blue)] focus-within:bg-[var(--bg-surface)] transition-colors overflow-hidden">
        {/* Slack-style Rich Formatting Toolbar */}
        {showToolbar && (
          <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-[var(--separator)] bg-[var(--bg-surface-secondary)]/70 overflow-x-auto">
            <button
              type="button"
              title="Bold (**teks**)"
              onClick={() => wrapSelection('**', '**', 'teks tebal')}
              className="p-1.5 rounded-md text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Italic (*teks*)"
              onClick={() => wrapSelection('*', '*', 'teks miring')}
              className="p-1.5 rounded-md text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Strikethrough (~~teks~~)"
              onClick={() => wrapSelection('~~', '~~', 'coret')}
              className="p-1.5 rounded-md text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <Strikethrough className="w-3.5 h-3.5" />
            </button>
            <span className="w-px h-4 bg-[var(--separator)] mx-1" />
            <button
              type="button"
              title="Insert link"
              onClick={() => wrapSelection('https://', '', 'docs.komerce.id')}
              className="p-1.5 rounded-md text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Bulleted list"
              onClick={() => prependLine('- ')}
              className="p-1.5 rounded-md text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Numbered list"
              onClick={() => prependLine('1. ')}
              className="p-1.5 rounded-md text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </button>
            <span className="w-px h-4 bg-[var(--separator)] mx-1" />
            <button
              type="button"
              title="Inline code (`kode`)"
              onClick={() => wrapSelection('`', '`', 'kode')}
              className="p-1.5 rounded-md text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <Code className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Pending Attachments & Linked Tasks Preview */}
        {(attachments.length > 0 || linkedTasks.length > 0) && (
          <div className="px-3 pt-2.5 flex flex-wrap gap-2">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="relative group flex items-center gap-2 pl-2 pr-7 py-1.5 rounded-[9px] bg-[var(--bg-surface)] border border-[var(--separator)] text-[12px]"
              >
                {att.type === 'image' ? (
                  <img src={att.url} alt={att.name} className="w-7 h-7 rounded object-cover shrink-0" />
                ) : (
                  <FileText className="w-4 h-4 text-[var(--sys-blue)] shrink-0" />
                )}
                <div className="min-w-0 max-w-[160px]">
                  <div className="truncate font-medium text-[var(--label-primary)]">{att.name}</div>
                  <div className="text-[10.5px] text-[var(--label-tertiary)]">{att.sizeLabel}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== att.id))}
                  aria-label="Hapus lampiran"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-[var(--bg-hover)] text-[var(--label-tertiary)] hover:text-[var(--sys-red)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {linkedTasks.map((t) => (
              <div
                key={t.id}
                className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-[8px] bg-[var(--sys-blue)]/10 border border-[var(--sys-blue)]/25 text-[12px]"
              >
                <span className="font-mono-code font-semibold text-[var(--sys-blue)]">#{t.task_code}</span>
                <span className="text-[var(--label-primary)] max-w-[160px] truncate">{t.title}</span>
                <button
                  type="button"
                  onClick={() => setLinkedTasks((prev) => prev.filter((x) => x.id !== t.id))}
                  className="p-0.5 rounded hover:bg-[var(--sys-blue)]/15 text-[var(--label-secondary)] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Message Textarea */}
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            } else if (e.key === 'Escape') {
              setMentionOpen(false);
              setTaskPickerOpen(false);
              setEmojiOpen(false);
            }
          }}
          placeholder={placeholder}
          className="w-full resize-none bg-transparent px-3.5 py-2.5 text-[13.5px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none leading-relaxed"
        />

        {/* Bottom Action Row */}
        <div className="flex items-center justify-between px-2.5 py-1.5">
          <div className="flex items-center gap-0.5">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFilesSelected}
              className="hidden"
            />
            <button
              type="button"
              title="Lampirkan file atau gambar"
              onClick={() => fileInputRef.current?.click()}
              className="p-1.5 rounded-lg text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <button
              type="button"
              title={showToolbar ? 'Sembunyikan formatting' : 'Tampilkan formatting'}
              onClick={() => setShowToolbar((v) => !v)}
              className={cn(
                'p-1.5 rounded-lg cursor-pointer transition-colors',
                showToolbar
                  ? 'bg-[var(--bg-active)] text-[var(--sys-blue)]'
                  : 'text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)]'
              )}
            >
              <Type className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="Emoji"
              onClick={() => {
                setEmojiOpen((v) => !v);
                setMentionOpen(false);
                setTaskPickerOpen(false);
              }}
              className="p-1.5 rounded-lg text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
            >
              <Smile className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="Mention @member"
              onClick={() => {
                setMentionOpen((v) => !v);
                setMentionQuery('');
                setTaskPickerOpen(false);
                setEmojiOpen(false);
              }}
              className="p-1.5 rounded-lg text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
            >
              <AtSign className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="Tautkan #Kode-Task SDLC"
              onClick={() => {
                setTaskPickerOpen((v) => !v);
                setTaskQuery('');
                setMentionOpen(false);
                setEmojiOpen(false);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[12px] font-medium text-[var(--label-secondary)] hover:text-[var(--sys-blue)] hover:bg-[var(--sys-blue)]/10 cursor-pointer transition-colors"
            >
              <Hash className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Task</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline text-[11px] text-[var(--label-tertiary)]">
              Enter kirim · Shift+Enter baris baru
            </span>
            <button
              type="button"
              disabled={!canSend}
              onClick={handleSubmit}
              aria-label="Kirim pesan"
              className={cn(
                'inline-flex items-center justify-center w-8 h-8 rounded-[9px] transition-all cursor-pointer',
                canSend
                  ? 'bg-[var(--sys-blue)] text-white hover:bg-[var(--sys-blue-hover)] shadow-xs active:scale-95'
                  : 'bg-[var(--bg-surface-tertiary)] text-[var(--label-tertiary)] cursor-not-allowed'
              )}
            >
              <SendHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
