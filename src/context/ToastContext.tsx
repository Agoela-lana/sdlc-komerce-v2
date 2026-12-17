import React, { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { GooeyToaster, gooeyToast } from 'goey-toast';
import 'goey-toast/styles.css';

type ToastVariant = 'success' | 'error' | 'info';

export interface UndoableDeleteOptions {
  title: string;
  description?: string;
  durationMs?: number;
  onCommit: () => Promise<void> | void;
  onUndo?: () => void;
}

interface ToastContextValue {
  toast: (title: string, variant?: ToastVariant, description?: string) => void;
  scheduleUndoableDelete: (options: UndoableDeleteOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const DEFAULT_UNDO_COOLDOWN_MS = 10_000;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const pendingTimersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const timers = pendingTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const toast = useCallback((title: string, variant: ToastVariant = 'info', description?: string) => {
    const opts = description ? { description } : undefined;
    if (variant === 'success') {
      gooeyToast.success(title, opts);
    } else if (variant === 'error') {
      gooeyToast.error(title, opts);
    } else {
      gooeyToast.info(title, opts);
    }
  }, []);

  const scheduleUndoableDelete = useCallback((options: UndoableDeleteOptions) => {
    const durationMs = options.durationMs ?? DEFAULT_UNDO_COOLDOWN_MS;
    const seconds = Math.max(1, Math.round(durationMs / 1000));
    const toastId = `undo-delete-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    let settled = false;

    const timerId = window.setTimeout(async () => {
      pendingTimersRef.current.delete(toastId);
      if (settled) return;
      settled = true;
      try {
        await options.onCommit();
      } catch (err) {
        gooeyToast.error('Gagal menghapus data', {
          description: err instanceof Error ? err.message : undefined,
        });
      }
    }, durationMs);

    pendingTimersRef.current.set(toastId, timerId);

    gooeyToast.info(options.title, {
      id: toastId,
      duration: durationMs,
      timing: { displayDuration: durationMs },
      description:
        options.description ||
        `Data akan dihapus permanen dalam ${seconds} detik. Klik Undo untuk mengembalikan.`,
      action: {
        label: `Undo (${seconds}s)`,
        successLabel: 'Data dikembalikan',
        onClick: () => {
          if (settled) return;
          settled = true;
          const activeTimer = pendingTimersRef.current.get(toastId);
          if (activeTimer !== undefined) {
            window.clearTimeout(activeTimer);
            pendingTimersRef.current.delete(toastId);
          }
          options.onUndo?.();
          gooeyToast.success('Data dikembalikan', {
            description: `${options.title} batal dihapus.`,
          });
        },
      },
    });
  }, []);

  return (
    <ToastContext.Provider value={{ toast, scheduleUndoableDelete }}>
      {children}
      <GooeyToaster position="bottom-right" preset="bouncy" />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
