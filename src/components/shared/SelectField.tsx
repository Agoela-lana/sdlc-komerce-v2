import React, { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { APP_CONFIG } from '@/config';
import { cn } from '@/lib/utils';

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
  placeholder,
  ariaLabel = 'Select option',
  size = 'md',
  disabled = false,
  className,
}: {
  value: T;
  onChange: (val: T) => void;
  options: readonly SelectOption<T>[];
  icon?: React.ReactNode;
  placeholder?: string;
  ariaLabel?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  const selectedOption = options.find((o) => o.value === value);
  const displayLabel = selectedOption?.label ?? placeholder ?? options[0]?.label ?? '';
  const isPlaceholder = !selectedOption && Boolean(placeholder);
  const hasGroups = options.some((o) => Boolean(o.group));
  const grouped = hasGroups
    ? options.reduce<Record<string, SelectOption<T>[]>>((acc, opt) => {
        const key = opt.group || 'Other';
        if (!acc[key]) acc[key] = [];
        acc[key].push(opt);
        return acc;
      }, {})
    : null;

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
          'w-full h-8 px-2.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer transition-colors shrink-0',
          active
            ? 'bg-active text-sys-blue font-medium'
            : 'hover:bg-hover text-label-primary'
        )}
      >
        <span className="truncate">{opt.label}</span>
        {active && <Check className="w-3.5 h-3.5 shrink-0" />}
      </button>
    );
  };

  return (
    <Popover open={open} onOpenChange={(next) => !disabled && setOpen(next)}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={ariaLabel}
          disabled={disabled}
          className={cn(
            'relative inline-flex items-center justify-between gap-1.5 rounded-[10px] bg-surface-secondary border border-separator text-label-primary font-medium focus:outline-none focus:border-sys-blue focus:ring-2 focus:ring-sys-blue/20 transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none text-left',
            size === 'sm' ? 'h-8 text-[12.5px] pr-2.5' : 'h-9 text-[13px] pr-2.5',
            icon ? 'pl-8' : 'pl-3',
            open && 'border-sys-blue ring-2 ring-sys-blue/20',
            className
          )}
        >
          {icon && (
            <span className="pointer-events-none absolute left-2.5 text-label-tertiary flex items-center">
              {icon}
            </span>
          )}
          <span className={cn('truncate flex-1', isPlaceholder && 'text-label-tertiary font-normal')}>
            {displayLabel}
          </span>
          <ChevronDown
            className={cn(
              'w-3.5 h-3.5 text-label-tertiary shrink-0 transition-transform duration-150',
              open && 'rotate-180 text-sys-blue'
            )}
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={6}
        className="min-w-[max(var(--radix-popover-trigger-width),160px)] w-auto p-1.5 rounded-[14px] z-[80]"
      >
        <div
          role="listbox"
          aria-label={ariaLabel}
          onWheel={(e) => e.stopPropagation()}
          className={cn(APP_CONFIG.ui.dropdownMaxHeightClass, 'overflow-y-auto space-y-0.5')}
        >
          {grouped
            ? Object.entries(grouped).map(([groupLabel, groupOpts], gIdx) => (
                <div
                  key={groupLabel}
                  className={gIdx > 0 ? 'pt-1 mt-1 border-t border-separator/70' : ''}
                >
                  <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-label-tertiary">
                    {groupLabel}
                  </div>
                  <div className="space-y-0.5">{groupOpts.map(renderOption)}</div>
                </div>
              ))
            : options.map(renderOption)}
        </div>
      </PopoverContent>
    </Popover>
  );
}
