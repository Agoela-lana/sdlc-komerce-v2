import { useEffect, useRef, useState } from 'react';
import { Paperclip } from 'lucide-react';
import { Button, textareaClass } from '@/components/shared';
import { useToast } from '@/context/ToastContext';
import { htmlToEditableText } from '@/lib/richHtml';
import { cn } from '@/lib/utils';
import {
  autoGrowEl,
  computeSmartListContinuation,
  DESC_SLASH_ITEMS,
  keepCaretCentered,
  type DescSlashAction,
} from '@/features/tasks/shared/descriptionUtils';
import {
  DescriptionHeadingPrompt,
  DescriptionLinkPrompt,
  DescriptionSlashMenu,
} from '@/features/tasks/shared/DescriptionSlashControls';
import {
  parseDescriptionBlocks,
  removeFileTokenAtIndex,
  uploadTaskFiles,
  type LocalFileMeta,
} from './fileBlockUtils';
import { FileAttachmentGrid } from './FileAttachmentGrid';
import { InspectorDescriptionView } from './InspectorDescriptionView';

export function InspectorDescriptionSection({
  description,
  isSubtask,
  canEdit,
  resetKey,
  localFiles,
  onRegisterLocalFiles,
  onSaveDescription,
  onPreviewFile,
}: {
  description: string;
  isSubtask: boolean;
  canEdit: boolean;
  resetKey: string | number;
  localFiles: Record<string, LocalFileMeta>;
  onRegisterLocalFiles: (files: Record<string, LocalFileMeta>) => void;
  onSaveDescription: (nextDesc: string, label: string) => Promise<void>;
  onPreviewFile: (fileName: string) => void;
}) {
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(description);
  const [expanded, setExpanded] = useState(false);
  const [linkInputOpen, setLinkInputOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [headingInput, setHeadingInput] = useState<{ level: 1 | 2 | 3; text: string } | null>(null);
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const [slashActiveIdx, setSlashActiveIdx] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cursorRef = useRef<number | null>(null);

  useEffect(() => {
    setEditing(false);
    setDraft(description);
    setExpanded(false);
    setSlashMenuOpen(false);
    setLinkInputOpen(false);
    setHeadingInput(null);
  }, [resetKey]);

  useEffect(() => {
    if (!editing) return;
    const el = textareaRef.current;
    if (el) {
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
      autoGrowEl(el);
    }
  }, [editing]);

  useEffect(() => {
    if (editing) autoGrowEl(textareaRef.current);
  }, [draft, editing]);

  const parsedEdit = parseDescriptionBlocks(draft);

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

  const handleRemoveFile = async (fileIndex: number) => {
    if (editing) setDraft((prev) => removeFileTokenAtIndex(prev, fileIndex));
    else await onSaveDescription(removeFileTokenAtIndex(description, fileIndex), 'File dihapus');
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-semibold uppercase tracking-wider text-label-tertiary">
          Description
        </span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => {
            if (editing && textareaRef.current) {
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
          const selected = Array.from(e.target.files || []);
          e.target.value = '';
          if (selected.length === 0) return;

          const { meta: nextMeta, tokens: addedTokens } = await uploadTaskFiles(
            selected,
            'tasks',
            (name, msg) => toast(`Gagal upload ${name}`, 'error', msg)
          );
          if (addedTokens.length === 0) return;
          onRegisterLocalFiles(nextMeta);
          const tokenBlock = addedTokens.join(' ');

          if (editing) {
            const pos = cursorRef.current ?? draft.length;
            cursorRef.current = null;
            const before = draft.slice(0, pos).trimEnd();
            const after = draft.slice(pos).trimStart();
            const inserted = before ? `${before}\n${tokenBlock}\n` : `${tokenBlock}\n`;
            setDraft(after ? `${inserted}${after}` : inserted);
            setSlashMenuOpen(false);
            window.setTimeout(() => {
              const el = textareaRef.current;
              if (el) {
                el.focus();
                el.setSelectionRange(inserted.length, inserted.length);
              }
            }, 0);
          } else {
            const nextDesc = description.trim()
              ? `${description.trimEnd()}\n${tokenBlock}`
              : tokenBlock;
            await onSaveDescription(
              nextDesc,
              selected.length === 1
                ? `File "${selected[0].name}" ditambahkan`
                : `${selected.length} file ditambahkan`
            );
          }
        }}
      />

      {editing && canEdit ? (
        <div className="relative space-y-2">
          <textarea
            ref={textareaRef}
            rows={3}
            autoFocus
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
            placeholder={
              isSubtask
                ? 'Write subtask description… (ketik "/" untuk menu blok)'
                : 'Write task description… (ketik "/" untuk menu blok)'
            }
            className={cn(textareaClass, 'resize-none overflow-hidden min-h-[96px]')}
          />

          {slashMenuOpen && (
            <DescriptionSlashMenu
              activeIdx={slashActiveIdx}
              className="-mt-9"
              onHoverIdx={setSlashActiveIdx}
              onSelect={applySlashAction}
              onClose={() => setSlashMenuOpen(false)}
            />
          )}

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

          {parsedEdit.allFiles.length > 0 && (
            <FileAttachmentGrid
              items={parsedEdit.allFiles}
              localFiles={localFiles}
              onPreview={onPreviewFile}
              onRemove={(idx) => void handleRemoveFile(idx)}
            />
          )}

          <div className="flex items-center justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => { setSlashMenuOpen(false); setEditing(false); }}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={async () => {
                setSlashMenuOpen(false);
                await onSaveDescription(draft.trim(), 'Description updated');
                setEditing(false);
              }}
            >
              Save
            </Button>
          </div>
        </div>
      ) : (
        <InspectorDescriptionView
          description={description}
          canEdit={canEdit}
          expanded={expanded}
          localFiles={localFiles}
          onToggleExpand={() => setExpanded((v) => !v)}
          onStartEdit={() => {
            setDraft(htmlToEditableText(description));
            setSlashMenuOpen(false);
            setEditing(true);
          }}
          onPreviewFile={onPreviewFile}
          onRemoveFile={(idx) => void handleRemoveFile(idx)}
        />
      )}
    </div>
  );
}
