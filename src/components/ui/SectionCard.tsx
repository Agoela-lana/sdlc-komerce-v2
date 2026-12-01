import React from 'react';
import { cn } from '../../lib/utils';

export interface SectionCardProps {
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  noPadding?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function SectionCard({
  title,
  subtitle,
  headerRight,
  footer,
  noPadding = false,
  children,
  className,
}: SectionCardProps) {
  return (
    <section className={cn('apple-card flex flex-col', className)}>
      <div className="px-5 py-4 border-b border-[var(--separator)] flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-[var(--label-primary)] leading-snug">
            {title}
          </h3>
          {subtitle && (
            <p className="text-[12.5px] text-[var(--label-secondary)] mt-0.5 leading-snug">
              {subtitle}
            </p>
          )}
        </div>
        {headerRight && <div className="flex items-center gap-2 shrink-0">{headerRight}</div>}
      </div>

      <div className={cn(noPadding ? '' : 'p-5', 'flex-1')}>{children}</div>

      {footer && (
        <div className="px-5 py-3 border-t border-[var(--separator)] bg-[var(--bg-surface-secondary)]/40">
          {footer}
        </div>
      )}
    </section>
  );
}
