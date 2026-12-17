import React from 'react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

export interface SplitInspectorDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  header?: React.ReactNode;
  leftPane: React.ReactNode;
  rightPane: React.ReactNode;
  maxWidthClassName?: string;
  leftColSpanClassName?: string;
  rightColSpanClassName?: string;
  hideRightPane?: boolean;
}

/**
 * Global reusable 2-pane split drawer built on top of the existing `Sheet` primitive.
 * Left pane displays primary entity details; right pane displays secondary/related lists
 * (e.g., Gherkin scenarios, comments, or metadata).
 */
export function SplitInspectorDrawer({
  open,
  onClose,
  title,
  description,
  header,
  leftPane,
  rightPane,
  maxWidthClassName = 'sm:max-w-[1040px]',
  leftColSpanClassName = 'lg:col-span-7',
  rightColSpanClassName = 'lg:col-span-5',
  hideRightPane = false,
}: SplitInspectorDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent
        side="right"
        className={cn(
          'w-full p-0 sm:rounded-l-[20px] flex flex-col overflow-hidden',
          maxWidthClassName
        )}
      >
        <SheetTitle className="sr-only">{title}</SheetTitle>
        <SheetDescription className="sr-only">
          {description || `${title} detail inspector`}
        </SheetDescription>

        {header && (
          <div className="px-6 py-4 border-b border-separator shrink-0 pr-12">
            {header}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0">
          <div
            className={cn(
              'flex flex-col min-h-0 overflow-y-auto p-6',
              hideRightPane ? 'lg:col-span-12' : leftColSpanClassName
            )}
          >
            {leftPane}
          </div>

          {!hideRightPane && (
            <aside
              className={cn(
                'border-t lg:border-t-0 lg:border-l border-separator bg-surface-secondary/35 flex flex-col min-h-0 overflow-y-auto p-5',
                rightColSpanClassName
              )}
            >
              {rightPane}
            </aside>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
