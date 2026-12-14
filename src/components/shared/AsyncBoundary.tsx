import React from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SkeletonTransition } from './SkeletonTransition';

export function AsyncBoundary({
  loading,
  error,
  onRetry,
  skeleton,
  empty,
  emptyState,
  children,
}: {
  loading: boolean;
  error?: string | null;
  onRetry?: () => void;
  skeleton: React.ReactNode;
  empty?: boolean;
  emptyState?: React.ReactNode;
  children: React.ReactNode;
}) {
  if (error && !loading) {
    return (
      <div className="apple-card p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-sys-red mx-auto" />
        <p className="text-[13.5px] text-label-secondary">{error}</p>
        {onRetry && (
          <Button size="sm" variant="secondary" onClick={onRetry}>
            Try Again
          </Button>
        )}
      </div>
    );
  }

  return (
    <SkeletonTransition loading={loading} skeleton={skeleton}>
      {empty && emptyState ? emptyState : children}
    </SkeletonTransition>
  );
}
