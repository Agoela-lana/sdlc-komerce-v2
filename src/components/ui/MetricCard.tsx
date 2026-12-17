import React from 'react';
import { cn } from '../../lib/utils';
import { AnimatedNumber, GlassSurface, ProgressBar } from '@/components/shared';

export type MetricTone = 'blue' | 'green' | 'orange' | 'red' | 'purple' | 'indigo' | 'teal' | 'neutral';

const TONE_COLOR_VAR: Record<MetricTone, string> = {
  blue: 'var(--sys-blue)',
  green: 'var(--sys-green)',
  orange: 'var(--sys-orange)',
  red: 'var(--sys-red)',
  purple: 'var(--sys-purple)',
  indigo: 'var(--sys-indigo)',
  teal: 'var(--sys-teal)',
  neutral: 'var(--label-secondary)',
};

export interface MetricCardProps {
  label: string;
  value: React.ReactNode;
  unit?: string;
  subtext?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: MetricTone;
  progress?: number;
  badge?: string;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}

export function MetricCard({
  label,
  value,
  unit,
  subtext,
  icon,
  tone = 'blue',
  progress,
  badge,
  active = false,
  onClick,
  className,
}: MetricCardProps) {
  const accent = TONE_COLOR_VAR[tone];
  const interactive = Boolean(onClick);
  const renderedValue =
    typeof value === 'number' ? (
      <AnimatedNumber value={value} decimals={Number.isInteger(value) ? 0 : 1} />
    ) : (
      value
    );

  return (
    <GlassSurface
      as={interactive ? 'button' : 'div'}
      variant="card"
      interactive={interactive}
      {...(interactive ? { type: 'button' as const, onClick } : {})}
      className={cn(
        'p-5 text-left w-full transition-transform duration-200',
        interactive && 'cursor-pointer hover:-translate-y-0.5 active:scale-[0.985]',
        active && 'border-sys-blue ring-1 ring-sys-blue/25',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 text-label-secondary">
        <span className="text-[12.5px] font-medium truncate">{label}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {badge && (
            <span
              className="px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums"
              style={{
                backgroundColor: `color-mix(in srgb, ${accent} 14%, transparent)`,
                color: accent,
              }}
            >
              {badge}
            </span>
          )}
          {icon && (
            <span
              className="w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: `color-mix(in srgb, ${accent} 14%, transparent)`,
                borderColor: `color-mix(in srgb, ${accent} 24%, transparent)`,
                color: accent,
              }}
            >
              {icon}
            </span>
          )}
        </div>
      </div>

      <div className="mt-1.5 flex items-baseline gap-1.5">
        <span className="text-[28px] font-semibold tabular-nums text-label-primary leading-tight">
          {renderedValue}
        </span>
        {unit && (
          <span className="text-[12.5px] font-medium text-label-secondary tabular-nums">
            {unit}
          </span>
        )}
      </div>

      {typeof progress === 'number' && (
        <ProgressBar className="mt-2.5" value={progress} color={accent} />
      )}

      {subtext && (
        <p className="text-[12px] text-label-tertiary mt-1.5 leading-snug line-clamp-2">
          {subtext}
        </p>
      )}
    </GlassSurface>
  );
}
