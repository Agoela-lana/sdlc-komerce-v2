import { CloudDownload, Download, Kanban, List, SlidersHorizontal } from 'lucide-react';
import { SearchField, SegmentedControl, SelectField } from '@/components/shared';
import { TASK_PRIORITY_OPTIONS, toProductOptions, withAllOption } from '@/config';
import type { ProductResponse, UserResponse } from '@/types';
import {
  TasksAdvancedFilterPopover,
  type TasksAdvancedFilters,
} from './TasksAdvancedFilterPopover';

export type TaskViewMode = 'list' | 'board';

export function TasksToolbar({
  viewMode,
  onChangeViewMode,
  selectedProductId,
  onChangeProductId,
  priority,
  onChangePriority,
  search,
  onChangeSearch,
  products,
  users,
  advancedFilters,
  onChangeAdvancedFilters,
  exporting,
  onExport,
  onOpenImportClickUp,
  isMarketingMode = false,
  canManageCategories = false,
  onOpenManageCategories,
}: {
  viewMode: TaskViewMode;
  onChangeViewMode: (mode: TaskViewMode) => void;
  selectedProductId: string;
  onChangeProductId: (id: string) => void;
  priority: string;
  onChangePriority: (priority: string) => void;
  search: string;
  onChangeSearch: (q: string) => void;
  products: ProductResponse[];
  users: UserResponse[];
  advancedFilters: TasksAdvancedFilters;
  onChangeAdvancedFilters: (next: TasksAdvancedFilters) => void;
  exporting: boolean;
  onExport: () => void;
  onOpenImportClickUp: () => void;
  isMarketingMode?: boolean;
  canManageCategories?: boolean;
  onOpenManageCategories?: () => void;
}) {
  return (
    <div className="apple-card p-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <SegmentedControl<TaskViewMode>
          value={viewMode}
          onChange={onChangeViewMode}
          options={[
            { value: 'list', label: 'List', icon: <List className="w-3.5 h-3.5" /> },
            { value: 'board', label: 'Board', icon: <Kanban className="w-3.5 h-3.5" /> },
          ]}
        />

        {!isMarketingMode && (
          <SelectField
            ariaLabel="Filter by product"
            value={selectedProductId}
            onChange={onChangeProductId}
            options={toProductOptions(products, 'All Products')}
          />
        )}

        <SelectField
          ariaLabel="Filter by priority"
          value={priority}
          onChange={onChangePriority}
          options={withAllOption('All Priorities', TASK_PRIORITY_OPTIONS)}
        />
      </div>

      <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
        <SearchField
          value={search}
          onChange={onChangeSearch}
          placeholder="Filter by code or title…"
          className="w-full sm:w-56"
        />
        <TasksAdvancedFilterPopover
          filters={advancedFilters}
          onChange={onChangeAdvancedFilters}
          users={users}
        />
        {canManageCategories && onOpenManageCategories && (
          <button
            type="button"
            onClick={onOpenManageCategories}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[10px] bg-surface-secondary hover:bg-surface-tertiary border border-separator text-[13px] font-medium text-label-primary shrink-0 cursor-pointer"
            title="Manage Marketing Category & Point Map"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Manage Categories</span>
          </button>
        )}
        {!isMarketingMode && (
          <button
            type="button"
            onClick={onOpenImportClickUp}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[10px] bg-surface-secondary hover:bg-surface-tertiary border border-separator text-[13px] font-medium text-label-primary shrink-0 cursor-pointer"
            title="Import tasks from ClickUp"
          >
            <CloudDownload className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Import ClickUp</span>
          </button>
        )}
        <button
          type="button"
          disabled={exporting}
          onClick={onExport}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[10px] bg-surface-secondary hover:bg-surface-tertiary border border-separator text-[13px] font-medium text-label-primary shrink-0 cursor-pointer disabled:opacity-50"
          title="Export filtered tasks to Excel (.xlsx)"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{exporting ? 'Exporting…' : 'Export'}</span>
        </button>
      </div>
    </div>
  );
}
