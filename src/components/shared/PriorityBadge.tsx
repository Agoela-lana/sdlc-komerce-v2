import { Flag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getPriorityMeta } from '@/lib/status';

export function PriorityBadge({ priority }: { priority?: string | null }) {
  const meta = getPriorityMeta(priority);
  if (!priority) {
    return <span className="text-[12px] text-label-tertiary">—</span>;
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11.5px] font-medium whitespace-nowrap',
        meta.bgClass
      )}
    >
      <Flag className="w-3 h-3" style={{ color: meta.color }} />
      <span>{meta.label}</span>
    </span>
  );
}
