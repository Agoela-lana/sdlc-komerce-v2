import React from 'react';
import { cn } from '@/lib/utils';

export function EmptyState({
  icon,
  illustration,
  title,
  description,
  action,
  borderless = false,
}: {
  icon?: React.ReactNode;
  illustration?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  borderless?: boolean;
}) {
  return (
    <div
      className={cn(
        'py-12 px-6 flex flex-col items-center text-center',
        !borderless && 'apple-card'
      )}
    >
      {illustration ? (
        <div className="mb-3">{illustration}</div>
      ) : (
        icon && (
          <div className="w-12 h-12 rounded-2xl bg-surface-secondary flex items-center justify-center text-label-secondary mb-3.5">
            {icon}
          </div>
        )
      )}
      <h3 className="text-[15px] font-semibold text-label-primary">{title}</h3>
      <p className="text-[13px] text-label-secondary max-w-sm mt-1 leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
