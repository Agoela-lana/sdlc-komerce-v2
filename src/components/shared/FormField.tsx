import React from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export function FormField({
  label,
  htmlFor,
  required,
  helper,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  helper?: string;
  error?: string | null;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-1', className)}>
      <Label htmlFor={htmlFor}>
        {label}
        {required && <span className="text-sys-red ml-0.5">*</span>}
      </Label>
      {children}
      {error ? (
        <p className="text-[11.5px] text-sys-red">{error}</p>
      ) : (
        helper && <p className="text-[11.5px] text-label-tertiary">{helper}</p>
      )}
    </div>
  );
}
