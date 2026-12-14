import * as React from 'react';
import { cn } from '@/lib/utils';

export const inputClass =
  'w-full h-9.5 px-3 rounded-[10px] bg-surface-secondary border border-separator text-[13.5px] text-label-primary placeholder:text-label-tertiary focus:outline-none focus:border-sys-blue focus:ring-2 focus:ring-sys-blue/20 transition-all';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = 'text', ...props }, ref) => (
    <input ref={ref} type={type} className={cn(inputClass, className)} {...props} />
  )
);
Input.displayName = 'Input';
