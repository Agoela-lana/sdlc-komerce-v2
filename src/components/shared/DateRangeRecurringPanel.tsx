import { MoreHorizontal, RotateCcw } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { SelectField } from './SelectField';
import { DEFAULT_RECURRING, type TaskRecurringConfig } from './taskDateMeta';

export function DateRangeRecurringPanel({
  recurring,
  recDraft,
  setRecDraft,
  targetStatusOpts,
  onDisable,
  onCancel,
  onSave,
}: {
  recurring?: TaskRecurringConfig | null;
  recDraft: TaskRecurringConfig;
  setRecDraft: React.Dispatch<React.SetStateAction<TaskRecurringConfig>>;
  targetStatusOpts: { value: string; label: string }[];
  onDisable: () => void;
  onCancel: () => void;
  onSave: (saved: TaskRecurringConfig) => void;
}) {
  return (
    <div className="p-3 flex flex-col justify-between space-y-3">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold text-label-primary">Recurring</span>
          <div className="flex items-center gap-1 text-label-tertiary">
            {recurring?.enabled && (
              <button
                type="button"
                title="Matikan recurring"
                onClick={() => {
                  setRecDraft(DEFAULT_RECURRING);
                  onDisable();
                }}
                className="w-6 h-6 rounded-md hover:bg-hover hover:text-sys-red flex items-center justify-center cursor-pointer"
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
                className="flex items-center gap-2 text-[12px] text-label-primary cursor-pointer select-none"
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={(v) =>
                    setRecDraft((prev) => ({ ...prev, [item.key]: Boolean(v) }))
                  }
                />
                <span className={checked ? 'font-medium' : 'text-label-secondary'}>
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

          <label className="flex items-center gap-2 text-[12px] text-label-secondary cursor-pointer select-none pt-0.5">
            <Checkbox
              checked={recDraft.syncToDueDate}
              onCheckedChange={(v) =>
                setRecDraft((prev) => ({ ...prev, syncToDueDate: Boolean(v) }))
              }
            />
            <span>Sync recurrence to due date</span>
          </label>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-separator/70">
        <button
          type="button"
          onClick={onCancel}
          className="px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium text-label-secondary hover:text-label-primary hover:bg-hover cursor-pointer transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onSave({ ...recDraft, enabled: true })}
          className="px-3 py-1.5 rounded-lg bg-[#5E6AD2] hover:bg-[#4F5BC3] text-white text-[12.5px] font-semibold cursor-pointer transition-colors shadow-xs"
        >
          Save
        </button>
      </div>
    </div>
  );
}
