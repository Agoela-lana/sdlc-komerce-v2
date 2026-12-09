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
  variant?: 'default' | 'folder';
  tabIcon?: React.ReactNode;
  tabDot?: boolean;
}

export function SectionCard({
  title,
  subtitle,
  headerRight,
  footer,
  noPadding = false,
  children,
  className,
  variant = 'default',
  tabIcon,
  tabDot = false,
}: SectionCardProps) {
  if (variant === 'folder') {
    return (
      <section className={cn('flex flex-col', className)}>
        {/* Folder Tab Row */}
        <div className="flex items-end justify-between gap-3">
          <div className="flex items-end min-w-0">
            <div className="relative z-10 -mb-px inline-flex items-center gap-2 px-4.5 py-2.5 rounded-t-[18px] bg-[var(--bg-surface)] border-t border-l border-r border-[var(--separator)] min-w-0">
              {tabIcon && <span className="shrink-0 flex items-center">{tabIcon}</span>}
              <h3 className="text-[14.5px] font-semibold text-[var(--label-primary)] leading-snug truncate">
                {title}
              </h3>
              {tabDot && (
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full bg-[var(--accent-amber)] shrink-0"
                />
              )}
            </div>

            {/* Smooth curved step-down from folder tab into card top border */}
            <svg
              aria-hidden="true"
              viewBox="0 0 18 18"
              className="w-[18px] h-[18px] -ml-px -mb-px shrink-0 relative z-10 pointer-events-none"
              fill="none"
            >
              <path
                d="M0 0 C0 10, 8 18, 18 18 L0 18 Z"
                fill="var(--bg-surface)"
              />
              <path
                d="M0.5 0 C0.5 9.8, 8.2 17.5, 18 17.5"
                stroke="var(--separator)"
                strokeWidth="1"
              />
            </svg>
          </div>

          {(subtitle || headerRight) && (
            <div className="flex items-center gap-2.5 pb-2 pr-1 min-w-0">
              {subtitle && (
                <p className="hidden xl:block text-[12px] text-[var(--label-tertiary)] truncate">
                  {subtitle}
                </p>
              )}
              {headerRight && <div className="flex items-center gap-2 shrink-0">{headerRight}</div>}
            </div>
          )}
        </div>

        {/* Folder Body */}
        <div className="flex-1 flex flex-col bg-[var(--bg-surface)] border border-[var(--separator)] rounded-b-[20px] rounded-tr-[20px]">
          {subtitle && (
            <div className="xl:hidden px-5 pt-3 pb-1 text-[12px] text-[var(--label-tertiary)] leading-snug">
              {subtitle}
            </div>
          )}
          <div className={cn(noPadding ? '' : 'p-5', 'flex-1')}>{children}</div>

          {footer && (
            <div className="px-5 py-3 border-t border-[var(--separator)] bg-[var(--bg-surface-secondary)]/40">
              {footer}
            </div>
          )}
        </div>
      </section>
    );
  }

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
