import * as React from 'react';
import { cn } from '@/lib/utils';

export const textareaClass =
  'w-full px-3 py-2.5 rounded-[10px] bg-surface-secondary border border-separator text-[13.5px] text-label-primary placeholder:text-label-tertiary focus:outline-none focus:border-sys-blue focus:ring-2 focus:ring-sys-blue/20 transition-all resize-y';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(textareaClass, className)} {...props} />
));
Textarea.displayName = 'Textarea';
