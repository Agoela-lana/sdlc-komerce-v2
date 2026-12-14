import { cn } from '@/lib/utils';
import { getStatusMeta } from '@/lib/status';

export function StatusPill({
  status,
  size = 'sm',
  className,
}: {
  status?: string | null;
  size?: 'xs' | 'sm';
  className?: string;
}) {
  const meta = getStatusMeta(status);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap',
        meta.bgClass,
        meta.textClass,
        meta.borderClass,
        size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-[12px]',
        className
      )}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.dotColor }}
      />
      <span>{meta.label}</span>
    </span>
  );
}
