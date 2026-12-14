import { CloudDownload, Download, Kanban, List, SlidersHorizontal } from 'lucide-react';
import { SearchField, SegmentedControl } from '@/components/shared';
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
          <select
            aria-label="Filter by product"
            value={selectedProductId}
            onChange={(e) => onChangeProductId(e.target.value)}
            className="h-9 px-3 rounded-[10px] bg-surface-secondary border border-separator text-[13px] text-label-primary cursor-pointer"
          >
            <option value="">All Products</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Filter by priority"
          value={priority}
          onChange={(e) => onChangePriority(e.target.value)}
          className="h-9 px-3 rounded-[10px] bg-surface-secondary border border-separator text-[13px] text-label-primary cursor-pointer"
        >
          <option value="">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="normal">Normal</option>
          <option value="low">Low</option>
        </select>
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
