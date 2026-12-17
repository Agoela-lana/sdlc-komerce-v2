import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { useToast } from './ToastContext';

export interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  immediate?: boolean;
  onConfirm?: () => void | Promise<void>;
  onUndo?: () => void;
}

interface ConfirmContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const { scheduleUndoableDelete } = useToast();
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [loading, setLoading] = useState(false);
  const resolverRef = useRef<((confirmed: boolean) => void) | null>(null);

  const settle = useCallback((confirmed: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setOpen(false);
    setLoading(false);
    resolve?.(confirmed);
  }, []);

  const confirm = useCallback((nextOptions: ConfirmOptions): Promise<boolean> => {
    if (resolverRef.current) {
      resolverRef.current(false);
      resolverRef.current = null;
    }
    setLoading(false);
    setOptions(nextOptions);
    setOpen(true);
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open && !loading) {
        settle(false);
      }
    },
    [loading, settle]
  );

  const handleConfirm = useCallback(async () => {
    if (!options || loading) return;
    if (!options.onConfirm) {
      settle(true);
      return;
    }
    if (options.destructive && !options.immediate) {
      const commitFn = options.onConfirm;
      const undoFn = options.onUndo;
      const cleanTitle = options.title.replace(/\?$/, '');
      settle(true);
      scheduleUndoableDelete({
        title: cleanTitle,
        description: 'Penghapusan diproses dalam 10 detik. Klik Undo untuk mengembalikan data.',
        durationMs: 10_000,
        onCommit: commitFn,
        onUndo: undoFn,
      });
      return;
    }
    setLoading(true);
    try {
      await options.onConfirm();
      settle(true);
    } catch {
      settle(false);
    }
  }, [options, loading, settle, scheduleUndoableDelete]);

  const contextValue = useMemo(() => ({ confirm }), [confirm]);

  return (
    <ConfirmContext.Provider value={contextValue}>
      {children}
      <ConfirmDialog
        open={open}
        onOpenChange={handleOpenChange}
        title={options?.title ?? ''}
        description={options?.description ?? ''}
        confirmLabel={options?.confirmLabel ?? 'Konfirmasi'}
        cancelLabel={options?.cancelLabel ?? 'Batal'}
        destructive={options?.destructive ?? false}
        loading={loading}
        onConfirm={handleConfirm}
      />
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used inside ConfirmProvider');
  return ctx.confirm;
}
