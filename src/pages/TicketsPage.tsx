import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Ticket, ArrowRightLeft, ExternalLink } from 'lucide-react';
import { ticketApi } from '../lib/api';
import type { TicketResponse } from '../types/api';
import type { WorkspaceOutletContext } from '../components/layout/AppShell';
import { formatDateTime } from '../lib/utils';
import {
  Button,
  EmptyState,
  PriorityBadge,
  SearchField,
  SkeletonTransition,
  StatusPill,
} from '../components/ui/Primitives';
import { TableListSkeleton } from '../components/ui/PageSkeletons';
import { useToast } from '../context/ToastContext';

export function TicketsPage() {
  const { openTaskInspector } = useOutletContext<WorkspaceOutletContext>();
  const { toast } = useToast();
  const [items, setItems] = useState<TicketResponse[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ticketApi.list({ status: statusFilter || undefined, search: search || undefined });
      setItems(res.items);
    } catch (err) {
      toast('Could not load tickets', 'error', err instanceof Error ? err.message : '');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConvert = async (tkt: TicketResponse) => {
    try {
      await ticketApi.convertToTask(tkt.id);
      toast('Converted to engineering task', 'success', `${tkt.ticket_code} moved to backlog`);
      load();
    } catch (err) {
      toast('Conversion failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">Support Tickets</h2>
          <p className="text-[13px] text-[var(--label-secondary)]">
            Triage incoming internal & operational requests and convert them directly into SDLC tasks.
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
          className="h-9 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13px] cursor-pointer"
        >
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
        <SearchField value={search} onChange={setSearch} placeholder="Search ticket code or title…" className="w-full sm:w-64" />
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
            <div key={t.id} className="apple-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-code text-[12px] font-semibold px-2 py-0.5 rounded bg-[var(--bg-surface-secondary)] text-[var(--sys-blue)]">
                    {t.ticket_code}
                  </span>
                  <StatusPill status={t.status} size="xs" />
                  <PriorityBadge priority={t.priority} />
                  <span className="text-[12px] text-[var(--label-secondary)]">
                    {t.reporter_department} · {t.reporter_name}
                  </span>
                  {t.product && <span className="text-[12px] text-[var(--label-tertiary)]">· {t.product.name}</span>}
                </div>
                <h3 className="text-[15px] font-semibold text-[var(--label-primary)]">{t.title}</h3>
                <p className="text-[13px] text-[var(--label-secondary)] line-clamp-2">{t.description}</p>
                <div className="text-[11.5px] text-[var(--label-tertiary)]">{formatDateTime(t.created_at)}</div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {t.converted_task_id ? (
                  <Button size="sm" variant="secondary" onClick={() => openTaskInspector(t.converted_task_id!)}>
                    View Linked Task #{t.converted_task_id}
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => handleConvert(t)}>
                    <ArrowRightLeft className="w-3.5 h-3.5" /> Convert to Task
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      </SkeletonTransition>
    </div>
  );
}
