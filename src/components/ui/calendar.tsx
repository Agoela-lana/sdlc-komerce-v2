import * as React from 'react';
import { DayPicker } from 'react-day-picker';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

export function Calendar({ className, classNames, showOutsideDays = true, ...props }: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('p-2 select-none', className)}
      classNames={{
        months: 'flex flex-col gap-2',
        month: 'space-y-2',
        month_caption: 'flex items-center justify-between px-1 mb-2',
        caption_label: 'text-[13.5px] font-semibold text-label-primary',
        nav: 'flex items-center gap-1',
        button_previous:
          'w-6 h-6 rounded-md hover:bg-hover inline-flex items-center justify-center text-label-secondary cursor-pointer',
        button_next:
          'w-6 h-6 rounded-md hover:bg-hover inline-flex items-center justify-center text-label-secondary cursor-pointer',
        month_grid: 'w-full border-collapse',
        weekdays: 'grid grid-cols-7 text-center mb-1',
        weekday: 'text-[11px] font-medium text-label-tertiary py-1',
        week: 'grid grid-cols-7 gap-y-1 text-center',
        day: 'flex items-center justify-center p-0',
        day_button:
          'w-7.5 h-7.5 rounded-full text-[12.5px] tabular-nums inline-flex items-center justify-center cursor-pointer transition-colors hover:bg-hover text-label-primary',
        selected:
          '[&>button]:bg-[#5E6AD2] [&>button]:text-white [&>button]:font-semibold [&>button]:hover:bg-[#4F5BC3]',
        today:
          '[&>button]:bg-[#E5484D] [&>button]:text-white [&>button]:font-semibold',
        outside: '[&>button]:text-label-quaternary',
        disabled: '[&>button]:opacity-40 [&>button]:pointer-events-none',
        range_middle:
          '[&>button]:rounded-md [&>button]:bg-[#5E6AD2]/10 [&>button]:text-[#5E6AD2]',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === 'left' ? (
            <ChevronLeft className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          ),
      }}
      {...props}
    />
  );
}
