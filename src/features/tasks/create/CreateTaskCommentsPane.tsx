import { useState } from 'react';
import { Send, X } from 'lucide-react';
import { Button, SegmentedControl } from '@/components/shared';

export interface DraftComment {
  id: number;
  content: string;
}

export function CreateTaskCommentsPane({
  draftComments,
  onAddComment,
  onRemoveComment,
}: {
  draftComments: DraftComment[];
  onAddComment: (content: string) => void;
  onRemoveComment: (id: number) => void;
}) {
  const [rightTab, setRightTab] = useState<'comments' | 'activity'>('comments');
  const [commentInput, setCommentInput] = useState('');

  const submitComment = () => {
    const trimmed = commentInput.trim();
    if (!trimmed) return;
    onAddComment(trimmed);
    setCommentInput('');
  };

  return (
    <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-separator bg-surface-secondary/30 flex flex-col min-h-0">
      <div className="px-4 py-2.5 border-b border-separator flex items-center justify-between gap-2 shrink-0">
        <SegmentedControl
          size="sm"
          value={rightTab}
          onChange={setRightTab}
          options={[
            { value: 'comments', label: 'Comments', badge: draftComments.length },
            { value: 'activity', label: 'Activity', badge: 0 },
          ]}
        />
        <span className="text-[11px] text-label-tertiary">Draft</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {rightTab === 'comments' ? (
          draftComments.length === 0 ? (
            <p className="text-[12.5px] text-label-tertiary text-center py-8">
              Belum ada komentar.
            </p>
          ) : (
            draftComments.map((c) => (
              <div
                key={c.id}
                className="p-3 rounded-xl bg-surface border border-separator flex items-start justify-between gap-2"
              >
                <p className="text-[12.5px] text-label-secondary whitespace-pre-wrap break-words">
                  {c.content}
                </p>
                <button
                  type="button"
                  onClick={() => onRemoveComment(c.id)}
                  className="text-label-tertiary hover:text-sys-red cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )
        ) : (
          <p className="text-[12.5px] text-label-tertiary text-center py-8">
            Log aktivitas akan tercatat setelah task dibuat.
          </p>
        )}
      </div>

      <div className="p-3 border-t border-separator bg-surface shrink-0">
        <div className="rounded-[14px] border border-separator bg-surface-secondary/45 focus-within:border-sys-blue transition-colors overflow-hidden">
          <textarea
            rows={2}
            value={commentInput}
            onChange={(e) => setCommentInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submitComment();
              }
            }}
            placeholder="Write an initial comment…"
            className="w-full px-3 pt-2.5 pb-1.5 bg-transparent text-[13px] text-label-primary placeholder:text-label-tertiary resize-none focus:outline-none"
          />
          <div className="px-2 pb-2 flex items-center justify-end">
            <Button
              type="button"
              size="sm"
              disabled={!commentInput.trim()}
              onClick={submitComment}
              aria-label="Add draft comment"
            >
              <Send className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </aside>
  );
}
