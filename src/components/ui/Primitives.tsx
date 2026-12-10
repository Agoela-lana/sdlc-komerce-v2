import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Calendar,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Flag,
  Loader2,
  MoreHorizontal,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { cn, getInitials } from '../../lib/utils';
import { getPriorityMeta, getStatusMeta } from '../../lib/status';

// ── Apple HIG Button ─────────────────────────────────────────────────────────
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-1.5 font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sys-blue)]/50 disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none';
  const variants = {
    primary:
      'bg-[var(--sys-blue)] text-white hover:bg-[var(--sys-blue-hover)] dark:bg-[var(--accent-amber)] dark:text-[#111214] dark:hover:bg-[var(--accent-amber-deep)] shadow-xs active:scale-[0.98]',
    secondary:
      'bg-[var(--bg-surface-secondary)] text-[var(--label-primary)] hover:bg-[var(--bg-surface-tertiary)] border border-[var(--separator)]',
    ghost:
      'bg-transparent text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)]',
    destructive:
      'bg-[var(--sys-red)]/12 text-[var(--sys-red)] hover:bg-[var(--sys-red)] hover:text-white',
  };
  const sizes = {
    sm: 'h-8 px-3 text-[12.5px] rounded-[9px]',
    md: 'h-9 px-3.5 text-[13.5px] rounded-[10px]',
    lg: 'h-11 px-5 text-[14.5px] rounded-[12px]',
  };
  return (
    <button
      className={cn(base, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
      {children}
    </button>
  );
}

// ── Apple HIG Segmented Control (with optional maxVisible +N overflow menu) ──
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  maxVisible,
  showZeroBadge = false,
  overflowPlacement = 'bottom',
  className,
}: {
  options: { value: T; label: string; icon?: React.ReactNode; badge?: number }[];
  value: T;
  onChange: (val: T) => void;
  size?: 'sm' | 'md';
  maxVisible?: number;
  showZeroBadge?: boolean;
  overflowPlacement?: 'bottom' | 'top';
  className?: string;
}) {
  const [overflowOpen, setOverflowOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; placeTop: boolean }>({
    top: 0,
    left: 0,
    placeTop: overflowPlacement === 'top',
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const overflowBtnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [indicatorStyle, setIndicatorStyle] = useState<{ left: number; width: number; opacity: number }>({
    left: 0,
    width: 0,
    opacity: 0,
  });

  useEffect(() => {
    if (!overflowOpen) return;
    const updatePos = () => {
      const btn = overflowBtnRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const placeTop = overflowPlacement === 'top' || rect.bottom + 240 > window.innerHeight;
      setMenuPos({
        top: placeTop ? rect.top - 6 : rect.bottom + 6,
        left: Math.max(8, Math.min(rect.right - 190, window.innerWidth - 198)),
        placeTop,
      });
    };
    updatePos();
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setOverflowOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOverflowOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [overflowOpen, overflowPlacement]);

  const hasOverflow = typeof maxVisible === 'number' && options.length > maxVisible;
  const visibleOptions = hasOverflow ? options.slice(0, maxVisible) : options;
  const overflowOptions = hasOverflow ? options.slice(maxVisible) : [];
  const activeInOverflow = overflowOptions.find((o) => o.value === value);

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
  }, [value, activeInOverflow, maxVisible, options.length, size]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      className={cn(
        'relative inline-flex items-center p-0.5 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)]',
        className
      )}
    >
      {/* Smooth sliding active tab indicator */}
      <div
        aria-hidden="true"
        className="absolute top-0.5 bottom-0.5 rounded-[8px] bg-[var(--bg-surface)] shadow-xs pointer-events-none transition-[left,width,opacity] duration-250 ease-out"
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
                ? 'text-[var(--label-primary)]'
                : 'text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
            )}
          >
            {opt.icon}
            <span>{opt.label}</span>
            {typeof opt.badge === 'number' && (showZeroBadge || opt.badge > 0) && (
              <span
                className={cn(
                  'px-1.5 py-0.2 rounded-full text-[11px] font-semibold tabular-nums',
                  active
                    ? 'bg-[var(--sys-blue)]/15 text-[var(--sys-blue)]'
                    : opt.badge === 0
                      ? 'bg-[var(--bg-surface-tertiary)] text-[var(--label-tertiary)]'
                      : 'bg-[var(--bg-surface-tertiary)] text-[var(--label-secondary)]'
                )}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}

      {hasOverflow && (
        <div className="relative">
          <button
            ref={overflowBtnRef}
            type="button"
            aria-haspopup="menu"
            aria-expanded={overflowOpen}
            onClick={() => setOverflowOpen((v) => !v)}
            className={cn(
              'relative z-10 inline-flex items-center gap-1 font-medium rounded-[8px] transition-colors duration-150 cursor-pointer whitespace-nowrap tabular-nums',
              size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3 py-1.5 text-[13px]',
              activeInOverflow || overflowOpen
                ? 'text-[var(--label-primary)]'
                : 'text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
            )}
          >
            <span>+{overflowOptions.length}</span>
          </button>

          {overflowOpen &&
            createPortal(
              <div
                ref={menuRef}
                role="menu"
                style={{
                  position: 'fixed',
                  top: `${menuPos.top}px`,
                  left: `${menuPos.left}px`,
                  transform: menuPos.placeTop ? 'translateY(-100%)' : undefined,
                }}
                className="z-[90] min-w-[190px] max-h-[196px] overflow-y-auto rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-xl py-1.5"
              >
                {overflowOptions.map((opt) => {
                  const active = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOverflowOpen(false);
                      }}
                      className={cn(
                        'w-full px-3.5 py-2 text-left text-[13px] flex items-center justify-between gap-3 transition-colors cursor-pointer',
                        active
                          ? 'bg-[var(--bg-active)] text-[var(--sys-blue)] font-medium'
                          : 'text-[var(--label-primary)] hover:bg-[var(--bg-hover)]'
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
                              'px-1.5 py-0.2 rounded-full text-[11px] font-semibold tabular-nums bg-[var(--bg-surface-secondary)]',
                              opt.badge === 0 ? 'text-[var(--label-tertiary)]' : 'text-[var(--label-secondary)]'
                            )}
                          >
                            {opt.badge}
                          </span>
                        )}
                        {active && <Check className="w-3.5 h-3.5 text-[var(--sys-blue)]" />}
                      </span>
                    </button>
                  );
                })}
              </div>,
              document.body
            )}
        </div>
      )}
    </div>
  );
}

// ── Semantic Status Pill (Dot + Label, never color-only) ─────────────────────
export function StatusPill({
  status,
  size = 'sm',
  className,
}: {
  status?: string | null;
  size?: 'xs' | 'sm';
  className?: string;
}) {
  const meta = getStatusMeta(status);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap',
        meta.bgClass,
        meta.textClass,
        meta.borderClass,
        size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-[12px]',
        className
      )}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.dotColor }}
      />
      <span>{meta.label}</span>
    </span>
  );
}

// ── ClickUp-style Priority Flag Badge ────────────────────────────────────────
export function PriorityBadge({ priority }: { priority?: string | null }) {
  const meta = getPriorityMeta(priority);
  if (!priority) {
    return <span className="text-[12px] text-[var(--label-tertiary)]">—</span>;
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11.5px] font-medium whitespace-nowrap',
        meta.bgClass
      )}
    >
      <Flag className="w-3 h-3" style={{ color: meta.color }} />
      <span>{meta.label}</span>
    </span>
  );
}

// ── Apple Circular KPI Gauge Ring ────────────────────────────────────────────
export function GaugeRing({
  value,
  max = 100,
  size = 76,
  strokeWidth = 7,
  color = 'var(--sys-blue)',
  label,
  sublabel,
}: {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  sublabel?: string;
}) {
  const clamped = Math.max(0, Math.min(value, max));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / max) * circ;

  return (
    <div className="inline-flex flex-col items-center gap-1.5">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--bg-surface-tertiary)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[15px] font-semibold tabular-nums text-[var(--label-primary)] leading-none">
            {label ?? `${Math.round(clamped)}`}
          </span>
          {sublabel && (
            <span className="text-[10px] text-[var(--label-tertiary)] mt-0.5">{sublabel}</span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Apple Linear Progress Indicator ──────────────────────────────────────────
export function ProgressBar({
  value,
  color = 'var(--sys-blue)',
  className,
}: {
  value: number;
  color?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={cn('h-1.5 w-full rounded-full bg-[var(--bg-surface-tertiary)] overflow-hidden', className)}>
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </div>
  );
}

// ── Avatar & Stacked Group ───────────────────────────────────────────────────
const AVATAR_GRADIENTS = [
  'bg-[#1BA958]',
  'bg-[#1C75E8]',
  'bg-[#EE8B2E]',
  'bg-[#DE429A]',
  'bg-[#6366F1]',
];

export function Avatar({
  name,
  src,
  size = 'sm',
  className,
}: {
  name?: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizes = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-7 h-7 text-[11px]',
    md: 'w-9 h-9 text-[12.5px]',
    lg: 'w-12 h-12 text-[15px]',
  };
  const hash = (name || 'A').split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const grad = AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Avatar'}
        className={cn('rounded-full object-cover ring-1 ring-[var(--separator)] shrink-0', sizes[size], className)}
      />
    );
  }
  return (
    <div
      title={name}
      className={cn(
        'rounded-full text-white font-semibold flex items-center justify-center shrink-0 select-none ring-2 ring-[var(--bg-surface)]',
        grad,
        sizes[size],
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}

// ── Apple Search Field ───────────────────────────────────────────────────────
export function SearchField({
  value,
  onChange,
  placeholder = 'Search…',
  className,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn('relative flex items-center', className)}>
      <Search className="w-4 h-4 text-[var(--label-tertiary)] absolute left-3 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-9 pl-9 pr-8 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13.5px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)] focus:ring-2 focus:ring-[var(--sys-blue)]/20 transition-all"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 text-[var(--label-tertiary)] hover:text-[var(--label-primary)] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

// ── Apple HIG Select Field (Reusable Filter / Picker) ────────────────────────
export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  group?: string;
}

export function SelectField<T extends string = string>({
  value,
  onChange,
  options,
  icon,
  ariaLabel,
  size = 'md',
  disabled = false,
  searchable,
  searchPlaceholder = 'Search…',
  className,
}: {
  value: T;
  onChange: (val: T) => void;
  options: SelectOption<T>[];
  icon?: React.ReactNode;
  ariaLabel: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const isSearchable = searchable ?? options.length > 8;
  const filteredOptions = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!isSearchable || !q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query, isSearchable]);

  const selectedOption = options.find((o) => o.value === value);
  const hasGroups = filteredOptions.some((o) => Boolean(o.group));
  const grouped = hasGroups
    ? filteredOptions.reduce<Record<string, SelectOption<T>[]>>((acc, opt) => {
        const key = opt.group || 'Other';
        if (!acc[key]) acc[key] = [];
        acc[key].push(opt);
        return acc;
      }, {})
    : null;

  const updatePosition = React.useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const estHeight = Math.min(196, options.length * 32 + 16);
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < estHeight + 12 && spaceAbove > spaceBelow;
    const minWidth = Math.max(rect.width, 168);
    const maxLeft = Math.max(12, window.innerWidth - minWidth - 12);
    const left = Math.min(Math.max(12, rect.left), maxLeft);
    setMenuStyle({
      position: 'fixed',
      zIndex: 90,
      minWidth,
      maxWidth: 'calc(100vw - 24px)',
      left,
      ...(openUp
        ? { bottom: Math.max(12, window.innerHeight - rect.top + 6) }
        : { top: Math.min(window.innerHeight - 12, rect.bottom + 6) }),
    });
  }, [options.length]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        rootRef.current &&
        !rootRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    const onResize = () => updatePosition();
    const onScroll = (e: Event) => {
      if (e.target instanceof Node && menuRef.current?.contains(e.target)) {
        return;
      }
      updatePosition();
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, updatePosition]);

  const toggleOpen = () => {
    if (disabled) return;
    if (open) {
      setOpen(false);
      return;
    }
    setQuery('');
    updatePosition();
    setOpen(true);
  };

  const renderOption = (opt: SelectOption<T>) => {
    const active = opt.value === value;
    return (
      <button
        key={opt.value}
        type="button"
        role="option"
        aria-selected={active}
        onClick={() => {
          onChange(opt.value);
          setOpen(false);
        }}
        className={cn(
          'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer transition-colors',
          active
            ? 'bg-[var(--bg-active)] text-[var(--sys-blue)] font-medium'
            : 'hover:bg-[var(--bg-hover)] text-[var(--label-primary)]'
        )}
      >
        <span className="truncate">{opt.label}</span>
        {active && <Check className="w-3.5 h-3.5 shrink-0" />}
      </button>
    );
  };

  return (
    <div ref={rootRef} data-popover-root className={cn('relative inline-flex items-center', className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={toggleOpen}
        className={cn(
          'w-full rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[var(--label-primary)] font-medium focus:outline-none focus:border-[var(--sys-blue)] focus:ring-2 focus:ring-[var(--sys-blue)]/20 transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none flex items-center justify-between gap-1.5 text-left',
          size === 'sm' ? 'h-8 text-[12.5px] pr-2.5' : 'h-9 text-[13px] pr-2.5',
          icon ? 'pl-8' : 'pl-3',
          open && 'border-[var(--sys-blue)] ring-2 ring-[var(--sys-blue)]/20'
        )}
      >
        {icon && (
          <span className="pointer-events-none absolute left-2.5 text-[var(--label-tertiary)] flex items-center">
            {icon}
          </span>
        )}
        <span className="truncate flex-1">{selectedOption?.label ?? options[0]?.label ?? ''}</span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-[var(--label-tertiary)] shrink-0 transition-transform duration-150',
            open && 'rotate-180 text-[var(--sys-blue)]'
          )}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={ariaLabel}
            style={menuStyle}
            className="rounded-[14px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl p-1.5 flex flex-col gap-1"
          >
            {isSearchable && (
              <div className="px-0.5 pt-0.5 pb-1 border-b border-[var(--separator)]/70 shrink-0">
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full h-7.5 px-2.5 rounded-[8px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)]"
                />
              </div>
            )}
            <div className="max-h-[196px] overflow-y-auto space-y-0.5">
              {filteredOptions.length === 0 ? (
                <div className="px-2.5 py-2 text-[12px] text-[var(--label-tertiary)] text-center">
                  No results
                </div>
              ) : grouped ? (
                Object.entries(grouped).map(([groupLabel, groupOpts], gIdx) => (
                  <div key={groupLabel} className={gIdx > 0 ? 'pt-1 mt-1 border-t border-[var(--separator)]/70' : ''}>
                    <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)]">
                      {groupLabel}
                    </div>
                    <div className="space-y-0.5">{groupOpts.map(renderOption)}</div>
                  </div>
                ))
              ) : (
                filteredOptions.map(renderOption)
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

// ── Apple Sheet Modal ────────────────────────────────────────────────────────
export function SheetModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setClosing(false);
      return;
    }
    if (rendered) {
      setClosing(true);
      const t = window.setTimeout(() => {
        setRendered(false);
        setClosing(false);
      }, 275);
      return () => window.clearTimeout(t);
    }
  }, [open, rendered]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!rendered) return null;

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-xs',
        closing ? 'animate-backdrop-fade-out pointer-events-none' : 'animate-backdrop-fade'
      )}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'w-full rounded-[20px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]',
          closing ? 'animate-popup-bounce-out' : 'animate-popup-bounce',
          maxWidth
        )}
      >
        <div className="px-6 py-4 border-b border-[var(--separator)] flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--label-primary)] font-display">{title}</h2>
            {subtitle && <p className="text-[12.5px] text-[var(--label-secondary)] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-7 h-7 rounded-full bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-tertiary)] flex items-center justify-center text-[var(--label-secondary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body
  );
}

// ── Helpful Empty State (Uxcel ux-empty-states core) ─────────────────────────
export function EmptyState({
  icon,
  illustration,
  title,
  description,
  action,
  borderless = false,
}: {
  icon?: React.ReactNode;
  illustration?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  borderless?: boolean;
}) {
  return (
    <div
      className={cn(
        'py-12 px-6 flex flex-col items-center text-center',
        !borderless && 'apple-card'
      )}
    >
      {illustration ? (
        <div className="mb-3">{illustration}</div>
      ) : (
        icon && (
          <div className="w-12 h-12 rounded-2xl bg-[var(--bg-surface-secondary)] flex items-center justify-center text-[var(--label-secondary)] mb-3.5">
            {icon}
          </div>
        )
      )}
      <h3 className="text-[15px] font-semibold text-[var(--label-primary)]">{title}</h3>
      <p className="text-[13px] text-[var(--label-secondary)] max-w-sm mt-1 leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// ── Sequential Skeleton Loader ───────────────────────────────────────────────
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-[var(--bg-surface-secondary)]',
        className
      )}
    />
  );
}

/**
 * Lightweight smooth appear transition from Skeleton to real content.
 */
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

// ── Form Field Helpers ───────────────────────────────────────────────────────
export const inputClass =
  'w-full h-9.5 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13.5px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)] focus:ring-2 focus:ring-[var(--sys-blue)]/20 transition-all';

export const textareaClass =
  'w-full px-3 py-2.5 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13.5px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)] focus:ring-2 focus:ring-[var(--sys-blue)]/20 transition-all resize-y';

export const labelClass = 'block text-[12.5px] font-medium text-[var(--label-secondary)] mb-1.5';

// ── ClickUp-Style Start -> Due Date Range & Recurring Picker ─────────────────
export interface TaskRecurringConfig {
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly';
  trigger: 'on_complete' | 'on_schedule' | 'when_done';
  createNewTask: boolean;
  recurForever: boolean;
  updateStatus: boolean;
  targetStatus: string;
  syncToDueDate: boolean;
}

export interface TaskDateMeta {
  startDate: string | null;
  recurring: TaskRecurringConfig | null;
}

const DATE_META_STORAGE_KEY = 'kpi_task_dates_meta_v1';

export function getTaskDateMeta(entityKey: string): TaskDateMeta {
  if (typeof window === 'undefined') return { startDate: null, recurring: null };
  try {
    const raw = window.localStorage.getItem(DATE_META_STORAGE_KEY);
    if (!raw) return { startDate: null, recurring: null };
    const map = JSON.parse(raw) as Record<string, TaskDateMeta>;
    return map[entityKey] || { startDate: null, recurring: null };
  } catch {
    return { startDate: null, recurring: null };
  }
}

export function saveTaskDateMeta(entityKey: string, next: TaskDateMeta): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(DATE_META_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, TaskDateMeta>) : {};
    map[entityKey] = next;
    window.localStorage.setItem(DATE_META_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const CALENDAR_HEADERS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

function toISODateLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseISODateLocal(iso?: string | null): Date | null {
  if (!iso) return null;
  const clean = iso.slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function addDaysLocal(base: Date, days: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

function formatDayMonthShort(iso?: string | null): string {
  const d = parseISODateLocal(iso);
  if (!d) return '';
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

const DEFAULT_RECURRING: TaskRecurringConfig = {
  enabled: false,
  frequency: 'weekly',
  trigger: 'on_complete',
  createNewTask: false,
  recurForever: true,
  updateStatus: true,
  targetStatus: 'backlog',
  syncToDueDate: false,
};

export function DateRangePicker({
  startDate,
  dueDate,
  recurring,
  statusOptions,
  variant = 'pill',
  onChange,
  onRecurringSave,
}: {
  startDate?: string | null;
  dueDate?: string | null;
  recurring?: TaskRecurringConfig | null;
  statusOptions?: { value: string; label: string }[];
  variant?: 'pill' | 'compact';
  onChange: (next: { startDate: string | null; dueDate: string | null }) => void;
  onRecurringSave?: (next: TaskRecurringConfig | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeField, setActiveField] = useState<'start' | 'due'>('start');
  const [viewMode, setViewMode] = useState<'presets' | 'recurring'>('presets');
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});

  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayISO = toISODateLocal(todayLocal);

  const [cursorMonth, setCursorMonth] = useState<Date>(() => {
    const initial = parseISODateLocal(dueDate) || parseISODateLocal(startDate) || todayLocal;
    return new Date(initial.getFullYear(), initial.getMonth(), 1);
  });

  const [recDraft, setRecDraft] = useState<TaskRecurringConfig>(() => recurring || DEFAULT_RECURRING);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        rootRef.current &&
        !rootRef.current.contains(target) &&
        (!popoverRef.current || !popoverRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (viewMode === 'recurring') {
          setViewMode('presets');
        } else {
          setOpen(false);
        }
      }
    };
    const onResize = () => setOpen(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open, viewMode]);

  const openPopoverAt = (field: 'start' | 'due') => {
    setActiveField(field);
    setViewMode('presets');
    setRecDraft(recurring || DEFAULT_RECURRING);
    const initial = parseISODateLocal(dueDate) || parseISODateLocal(startDate) || todayLocal;
    setCursorMonth(new Date(initial.getFullYear(), initial.getMonth(), 1));

    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const popWidth = Math.min(510, window.innerWidth - 24);
      const popHeight = 396;
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      const openUp = spaceBelow < popHeight && spaceAbove > spaceBelow;
      const left = Math.min(Math.max(12, rect.left), Math.max(12, window.innerWidth - popWidth - 12));
      setMenuStyle({
        position: 'fixed',
        zIndex: 75,
        width: popWidth,
        left,
        ...(openUp
          ? { bottom: Math.max(12, window.innerHeight - rect.top + 6) }
          : { top: Math.min(window.innerHeight - 12, rect.bottom + 6) }),
      });
    }
    setOpen(true);
  };

  const applySelectedDate = (iso: string) => {
    const cleanStart = startDate ? startDate.slice(0, 10) : null;
    const cleanDue = dueDate ? dueDate.slice(0, 10) : null;

    if (activeField === 'start') {
      const nextDue = cleanDue && iso <= cleanDue ? cleanDue : null;
      onChange({ startDate: iso, dueDate: nextDue });
      setActiveField('due');
    } else {
      if (cleanStart && iso < cleanStart) {
        onChange({ startDate: iso, dueDate: cleanStart });
      } else {
        onChange({ startDate: cleanStart, dueDate: iso });
      }
      setActiveField('start');
    }
    const picked = parseISODateLocal(iso);
    if (picked) setCursorMonth(new Date(picked.getFullYear(), picked.getMonth(), 1));
  };

  // Compute 8 ClickUp-style quick presets
  const dayOfWeek = todayLocal.getDay();
  const daysToSat = (6 - dayOfWeek + 7) % 7 || 7;
  const daysToMon = (8 - dayOfWeek) % 7 || 7;
  const laterDate = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const laterLabel = laterDate
    .toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })
    .toLowerCase();

  const presets = [
    { label: 'Today', sub: WEEKDAYS_SHORT[todayLocal.getDay()], iso: todayISO },
    { label: 'Later', sub: laterLabel, iso: todayISO },
    {
      label: 'Tomorrow',
      sub: WEEKDAYS_SHORT[addDaysLocal(todayLocal, 1).getDay()],
      iso: toISODateLocal(addDaysLocal(todayLocal, 1)),
    },
    {
      label: 'This weekend',
      sub: 'Sat',
      iso: toISODateLocal(addDaysLocal(todayLocal, daysToSat)),
    },
    {
      label: 'Next week',
      sub: 'Mon',
      iso: toISODateLocal(addDaysLocal(todayLocal, daysToMon)),
    },
    {
      label: 'Next weekend',
      sub: formatDayMonthShort(toISODateLocal(addDaysLocal(todayLocal, daysToSat + 7))),
      iso: toISODateLocal(addDaysLocal(todayLocal, daysToSat + 7)),
    },
    {
      label: '2 weeks',
      sub: formatDayMonthShort(toISODateLocal(addDaysLocal(todayLocal, 14))),
      iso: toISODateLocal(addDaysLocal(todayLocal, 14)),
    },
    {
      label: '4 weeks',
      sub: formatDayMonthShort(toISODateLocal(addDaysLocal(todayLocal, 28))),
      iso: toISODateLocal(addDaysLocal(todayLocal, 28)),
    },
  ];

  // Build 42-day (6x7) monthly grid
  const firstOfMonth = new Date(cursorMonth.getFullYear(), cursorMonth.getMonth(), 1);
  const gridStart = addDaysLocal(firstOfMonth, -firstOfMonth.getDay());
  const calendarDays = Array.from({ length: 42 }, (_, idx) => {
    const d = addDaysLocal(gridStart, idx);
    return {
      date: d,
      iso: toISODateLocal(d),
      inMonth: d.getMonth() === cursorMonth.getMonth(),
    };
  });

  // Compute recurring preview dates for calendar highlight
  const showRecurringPreview = viewMode === 'recurring' || Boolean(recurring?.enabled);
  const activeRec = viewMode === 'recurring' ? recDraft : recurring;
  const anchorDate =
    parseISODateLocal(dueDate) || parseISODateLocal(startDate) || todayLocal;

  const isRecurringOccurrence = (d: Date): boolean => {
    if (!showRecurringPreview || !activeRec) return false;
    const diffMs = d.getTime() - anchorDate.getTime();
    const diffDays = Math.round(diffMs / 86400000);
    if (diffDays <= 0) return false;
    switch (activeRec.frequency) {
      case 'daily':
        return true;
      case 'weekly':
        return diffDays % 7 === 0;
      case 'biweekly':
        return diffDays % 14 === 0;
      case 'monthly':
        return d.getDate() === anchorDate.getDate();
      case 'yearly':
        return d.getDate() === anchorDate.getDate() && d.getMonth() === anchorDate.getMonth();
      default:
        return false;
    }
  };

  const cleanStart = startDate ? startDate.slice(0, 10) : null;
  const cleanDue = dueDate ? dueDate.slice(0, 10) : null;

  const targetStatusOpts =
    statusOptions && statusOptions.length > 0
      ? statusOptions.map((s) => ({ value: s.value, label: `■ ${s.label.toUpperCase()}` }))
      : [
          { value: 'backlog', label: '■ BACKLOG' },
          { value: 'ready to sprint', label: '■ READY TO SPRINT' },
          { value: 'lagi dikerjain', label: '■ IN PROGRESS' },
        ];

  return (
    <div ref={rootRef} data-popover-root className="relative inline-flex items-center">
      {variant === 'compact' ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (open) setOpen(false);
            else openPopoverAt('start');
          }}
          className="px-1.5 py-1 rounded-lg hover:bg-[var(--bg-surface-secondary)] cursor-pointer text-[12px] tabular-nums text-[var(--label-secondary)] inline-flex items-center gap-1"
        >
          {cleanStart && cleanDue ? (
            <span className="truncate">
              {formatDayMonthShort(cleanStart)} → {formatDayMonthShort(cleanDue)}
            </span>
          ) : cleanDue ? (
            <span className="truncate">{formatDayMonthShort(cleanDue)}</span>
          ) : cleanStart ? (
            <span className="truncate">{formatDayMonthShort(cleanStart)} →</span>
          ) : (
            <Calendar className="w-3.5 h-3.5 text-[var(--label-quaternary)] hover:text-[var(--label-secondary)]" />
          )}
          {recurring?.enabled && <RotateCcw className="w-2.5 h-2.5 text-[#5E6AD2] shrink-0" />}
        </button>
      ) : (
        /* ClickUp-style "Start -> Due" Trigger Pill */
        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            if (open) setOpen(false);
            else openPopoverAt('start');
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 -ml-1 rounded-[8px] bg-[var(--bg-surface-secondary)]/75 hover:bg-[var(--bg-hover)] border border-transparent hover:border-[var(--separator)] text-[12.5px] font-medium text-[var(--label-secondary)] cursor-pointer transition-colors"
        >
          <span
            className={cn(
              'inline-flex items-center gap-1',
              cleanStart ? 'text-[var(--label-primary)] tabular-nums' : 'text-[var(--label-tertiary)]'
            )}
          >
            <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
            <span>{cleanStart ? formatDayMonthShort(cleanStart) : 'Start'}</span>
          </span>

          <ArrowRight className="w-3 h-3 text-[var(--label-quaternary)] shrink-0" />

          <span
            className={cn(
              'inline-flex items-center gap-1',
              cleanDue ? 'text-[var(--label-primary)] tabular-nums' : 'text-[var(--label-tertiary)]'
            )}
          >
            <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
            <span>{cleanDue ? formatDayMonthShort(cleanDue) : 'Due'}</span>
          </span>

          {recurring?.enabled && (
            <RotateCcw className="w-3 h-3 text-[#5E6AD2] ml-0.5 shrink-0" />
          )}
        </button>
      )}

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            style={menuStyle}
            onClick={(e) => e.stopPropagation()}
            className="rounded-[16px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl overflow-hidden text-[var(--label-primary)]"
          >
          {/* Top Bar: Start date & Due date input pills */}
          <div className="grid grid-cols-2 gap-2.5 p-2.5 border-b border-[var(--separator)] bg-[var(--bg-surface)]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setActiveField('start')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setActiveField('start');
              }}
              className={cn(
                'h-9 px-2.5 rounded-[9px] flex items-center justify-between gap-1.5 text-[12.5px] cursor-pointer transition-all border',
                activeField === 'start'
                  ? 'bg-[var(--bg-surface)] border-[#5E6AD2] ring-2 ring-[#5E6AD2]/20 text-[var(--label-primary)]'
                  : 'bg-[var(--bg-surface-secondary)]/80 border-transparent text-[var(--label-secondary)] hover:bg-[var(--bg-surface-secondary)]'
              )}
            >
              <span className="flex items-center gap-2 truncate">
                <Calendar
                  className={cn(
                    'w-3.5 h-3.5 shrink-0',
                    activeField === 'start' ? 'text-[#5E6AD2]' : 'text-[var(--label-tertiary)]'
                  )}
                />
                <span className={cleanStart ? 'font-medium text-[var(--label-primary)] tabular-nums' : 'text-[var(--label-tertiary)]'}>
                  {cleanStart ? formatDayMonthShort(cleanStart) : 'Start date'}
                </span>
              </span>
              {cleanStart && (
                <button
                  type="button"
                  aria-label="Clear start date"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange({ startDate: null, dueDate: cleanDue });
                  }}
                  className="w-4 h-4 rounded-full hover:bg-[var(--bg-hover)] flex items-center justify-center text-[var(--label-tertiary)] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => setActiveField('due')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setActiveField('due');
              }}
              className={cn(
                'h-9 px-2.5 rounded-[9px] flex items-center justify-between gap-1.5 text-[12.5px] cursor-pointer transition-all border',
                activeField === 'due'
                  ? 'bg-[var(--bg-surface)] border-[#5E6AD2] ring-2 ring-[#5E6AD2]/20 text-[var(--label-primary)]'
                  : 'bg-[var(--bg-surface-secondary)]/80 border-transparent text-[var(--label-secondary)] hover:bg-[var(--bg-surface-secondary)]'
              )}
            >
              <span className="flex items-center gap-2 truncate">
                <Calendar
                  className={cn(
                    'w-3.5 h-3.5 shrink-0',
                    activeField === 'due' ? 'text-[#5E6AD2]' : 'text-[var(--label-tertiary)]'
                  )}
                />
                <span className={cleanDue ? 'font-medium text-[var(--label-primary)] tabular-nums' : 'text-[var(--label-tertiary)]'}>
                  {cleanDue ? formatDayMonthShort(cleanDue) : 'Due date'}
                </span>
              </span>
              {cleanDue && (
                <button
                  type="button"
                  aria-label="Clear due date"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange({ startDate: cleanStart, dueDate: null });
                  }}
                  className="w-4 h-4 rounded-full hover:bg-[var(--bg-hover)] flex items-center justify-center text-[var(--label-tertiary)] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* 2-Column Body: Left (Presets OR Recurring) | Right (Monthly Calendar) */}
          <div className="grid grid-cols-1 sm:grid-cols-[216px_1fr] divide-y sm:divide-y-0 sm:divide-x divide-[var(--separator)]">
            {viewMode === 'presets' ? (
              /* LEFT PANE — MODE 1: Quick Presets + Set Recurring */
              <div className="flex flex-col justify-between">
                <div className="p-1.5 space-y-0.5">
                  {presets.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => applySelectedDate(p.iso)}
                      className="w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] hover:bg-[var(--bg-hover)] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <span className="text-[var(--label-primary)] font-medium">{p.label}</span>
                      <span className="text-[11.5px] text-[var(--label-tertiary)] tabular-nums">{p.sub}</span>
                    </button>
                  ))}
                </div>

                <div className="p-1.5 border-t border-[var(--separator)]">
                  <button
                    type="button"
                    onClick={() => {
                      setRecDraft(recurring || { ...DEFAULT_RECURRING, enabled: true });
                      setViewMode('recurring');
                    }}
                    className="w-full px-2.5 py-2 rounded-lg text-left text-[12.5px] hover:bg-[var(--bg-hover)] flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <span className="font-medium text-[var(--label-primary)] flex items-center gap-1.5">
                      <span>Set Recurring</span>
                      {recurring?.enabled && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#5E6AD2]" />
                      )}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--label-tertiary)]" />
                  </button>
                </div>
              </div>
            ) : (
              /* LEFT PANE — MODE 2: Recurring Settings (Cancel returns to Start/Due presets) */
              <div className="p-3 flex flex-col justify-between space-y-3">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-[var(--label-primary)]">Recurring</span>
                    <div className="flex items-center gap-1 text-[var(--label-tertiary)]">
                      {recurring?.enabled && (
                        <button
                          type="button"
                          title="Matikan recurring"
                          onClick={() => {
                            onRecurringSave?.(null);
                            setRecDraft(DEFAULT_RECURRING);
                            setViewMode('presets');
                          }}
                          className="w-6 h-6 rounded-md hover:bg-[var(--bg-hover)] hover:text-[var(--sys-red)] flex items-center justify-center cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <MoreHorizontal className="w-3.5 h-3.5 opacity-60" />
                    </div>
                  </div>

                  <SelectField
                    size="sm"
                    ariaLabel="Recurring frequency"
                    value={recDraft.frequency}
                    onChange={(val) =>
                      setRecDraft((prev) => ({
                        ...prev,
                        frequency: val as TaskRecurringConfig['frequency'],
                      }))
                    }
                    options={[
                      { value: 'daily', label: 'Daily' },
                      { value: 'weekly', label: 'Weekly' },
                      { value: 'biweekly', label: 'Bi-weekly' },
                      { value: 'monthly', label: 'Monthly' },
                      { value: 'yearly', label: 'Yearly' },
                    ]}
                    className="w-full"
                  />

                  <SelectField
                    size="sm"
                    ariaLabel="Recurring trigger"
                    value={recDraft.trigger}
                    onChange={(val) =>
                      setRecDraft((prev) => ({
                        ...prev,
                        trigger: val as TaskRecurringConfig['trigger'],
                      }))
                    }
                    options={[
                      { value: 'on_complete', label: 'On status change: Complete' },
                      { value: 'on_schedule', label: 'On schedule' },
                      { value: 'when_done', label: 'When done' },
                    ]}
                    className="w-full"
                  />

                  <div className="space-y-2 pt-0.5">
                    {(
                      [
                        { key: 'createNewTask', label: 'Create new task' },
                        { key: 'recurForever', label: 'Recur forever' },
                        { key: 'updateStatus', label: 'Update status to:' },
                      ] as const
                    ).map((item) => {
                      const checked = recDraft[item.key];
                      return (
                        <label
                          key={item.key}
                          onClick={() =>
                            setRecDraft((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                          }
                          className="flex items-center gap-2 text-[12px] text-[var(--label-primary)] cursor-pointer select-none"
                        >
                          <span
                            className={cn(
                              'w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors',
                              checked
                                ? 'bg-[#5E6AD2] border-[#5E6AD2] text-white'
                                : 'border-[var(--separator-strong)] bg-transparent'
                            )}
                          >
                            {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                          <span className={checked ? 'font-medium' : 'text-[var(--label-secondary)]'}>
                            {item.label}
                          </span>
                        </label>
                      );
                    })}

                    {recDraft.updateStatus && (
                      <SelectField
                        size="sm"
                        ariaLabel="Target status on recur"
                        value={recDraft.targetStatus}
                        onChange={(val) => setRecDraft((prev) => ({ ...prev, targetStatus: val }))}
                        options={targetStatusOpts}
                        className="w-full"
                      />
                    )}

                    <label
                      onClick={() =>
                        setRecDraft((prev) => ({ ...prev, syncToDueDate: !prev.syncToDueDate }))
                      }
                      className="flex items-center gap-2 text-[12px] text-[var(--label-secondary)] cursor-pointer select-none pt-0.5"
                    >
                      <span
                        className={cn(
                          'w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors',
                          recDraft.syncToDueDate
                            ? 'bg-[#5E6AD2] border-[#5E6AD2] text-white'
                            : 'border-[var(--separator-strong)] bg-transparent'
                        )}
                      >
                        {recDraft.syncToDueDate && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                      <span>Sync recurrence to due date</span>
                    </label>
                  </div>
                </div>

                {/* Cancel returns to Start/Due view; Save persists recurring config */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--separator)]/70">
                  <button
                    type="button"
                    onClick={() => setViewMode('presets')}
                    className="px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const saved: TaskRecurringConfig = { ...recDraft, enabled: true };
                      onRecurringSave?.(saved);
                      setViewMode('presets');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#5E6AD2] hover:bg-[#4F5BC3] text-white text-[12.5px] font-semibold cursor-pointer transition-colors shadow-xs"
                  >
                    Save
                  </button>
                </div>
              </div>
            )}

            {/* RIGHT PANE: Monthly Interactive Calendar */}
            <div className="p-3 flex flex-col justify-between">
              <div>
                {/* Month Header + Today + Up/Down Month Chevrons */}
                <div className="flex items-center justify-between gap-2 mb-3 px-1">
                  <span className="text-[13.5px] font-semibold text-[var(--label-primary)]">
                    {MONTHS_LONG[cursorMonth.getMonth()]} {cursorMonth.getFullYear()}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCursorMonth(new Date(todayLocal.getFullYear(), todayLocal.getMonth(), 1))
                      }
                      className="px-1.5 py-0.5 rounded text-[11.5px] font-medium text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      aria-label="Previous month"
                      onClick={() =>
                        setCursorMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
                      }
                      className="w-6 h-6 rounded-md hover:bg-[var(--bg-hover)] flex items-center justify-center text-[var(--label-secondary)] cursor-pointer"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next month"
                      onClick={() =>
                        setCursorMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
                      }
                      className="w-6 h-6 rounded-md hover:bg-[var(--bg-hover)] flex items-center justify-center text-[var(--label-secondary)] cursor-pointer"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Weekday Headers */}
                <div className="grid grid-cols-7 text-center mb-1">
                  {CALENDAR_HEADERS.map((h) => (
                    <span key={h} className="text-[11px] font-medium text-[var(--label-tertiary)] py-1">
                      {h}
                    </span>
                  ))}
                </div>

                {/* 6x7 Day Cells */}
                <div className="grid grid-cols-7 gap-y-1 text-center">
                  {calendarDays.map((cell) => {
                    const isToday = cell.iso === todayISO;
                    const isStart = Boolean(cleanStart && cell.iso === cleanStart);
                    const isDue = Boolean(cleanDue && cell.iso === cleanDue);
                    const isInRange = Boolean(
                      cleanStart && cleanDue && cell.iso > cleanStart && cell.iso < cleanDue
                    );
                    const isRecHit = isRecurringOccurrence(cell.date);

                    return (
                      <div key={cell.iso} className="flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => applySelectedDate(cell.iso)}
                          className={cn(
                            'w-7.5 h-7.5 text-[12.5px] tabular-nums flex items-center justify-center cursor-pointer transition-colors',
                            isStart || isDue
                              ? 'rounded-full bg-[#5E6AD2] text-white font-semibold shadow-2xs'
                              : isToday
                                ? 'rounded-full bg-[#E5484D] text-white font-semibold'
                                : isRecHit
                                  ? 'rounded-[8px] bg-[#5E6AD2]/16 text-[#5E6AD2] dark:text-[#9AA4FF] font-semibold'
                                  : isInRange
                                    ? 'rounded-md bg-[#5E6AD2]/10 text-[#5E6AD2] font-medium'
                                    : cell.inMonth
                                      ? 'rounded-full text-[var(--label-primary)] hover:bg-[var(--bg-hover)]'
                                      : 'rounded-full text-[var(--label-quaternary)] hover:bg-[var(--bg-hover)]'
                          )}
                        >
                          {cell.date.getDate()}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}
