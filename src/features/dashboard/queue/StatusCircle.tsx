import { Check } from 'lucide-react';
import { getStatusMeta } from '@/lib/status';

export function StatusCircle({ status, size = 14 }: { status: string; size?: number }) {
  const key = (status || 'backlog').toLowerCase().trim();
  const meta = getStatusMeta(status);
  const isNotStarted = key === 'backlog' || key === 'design request';
  const isDone = key === 'live' || key === 'completed' || key === 'complete task';

  if (isNotStarted) {
    return (
      <span
        style={{ width: size, height: size, borderColor: meta.dotColor }}
        className="inline-block rounded-full border-[1.75px] border-dashed shrink-0"
      />
    );
  }
  if (isDone) {
    return (
      <span
        style={{ width: size, height: size, backgroundColor: meta.dotColor }}
        className="inline-flex items-center justify-center rounded-full text-white shrink-0"
      >
        <Check className="w-2.5 h-2.5 stroke-[3]" />
      </span>
    );
  }
  return (
    <span
      style={{
        width: size,
        height: size,
        backgroundColor: meta.dotColor,
        boxShadow: `0 0 0 2px ${meta.dotColor}28`,
      }}
      className="inline-block rounded-full shrink-0"
    />
  );
}
