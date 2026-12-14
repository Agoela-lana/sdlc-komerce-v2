import React, { useState } from 'react';
import { Calendar, Check, CircleDot, Flag, Layers, Sparkles, Users } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DateRangePicker,
  MarketingCategoryPointsPicker,
  PriorityBadge,
  StatusPill,
  type TaskRecurringConfig,
} from '@/components/shared';
import type { MarketingCategorySelection } from '@/lib/marketing';
import { getPriorityMeta, getStatusMeta } from '@/lib/status';
import { cn } from '@/lib/utils';
import type { ProductResponse, UserResponse } from '@/types';
import { FIBONACCI_POINTS, MAX_SPRINT_POINTS, TASK_PRIORITY_VALUES } from '@/config';
import {
  AssigneePointsPopover,
  type AssigneePointEntry,
} from '@/features/tasks/shared/AssigneePointsPopover';

export function CreateTaskMetadataGrid({
  status,
  priority,
  startDate,
  dueDate,
  recurring,
  assignees,
  totalPoints,
  productId,
  products,
  users,
  roleStatuses,
  isUiUxRoom,
  isMarketingMode = false,
  marketingCategories = [],
  canManageCategories = false,
  onOpenManageCategories,
  productPopoverOpen,
  onProductPopoverOpenChange,
  onChangeStatus,
  onChangePriority,
  onChangeDates,
  onChangeRecurring,
  onChangeAssignees,
  onChangeTotalPoints,
  onChangeProductId,
  onChangeMarketingCategories,
}: {
  status: string;
  priority: string;
  startDate: string | null;
  dueDate: string | null;
  recurring: TaskRecurringConfig | null;
  assignees: AssigneePointEntry[];
  totalPoints: number;
  productId: number | null;
  products: ProductResponse[];
  users: UserResponse[];
  roleStatuses: string[];
  isUiUxRoom: boolean;
  isMarketingMode?: boolean;
  marketingCategories?: MarketingCategorySelection[];
  canManageCategories?: boolean;
  onOpenManageCategories?: () => void;
  productPopoverOpen: boolean;
  onProductPopoverOpenChange: (open: boolean) => void;
  onChangeStatus: (s: string) => void;
  onChangePriority: (p: string) => void;
  onChangeDates: (start: string | null, due: string | null) => void;
  onChangeRecurring: (rec: TaskRecurringConfig | null) => void;
  onChangeAssignees: (next: AssigneePointEntry[]) => void;
  onChangeTotalPoints: (pts: number) => void;
  onChangeProductId: (id: number) => void;
  onChangeMarketingCategories?: (next: MarketingCategorySelection[]) => void;
}) {
  const [statusOpen, setStatusOpen] = useState(false);
  const [assigneeOpen, setAssigneeOpen] = useState(false);
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [pointsOpen, setPointsOpen] = useState(false);

  const selectedProduct = products.find((p) => p.id === productId);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 py-4 border-y border-separator text-[13px]">
      {/* Status */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <CircleDot className="w-3.5 h-3.5" /> Status
        </span>
        <Popover open={statusOpen} onOpenChange={setStatusOpen}>
          <PopoverTrigger asChild>
            <button type="button" className="cursor-pointer hover:opacity-85 transition-opacity">
              {status ? (
                <StatusPill status={status} />
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 -ml-1 rounded-lg hover:bg-hover text-[12.5px] text-label-tertiary">
                  Select status
                </span>
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" sideOffset={6} className="w-[230px] p-2 rounded-[14px] space-y-1 z-[60]">
            <div className="px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-label-tertiary">
              {isMarketingMode
                ? 'Marketing Statuses'
                : isUiUxRoom
                  ? 'UI/UX Room Statuses'
                  : 'Workflow Statuses'}
            </div>
            <div className="max-h-[176px] overflow-y-auto space-y-0.5">
              {roleStatuses.map((s) => {
                const m = getStatusMeta(s);
                const active = s.toLowerCase() === status.toLowerCase();
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      onChangeStatus(s);
                      setStatusOpen(false);
                    }}
                    className={cn(
                      'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer',
                      active
                        ? 'bg-active text-sys-blue font-medium'
                        : 'hover:bg-hover text-label-primary'
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: m.dotColor }} />
                      <span>{m.label}</span>
                    </span>
                    {active && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Assignees */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <Users className="w-3.5 h-3.5" /> Assignees
        </span>
        <AssigneePointsPopover
          assignees={assignees}
          users={users}
          defaultSinglePoints={totalPoints}
          singleSelect={isMarketingMode}
          lockedPoints={isMarketingMode ? totalPoints : undefined}
          open={assigneeOpen}
          onOpenChange={setAssigneeOpen}
          onChangeAssignees={onChangeAssignees}
        />
      </div>

      {/* Due Date */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <Calendar className="w-3.5 h-3.5" /> Due date
        </span>
        <DateRangePicker
          startDate={startDate}
          dueDate={dueDate}
          recurring={recurring}
          statusOptions={roleStatuses.map((st) => ({ value: st, label: getStatusMeta(st).label }))}
          onChange={({ startDate: s, dueDate: d }) => onChangeDates(s, d)}
          onRecurringSave={onChangeRecurring}
        />
      </div>

      {/* Priority */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <Flag className="w-3.5 h-3.5" /> Priority
        </span>
        <Popover open={priorityOpen} onOpenChange={setPriorityOpen}>
          <PopoverTrigger asChild>
            <button type="button" className="cursor-pointer hover:opacity-85 transition-opacity">
              {priority ? (
                <PriorityBadge priority={priority} />
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 -ml-1 rounded-lg hover:bg-hover text-[12.5px] text-label-tertiary">
                  Set priority
                </span>
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" sideOffset={6} className="w-[160px] p-1.5 rounded-[14px] space-y-0.5 z-[60]">
            {TASK_PRIORITY_VALUES.map((p) => {
              const pm = getPriorityMeta(p);
              const active = priority === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    onChangePriority(p);
                    setPriorityOpen(false);
                  }}
                  className={cn(
                    'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer',
                    active
                      ? 'bg-active text-sys-blue font-medium'
                      : 'hover:bg-hover text-label-primary'
                  )}
                >
                  <span style={{ color: pm.color }} className="font-medium">
                    {pm.label}
                  </span>
                  {active && <Check className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </PopoverContent>
        </Popover>
      </div>

      {/* Sprint Points / Auto Points */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <Sparkles className="w-3.5 h-3.5" /> {isMarketingMode ? 'Points' : 'Sprint points'}
        </span>
        {isMarketingMode ? (
          <span
            title={
              marketingCategories.length > 0
                ? marketingCategories.map((c) => `${c.label} (${c.weight}×${c.qty})`).join(' + ')
                : 'Otomatis dihitung dari Category Task × Quantity'
            }
            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[12.5px] font-semibold tabular-nums bg-sys-blue/12 text-sys-blue"
          >
            {totalPoints} pts
          </span>
        ) : assignees.length > 1 ? (
          <div className="flex flex-wrap items-center gap-1.5 text-[13px] tabular-nums">
            {assignees.map((a, idx) => (
              <React.Fragment key={a.user_id}>
                {idx > 0 && <span className="text-label-quaternary">|</span>}
                <div className="relative group/pt-mem inline-flex items-center">
                  <button
                    type="button"
                    onClick={() => setAssigneeOpen(true)}
                    className="px-1 py-0.5 rounded-md hover:bg-hover font-semibold text-label-primary cursor-pointer"
                  >
                    {a.points}
                  </button>
                  <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-0.5 rounded-md bg-label-primary text-surface text-[10.5px] font-medium whitespace-nowrap opacity-0 group-hover/pt-mem:opacity-100 transition-opacity duration-75 shadow-sm z-30">
                    {a.points} ({a.user_name.split(' ')[0]})
                  </span>
                </div>
              </React.Fragment>
            ))}
            <span className="ml-1 text-[12.5px] text-label-secondary">
              total : <strong className="text-sys-blue font-semibold">{totalPoints}</strong>
            </span>
          </div>
        ) : (
          <Popover open={pointsOpen} onOpenChange={setPointsOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="px-2 py-0.5 -ml-2 rounded-lg hover:bg-hover text-[13px] font-semibold tabular-nums text-label-primary cursor-pointer"
              >
                {totalPoints} pts
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" sideOffset={6} className="w-[228px] p-2 rounded-[14px] space-y-2 z-[60]">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-label-tertiary px-0.5">
                Fibonacci Points (Max {MAX_SPRINT_POINTS})
              </div>
              <div className="grid grid-cols-6 gap-1">
                {FIBONACCI_POINTS.map((fp) => (
                  <button
                    key={fp}
                    type="button"
                    onClick={() => {
                      onChangeTotalPoints(fp);
                      setPointsOpen(false);
                    }}
                    className={cn(
                      'h-7 rounded-lg text-[12px] font-semibold tabular-nums cursor-pointer border',
                      totalPoints === fp
                        ? 'bg-sys-blue text-white border-sys-blue'
                        : 'bg-surface-secondary text-label-primary border-separator hover:border-sys-blue'
                    )}
                  >
                    {fp}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>

      {/* Product / Category Task */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <Layers className="w-3.5 h-3.5" /> {isMarketingMode ? 'Category task' : 'Product'}
        </span>
        {isMarketingMode ? (
          <MarketingCategoryPointsPicker
            value={marketingCategories}
            onChange={(next) => onChangeMarketingCategories?.(next)}
            canManageCatalog={canManageCategories}
            onOpenManageCatalog={onOpenManageCategories}
          />
        ) : (
        <Popover open={productPopoverOpen} onOpenChange={onProductPopoverOpenChange}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={cn(
                'cursor-pointer transition-colors',
                selectedProduct
                  ? 'px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-sys-blue/12 text-sys-blue hover:bg-sys-blue/20'
                  : 'inline-flex items-center gap-1 px-2 py-0.5 -ml-1 rounded-lg hover:bg-hover text-[12.5px] text-label-tertiary'
              )}
            >
              {selectedProduct?.name || 'Select product'}
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" sideOffset={6} className="w-[210px] p-1.5 rounded-[14px] z-[60]">
            <div className="max-h-[176px] overflow-y-auto space-y-0.5">
              {products.map((prod) => {
                const active = prod.id === productId;
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => {
                      onChangeProductId(prod.id);
                      onProductPopoverOpenChange(false);
                    }}
                    className={cn(
                      'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer',
                      active
                        ? 'bg-active text-sys-blue font-medium'
                        : 'hover:bg-hover text-label-primary'
                    )}
                  >
                    <span className="truncate">{prod.name}</span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
        )}
      </div>
    </div>
  );
}
