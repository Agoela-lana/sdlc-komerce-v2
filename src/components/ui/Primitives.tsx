import React, { useEffect } from 'react';
import { Flag, Loader2, Search, X } from 'lucide-react';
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
      'bg-[var(--sys-blue)] text-white hover:bg-[var(--sys-blue-hover)] shadow-xs active:scale-[0.98]',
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

// ── Apple HIG Segmented Control ──────────────────────────────────────────────
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  className,
}: {
  options: { value: T; label: string; icon?: React.ReactNode; badge?: number }[];
  value: T;
  onChange: (val: T) => void;
  size?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex items-center p-0.5 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)]',
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'inline-flex items-center gap-1.5 font-medium rounded-[8px] transition-all duration-150 cursor-pointer whitespace-nowrap',
              size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3 py-1.5 text-[13px]',
              active
                ? 'bg-[var(--bg-surface)] text-[var(--label-primary)] shadow-xs'
                : 'text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
            )}
          >
            {opt.icon}
            <span>{opt.label}</span>
            {typeof opt.badge === 'number' && opt.badge > 0 && (
              <span
                className={cn(
                  'px-1.5 py-0.2 rounded-full text-[11px] font-semibold tabular-nums',
                  active
                    ? 'bg-[var(--sys-blue)]/15 text-[var(--sys-blue)]'
                    : 'bg-[var(--bg-surface-tertiary)] text-[var(--label-secondary)]'
                )}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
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
  'from-[#007AFF] to-[#5856D6]',
  'from-[#34C759] to-[#30B0C7]',
  'from-[#AF52DE] to-[#FF2D55]',
  'from-[#FF9500] to-[#FF3B30]',
  'from-[#30B0C7] to-[#007AFF]',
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
        'rounded-full bg-gradient-to-br text-white font-semibold flex items-center justify-center shrink-0 select-none ring-1 ring-white/20',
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
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'w-full rounded-[20px] bg-[var(--bg-surface)] border border-[var(--separator)] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]',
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
    </div>
  );
}

// ── Helpful Empty State (Uxcel ux-empty-states core) ─────────────────────────
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="apple-card py-14 px-6 flex flex-col items-center text-center">
      <div className="w-12 h-12 rounded-2xl bg-[var(--bg-surface-secondary)] flex items-center justify-center text-[var(--label-secondary)] mb-3.5">
        {icon}
      </div>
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

// ── Form Field Helpers ───────────────────────────────────────────────────────
export const inputClass =
  'w-full h-9.5 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13.5px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)] focus:ring-2 focus:ring-[var(--sys-blue)]/20 transition-all';

export const textareaClass =
  'w-full px-3 py-2.5 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13.5px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)] focus:ring-2 focus:ring-[var(--sys-blue)]/20 transition-all resize-y';

export const labelClass = 'block text-[12.5px] font-medium text-[var(--label-secondary)] mb-1.5';
