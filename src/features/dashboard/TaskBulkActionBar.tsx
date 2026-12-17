import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, CheckCircle2, Layers, Trash2, Users, X } from 'lucide-react';
import { MOTION_SPRING } from '@/config';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Avatar } from '@/components/shared';
import { useConfirm } from '@/context/ConfirmContext';
import { DEFAULT_TASK_STATUSES, UIUX_TASK_STATUSES, getStatusMeta } from '@/lib/status';
import { cn } from '@/lib/utils';
import type { ProductResponse, UserResponse } from '@/types';
import type { DashboardTaskPatch } from './useDashboardActions';

export interface SelectedEntry {
  taskId: number;
  subtaskId?: number;
}

export function parseSelectedRowKeys(selectedRowKeys: Record<string, boolean>): SelectedEntry[] {
  return Object.entries(selectedRowKeys)
    .filter(([, checked]) => checked)
    .map(([key]) => {
      if (key.startsWith('sub-')) {
        const [, tid, sid] = key.split('-');
        return { taskId: Number(tid), subtaskId: Number(sid) };
      }
      return { taskId: Number(key.replace('task-', '')), subtaskId: undefined };
    })
    .filter((e) => !Number.isNaN(e.taskId));
}

export function TaskBulkActionBar({
  selectedRowKeys,
  isUiUxRoom,
  users,
  products,
  onClearSelection,
  onBulkUpdate,
  onBulkDelete,
}: {
  selectedRowKeys: Record<string, boolean>;
  isUiUxRoom: boolean;
  users: UserResponse[];
  products: ProductResponse[];
  onClearSelection: () => void;
  onBulkUpdate: (entries: SelectedEntry[], patch: DashboardTaskPatch) => Promise<void>;
  onBulkDelete: (entries: SelectedEntry[]) => Promise<void>;
}) {
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [openMenu, setOpenMenu] = useState<null | 'status' | 'assignees' | 'date' | 'product'>(null);

  const selectedEntries = parseSelectedRowKeys(selectedRowKeys);
  const moveStatuses = isUiUxRoom ? [...UIUX_TASK_STATUSES] : [...DEFAULT_TASK_STATUSES];

  const applyBulk = async (patch: DashboardTaskPatch) => {
    setBusy(true);
    setOpenMenu(null);
    try {
      await onBulkUpdate(selectedEntries, patch);
      onClearSelection();
    } finally {
      setBusy(false);
    }
  };

  const handleRequestDelete = async () => {
    setOpenMenu(null);
    await confirm({
      title: 'Hapus Task Terpilih?',
      description: `Apakah kamu yakin ingin menghapus ${selectedEntries.length} item yang dipilih? Tindakan ini tidak dapat dibatalkan.`,
      confirmLabel: 'Hapus',
      destructive: true,
      onConfirm: async () => {
        setBusy(true);
        try {
          await onBulkDelete(selectedEntries);
          onClearSelection();
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const triggerBtnClass = (active: boolean) =>
    cn(
      'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap',
      active ? 'bg-white/15 text-white' : 'text-[#D0D2D6] hover:bg-white/10 hover:text-white'
    );

  return (
    <>
      {createPortal(
        <AnimatePresence>
          {selectedEntries.length > 0 && (
            <motion.div
              key="bulk-action-dock"
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.96 }}
              transition={MOTION_SPRING.dock}
              className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[80] max-w-[calc(100vw-24px)]"
            >
              <div className="relative flex flex-wrap sm:flex-nowrap items-center gap-1.5 px-3 py-2 rounded-[16px] bg-[#18191C] text-[#F2F3F5] border border-white/[0.12] shadow-2xl">
            {/* Selected count */}
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-[10px] bg-white/[0.08] text-[12.5px] font-medium whitespace-nowrap">
              <span className="tabular-nums">
                {selectedEntries.length} {selectedEntries.length === 1 ? 'Task' : 'Tasks'} selected
              </span>
              <button
                type="button"
                onClick={onClearSelection}
                aria-label="Clear selection"
                className="p-0.5 rounded hover:bg-white/15 text-[#9A9CA2] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="hidden sm:block w-px h-5 bg-white/12 mx-1" />

            {/* Status */}
            <Popover
              open={openMenu === 'status'}
              onOpenChange={(v) => setOpenMenu(v ? 'status' : null)}
            >
              <PopoverTrigger asChild>
                <button type="button" disabled={busy} className={triggerBtnClass(openMenu === 'status')}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Status</span>
                </button>
              </PopoverTrigger>
              <PopoverContent side="top" align="start" sideOffset={10} className="w-[210px] max-h-[176px] overflow-y-auto p-1.5 rounded-[14px] space-y-0.5 z-[90]">
                {moveStatuses.map((st) => {
                  const meta = getStatusMeta(st);
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => void applyBulk({ status: st })}
                      className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] hover:bg-hover flex items-center gap-2 cursor-pointer"
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: meta.dotColor }}
                      />
                      <span className="truncate">{meta.label}</span>
                    </button>
                  );
                })}
              </PopoverContent>
            </Popover>

            {/* Assignees */}
            <Popover
              open={openMenu === 'assignees'}
              onOpenChange={(v) => setOpenMenu(v ? 'assignees' : null)}
            >
              <PopoverTrigger asChild>
                <button type="button" disabled={busy} className={triggerBtnClass(openMenu === 'assignees')}>
                  <Users className="w-3.5 h-3.5" />
                  <span>Assignees</span>
                </button>
              </PopoverTrigger>
              <PopoverContent side="top" align="start" sideOffset={10} className="w-[220px] max-h-[176px] overflow-y-auto p-1.5 rounded-[14px] space-y-0.5 z-[90]">
                {users.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => void applyBulk({ assigneeIds: [u.id] })}
                    className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] hover:bg-hover flex items-center gap-2 cursor-pointer"
                  >
                    <Avatar name={u.name} src={u.profile_picture} size="xs" />
                    <span className="truncate">{u.name}</span>
                  </button>
                ))}
              </PopoverContent>
            </Popover>

            {/* Date */}
            <Popover
              open={openMenu === 'date'}
              onOpenChange={(v) => setOpenMenu(v ? 'date' : null)}
            >
              <PopoverTrigger asChild>
                <button type="button" disabled={busy} className={triggerBtnClass(openMenu === 'date')}>
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Date</span>
                </button>
              </PopoverTrigger>
              <PopoverContent side="top" align="start" sideOffset={10} className="w-[220px] p-2.5 rounded-[14px] space-y-2 z-[90]">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-label-tertiary">
                  Set Due Date
                </div>
                <input
                  type="date"
                  onChange={(e) => {
                    if (e.target.value) void applyBulk({ due_date: e.target.value });
                  }}
                  className="w-full h-8 px-2.5 rounded-lg bg-surface-secondary border border-separator text-[12.5px] text-label-primary"
                />
                <button
                  type="button"
                  onClick={() => void applyBulk({ due_date: null })}
                  className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12px] text-label-secondary hover:bg-hover cursor-pointer"
                >
                  Clear due date
                </button>
              </PopoverContent>
            </Popover>

            {/* Product */}
            <Popover
              open={openMenu === 'product'}
              onOpenChange={(v) => setOpenMenu(v ? 'product' : null)}
            >
              <PopoverTrigger asChild>
                <button type="button" disabled={busy} className={triggerBtnClass(openMenu === 'product')}>
                  <Layers className="w-3.5 h-3.5" />
                  <span>Product</span>
                </button>
              </PopoverTrigger>
              <PopoverContent side="top" align="end" sideOffset={10} className="w-[220px] max-h-[176px] overflow-y-auto p-1.5 rounded-[14px] space-y-0.5 z-[90]">
                {products.map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => void applyBulk({ product_id: prod.id })}
                    className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] hover:bg-hover truncate cursor-pointer"
                  >
                    {prod.name}
                  </button>
                ))}
              </PopoverContent>
            </Popover>

            <div className="hidden sm:block w-px h-5 bg-white/12 mx-0.5" />

            {/* Delete */}
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRequestDelete()}
              title="Delete selected"
              aria-label="Delete selected"
              className="inline-flex items-center justify-center w-8 h-8 rounded-[10px] text-[#FF6961] hover:bg-[#FF453A]/15 cursor-pointer transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
