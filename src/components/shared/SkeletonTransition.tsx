import React from 'react';
import { cn } from '@/lib/utils';

export function SkeletonTransition({
  loading,
  skeleton,
  children,
  className,
}: {
  loading: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  if (loading) {
    return <div className={className}>{skeleton}</div>;
  }
  return <div className={cn('animate-page-enter', className)}>{children}</div>;
}
