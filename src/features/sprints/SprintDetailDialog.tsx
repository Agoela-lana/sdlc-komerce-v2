import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { Button, SheetModal, StatusPill, labelClass, textareaClass } from '@/components/shared';
import { queryKeys } from '@/lib/queryKeys';
import { formatShortDate } from '@/lib/utils';
import type { InternalSprintResponse } from '@/types';
import { SprintDocsSection } from './SprintDocsSection';

export function SprintDetailDialog({
  sprint,
  closing,
  onClose,
  onSync,
  onCloseSprint,
  onOpenTask,
}: {
  sprint: InternalSprintResponse | null;
  closing: boolean;
  onClose: () => void;
  onSync: (id: number) => void;
  onCloseSprint: (id: number, notes: string) => void;
  onOpenTask: (taskId: number) => void;
}) {
  const queryClient = useQueryClient();
  const [closeNotes, setCloseNotes] = useState('');
  const lastSprintRef = useRef<InternalSprintResponse | null>(null);
  if (sprint) lastSprintRef.current = sprint;
  const displaySprint = sprint ?? lastSprintRef.current;

  useEffect(() => {
    if (sprint) setCloseNotes(sprint.close_notes || '');
  }, [sprint]);

  return (
    <SheetModal
      open={Boolean(sprint)}
      onClose={onClose}
      title={displaySprint?.title || ''}
      subtitle={
        displaySprint
          ? `${displaySprint.product_name} · ${formatShortDate(displaySprint.start_date)} – ${formatShortDate(displaySprint.end_date)}`
          : ''
      }
      maxWidth="max-w-2xl"
    >
      {displaySprint && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusPill status={displaySprint.status} />
            <Button size="sm" variant="secondary" onClick={() => onSync(displaySprint.id)}>
              <RefreshCw className="w-3.5 h-3.5" /> Sync Snapshot
            </Button>
          </div>

          <div>
            <h4 className="text-[12px] font-semibold uppercase tracking-wider text-label-tertiary mb-2">
              Sprint Tasks ({displaySprint.tasks?.length || 0})
            </h4>
            {displaySprint.tasks && displaySprint.tasks.length > 0 ? (
              <div className="space-y-2">
                {displaySprint.tasks.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => {
                      onClose();
                      onOpenTask(t.task_id);
                    }}
                    className="p-3 rounded-xl bg-surface-secondary/60 border border-separator hover:border-sys-blue/40 cursor-pointer flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-code text-[11.5px] text-label-secondary">
                          {t.task_code}
                        </span>
                        <span className="text-[13.5px] font-medium truncate">{t.title}</span>
                        {t.is_revision && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sys-red">
                            <AlertTriangle className="w-3 h-3" /> Revised
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-code text-[12px] font-semibold text-sys-blue">
                        {t.total_points} pts
                      </span>
                      <StatusPill status={t.status} size="xs" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-label-secondary">
                No tasks attached to this sprint.
              </p>
            )}
          </div>

          <SprintDocsSection
            sprint={displaySprint}
            onChanged={async () => {
              await queryClient.invalidateQueries({ queryKey: queryKeys.sprints.all });
              await queryClient.invalidateQueries({
                queryKey: queryKeys.sprints.internalDetail(displaySprint.id),
              });
            }}
          />

          {displaySprint.status !== 'COMPLETED' && (
            <div className="pt-4 border-t border-separator space-y-3">
              <label className={labelClass}>Close Sprint & Freeze KPI Performance</label>
              <textarea
                rows={2}
                value={closeNotes}
                onChange={(e) => setCloseNotes(e.target.value)}
                placeholder="Optional retrospective or release notes…"
                className={textareaClass}
              />
              <Button onClick={() => onCloseSprint(displaySprint.id, closeNotes)} loading={closing}>
                <CheckCircle2 className="w-4 h-4" /> Close Sprint & Calculate KPI
              </Button>
            </div>
          )}
        </div>
      )}
    </SheetModal>
  );
}
