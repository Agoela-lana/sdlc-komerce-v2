import { ArrowLeft, ChevronDown, ChevronUp, CircleDot, CornerDownRight, Layers, X } from 'lucide-react';
import { StatusPill } from '@/components/shared';
import type { SubtaskResponse, TaskResponse } from '@/types';

export function InspectorTopBar({
  task,
  activeSubtask,
  currentStatus,
  navState,
  onClearSubtask,
  onClose,
}: {
  task: TaskResponse | null;
  activeSubtask: SubtaskResponse | null;
  currentStatus: string;
  navState: {
    canUp: boolean;
    canDown: boolean;
    onUp: () => void;
    onDown: () => void;
    labelUp: string;
    labelDown: string;
  };
  onClearSubtask: () => void;
  onClose: () => void;
}) {
  return (
    <div className="px-4 py-3 border-b border-separator flex items-center justify-between gap-3 shrink-0 bg-surface">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="inline-flex items-center rounded-lg border border-separator bg-surface-secondary/60 p-0.5 shrink-0">
          <button
            type="button"
            aria-label={navState.labelUp}
            title={navState.labelUp}
            disabled={!navState.canUp}
            onClick={navState.onUp}
            className="w-6 h-6 rounded-md flex items-center justify-center text-label-secondary hover:bg-surface hover:text-label-primary disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label={navState.labelDown}
            title={navState.labelDown}
            disabled={!navState.canDown}
            onClick={navState.onDown}
            className="w-6 h-6 rounded-md flex items-center justify-center text-label-secondary hover:bg-surface hover:text-label-primary disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2 min-w-0 text-[12.5px] text-label-secondary">
          <Layers className="w-3.5 h-3.5 text-sys-blue shrink-0" />
          <span className="truncate font-medium">{task?.product_name || 'Workspace'}</span>
          <span>/</span>
          {task && <StatusPill status={currentStatus} size="xs" />}
          {activeSubtask ? (
            <>
              <span>/</span>
              <button
                type="button"
                onClick={onClearSubtask}
                className="font-mono-code text-[12px] text-label-tertiary hover:text-sys-blue cursor-pointer truncate"
              >
                {task?.task_code}
              </button>
              <span>/</span>
              <span className="font-mono-code text-[12px] font-semibold text-label-primary shrink-0">
                {activeSubtask.subtask_code}
              </span>
            </>
          ) : (
            task?.task_code && (
              <>
                <span>/</span>
                <span className="font-mono-code text-[12px] font-semibold text-label-primary shrink-0">
                  {task.task_code}
                </span>
              </>
            )
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Close drawer"
        className="w-7 h-7 rounded-full bg-surface-secondary hover:bg-surface-tertiary flex items-center justify-center text-label-secondary cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function InspectorTitleHeader({
  task,
  activeSubtask,
  onClearSubtask,
}: {
  task: TaskResponse;
  activeSubtask: SubtaskResponse | null;
  onClearSubtask: () => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {activeSubtask ? (
          <>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-sys-indigo/14 text-sys-indigo border border-sys-indigo/25">
              <CornerDownRight className="w-3 h-3" /> Subtask
            </span>
            <span className="font-mono-code text-[12px] font-semibold text-label-tertiary">
              {activeSubtask.subtask_code}
            </span>
            <button
              type="button"
              onClick={onClearSubtask}
              className="inline-flex items-center gap-1 text-[12px] text-label-secondary hover:text-sys-blue cursor-pointer ml-1"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Subtask of {task.title}</span>
            </button>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-surface-secondary border border-separator text-label-secondary">
              <CircleDot className="w-3 h-3 text-sys-blue" /> Task
            </span>
            <span className="font-mono-code text-[12px] font-semibold text-label-tertiary">
              {task.task_code}
            </span>
          </>
        )}
      </div>

      <h2 className="text-[21px] font-semibold text-label-primary font-display leading-snug">
        {activeSubtask ? activeSubtask.title : task.title}
      </h2>
    </div>
  );
}
