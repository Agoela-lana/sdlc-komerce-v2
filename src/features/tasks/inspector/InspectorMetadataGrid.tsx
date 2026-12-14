import { useState } from 'react';
import { Calendar, Check, CircleDot, Flag, Layers, Sparkles, Users } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DateRangePicker,
  MarketingCategoryPointsPicker,
  PriorityBadge,
  StatusPill,
  getTaskDateMeta,
  saveTaskDateMeta,
} from '@/components/shared';
import {
  calculateMarketingPoints,
  type MarketingCategorySelection,
} from '@/lib/marketing';
import { getPriorityMeta, getStatusMeta } from '@/lib/status';
import { cn } from '@/lib/utils';
import { useToast } from '@/context/ToastContext';
import type { ProductResponse, SubtaskResponse, TaskResponse, UserResponse } from '@/types';
import {
  AssigneePointsPopover,
  type AssigneePointEntry,
} from '@/features/tasks/shared/AssigneePointsPopover';
import { TASK_PRIORITY_VALUES } from '@/config';
import { InspectorPointsCell } from './InspectorPointsCell';

export function InspectorMetadataGrid({
  task,
  activeSubtask,
  roleStatuses,
  useUiUxStatuses,
  useMarketingMode = false,
  marketingCategories = [],
  marketingStartDate = null,
  canManageMarketingCategories = false,
  onOpenManageCategories,
  onMarketingMetaUpdate,
  users,
  products,
  onStatusChange,
  onFieldUpdate,
}: {
  task: TaskResponse;
  activeSubtask: SubtaskResponse | null;
  roleStatuses: string[];
  useUiUxStatuses: boolean;
  useMarketingMode?: boolean;
  marketingCategories?: MarketingCategorySelection[];
  marketingStartDate?: string | null;
  canManageMarketingCategories?: boolean;
  onOpenManageCategories?: () => void;
  onMarketingMetaUpdate?: (
    next: {
      categories?: MarketingCategorySelection[];
      startDate?: string | null;
      dueDate?: string | null;
    },
    label: string
  ) => Promise<void>;
  users: UserResponse[];
  products: ProductResponse[];
  onStatusChange: (nextStatus: string) => Promise<void>;
  onFieldUpdate: (
    patch: {
      priority?: string;
      due_date?: string | null;
      total_points?: number;
      product_id?: number;
      product_name?: string;
      assignees?: TaskResponse['assignees'];
    },
    label: string
  ) => Promise<void>;
}) {
  const { toast } = useToast();
  const [statusOpen, setStatusOpen] = useState(false);
  const [assigneeOpen, setAssigneeOpen] = useState(false);
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [productOpen, setProductOpen] = useState(false);
  const [dateMetaTick, setDateMetaTick] = useState(0);

  const currentStatus = task.status || 'backlog';
  const currentPriority = activeSubtask ? activeSubtask.priority : task.priority;
  const currentDueDate = activeSubtask ? activeSubtask.due_date : task.due_date;
  const marketingPoints = useMarketingMode
    ? calculateMarketingPoints(marketingCategories)
    : 0;
  const currentPoints = useMarketingMode
    ? marketingPoints
    : activeSubtask
      ? activeSubtask.total_points || 0
      : task.total_points || 0;
  const currentAssignees = activeSubtask ? activeSubtask.assignees || [] : task.assignees || [];

  void dateMetaTick;
  const dateEntityKey = activeSubtask
    ? `sub-${task.id}-${activeSubtask.id}`
    : `task-${task.id}`;
  const dateMeta = getTaskDateMeta(dateEntityKey);
  const effectiveStartDate = useMarketingMode
    ? (marketingStartDate ?? dateMeta.startDate)
    : dateMeta.startDate;

  const handleAssigneesChange = (next: AssigneePointEntry[]) => {
    const scoped = useMarketingMode ? next.slice(0, 1) : next;
    const mapped = scoped.map((a) => ({
      id: Date.now() + a.user_id,
      user_id: a.user_id,
      user_name: a.user_name,
      profile_picture: a.profile_picture,
      role_name: a.role_name,
      points: useMarketingMode ? marketingPoints : a.points,
    }));
    const sumPoints = useMarketingMode
      ? marketingPoints
      : mapped.reduce((acc, item) => acc + (item.points || 0), 0);
    void onFieldUpdate({ assignees: mapped, total_points: sumPoints }, 'Assignees updated');
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 py-4 border-y border-separator text-[13px]">
      {/* Status */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <CircleDot className="w-3.5 h-3.5" /> Status
        </span>
        {activeSubtask ? (
          <span
            title="Status subtask otomatis mengikuti Main Task"
            className="inline-flex items-center cursor-default"
          >
            <StatusPill status={currentStatus} />
          </span>
        ) : (
          <Popover open={statusOpen} onOpenChange={setStatusOpen}>
            <PopoverTrigger asChild>
              <button type="button" className="cursor-pointer hover:opacity-85 transition-opacity">
                <StatusPill status={currentStatus} />
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" sideOffset={6} className="w-[230px] p-2 rounded-[14px] space-y-1 z-[60]">
              <div className="px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-label-tertiary">
                {useMarketingMode
                  ? 'Marketing Statuses'
                  : useUiUxStatuses
                    ? 'UI/UX Room Statuses'
                    : 'Workflow Statuses'}
              </div>
              <div className="max-h-[176px] overflow-y-auto space-y-0.5">
                {roleStatuses.map((s) => {
                  const m = getStatusMeta(s);
                  const active = s.toLowerCase() === currentStatus.toLowerCase();
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        void onStatusChange(s);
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
        )}
      </div>

      {/* Assignees */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <Users className="w-3.5 h-3.5" /> Assignees
        </span>
        <AssigneePointsPopover
          assignees={currentAssignees.map((a) => ({
            user_id: a.user_id,
            user_name: a.user_name,
            profile_picture: a.profile_picture,
            role_name: a.role_name,
            points: useMarketingMode ? marketingPoints : a.points || 0,
          }))}
          users={users}
          defaultSinglePoints={currentPoints}
          singleSelect={useMarketingMode}
          lockedPoints={useMarketingMode ? marketingPoints : undefined}
          open={assigneeOpen}
          onOpenChange={setAssigneeOpen}
          onChangeAssignees={handleAssigneesChange}
        />
      </div>

      {/* Due Date */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <Calendar className="w-3.5 h-3.5" /> Due date
        </span>
        <DateRangePicker
          startDate={effectiveStartDate}
          dueDate={currentDueDate ? currentDueDate.slice(0, 10) : null}
          recurring={dateMeta.recurring}
          statusOptions={roleStatuses.map((st) => ({ value: st, label: getStatusMeta(st).label }))}
          onChange={({ startDate: nextStart, dueDate: nextDue }) => {
            saveTaskDateMeta(dateEntityKey, { ...dateMeta, startDate: nextStart });
            setDateMetaTick((v) => v + 1);
            const currentCleanDue = currentDueDate ? currentDueDate.slice(0, 10) : null;
            if (useMarketingMode && onMarketingMetaUpdate) {
              void onMarketingMetaUpdate(
                {
                  startDate: nextStart,
                  ...(nextDue !== currentCleanDue ? { dueDate: nextDue } : {}),
                },
                nextDue !== currentCleanDue ? 'Schedule updated' : 'Start date updated'
              );
              return;
            }
            if (nextDue !== currentCleanDue) {
              void onFieldUpdate({ due_date: nextDue }, 'Due date updated');
            } else {
              toast('Start date updated', 'success');
            }
          }}
          onRecurringSave={(nextRec) => {
            saveTaskDateMeta(dateEntityKey, { ...dateMeta, recurring: nextRec });
            setDateMetaTick((v) => v + 1);
            toast(
              nextRec ? `Recurring (${nextRec.frequency}) saved` : 'Recurring cleared',
              'success'
            );
          }}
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
              <PriorityBadge priority={currentPriority} />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" sideOffset={6} className="w-[160px] p-1.5 rounded-[14px] space-y-0.5 z-[60]">
            {TASK_PRIORITY_VALUES.map((p) => {
              const pm = getPriorityMeta(p);
              const active = (currentPriority || '').toLowerCase() === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    void onFieldUpdate({ priority: p }, 'Priority updated');
                    setPriorityOpen(false);
                  }}
                  className={cn(
                    'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer',
                    active
                      ? 'bg-active text-sys-blue font-medium'
                      : 'hover:bg-hover text-label-primary'
                  )}
                >
                  <span className="flex items-center gap-2">
                    <Flag className="w-3.5 h-3.5" style={{ color: pm.color }} />
                    <span>{pm.label}</span>
                  </span>
                  {active && <Check className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </PopoverContent>
        </Popover>
      </div>

      {/* Sprint Points / Auto Points */}
      {useMarketingMode ? (
        <div className="flex items-center gap-3">
          <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
            <Sparkles className="w-3.5 h-3.5" /> Points
          </span>
          <span
            title={
              marketingCategories.length > 0
                ? marketingCategories.map((c) => `${c.label} (${c.weight}×${c.qty})`).join(' + ')
                : 'Otomatis dihitung dari Category Task × Quantity'
            }
            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[12.5px] font-semibold tabular-nums bg-sys-blue/12 text-sys-blue"
          >
            {marketingPoints} pts
          </span>
        </div>
      ) : (
        <InspectorPointsCell
          task={task}
          activeSubtask={activeSubtask}
          currentAssignees={currentAssignees}
          onOpenAssigneePicker={() => setAssigneeOpen(true)}
          onUpdatePoints={(fp, syncedAssignees) =>
            onFieldUpdate(
              { total_points: fp, ...(syncedAssignees ? { assignees: syncedAssignees } : {}) },
              `Points → ${fp} pts`
            )
          }
        />
      )}

      {/* Product / Category Task */}
      <div className="flex items-center gap-3">
        <span className="w-28 text-label-tertiary flex items-center gap-1.5 shrink-0">
          <Layers className="w-3.5 h-3.5" /> {useMarketingMode ? 'Category task' : 'Product'}
        </span>
        {useMarketingMode ? (
          <MarketingCategoryPointsPicker
            value={marketingCategories}
            onChange={(next) => {
              const pts = calculateMarketingPoints(next);
              void onMarketingMetaUpdate?.({ categories: next }, `Category updated (${pts} pts)`);
            }}
            canManageCatalog={canManageMarketingCategories}
            onOpenManageCatalog={onOpenManageCategories}
          />
        ) : (
        <Popover open={productOpen} onOpenChange={setProductOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-sys-blue/12 text-sys-blue hover:bg-sys-blue/20 cursor-pointer transition-colors"
            >
              {task.product_name || 'Select product'}
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" sideOffset={6} className="w-[210px] p-1.5 rounded-[14px] z-[60]">
            <div className="max-h-[176px] overflow-y-auto space-y-0.5">
              {products.map((prod) => {
                const active = prod.id === task.product_id;
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => {
                      void onFieldUpdate(
                        { product_id: prod.id, product_name: prod.name },
                        `Product → ${prod.name}`
                      );
                      setProductOpen(false);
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
