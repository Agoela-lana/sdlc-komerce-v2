import React, { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Ticket, ArrowRightLeft, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { ticketApi } from '@/services/api';
import { useProductsQuery } from '@/hooks/queries/useWorkspaceQueries';
import { useTicketsQuery } from '@/hooks/queries/useOperationsQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { queryKeys } from '@/lib/queryKeys';
import type { TicketResponse } from '@/types';
import type { WorkspaceOutletContext } from '@/components/layout/AppShell';
import { formatDateTime } from '@/lib/utils';
import { stripHtmlToText } from '@/lib/richHtml';
import {
  Button,
  EmptyState,
  PriorityBadge,
  SearchField,
  SheetModal,
  SkeletonTransition,
  StatusPill,
  inputClass,
  labelClass,
  textareaClass,
} from '@/components/shared';
import { TableListSkeleton } from '@/components/ui/PageSkeletons';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';

export function TicketsPage() {
  const { openTaskInspector } = useOutletContext<WorkspaceOutletContext>();
  const { toast } = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 220);

  const [editing, setEditing] = useState<TicketResponse | null>(null);
  const [editStatus, setEditStatus] = useState('open');
  const [editPriority, setEditPriority] = useState('medium');
  const [editCategory, setEditCategory] = useState('bug');
  const [editProductId, setEditProductId] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: products = [] } = useProductsQuery();
  const ticketsQuery = useTicketsQuery({
    status: statusFilter || undefined,
    search: debouncedSearch || undefined,
  });
  const items = ticketsQuery.data?.items ?? [];
  const loading = ticketsQuery.isLoading;

  const openEdit = (t: TicketResponse) => {
    setEditing(t);
    setEditStatus(t.status);
    setEditPriority(t.priority);
    setEditCategory(t.category);
    setEditProductId(t.product_id ? String(t.product_id) : '');
    setEditNotes(t.resolution_notes || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await ticketApi.update(editing.id, {
        status: editStatus,
        priority: editPriority,
        category: editCategory,
        product_id: editProductId ? Number(editProductId) : null,
        resolution_notes: editNotes.trim(),
      });
      toast('Ticket updated', 'success');
      setEditing(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.tickets.all });
    } catch (err) {
      toast('Update failed', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (target: TicketResponse) => {
    await confirm({
      title: `Hapus ticket ${target.ticket_code}?`,
      description: 'Tiket ini akan dihapus permanen dari antrean support.',
      confirmLabel: 'Hapus Tiket',
      destructive: true,
      onConfirm: async () => {
        try {
          await ticketApi.delete(target.id);
          toast('Ticket deleted', 'info');
          await queryClient.invalidateQueries({ queryKey: queryKeys.tickets.all });
        } catch (err) {
          toast('Delete failed', 'error', err instanceof Error ? err.message : '');
        }
      },
    });
  };

  const handleConvert = async (tkt: TicketResponse) => {
    try {
      await ticketApi.convertToTask(tkt.id);
      toast('Converted to engineering task', 'success', `${tkt.ticket_code} moved to backlog`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.tickets.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all }),
      ]);
    } catch (err) {
      toast('Conversion failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">Support Tickets</h2>
          <p className="text-[13px] text-label-secondary">
            Triage incoming internal &amp; operational requests and convert them directly into SDLC tasks.
          </p>
        </div>
        <Link to="/public/tickets">
          <Button variant="secondary">
            <ExternalLink className="w-4 h-4" /> Open Public Portal
          </Button>
        </Link>
      </div>

      <div className="apple-card p-3 flex flex-wrap items-center justify-between gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 rounded-[10px] bg-surface-secondary border border-separator text-[13px] cursor-pointer"
        >
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="Search ticket code or title…"
          className="w-full sm:w-64"
        />
      </div>

      <SkeletonTransition loading={loading} skeleton={<TableListSkeleton rows={5} />}>
        {items.length === 0 ? (
          <EmptyState
            icon={<Ticket className="w-6 h-6" />}
            title="No support tickets in queue"
            description="Share the public ticket portal with Operations and Customer Support to capture structured requests."
            action={
              <Link to="/public/tickets">
                <Button>Open Public Ticket Form</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {items.map((t) => (
              <div
                key={t.id}
                className="apple-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code text-[12px] font-semibold px-2 py-0.5 rounded bg-surface-secondary text-sys-blue">
                      {t.ticket_code}
                    </span>
                    <StatusPill status={t.status} size="xs" />
                    <PriorityBadge priority={t.priority} />
                    <span className="text-[12px] text-label-secondary">
                      {t.reporter_department} · {t.reporter_name}
                    </span>
                    {t.product && (
                      <span className="text-[12px] text-label-tertiary">· {t.product.name}</span>
                    )}
                  </div>
                  <h3 className="text-[15px] font-semibold text-label-primary">{t.title}</h3>
                  <p className="text-[13px] text-label-secondary line-clamp-2">{stripHtmlToText(t.description)}</p>
                  <div className="text-[11.5px] text-label-tertiary">{formatDateTime(t.created_at)}</div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="secondary" onClick={() => openEdit(t)}>
                    <Pencil className="w-3.5 h-3.5" /> Triage
                  </Button>
                  {t.converted_task_id ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openTaskInspector(t.converted_task_id!)}
                    >
                      Task #{t.converted_task_id}
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => void handleConvert(t)}>
                      <ArrowRightLeft className="w-3.5 h-3.5" /> Convert
                    </Button>
                  )}
                  <button
                    type="button"
                    title="Delete ticket"
                    onClick={() => void handleDelete(t)}
                    className="p-2 rounded-lg text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SkeletonTransition>

      <SheetModal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Triage Ticket ${editing?.ticket_code || ''}`}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Status</label>
              <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className={inputClass}>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Priority</label>
              <select value={editPriority} onChange={(e) => setEditPriority(e.target.value)} className={inputClass}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Category</label>
              <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className={inputClass}>
                <option value="bug">Bug</option>
                <option value="feature">Feature</option>
                <option value="support">Support</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Product</label>
              <select value={editProductId} onChange={(e) => setEditProductId(e.target.value)} className={inputClass}>
                <option value="">General</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>Resolution Notes</label>
            <textarea
              rows={4}
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className={textareaClass}
              placeholder="Share triage progress or resolution details…"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </SheetModal>
    </div>
  );
}
