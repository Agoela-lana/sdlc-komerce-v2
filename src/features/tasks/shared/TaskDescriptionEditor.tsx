import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Paperclip } from 'lucide-react';
import { Button, textareaClass } from '@/components/shared';
import { useToast } from '@/context/ToastContext';
import { uploadTaskFiles } from '@/features/tasks/inspector/fileBlockUtils';
import { cn } from '@/lib/utils';
import {
  autoGrowEl,
  computeSmartListContinuation,
  DESC_SLASH_ITEMS,
  keepCaretCentered,
  renderTaskDescription,
  type DescSlashAction,
} from './descriptionUtils';
import {
  DescriptionHeadingPrompt,
  DescriptionLinkPrompt,
  DescriptionSlashMenu,
} from './DescriptionSlashControls';

export function TaskDescriptionEditor({
  value,
  onSave,
  onDraftChange,
  resetKey,
}: {
  value: string;
  onSave: (nextValue: string) => Promise<void> | void;
  onDraftChange?: (draft: string, isEditing: boolean) => void;
  resetKey?: string | number;
}) {
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [expanded, setExpanded] = useState(false);
  const [linkInputOpen, setLinkInputOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [headingInput, setHeadingInput] = useState<{ level: 1 | 2 | 3; text: string } | null>(null);
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const [slashActiveIdx, setSlashActiveIdx] = useState(0);
  const [saving, setSaving] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cursorRef = useRef<number | null>(null);

  useEffect(() => {
    setEditing(false);
    setDraft(value);
    setExpanded(false);
    setLinkInputOpen(false);
    setLinkUrl('');
    setHeadingInput(null);
    setSlashMenuOpen(false);
    setSlashActiveIdx(0);
  }, [resetKey]);

  useEffect(() => {
    onDraftChange?.(draft, editing);
  }, [draft, editing, onDraftChange]);

  useEffect(() => {
    if (editing) autoGrowEl(textareaRef.current);
  }, [draft, editing]);

  const enterEdit = () => {
    setDraft(value);
    setEditing(true);
    window.setTimeout(() => {
      const ta = textareaRef.current;
      if (ta) {
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
        autoGrowEl(ta);
      }
    }, 0);
  };

  const applySlashAction = (action: DescSlashAction) => {
    const el = textareaRef.current;
    const cursor = el?.selectionStart ?? draft.length;
    const before = draft.slice(0, cursor).replace(/\/$/, '');
    const after = draft.slice(cursor);
    setSlashMenuOpen(false);
    setSlashActiveIdx(0);

    if (action === 'file') {
      cursorRef.current = before.length;
      setDraft(`${before}${after}`);
      fileInputRef.current?.click();
      return;
    }
    if (action === 'link') {
      cursorRef.current = before.length;
      setDraft(`${before}${after}`);
      setLinkUrl('');
      setLinkInputOpen(true);
      return;
    }
    if (action === 'h1' || action === 'h2' || action === 'h3') {
      cursorRef.current = before.length;
      setDraft(`${before}${after}`);
      setHeadingInput({ level: action === 'h1' ? 1 : action === 'h2' ? 2 : 3, text: '' });
      return;
    }

    const needsLead = before.length > 0 && !before.endsWith('\n');
    const snippet =
      action === 'bullet'
        ? `${needsLead ? '\n' : ''}• `
        : action === 'number'
          ? `${needsLead ? '\n' : ''}1. `
          : `${needsLead ? '\n' : ''}---\n`;

    setDraft(`${before}${snippet}${after}`);
    window.setTimeout(() => {
      const ta = textareaRef.current;
      if (ta) {
        ta.focus();
        const nextCursor = before.length + snippet.length;
        ta.setSelectionRange(nextCursor, nextCursor);
        autoGrowEl(ta);
      }
    }, 0);
  };

  const insertLink = () => {
    const raw = linkUrl.trim();
    if (!raw) return;
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const pos = cursorRef.current ?? draft.length;
    const before = draft.slice(0, pos);
    const after = draft.slice(pos);
    const spacer = before && !before.endsWith(' ') && !before.endsWith('\n') ? ' ' : '';
    setDraft(`${before}${spacer}${normalized} ${after}`);
    setLinkInputOpen(false);
    setLinkUrl('');
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const commitHeading = () => {
    if (headingInput?.text.trim()) {
      const prefix = '#'.repeat(headingInput.level);
      const pos = cursorRef.current ?? draft.length;
      const before = draft.slice(0, pos);
      const after = draft.slice(pos);
      const lead = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
      const trail = after.length > 0 && !after.startsWith('\n') ? '\n' : '';
      setDraft(`${before}${lead}${prefix} ${headingInput.text.trim()}${trail}${after}`);
    }
    setHeadingInput(null);
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const lineCount = value.split('\n').length;

  return (
    <div className="relative space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-semibold uppercase tracking-wider text-label-tertiary">
          Description
        </span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => {
            if (!editing) {
              setDraft(value);
              setEditing(true);
              cursorRef.current = value.length;
            } else if (textareaRef.current) {
              cursorRef.current = textareaRef.current.selectionStart ?? draft.length;
            }
            fileInputRef.current?.click();
          }}
        >
          <Paperclip className="w-3.5 h-3.5" /> Add File
        </Button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={async (e) => {
          const files = Array.from(e.target.files || []);
          e.target.value = '';
          if (files.length === 0) return;
          const { tokens: uploadedTokens } = await uploadTaskFiles(files, 'tasks', (name, msg) =>
            toast(`Gagal upload ${name}`, 'error', msg)
          );
          if (uploadedTokens.length === 0) return;
          const tokens = uploadedTokens.join(' ');
          const baseText = editing ? draft : value;
          const pos = cursorRef.current ?? baseText.length;
          cursorRef.current = null;
          const before = baseText.slice(0, pos).trimEnd();
          const after = baseText.slice(pos).trimStart();
          const inserted = before ? `${before}\n${tokens}\n` : `${tokens}\n`;
          setDraft(after ? `${inserted}${after}` : inserted);
          setEditing(true);
          window.setTimeout(() => {
            const ta = textareaRef.current;
            if (ta) {
              ta.focus();
              ta.setSelectionRange(inserted.length, inserted.length);
              autoGrowEl(ta);
            }
          }, 0);
        }}
      />

      {editing ? (
        <div className="space-y-2">
          <textarea
            ref={textareaRef}
            rows={3}
            value={draft}
            onChange={(e) => {
              const val = e.target.value;
              const cursor = e.target.selectionStart ?? val.length;
              setDraft(val);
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
                  setSlashActiveIdx((p) => (p + 1) % DESC_SLASH_ITEMS.length);
                  return;
                }
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setSlashActiveIdx((p) => (p - 1 + DESC_SLASH_ITEMS.length) % DESC_SLASH_ITEMS.length);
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
              if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey) {
                const el = e.currentTarget;
                const result = computeSmartListContinuation(
                  draft,
                  el.selectionStart ?? draft.length,
                  el.selectionEnd ?? draft.length
                );
                if (result) {
                  e.preventDefault();
                  setDraft(result.nextVal);
                  window.setTimeout(() => {
                    el.setSelectionRange(result.nextPos, result.nextPos);
                    autoGrowEl(el);
                  }, 0);
                }
              }
            }}
            placeholder='Add description… (ketik "/" untuk menu blok)'
            className={cn(textareaClass, 'resize-none overflow-hidden min-h-[96px]')}
          />

          {headingInput && (
            <DescriptionHeadingPrompt
              heading={headingInput}
              onChange={(text) => setHeadingInput((p) => (p ? { ...p, text } : null))}
              onCommit={commitHeading}
              onCancel={() => {
                setHeadingInput(null);
                window.setTimeout(() => textareaRef.current?.focus(), 0);
              }}
            />
          )}

          {linkInputOpen && (
            <DescriptionLinkPrompt
              url={linkUrl}
              onChange={setLinkUrl}
              onInsert={insertLink}
              onCancel={() => setLinkInputOpen(false)}
            />
          )}

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setSlashMenuOpen(false);
                setDraft(value);
                setEditing(false);
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              loading={saving}
              onClick={async () => {
                setSlashMenuOpen(false);
                setSaving(true);
                try {
                  await onSave(draft.trim());
                  setEditing(false);
                } finally {
                  setSaving(false);
                }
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
            onClick={enterEdit}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                enterEdit();
              }
            }}
            className={cn(
              'relative min-h-[44px] py-1.5 rounded-[10px] hover:bg-hover/60 transition-colors cursor-text break-words text-[13.5px]',
              !expanded && lineCount > 5 && 'max-h-[120px] overflow-hidden'
            )}
          >
            {value.trim() ? (
              <div className="text-label-primary">{renderTaskDescription(value)}</div>
            ) : (
              <span className="text-label-tertiary">
                Add description… (klik untuk menulis)
              </span>
            )}
            {!expanded && lineCount > 5 && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-surface to-transparent" />
            )}
          </div>
          {lineCount > 5 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-sys-blue hover:underline cursor-pointer"
            >
              {expanded ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" /> Sembunyikan
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" /> Tampilkan semua ({lineCount} baris)
                </>
              )}
            </button>
          )}
        </div>
      )}

      {slashMenuOpen && (
        <DescriptionSlashMenu
          activeIdx={slashActiveIdx}
          className="mt-1"
          onHoverIdx={setSlashActiveIdx}
          onSelect={applySlashAction}
          onClose={() => setSlashMenuOpen(false)}
        />
      )}
    </div>
  );
}
