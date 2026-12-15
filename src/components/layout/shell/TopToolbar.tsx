import { Menu, Plus, Search } from 'lucide-react';
import { Button, GlassSurface } from '@/components/shared';
import { NotificationCenter } from '../notifications/NotificationCenter';

export function TopToolbar({
  pageTitle,
  activeProductName,
  showNewTaskButton,
  onOpenMobileMenu,
  onOpenPalette,
  onOpenTask,
  onCreateTask,
}: {
  pageTitle: string;
  activeProductName?: string;
  showNewTaskButton: boolean;
  onOpenMobileMenu: () => void;
  onOpenPalette: () => void;
  onOpenTask: (taskId: number) => void;
  onCreateTask: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 pt-2.5 px-4 lg:px-6 pb-1 shrink-0">
      <GlassSurface
        variant="toolbar"
        className="h-[50px] bg-surface/92 backdrop-blur-md px-4 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open menu"
            className="lg:hidden p-1.5 rounded-lg text-label-secondary hover:bg-hover"
          >
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="text-[15px] font-semibold text-label-primary font-display truncate">
            {pageTitle}
          </h1>
          {activeProductName && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[12px] text-label-secondary">
              <span>/</span>
              <span className="font-medium text-label-primary">{activeProductName}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Search tasks"
            onClick={onOpenPalette}
            className="flex items-center gap-2 h-8.5 px-3 rounded-[10px] bg-surface-secondary hover:bg-surface-tertiary border border-separator text-[12.5px] text-label-secondary transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Search tasks…</span>
            <kbd className="hidden sm:inline font-mono-code text-[10.5px] px-1.5 py-0.2 rounded bg-surface text-label-tertiary border border-separator">
              ⌘K
            </kbd>
          </button>

          <NotificationCenter onOpenTask={onOpenTask} />

          {showNewTaskButton && (
            <Button size="sm" aria-label="New Task" onClick={onCreateTask}>
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Task</span>
            </Button>
          )}
        </div>
      </GlassSurface>
    </header>
  );
}
