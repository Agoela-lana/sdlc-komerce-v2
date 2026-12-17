import React, { useEffect, useRef, useState } from 'react';
import { Paperclip, Search, Send, Smile } from 'lucide-react';
import { taskApi } from '@/services/api';
import { Avatar, Button, SegmentedControl } from '@/components/shared';
import { useToast } from '@/context/ToastContext';
import { cn, formatDate } from '@/lib/utils';
import type { TaskActivityResponse, TaskSprintResponse, UserResponse } from '@/types';
import { extractUrls, uploadTaskFiles, type LocalFileMeta } from './fileBlockUtils';
import { CommentCard } from './CommentCard';
import { InspectorSprintsSection } from './InspectorSprintsSection';

const COMMENT_EMOJIS = [
  '👍', '🔥', '🎉', '✅', '❤️', '😂', '🚀', '👀',
  '🙌', '💡', '⚠️', '🐛', '📌', '🎯', '💯', '🙏',
] as const;

export function InspectorCommentsPane({
  createdAt,
  sprints,
  onSelectSprint,
  scopedActivities,
  users,
  busy,
  localFiles,
  onRegisterLocalFiles,
  onPreviewFile,
  onPostComment,
  onUpdateActivities,
}: {
  createdAt?: string;
  sprints?: TaskSprintResponse[];
  onSelectSprint?: (sprint: TaskSprintResponse) => void;
  scopedActivities: TaskActivityResponse[];
  users: UserResponse[];
  busy: boolean;
  localFiles: Record<string, LocalFileMeta>;
  onRegisterLocalFiles: (files: Record<string, LocalFileMeta>) => void;
  onPreviewFile: (fileName: string) => void;
  onPostComment: (content: string) => Promise<boolean | void>;
  onUpdateActivities?: (updater: (prev: TaskActivityResponse[]) => TaskActivityResponse[]) => void;
}) {
  const { toast } = useToast();
  const [rightTab, setRightTab] = useState<'comments' | 'activity'>('comments');
  const [newComment, setNewComment] = useState('');
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionSearch, setMentionSearch] = useState('');
  const [slashOpen, setSlashOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [linkPreviews, setLinkPreviews] = useState<Record<string, { url: string; title: string }>>(
    {}
  );

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cursorRef = useRef<number | null>(null);
  const fetchedUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    const uniqueUrls = Array.from(
      new Set(scopedActivities.flatMap((a) => extractUrls(a.content || '')))
    );
    const missing = uniqueUrls.filter((u) => !fetchedUrlsRef.current.has(u));
    if (missing.length === 0) return;

    missing.slice(0, 8).forEach((u) => {
      fetchedUrlsRef.current.add(u);
      taskApi
        .linkPreview(u)
        .then((res) => {
          if (!cancelled) setLinkPreviews((prev) => ({ ...prev, [u]: res }));
        })
        .catch(() => {
          if (!cancelled) setLinkPreviews((prev) => ({ ...prev, [u]: { url: u, title: '' } }));
        });
    });

    return () => {
      cancelled = true;
    };
  }, [scopedActivities]);

  const comments = scopedActivities.filter((a) => (a.activity_type || 'comment') === 'comment');
  const logs = scopedActivities.filter((a) => a.activity_type && a.activity_type !== 'comment');
  const tabItems = rightTab === 'comments' ? comments : logs;

  const triggerSlashFile = () => {
    const el = inputRef.current;
    const cursor = el?.selectionStart ?? newComment.length;
    const before = newComment.slice(0, cursor).replace(/\/$/, '');
    const after = newComment.slice(cursor);
    cursorRef.current = before.length;
    setNewComment(`${before}${after}`);
    setSlashOpen(false);
    fileInputRef.current?.click();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setMentionOpen(false);
    setSlashOpen(false);
    setEmojiOpen(false);
    const body = newComment.trim();
    const ok = await onPostComment(body);
    if (ok !== false) {
      setNewComment('');
    }
  };

  return (
    <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-separator bg-surface-secondary/30 flex flex-col min-h-0">
      {sprints !== undefined && (
        <InspectorSprintsSection sprints={sprints} onSelectSprint={onSelectSprint} />
      )}

      <div className="px-4 py-2.5 border-b border-separator flex items-center justify-between gap-2 shrink-0">
        <SegmentedControl
          size="sm"
          value={rightTab}
          onChange={setRightTab}
          options={[
            { value: 'comments', label: 'Comments', badge: comments.length },
            { value: 'activity', label: 'Activity', badge: logs.length },
          ]}
        />
        <span className="text-[11px] text-label-tertiary hidden sm:inline">
          {formatDate(createdAt)}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {tabItems.length === 0 ? (
          <p className="text-[12.5px] text-label-tertiary text-center py-8">
            {rightTab === 'comments' ? 'Belum ada komentar.' : 'Belum ada log aktivitas.'}
          </p>
        ) : (
          tabItems.map((a) => (
            <CommentCard
              key={a.id}
              activity={a}
              localFiles={localFiles}
              linkPreviews={linkPreviews}
              onPreviewFile={onPreviewFile}
            />
          ))
        )}
      </div>

      {/* Comment Composer */}
      <div className="relative p-3 border-t border-separator bg-surface shrink-0">
        {mentionOpen && (
          <div className="absolute left-3 right-3 bottom-full mb-1.5 z-40 rounded-[14px] bg-surface border border-separator shadow-xl p-2 space-y-1.5">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-label-tertiary absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                value={mentionSearch}
                onChange={(e) => setMentionSearch(e.target.value)}
                placeholder="Cari member untuk mention…"
                className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-surface-secondary border border-separator text-[12px] text-label-primary focus:outline-none focus:border-sys-blue"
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
                      setNewComment(
                        replaced.includes(`@${u.name}`) ? replaced : `${newComment}@${u.name} `
                      );
                      setMentionOpen(false);
                      setMentionSearch('');
                      inputRef.current?.focus();
                    }}
                    className="w-full px-2 py-1.5 rounded-lg text-left flex items-center gap-2 hover:bg-hover cursor-pointer"
                  >
                    <Avatar name={u.name} src={u.profile_picture} size="xs" />
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-medium text-label-primary truncate leading-tight">
                        {u.name}
                      </p>
                      <p className="text-[10.5px] text-label-tertiary truncate">
                        {u.role_name}
                      </p>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        )}

        {slashOpen && (
          <div className="absolute left-3 bottom-full mb-1.5 z-40 w-[200px] rounded-[12px] bg-surface border border-separator shadow-xl p-1">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={triggerSlashFile}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] text-label-primary bg-hover hover:bg-active flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2 font-medium">
                <Paperclip className="w-3.5 h-3.5 text-sys-blue" />
                <span>Add file</span>
              </span>
              <span className="text-[10.5px] font-mono-code px-1.5 py-0.5 rounded bg-surface border border-separator text-label-tertiary">
                ↵
              </span>
            </button>
          </div>
        )}

        {emojiOpen && (
          <div className="absolute left-3 bottom-full mb-1.5 z-40 w-[240px] rounded-[14px] bg-surface border border-separator shadow-xl p-2">
            <div className="grid grid-cols-8 gap-1">
              {COMMENT_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    const el = inputRef.current;
                    const pos = el?.selectionStart ?? newComment.length;
                    setNewComment(`${newComment.slice(0, pos)}${emoji}${newComment.slice(pos)}`);
                    setEmojiOpen(false);
                    window.setTimeout(() => {
                      if (el) {
                        el.focus();
                        el.setSelectionRange(pos + emoji.length, pos + emoji.length);
                      }
                    }, 0);
                  }}
                  className="w-7 h-7 rounded-lg hover:bg-hover flex items-center justify-center text-[15px] cursor-pointer transition-transform hover:scale-110"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={async (e) => {
            const selected = Array.from(e.target.files || []);
            e.target.value = '';
            if (selected.length === 0) return;
            const { meta: nextMeta, tokens } = await uploadTaskFiles(
              selected,
              'comments',
              (name, msg) => toast(`Gagal upload ${name}`, 'error', msg)
            );
            if (tokens.length === 0) return;
            onRegisterLocalFiles(nextMeta);
            const tokenBlock = tokens.join(' ');
            const pos = cursorRef.current ?? newComment.length;
            cursorRef.current = null;
            const before = newComment.slice(0, pos).trimEnd();
            const after = newComment.slice(pos).trimStart();
            const inserted = before ? `${before}\n${tokenBlock}\n` : `${tokenBlock}\n`;
            setNewComment(after ? `${inserted}${after}` : inserted);
            setSlashOpen(false);
            window.setTimeout(() => {
              const el = inputRef.current;
              if (el) {
                el.focus();
                el.setSelectionRange(inserted.length, inserted.length);
              }
            }, 0);
          }}
        />

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-[14px] border border-separator bg-surface-secondary/45 focus-within:border-sys-blue transition-colors overflow-hidden"
        >
          <textarea
            ref={inputRef}
            rows={2}
            value={newComment}
            onChange={(e) => {
              const val = e.target.value;
              const cursor = e.target.selectionStart ?? val.length;
              setNewComment(val);
              const beforeCursor = val.slice(0, cursor);
              setSlashOpen(/(?:^|\s)\/$/.test(beforeCursor));
              const m = beforeCursor.match(/@([^\s@]*)$/);
              if (m) {
                setMentionOpen(true);
                setMentionSearch(m[1] || '');
              } else {
                setMentionOpen(false);
              }
            }}
            onKeyDown={(e) => {
              if (slashOpen && e.key === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                triggerSlashFile();
                return;
              }
              if (e.key === 'Escape' && (slashOpen || emojiOpen || mentionOpen)) {
                e.preventDefault();
                e.stopPropagation();
                setSlashOpen(false);
                setEmojiOpen(false);
                setMentionOpen(false);
                return;
              }
              if (e.key === 'Enter' && !e.shiftKey && !mentionOpen) {
                e.preventDefault();
                if (newComment.trim()) e.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Write a comment… (@ mention, / add file)"
            className="w-full px-3 pt-2.5 pb-1.5 bg-transparent text-[13px] text-label-primary placeholder:text-label-tertiary resize-none focus:outline-none"
          />

          <div className="px-2 pb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Add file to comment"
                title="Add file (/)"
                onClick={() => {
                  if (inputRef.current) {
                    cursorRef.current = inputRef.current.selectionStart ?? newComment.length;
                  }
                  setEmojiOpen(false);
                  fileInputRef.current?.click();
                }}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-label-tertiary hover:text-label-primary hover:bg-hover cursor-pointer transition-colors"
              >
                <Paperclip className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Add emoji"
                title="Add emoji"
                onClick={() => {
                  setSlashOpen(false);
                  setEmojiOpen((v) => !v);
                }}
                className={cn(
                  'w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors',
                  emojiOpen
                    ? 'bg-active text-sys-blue'
                    : 'text-label-tertiary hover:text-label-primary hover:bg-hover'
                )}
              >
                <Smile className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10.5px] text-label-quaternary hidden sm:inline">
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
}
