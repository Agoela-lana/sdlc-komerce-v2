import { useState } from 'react';
import { Layers } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/shared';
import { getStatusMeta } from '@/lib/status';
import { cn } from '@/lib/utils';
import type { TaskQueueItem } from './queue/types';

export function PickExistingTaskPopover({
  targetStatus,
  staffScopedTasks,
  onMoveTask,
}: {
  targetStatus: string;
  staffScopedTasks: TaskQueueItem[];
  onMoveTask: (taskId: number, status: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const movableTasks = staffScopedTasks.filter(
    (t) => (t.status || '').toLowerCase().trim() !== targetStatus.toLowerCase().trim()
  );
  const q = search.trim().toLowerCase();
  const filteredMovable = q
    ? movableTasks.filter(
        (t) =>
          (t.taskCode || '').toLowerCase().includes(q) ||
          (t.title || '').toLowerCase().includes(q) ||
          (t.productName || '').toLowerCase().includes(q)
      )
    : movableTasks;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setSearch('');
      }}
    >
      <PopoverTrigger asChild>
        <Button type="button" variant="secondary" size="sm" disabled={movableTasks.length === 0}>
          <Layers className="w-3.5 h-3.5" />
          <span>
            {movableTasks.length > 0 ? 'Ambil Task yang Ada' : 'Belum Ada Task Tersedia'}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="center"
        sideOffset={8}
        className="w-[300px] sm:w-[330px] p-2 rounded-[14px] text-left"
      >
        <div className="px-1.5 pb-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-label-tertiary mb-1.5">
            Pindahkan ke {getStatusMeta(targetStatus).label}
          </p>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode atau judul task..."
            autoFocus
            className="w-full px-2.5 py-1.5 text-[12px] rounded-lg bg-surface-secondary border border-separator text-label-primary placeholder:text-label-tertiary focus:outline-none focus:ring-2 focus:ring-sys-blue/30"
          />
        </div>

        <div className="max-h-48 overflow-y-auto divide-y divide-separator/60">
          {filteredMovable.length === 0 ? (
            <div className="py-5 px-3 text-center text-[12px] text-label-tertiary">
              Task tidak ditemukan.
            </div>
          ) : (
            filteredMovable.map((t) => {
              const stMeta = getStatusMeta(t.status);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={async () => {
                    setOpen(false);
                    await onMoveTask(t.id, targetStatus);
                  }}
                  className="w-full px-2 py-2 rounded-lg hover:bg-hover transition-colors flex items-start justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {t.taskCode && (
                        <span className="text-[11px] font-semibold text-sys-blue tabular-nums shrink-0">
                          #{t.taskCode}
                        </span>
                      )}
                      {t.productName && (
                        <span className="text-[10.5px] text-label-tertiary truncate">
                          {t.productName}
                        </span>
                      )}
                    </div>
                    <p className="text-[12.5px] font-medium text-label-primary truncate mt-0.5">
                      {t.title}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10.5px] font-medium shrink-0 mt-0.5',
                      stMeta.bgClass,
                      stMeta.textClass
                    )}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: stMeta.dotColor }}
                    />
                    {stMeta.label}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
