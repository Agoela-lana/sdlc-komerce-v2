import React, { useEffect, useState } from 'react';
import { productApi, taskApi, userApi } from '../../lib/api';
import type { ProductResponse, TaskResponse, UserResponse } from '../../types/api';
import { DEFAULT_TASK_STATUSES, getStatusMeta } from '../../lib/status';
import { Button, SheetModal, inputClass, labelClass, textareaClass } from '../ui/Primitives';
import { useToast } from '../../context/ToastContext';

export function CreateTaskModal({
  open,
  onClose,
  defaultProductId,
  defaultStatus = 'backlog',
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  defaultProductId?: number;
  defaultStatus?: string;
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

  useEffect(() => {
    if (!open) return;
    setStatus(defaultStatus);
    if (defaultProductId) setProductId(defaultProductId);
    Promise.all([productApi.list(), userApi.list()])
      .then(([p, u]) => {
        setProducts(p);
        setUsers(u);
        if (!defaultProductId && p.length > 0) setProductId(p[0].id);
      })
      .catch(() => {});
  }, [open, defaultProductId, defaultStatus]);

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
      title="New Task"
      subtitle="Creates an internal SDLC task with auto-generated task code and default product watchers."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClass}>Task Title *</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Implement webhook retry backoff queue"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className={labelClass}>Product Space *</label>
            <select
              value={productId}
              onChange={(e) => setProductId(Number(e.target.value))}
              className={inputClass}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Workflow Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
              {DEFAULT_TASK_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {getStatusMeta(st).label} ({st})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className={labelClass}>Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className={inputClass}>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Assignee</label>
            <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className={inputClass}>
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role_name})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Story Points</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Due Date</label>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
        </div>

        <div>
          <label className={labelClass}>Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Context, acceptance notes, or links…"
            className={textareaClass}
          />
        </div>

        <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[var(--separator)]">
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
