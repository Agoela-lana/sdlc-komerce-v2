import { cn } from '@/lib/utils';

export function ProgressBar({
  value,
  color = 'var(--sys-blue)',
  className,
}: {
  value: number;
  color?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        'h-1.5 w-full rounded-full bg-surface-tertiary overflow-hidden',
        className
      )}
    >
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </div>
  );
}
