import React, { createContext, useCallback, useContext } from 'react';
import { GooeyToaster, gooeyToast } from 'goey-toast';
import 'goey-toast/styles.css';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastContextValue {
  toast: (title: string, variant?: ToastVariant, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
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

  return (
    <ToastContext.Provider value={{ toast }}>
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
