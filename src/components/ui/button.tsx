import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sys-blue/50 disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none',
  {
    variants: {
      variant: {
        primary:
          'bg-sys-blue text-white hover:bg-sys-blue-hover dark:bg-accent-amber dark:text-[#111214] dark:hover:bg-accent-amber-deep shadow-xs active:scale-[0.98]',
        default:
          'bg-sys-blue text-white hover:bg-sys-blue-hover dark:bg-accent-amber dark:text-[#111214] dark:hover:bg-accent-amber-deep shadow-xs active:scale-[0.98]',
        secondary:
          'bg-surface-secondary text-label-primary hover:bg-surface-tertiary border border-separator',
        outline:
          'bg-transparent text-label-primary border border-separator-strong hover:bg-hover',
        ghost:
          'bg-transparent text-label-secondary hover:text-label-primary hover:bg-hover',
        destructive:
          'bg-sys-red/12 text-sys-red hover:bg-sys-red hover:text-white',
        link: 'text-sys-blue underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-8 px-3 text-[12.5px] rounded-[9px]',
        md: 'h-9 px-3.5 text-[13.5px] rounded-[10px]',
        lg: 'h-11 px-5 text-[14.5px] rounded-[12px]',
        icon: 'h-9 w-9 rounded-[10px]',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={disabled || loading}
        {...props}
      >
        {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        {children}
      </Comp>
    );
  }
);
Button.displayName = 'Button';
