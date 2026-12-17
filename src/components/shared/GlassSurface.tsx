import React from 'react';
import { cn } from '@/lib/utils';

export type GlassSurfaceVariant =
  | 'card'
  | 'panel'
  | 'sidebar'
  | 'toolbar'
  | 'elevated'
  | 'pill';

const VARIANT_CLASSES: Record<GlassSurfaceVariant, string> = {
  card: 'apple-card',
  panel: 'glass-panel rounded-[20px]',
  sidebar: 'glass-sidebar rounded-[20px] border border-separator',
  toolbar: 'glass-toolbar rounded-[16px] border border-separator',
  elevated: 'glass-panel rounded-[20px]',
  pill: 'bg-surface-secondary border border-separator rounded-full backdrop-blur-md',
};

export type GlassSurfaceProps<T extends React.ElementType = 'div'> = {
  as?: T;
  variant?: GlassSurfaceVariant;
  interactive?: boolean;
  className?: string;
  children?: React.ReactNode;
} & Omit<React.ComponentPropsWithoutRef<T>, 'as' | 'className' | 'children'>;

/**
 * Global reusable surface primitive.
 * Automatically renders as solid Apple HIG / Bento surfaces in Light & Dark modes,
 * and as frosted Liquid Glass with specular borders in Liquid Glass modes.
 */
export function GlassSurface<T extends React.ElementType = 'div'>({
  as,
  variant = 'card',
  interactive = false,
  className,
  children,
  ...rest
}: GlassSurfaceProps<T>) {
  const Component = as || 'div';

  return (
    <Component
      className={cn(
        VARIANT_CLASSES[variant],
        interactive &&
          'transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-sys-blue/45 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sys-blue/40',
        className
      )}
      {...rest}
    >
      {children}
    </Component>
  );
}
