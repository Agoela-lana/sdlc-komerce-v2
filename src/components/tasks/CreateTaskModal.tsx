import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CircleDot, Flag, Layers, Sparkles, UserPlus } from 'lucide-react';
import { productApi, taskApi, userApi } from '../../lib/api';
import type { ProductResponse, TaskResponse, UserResponse } from '../../types/api';
import { DEFAULT_TASK_STATUSES, UIUX_TASK_STATUSES, getStatusMeta } from '../../lib/status';
import { Button, SelectField, SheetModal, StatusPill } from '../ui/Primitives';
import { useToast } from '../../context/ToastContext';

export function CreateTaskModal({
  open,
  onClose,
  defaultProductId,
  defaultStatus = 'backlog',
  isUiUxRoom = false,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  defaultProductId?: number;
  defaultStatus?: string;
  isUiUxRoom?: boolean;
  onCreated?: (task: TaskResponse) => void;
}) {
  const { toast } = useToast();
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [productId, setProductId] = useState<number>(defaultProductId || 1);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState(defaultStatus);
  const [priority, setPriority] = useState('normal');
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState<string>('');
  const [points, setPoints] = useState<string>('5');
  const [submitting, setSubmitting] = useState(false);

  const roleStatuses = useMemo(
    () => (isUiUxRoom ? [...UIUX_TASK_STATUSES] : [...DEFAULT_TASK_STATUSES]),
    [isUiUxRoom]
  );

  useEffect(() => {
    if (!open) return;
    setStatus(defaultStatus || (isUiUxRoom ? 'design request' : 'backlog'));
    if (defaultProductId) setProductId(defaultProductId);
    Promise.all([productApi.list(), userApi.list()])
      .then(([p, u]) => {
        setProducts(p);
        setUsers(u);
        if (!defaultProductId && p.length > 0) setProductId(p[0].id);
      })
      .catch(() => {});
  }, [open, defaultProductId, defaultStatus, isUiUxRoom]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const assignees = assigneeId
        ? [{ user_id: Number(assigneeId), points: Number(points) || 0 }]
        : undefined;
      const created = await taskApi.create({
        product_id: Number(productId),
        title: title.trim(),
        description: description.trim() || undefined,
        status,
        priority,
        due_date: dueDate || undefined,
        assignees,
      });
      toast('Task created', 'success', `${created.task_code} added to ${getStatusMeta(created.status).label}`);
      setTitle('');
      setDescription('');
      setDueDate('');
      setAssigneeId('');
      onCreated?.(created);
      onClose();
    } catch (err) {
      toast('Could not create task', 'error', err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      title="Create Task"
      subtitle="Buat task SDLC baru dengan kode otomatis dan status sesuai workflow role."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Top Selector Row (ClickUp-style Space + Status pills) */}
        <div className="flex flex-wrap items-center gap-2">
          <SelectField
            ariaLabel="Product Space"
            value={String(productId)}
            onChange={(val) => setProductId(Number(val))}
            options={products.map((p) => ({ value: String(p.id), label: p.name }))}
            icon={<Layers className="w-3.5 h-3.5" />}
            size="sm"
            className="min-w-[165px]"
          />

          <SelectField
            ariaLabel="Workflow Status"
            value={status}
            onChange={setStatus}
            options={roleStatuses.map((st) => ({
              value: st,
              label: getStatusMeta(st).label,
            }))}
            icon={<CircleDot className="w-3.5 h-3.5" />}
            size="sm"
            className="min-w-[175px]"
          />
        </div>

        {/* Hero Inputs: Task Name + Description directly below */}
        <div className="space-y-2 pt-1">
          <input
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task Name…"
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-secondary)]/55 border border-[var(--separator)] text-[17px] font-semibold text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)] focus:ring-2 focus:ring-[var(--sys-blue)]/20 transition-all"
          />

          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add description…"
            className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-surface-secondary)]/35 border border-[var(--separator)] text-[13.5px] text-[var(--label-primary)] placeholder:text-[var(--label-tertiary)] focus:outline-none focus:border-[var(--sys-blue)] focus:ring-2 focus:ring-[var(--sys-blue)]/20 transition-all resize-y"
          />
        </div>

        {/* Bottom Metadata Pill Bar (ClickUp-style: Status | Assignee | Due date | Priority | Points) */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <StatusPill status={status} size="sm" />

          {/* Assignee */}
          <div className="relative inline-flex items-center">
            <UserPlus className="w-3.5 h-3.5 text-[var(--label-tertiary)] absolute left-2.5 pointer-events-none" />
            <select
              aria-label="Assignee"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="h-8 pl-8 pr-3 rounded-[9px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12px] font-medium text-[var(--label-primary)] cursor-pointer focus:outline-none focus:border-[var(--sys-blue)]"
            >
              <option value="">Assignee</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role_name})
                </option>
              ))}
            </select>
          </div>

          {/* Due Date */}
          <div className="relative inline-flex items-center">
            <Calendar className="w-3.5 h-3.5 text-[var(--label-tertiary)] absolute left-2.5 pointer-events-none" />
            <input
              type="date"
              aria-label="Due date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="h-8 pl-8 pr-2.5 rounded-[9px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12px] font-medium text-[var(--label-primary)] cursor-pointer tabular-nums focus:outline-none focus:border-[var(--sys-blue)]"
            />
          </div>

          {/* Priority */}
          <div className="relative inline-flex items-center">
            <Flag className="w-3.5 h-3.5 text-[var(--label-tertiary)] absolute left-2.5 pointer-events-none" />
            <select
              aria-label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="h-8 pl-8 pr-3 rounded-[9px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12px] font-medium text-[var(--label-primary)] cursor-pointer focus:outline-none focus:border-[var(--sys-blue)]"
            >
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
              <option value="low">Low</option>
            </select>
          </div>

          {/* Story Points */}
          <div className="relative inline-flex items-center">
            <Sparkles className="w-3.5 h-3.5 text-[var(--label-tertiary)] absolute left-2.5 pointer-events-none" />
            <input
              type="number"
              aria-label="Story points"
              min="0"
              step="0.5"
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              className="w-20 h-8 pl-8 pr-2 rounded-[9px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[12px] font-medium text-[var(--label-primary)] tabular-nums focus:outline-none focus:border-[var(--sys-blue)]"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[var(--separator)]">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Create Task
          </Button>
        </div>
      </form>
    </SheetModal>
  );
}
