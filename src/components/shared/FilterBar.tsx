import React from 'react';
import { cn } from '@/lib/utils';

export function FilterBar({
  left,
  right,
  children,
  className,
}: {
  left?: React.ReactNode;
  right?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'apple-card p-3 flex flex-wrap items-center justify-between gap-3',
        className
      )}
    >
      {children ?? (
        <>
          <div className="flex flex-wrap items-center gap-2.5">{left}</div>
          {right && <div className="flex flex-wrap items-center gap-2.5">{right}</div>}
        </>
      )}
    </div>
  );
}
