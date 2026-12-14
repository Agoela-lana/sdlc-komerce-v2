import React from 'react';
import { cn } from '../../lib/utils';

export type BannerTone = 'info' | 'success' | 'warning' | 'danger';

const TONE_CLASSES: Record<BannerTone, { container: string; icon: string }> = {
  info: {
    container: 'bg-sys-blue/8 border-sys-blue/25',
    icon: 'text-sys-blue bg-sys-blue/14',
  },
  success: {
    container: 'bg-sys-green/8 border-sys-green/25',
    icon: 'text-sys-green bg-sys-green/14',
  },
  warning: {
    container: 'bg-sys-orange/8 border-sys-orange/25',
    icon: 'text-sys-orange bg-sys-orange/14',
  },
  danger: {
    container: 'bg-sys-red/8 border-sys-red/25',
    icon: 'text-sys-red bg-sys-red/14',
  },
};

export interface ActionBannerProps {
  tone?: BannerTone;
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function ActionBanner({
  tone = 'info',
  icon,
  title,
  description,
  action,
  className,
}: ActionBannerProps) {
  const styles = TONE_CLASSES[tone];
  return (
    <div
      className={cn(
        'rounded-[16px] border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3',
        styles.container,
        className
      )}
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center shrink-0', styles.icon)}>
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-[13.5px] font-semibold text-label-primary leading-snug">
            {title}
          </p>
          {description && (
            <p className="text-[12.5px] text-label-secondary mt-0.5 leading-snug">
              {description}
            </p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  );
}
