import React, { useLayoutEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  maxVisible,
  minVisible,
  hideZeroInVisible = false,
  promoteActiveFromOverflow = true,
  showZeroBadge = false,
  overflowPlacement = 'bottom',
  className,
}: {
  options: { value: T; label: string; icon?: React.ReactNode; badge?: number }[];
  value: T;
  onChange: (val: T) => void;
  size?: 'sm' | 'md';
  maxVisible?: number;
  minVisible?: number;
  hideZeroInVisible?: boolean;
  promoteActiveFromOverflow?: boolean;
  showZeroBadge?: boolean;
  overflowPlacement?: 'bottom' | 'top';
  className?: string;
}) {
  const [overflowOpen, setOverflowOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const overflowBtnRef = useRef<HTMLButtonElement>(null);
  const [indicatorStyle, setIndicatorStyle] = useState<{
    left: number;
    width: number;
    opacity: number;
  }>({ left: 0, width: 0, opacity: 0 });

  let visibleOptions = options;
  let overflowOptions: typeof options = [];

  if (typeof maxVisible === 'number') {
    const effectiveMax = Math.max(maxVisible, minVisible ?? 0);
    const primary = hideZeroInVisible
      ? options.filter((o, idx) => idx === 0 || o.value === value || (o.badge ?? 0) > 0)
      : options;
    const secondary = hideZeroInVisible
      ? options.filter((o, idx) => idx !== 0 && o.value !== value && (o.badge ?? 0) === 0)
      : [];

    if (primary.length > effectiveMax) {
      const sliced = primary.slice(0, effectiveMax);
      const restPrimary = primary.slice(effectiveMax);
      const activeIdxInRest = promoteActiveFromOverflow
        ? restPrimary.findIndex((o) => o.value === value)
        : -1;

      if (activeIdxInRest >= 0 && sliced.length > 0) {
        const promoted = restPrimary[activeIdxInRest];
        const displaced = sliced[sliced.length - 1];
        visibleOptions = [...sliced.slice(0, -1), promoted];
        overflowOptions = [
          displaced,
          ...restPrimary.filter((_, idx) => idx !== activeIdxInRest),
          ...secondary,
        ];
      } else {
        visibleOptions = sliced;
        overflowOptions = [...restPrimary, ...secondary];
      }
    } else {
      const targetMin = Math.min(minVisible ?? 0, effectiveMax, options.length);
      if (hideZeroInVisible && primary.length < targetMin && secondary.length > 0) {
        const needed = targetMin - primary.length;
        const promoted = secondary.slice(0, needed);
        const remainingSecondary = secondary.slice(needed);
        const visibleSet = new Set([...primary, ...promoted].map((o) => o.value));
        visibleOptions = options.filter((o) => visibleSet.has(o.value));
        overflowOptions = remainingSecondary;
      } else {
        visibleOptions = primary;
        overflowOptions = secondary;
      }
    }
  }

  const hasOverflow = overflowOptions.length > 0;
  const activeInOverflow = overflowOptions.find((o) => o.value === value);
  const visibleSignature = visibleOptions.map((o) => `${o.value}:${o.badge ?? ''}`).join('|');

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const targetEl = activeInOverflow ? overflowBtnRef.current : tabRefs.current[value];
      if (!targetEl) {
        setIndicatorStyle((prev) => ({ ...prev, opacity: 0 }));
        return;
      }
      setIndicatorStyle({
        left: targetEl.offsetLeft,
        width: targetEl.offsetWidth,
        opacity: 1,
      });
    };

    updateIndicator();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateIndicator);
    ro.observe(container);
    return () => ro.disconnect();
  }, [value, activeInOverflow, maxVisible, visibleSignature, size]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      className={cn(
        'relative inline-flex items-center p-0.5 rounded-[10px] bg-surface-secondary border border-separator',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="absolute top-0.5 bottom-0.5 rounded-[8px] bg-surface shadow-xs pointer-events-none transition-[left,width,opacity] duration-250 ease-out"
        style={{
          left: `${indicatorStyle.left}px`,
          width: `${indicatorStyle.width}px`,
          opacity: indicatorStyle.opacity,
        }}
      />

      {visibleOptions.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              tabRefs.current[opt.value] = el;
            }}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => {
              onChange(opt.value);
              setOverflowOpen(false);
            }}
            className={cn(
              'relative z-10 inline-flex items-center gap-1.5 font-medium rounded-[8px] transition-colors duration-150 cursor-pointer whitespace-nowrap',
              size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3 py-1.5 text-[13px]',
              active
                ? 'text-label-primary'
                : 'text-label-secondary hover:text-label-primary'
            )}
          >
            {opt.icon}
            <span>{opt.label}</span>
            {typeof opt.badge === 'number' && (showZeroBadge || opt.badge > 0) && (
              <span
                className={cn(
                  'px-1.5 py-0.2 rounded-full text-[11px] font-semibold tabular-nums',
                  active
                    ? 'bg-sys-blue/15 text-sys-blue'
                    : opt.badge === 0
                      ? 'bg-surface-tertiary text-label-tertiary'
                      : 'bg-surface-tertiary text-label-secondary'
                )}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}

      {hasOverflow && (
        <Popover open={overflowOpen} onOpenChange={setOverflowOpen}>
          <PopoverTrigger asChild>
            <button
              ref={overflowBtnRef}
              type="button"
              className={cn(
                'relative z-10 inline-flex items-center gap-1 font-medium rounded-[8px] transition-colors duration-150 cursor-pointer whitespace-nowrap tabular-nums',
                size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3 py-1.5 text-[13px]',
                activeInOverflow || overflowOpen
                  ? 'text-label-primary'
                  : 'text-label-secondary hover:text-label-primary'
              )}
            >
              <span>+{overflowOptions.length}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            side={overflowPlacement}
            className="min-w-[190px] max-h-[184px] overflow-y-auto py-1.5 px-0"
          >
            {overflowOptions.map((opt) => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOverflowOpen(false);
                  }}
                  className={cn(
                    'w-full px-3.5 py-2 text-left text-[13px] flex items-center justify-between gap-3 transition-colors cursor-pointer',
                    active
                      ? 'bg-active text-sys-blue font-medium'
                      : 'text-label-primary hover:bg-hover'
                  )}
                >
                  <span className="flex items-center gap-2 truncate">
                    {opt.icon}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {typeof opt.badge === 'number' && (showZeroBadge || opt.badge > 0) && (
                      <span
                        className={cn(
                          'px-1.5 py-0.2 rounded-full text-[11px] font-semibold tabular-nums bg-surface-secondary',
                          opt.badge === 0
                            ? 'text-label-tertiary'
                            : 'text-label-secondary'
                        )}
                      >
                        {opt.badge}
                      </span>
                    )}
                    {active && <Check className="w-3.5 h-3.5 text-sys-blue" />}
                  </span>
                </button>
              );
            })}
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
