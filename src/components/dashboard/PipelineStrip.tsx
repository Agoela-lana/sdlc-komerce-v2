import React from 'react';
import { cn } from '../../lib/utils';
import { getStatusMeta } from '../../lib/status';

export interface PipelineStage {
  key: string;
  label: string;
  count: number;
  statusKey?: string;
  highlight?: boolean;
  helper?: string;
}

export function PipelineStrip({
  stages,
  activeKey,
  onSelect,
  className,
}: {
  stages: PipelineStage[];
  activeKey?: string | null;
  onSelect?: (key: string) => void;
  className?: string;
}) {
  return (
    <div className={cn('flex items-stretch gap-2.5 overflow-x-auto pb-1', className)}>
      {stages.map((stage) => {
        const meta = stage.statusKey ? getStatusMeta(stage.statusKey) : null;
        const active = activeKey === stage.key;
        const interactive = Boolean(onSelect);
        const Tag = interactive ? 'button' : 'div';
        const dotColor = stage.highlight ? 'var(--sys-red)' : meta?.dotColor || 'var(--sys-blue)';

        return (
          <Tag
            key={stage.key}
            type={interactive ? 'button' : undefined}
            onClick={interactive ? () => onSelect?.(stage.key) : undefined}
            className={cn(
              'min-w-[132px] flex-1 rounded-xl border px-3.5 py-3 text-left transition-all',
              active
                ? 'bg-[var(--sys-blue)]/10 border-[var(--sys-blue)] ring-1 ring-[var(--sys-blue)]/25'
                : stage.highlight && stage.count > 0
                  ? 'bg-[var(--sys-red)]/6 border-[var(--sys-red)]/25 hover:border-[var(--sys-red)]/45'
                  : 'bg-[var(--bg-surface-secondary)]/60 border-[var(--separator)] hover:border-[var(--sys-blue)]/35',
              interactive && 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sys-blue)]/40'
            )}
          >
            <div className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: dotColor }}
              />
              <span className="text-[12px] font-medium text-[var(--label-secondary)] truncate">
                {stage.label}
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-[22px] font-semibold tabular-nums text-[var(--label-primary)] leading-none">
                {stage.count}
              </span>
              {stage.helper && (
                <span className="text-[11px] text-[var(--label-tertiary)] truncate">
                  {stage.helper}
                </span>
              )}
            </div>
          </Tag>
        );
      })}
    </div>
  );
}
