import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  MessageSquarePlus,
  Pencil,
  Pin,
  Trash2,
  X,
} from 'lucide-react';
import type { ChatLinkedTask, ChatMessage, ChatParticipant } from '../../lib/chatData';
import { Avatar, StatusPill } from '../ui/Primitives';
import { cn } from '../../lib/utils';

interface ChatMessageItemProps {
  message: ChatMessage;
  isOwn: boolean;
  isGroupRoom?: boolean;
  senderParticipant?: ChatParticipant;
  isStakeholderReadOnly: boolean;
  highlightQuery?: string;
  isJumpHighlighted?: boolean;
  onClickTask: (task: ChatLinkedTask) => void;
  onStartPersonalChat?: (person: ChatParticipant) => void;
  onTogglePin: (messageId: string) => void;
  onEdit: (messageId: string, nextContent: string) => void;
  onDelete: (messageId: string) => void;
  onPreviewImage: (url: string, name: string) => void;
}

function renderFormattedText(content: string) {
  // Split lines to support multi-line paragraphs and bullet/numbered items cleanly
  const lines = content.split('\n');
  return lines.map((line, lineIdx) => {
    const tokenRegex =
      /(\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\*[^*]+\*|https?:\/\/[^\s]+|@[A-Za-z0-9_.'-]+(?:\s[A-Z][a-zA-Z]+)?|#[A-Z]{2,5}-\d+)/g;
    const parts = line.split(tokenRegex);

    return (
      <div key={lineIdx} className={cn(line === '' ? 'h-2' : 'leading-[1.52]')}>
        {parts.map((part, idx) => {
          if (!part) return null;
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={idx} className="font-semibold text-[var(--label-primary)]">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('~~') && part.endsWith('~~')) {
            return (
              <span key={idx} className="line-through text-[var(--label-tertiary)]">
                {part.slice(2, -2)}
              </span>
            );
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code
                key={idx}
                className="font-mono-code text-[12px] px-1.5 py-0.5 rounded bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[var(--sys-purple)]"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
              <em key={idx} className="italic">
                {part.slice(1, -1)}
              </em>
            );
          }
          if (/^https?:\/\//.test(part)) {
            let favicon: string | null = null;
            try {
              const host = new URL(part).hostname;
              favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=32`;
            } catch {
              favicon = null;
            }
            return (
              <a
                key={idx}
                href={part}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-2 py-0.5 mx-0.5 rounded-[7px] bg-[var(--sys-blue)]/10 text-[var(--sys-blue)] hover:bg-[var(--sys-blue)]/18 font-medium break-all align-baseline transition-colors"
              >
                {favicon && (
                  <img src={favicon} alt="" className="w-3.5 h-3.5 rounded-xs shrink-0" />
                )}
                <span>{part}</span>
              </a>
            );
          }
          if (part.startsWith('@')) {
            return (
              <span
                key={idx}
                className="px-1 py-0.2 rounded bg-[var(--sys-blue)]/12 text-[var(--sys-blue)] font-medium"
              >
                {part}
              </span>
            );
          }
          if (/^#[A-Z]{2,5}-\d+$/.test(part)) {
            return (
              <span
                key={idx}
                className="font-mono-code text-[12px] px-1 py-0.2 rounded bg-[var(--sys-indigo)]/12 text-[var(--sys-indigo)] font-semibold"
              >
                {part}
              </span>
            );
          }
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        })}
      </div>
    );
  });
}

export function ChatMessageItem({
  message,
  isOwn,
  isGroupRoom,
  senderParticipant,
  isStakeholderReadOnly,
  highlightQuery,
  isJumpHighlighted,
  onClickTask,
  onStartPersonalChat,
  onTogglePin,
  onEdit,
  onDelete,
  onPreviewImage,
}: ChatMessageItemProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const [copied, setCopied] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const avatarMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!avatarMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(e.target as Node)) {
        setAvatarMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAvatarMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [avatarMenuOpen]);

  const canDmFromAvatar = Boolean(isGroupRoom && !isOwn && onStartPersonalChat);
  const resolvedPerson: ChatParticipant = senderParticipant || {
    id: message.senderId,
    name: message.senderName,
    email: `${message.senderId}@komerce.id`,
    role: message.senderRole,
    division: 'Workspace',
    category: message.senderCategory,
    status: 'online',
  };

  const isHighlighted =
    Boolean(highlightQuery?.trim()) &&
    message.content.toLowerCase().includes(highlightQuery!.trim().toLowerCase());

  const roleBadgeClass =
    message.senderCategory === 'lead'
      ? 'bg-[var(--sys-indigo)]/12 text-[var(--sys-indigo)]'
      : message.senderCategory === 'stakeholder'
      ? 'bg-[var(--sys-orange)]/15 text-[var(--sys-orange)]'
      : 'bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)]';

  const handleCopy = () => {
    navigator.clipboard?.writeText(message.content).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  const handleSaveEdit = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== message.content) {
      onEdit(message.id, trimmed);
    }
    setEditing(false);
  };

  return (
    <div
      id={`chat-msg-${message.id}`}
      className={cn(
        'group relative flex items-start gap-3 px-4 py-2 transition-colors hover:bg-[var(--bg-hover)]/70',
        message.pinned && 'bg-[var(--sys-yellow)]/[0.06]',
        (isHighlighted || isJumpHighlighted) &&
          'bg-[var(--sys-blue)]/[0.1] ring-1 ring-inset ring-[var(--sys-blue)]/35'
      )}
    >
      <div ref={avatarMenuRef} className="relative pt-0.5 shrink-0">
        {canDmFromAvatar ? (
          <button
            type="button"
            onClick={() => setAvatarMenuOpen((v) => !v)}
            title={`Kirim DM ke ${message.senderName}`}
            className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sys-blue)] cursor-pointer transition-transform hover:scale-105"
          >
            <Avatar name={message.senderName} src={senderParticipant?.avatar} size="sm" />
          </button>
        ) : (
          <Avatar name={message.senderName} src={senderParticipant?.avatar} size="sm" />
        )}

        {canDmFromAvatar && avatarMenuOpen && (
          <div className="absolute left-0 top-10 z-30 w-[236px] rounded-[12px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl p-3 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <Avatar name={resolvedPerson.name} src={resolvedPerson.avatar} size="sm" />
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-[var(--label-primary)] truncate">
                  {resolvedPerson.name}
                </div>
                <div className="text-[11.5px] text-[var(--label-secondary)] truncate">
                  {resolvedPerson.role} · {resolvedPerson.division}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAvatarMenuOpen(false);
                onStartPersonalChat?.(resolvedPerson);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-[9px] bg-[var(--sys-blue)] hover:bg-[var(--sys-blue-hover)] text-white text-[12.5px] font-medium cursor-pointer transition-colors"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              DM Personal
            </button>
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        {/* Header Row */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[13.5px] font-semibold text-[var(--label-primary)] leading-snug">
            {message.senderName}
          </span>
          <span className={cn('px-1.5 py-0.2 rounded-md text-[10.5px] font-semibold', roleBadgeClass)}>
            {message.senderRole}
          </span>
          <span className="text-[11.5px] text-[var(--label-tertiary)] tabular-nums">{message.timestamp}</span>
          {message.edited && (
            <span className="text-[11px] text-[var(--label-tertiary)] italic">(edited)</span>
          )}
          {message.pinned && (
            <span className="inline-flex items-center gap-0.5 text-[10.5px] font-medium text-[var(--sys-orange)]">
              <Pin className="w-3 h-3" /> Pinned
            </span>
          )}
        </div>

        {/* Message Body or Inline Editor or Deleted Tombstone */}
        {message.deleted ? (
          <div className="mt-0.5 inline-flex items-center gap-1.5 text-[12.5px] italic text-[var(--label-tertiary)]">
            <Trash2 className="w-3 h-3 shrink-0" />
            <span>{message.deletedBy || message.senderName} deleted message</span>
          </div>
        ) : editing ? (
          <div className="mt-1.5 space-y-2">
            <textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSaveEdit();
                } else if (e.key === 'Escape') {
                  setDraft(message.content);
                  setEditing(false);
                }
              }}
              className="w-full rounded-[9px] border border-[var(--sys-blue)] bg-[var(--bg-surface)] px-3 py-2 text-[13.5px] text-[var(--label-primary)] focus:outline-none"
              autoFocus
            />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSaveEdit}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] bg-[var(--sys-blue)] text-white text-[12px] font-medium cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" /> Simpan
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(message.content);
                  setEditing(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)] text-[12px] font-medium cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Batal
              </button>
            </div>
          </div>
        ) : (
          message.content && (
            <div className="mt-0.5 text-[13.5px] text-[var(--label-primary)] break-words">
              {renderFormattedText(message.content)}
            </div>
          )
        )}

        {/* Linked SDLC Task Cards */}
        {!message.deleted && message.linkedTasks && message.linkedTasks.length > 0 && (
          <div className="mt-2 flex flex-col gap-1.5 max-w-[460px]">
            {message.linkedTasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => onClickTask(task)}
                className="w-full text-left flex items-center justify-between gap-3 px-3 py-2 rounded-[10px] bg-[var(--bg-surface-secondary)]/85 hover:bg-[var(--bg-active)] border border-[var(--separator)] hover:border-[var(--sys-blue)]/40 transition-all cursor-pointer group/card"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-code text-[11px] font-semibold text-[var(--sys-blue)]">
                      #{task.task_code}
                    </span>
                    {task.product_name && (
                      <span className="text-[11px] text-[var(--label-tertiary)]">· {task.product_name}</span>
                    )}
                    {isStakeholderReadOnly && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-[var(--sys-orange)]/15 text-[var(--sys-orange)] font-medium">
                        Read-only
                      </span>
                    )}
                  </div>
                  <div className="text-[12.5px] font-medium text-[var(--label-primary)] truncate mt-0.5">
                    {task.title}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusPill status={task.status} size="xs" />
                  <ExternalLink className="w-3.5 h-3.5 text-[var(--label-tertiary)] group-hover/card:text-[var(--sys-blue)] transition-colors" />
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Attachments */}
        {!message.deleted && message.attachments && message.attachments.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {message.attachments.map((att) =>
              att.type === 'image' ? (
                <button
                  key={att.id}
                  type="button"
                  onClick={() => onPreviewImage(att.url, att.name)}
                  className="group/img relative rounded-[10px] overflow-hidden border border-[var(--separator)] bg-[var(--bg-surface-secondary)] cursor-pointer"
                >
                  <img
                    src={att.url}
                    alt={att.name}
                    className="max-w-[240px] max-h-[160px] object-cover group-hover/img:opacity-95 transition-opacity"
                  />
                  <div className="px-2 py-1 text-[11px] text-[var(--label-secondary)] truncate max-w-[240px] text-left">
                    {att.name}
                  </div>
                </button>
              ) : (
                <a
                  key={att.id}
                  href={att.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2.5 px-3 py-2 rounded-[10px] bg-[var(--bg-surface-secondary)]/85 hover:bg-[var(--bg-hover)] border border-[var(--separator)] transition-colors max-w-[280px]"
                >
                  <FileText className="w-4 h-4 text-[var(--sys-blue)] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-[var(--label-primary)] truncate">{att.name}</div>
                    <div className="text-[11px] text-[var(--label-tertiary)]">{att.sizeLabel}</div>
                  </div>
                </a>
              )
            )}
          </div>
        )}
      </div>

      {/* Hover Floating Action Bar */}
      {!editing && !message.deleted && (
        <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute right-4 -top-2.5 flex items-center gap-0.5 p-0.5 rounded-[9px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-md z-10">
          <button
            type="button"
            title="Salin teks"
            onClick={handleCopy}
            className="p-1.5 rounded-md text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[var(--sys-green)]" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            title={message.pinned ? 'Lepas pin' : 'Pin pesan'}
            onClick={() => onTogglePin(message.id)}
            className={cn(
              'p-1.5 rounded-md hover:bg-[var(--bg-hover)] cursor-pointer',
              message.pinned ? 'text-[var(--sys-orange)]' : 'text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
            )}
          >
            <Pin className="w-3.5 h-3.5" />
          </button>
          {isOwn && (
            <>
              <button
                type="button"
                title="Edit pesan"
                onClick={() => {
                  setDraft(message.content);
                  setEditing(true);
                }}
                className="p-1.5 rounded-md text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Hapus pesan"
                onClick={() => onDelete(message.id)}
                className="p-1.5 rounded-md text-[var(--label-secondary)] hover:text-[var(--sys-red)] hover:bg-[var(--sys-red)]/10 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
