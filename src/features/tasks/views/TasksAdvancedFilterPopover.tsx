import { useState } from 'react';
import { Filter, RotateCcw, Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { tagApi } from '@/services/api';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { DEFAULT_TASK_STATUSES } from '@/lib/status';
import { Button, inputClass } from '@/components/shared';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { UserResponse } from '@/types';

export interface TasksAdvancedFilters {
  status_not: string;
  exclude_status: string;
  created_by: string;
  tag_id: string;
  created_at_start: string;
  created_at_end: string;
  updated_at_start: string;
  updated_at_end: string;
}

export const EMPTY_ADVANCED_FILTERS: TasksAdvancedFilters = {
  status_not: '',
  exclude_status: '',
  created_by: '',
  tag_id: '',
  created_at_start: '',
  created_at_end: '',
  updated_at_start: '',
  updated_at_end: '',
};

export function countActiveAdvancedFilters(f: TasksAdvancedFilters): number {
  return Object.values(f).filter((v) => v.trim().length > 0).length;
}

export function TasksAdvancedFilterPopover({
  filters,
  onChange,
  users,
}: {
  filters: TasksAdvancedFilters;
  onChange: (next: TasksAdvancedFilters) => void;
  users: UserResponse[];
}) {
  const [open, setOpen] = useState(false);
  const [tagSearch, setTagSearch] = useState('');
  const debouncedTagSearch = useDebouncedValue(tagSearch.trim(), 200);

  const tagsQuery = useQuery({
    queryKey: ['tags', 'filter', debouncedTagSearch],
    queryFn: ({ signal }) => tagApi.listTags(debouncedTagSearch || undefined, signal),
    enabled: open,
  });

  const activeCount = countActiveAdvancedFilters(filters);
  const patch = (partial: Partial<TasksAdvancedFilters>) => onChange({ ...filters, ...partial });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[10px] bg-surface-secondary hover:bg-surface-tertiary border border-separator text-[13px] font-medium text-label-primary shrink-0 cursor-pointer"
        >
          <Filter className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Filters</span>
          {activeCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10.5px] font-semibold bg-sys-blue text-white tabular-nums">
              {activeCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[340px] p-4 rounded-[14px] space-y-3 z-50">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold text-label-primary">Advanced Filters</span>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => onChange(EMPTY_ADVANCED_FILTERS)}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-sys-blue hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          )}
        </div>

        <div className="space-y-2.5 text-[12px]">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-label-secondary mb-1">
                Exclude Status
              </label>
              <select
                value={filters.exclude_status}
                onChange={(e) => patch({ exclude_status: e.target.value, status_not: e.target.value })}
                className={`${inputClass} h-8 text-[12px]`}
              >
                <option value="">None</option>
                {DEFAULT_TASK_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    Not {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-label-secondary mb-1">
                Created By
              </label>
              <select
                value={filters.created_by}
                onChange={(e) => patch({ created_by: e.target.value })}
                className={`${inputClass} h-8 text-[12px]`}
              >
                <option value="">Anyone</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-label-secondary mb-1">Tag</label>
            <div className="relative mb-1.5">
              <Search className="w-3.5 h-3.5 text-label-tertiary absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={tagSearch}
                onChange={(e) => setTagSearch(e.target.value)}
                placeholder="Search tag…"
                className={`${inputClass} h-8 pl-8 text-[12px]`}
              />
            </div>
            <select
              value={filters.tag_id}
              onChange={(e) => patch({ tag_id: e.target.value })}
              className={`${inputClass} h-8 text-[12px]`}
            >
              <option value="">All Tags</option>
              {(tagsQuery.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-label-secondary mb-1">
                Created From
              </label>
              <input
                type="date"
                value={filters.created_at_start}
                onChange={(e) => patch({ created_at_start: e.target.value })}
                className={`${inputClass} h-8 text-[12px]`}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-label-secondary mb-1">
                Created To
              </label>
              <input
                type="date"
                value={filters.created_at_end}
                onChange={(e) => patch({ created_at_end: e.target.value })}
                className={`${inputClass} h-8 text-[12px]`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-label-secondary mb-1">
                Updated From
              </label>
              <input
                type="date"
                value={filters.updated_at_start}
                onChange={(e) => patch({ updated_at_start: e.target.value })}
                className={`${inputClass} h-8 text-[12px]`}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-label-secondary mb-1">
                Updated To
              </label>
              <input
                type="date"
                value={filters.updated_at_end}
                onChange={(e) => patch({ updated_at_end: e.target.value })}
                className={`${inputClass} h-8 text-[12px]`}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button size="sm" onClick={() => setOpen(false)}>
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
