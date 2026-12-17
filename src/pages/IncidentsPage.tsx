import React, { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { AlertTriangle, Plus, Repeat, CheckCircle2, Flame, ShieldAlert, Trash2 } from 'lucide-react';
import { incidentApi } from '@/services/api';
import { useProductsQuery } from '@/hooks/queries/useWorkspaceQueries';
import { useIncidentsQuery, useIncidentStatsQuery } from '@/hooks/queries/useOperationsQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  INCIDENT_SEVERITY_OPTIONS,
  INCIDENT_STATUS_OPTIONS,
  INCIDENT_TYPE_OPTIONS,
  getListItemMotion,
  toProductOptions,
  withAllOption,
} from '@/config';
import { queryKeys } from '@/lib/queryKeys';
import type { IncidentResponse } from '@/types';
import { formatDateTime } from '../lib/utils';
import {
  Button,
  EmptyState,
  PriorityBadge,
  RichHtmlContent,
  SearchField,
  SelectField,
  SheetModal,
  SkeletonTransition,
  StatusPill,
  inputClass,
  labelClass,
  textareaClass,
} from '@/components/shared';
import { hasHtmlMarkup, stripHtmlToText } from '@/lib/richHtml';
import { TableListSkeleton } from '../components/ui/PageSkeletons';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';

export function IncidentsPage() {
  const { toast } = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const [severity, setSeverity] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 220);

  const [selected, setSelected] = useState<IncidentResponse | null>(null);
  const [occNote, setOccNote] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [productId, setProductId] = useState<number>(1);
  const [incType, setIncType] = useState('SYSTEM_BUG');
  const [incSeverity, setIncSeverity] = useState('HIGH');
  const [summary, setSummary] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [resolution, setResolution] = useState('');

  const { data: products = [] } = useProductsQuery();
  const statsQuery = useIncidentStatsQuery();
  const listQuery = useIncidentsQuery({
    severity: severity || undefined,
    search: debouncedSearch || undefined,
  });

  const stats = statsQuery.data ?? null;
  const items = listQuery.data?.items ?? [];
  const loading = listQuery.isLoading;

  useEffect(() => {
    if (products.length > 0 && !products.some((p) => p.id === productId)) {
      setProductId(products[0].id);
    }
  }, [products, productId]);

  const [creating, setCreating] = useState(false);
  const [loggingOcc, setLoggingOcc] = useState(false);
  const openReqRef = useRef(0);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || creating) return;
    setCreating(true);
    try {
      await incidentApi.create({
        title: title.trim(),
        product_id: productId,
        type: incType,
        severity: incSeverity,
        summary,
        root_cause: rootCause,
        resolution_steps: resolution,
      });
      toast('Incident logged', 'success');
      setCreateOpen(false);
      setTitle('');
      setSummary('');
      setRootCause('');
      setResolution('');
      await queryClient.invalidateQueries({ queryKey: queryKeys.incidents.all });
    } catch (err) {
      toast('Could not create incident', 'error', err instanceof Error ? err.message : '');
    } finally { setCreating(false); }
  };

  const openIncident = async (inc: IncidentResponse) => {
    const reqId = ++openReqRef.current;
    setSelected(inc);
    try {
      const full = await incidentApi.get(inc.id);
      if (openReqRef.current === reqId) setSelected(full);
    } catch {
      // keep list row fallback
    }
  };

  const handleLogOccurrence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !occNote.trim() || loggingOcc) return;
    setLoggingOcc(true);
    try {
      await incidentApi.logOccurrence(selected.id, occNote.trim());
      const fresh = await incidentApi.get(selected.id);
      setSelected(fresh);
      setOccNote('');
      toast('Occurrence recorded', 'info', `Total count: ${fresh.occurrence_count}`);
      await queryClient.invalidateQueries({ queryKey: queryKeys.incidents.all });
    } catch (err) {
      toast('Could not log occurrence', 'error', err instanceof Error ? err.message : '');
    } finally { setLoggingOcc(false); }
  };

  const handleStatusChange = async (id: number, nextStatus: string) => {
    try {
      await incidentApi.updateStatus(id, nextStatus);
      toast('Incident updated', 'success', `Status → ${nextStatus}`);
      const fresh = await incidentApi.get(id).catch(() => null);
      if (fresh) setSelected(fresh);
      await queryClient.invalidateQueries({ queryKey: queryKeys.incidents.all });
    } catch (err) {
      toast('Update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleDelete = async (id: number) => {
    await confirm({
      title: 'Hapus Incident?',
      description: 'Laporan incident beserta seluruh riwayat occurrence-nya akan dihapus permanen.',
      confirmLabel: 'Hapus',
      destructive: true,
      onConfirm: async () => {
        try {
          await incidentApi.delete(id);
          toast('Incident deleted', 'info');
          setSelected(null);
          await queryClient.invalidateQueries({ queryKey: queryKeys.incidents.all });
        } catch (err) {
          toast('Delete failed', 'error', err instanceof Error ? err.message : '');
        }
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">Production Incidents & SOPs</h2>
          <p className="text-[13px] text-label-secondary">
            Track hotfixes, recurring issues, root-cause analyses, and active SOP playbooks.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" /> Log Incident
        </Button>
      </div>

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          {[
            { label: 'Total Incidents', val: stats.total_incidents, icon: AlertTriangle, color: 'var(--label-primary)' },
            { label: 'Critical Hotfixes', val: stats.critical_hotfixes, icon: Flame, color: 'var(--sys-red)' },
            { label: 'Recurring Issues', val: stats.recurring_issues, icon: Repeat, color: 'var(--sys-orange)' },
            { label: 'Active SOPs', val: stats.active_sops, icon: ShieldAlert, color: 'var(--sys-blue)' },
            { label: 'Resolved', val: stats.resolved_incidents, icon: CheckCircle2, color: 'var(--sys-green)' },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.label} className="apple-card p-4">
                <div className="flex items-center justify-between text-[12px] text-label-secondary">
                  <span>{c.label}</span>
                  <Icon className="w-4 h-4" style={{ color: c.color }} />
                </div>
                <div className="text-[24px] font-semibold tabular-nums mt-1" style={{ color: c.color }}>
                  {c.val}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="apple-card p-3 flex flex-wrap items-center justify-between gap-3">
        <SelectField
          ariaLabel="Filter severity"
          value={severity}
          onChange={setSeverity}
          options={withAllOption('All Severities', INCIDENT_SEVERITY_OPTIONS)}
        />
        <SearchField value={search} onChange={setSearch} placeholder="Search INC code or title…" className="w-full sm:w-64" />
      </div>

      <SkeletonTransition loading={loading} skeleton={<TableListSkeleton rows={5} />}>
      {items.length === 0 ? (
        <EmptyState
          icon={<AlertTriangle className="w-6 h-6" />}
          title="No incidents logged"
          description="Production systems look healthy. Log an incident if an outage or recurring issue requires post-mortem tracking."
        />
      ) : (
        <div className="space-y-3">
          {items.map((inc, idx) => (
            <motion.div
              key={inc.id}
              {...getListItemMotion(idx)}
              onClick={() => void openIncident(inc)}
              className="apple-card p-4 hover:border-sys-blue/45 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-code text-[12px] font-semibold px-2 py-0.5 rounded bg-sys-red/10 text-sys-red">
                    {inc.code}
                  </span>
                  <PriorityBadge priority={inc.severity} />
                  <StatusPill status={inc.status} size="xs" />
                  {inc.product && (
                    <span className="text-[12px] text-label-secondary">· {inc.product.name}</span>
                  )}
                </div>
                <h3 className="text-[15px] font-semibold text-label-primary">{inc.title}</h3>
                {inc.summary && <p className="text-[13px] text-label-secondary line-clamp-1">{stripHtmlToText(inc.summary)}</p>}
              </div>

              <div className="text-right shrink-0 space-y-1">
                <div className="font-mono-code text-[13px] font-semibold tabular-nums">
                  {inc.occurrence_count}× occurred
                </div>
                <div className="text-[11.5px] text-label-tertiary">
                  {formatDateTime(inc.last_occurred_at || inc.occurred_at)}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
      </SkeletonTransition>

      {/* Incident Detail & Occurrence Logger */}
      <SheetModal
        open={Boolean(selected)}
        onClose={() => { openReqRef.current += 1; setSelected(null); }}
        title={selected ? `${selected.code} — ${selected.title}` : ''}
        subtitle={selected ? `${selected.type.replace(/_/g, ' ')} · ${selected.occurrence_count} occurrence(s)` : undefined}
        maxWidth="max-w-2xl"
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PriorityBadge priority={selected.severity} />
                <SelectField
                  ariaLabel="Incident status"
                  size="sm"
                  value={selected.status}
                  onChange={(v) => void handleStatusChange(selected.id, v)}
                  options={INCIDENT_STATUS_OPTIONS}
                />
              </div>
              <Button size="sm" variant="destructive" onClick={() => void handleDelete(selected.id)}>
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </Button>
            </div>

            <div className="space-y-3 text-[13.5px]">
              <div className="p-3.5 rounded-xl bg-surface-secondary/60 border border-separator">
                <div className="text-[11px] font-semibold uppercase text-label-tertiary mb-1">Root Cause</div>
                {selected.root_cause && hasHtmlMarkup(selected.root_cause) ? (
                  <RichHtmlContent html={selected.root_cause} />
                ) : (
                  <p className="whitespace-pre-wrap">{selected.root_cause || 'Under investigation.'}</p>
                )}
              </div>
              <div className="p-3.5 rounded-xl bg-surface-secondary/60 border border-separator">
                <div className="text-[11px] font-semibold uppercase text-label-tertiary mb-1">Resolution / SOP Playbook</div>
                {selected.resolution_steps && hasHtmlMarkup(selected.resolution_steps) ? (
                  <RichHtmlContent html={selected.resolution_steps} />
                ) : (
                  <p className="whitespace-pre-wrap">{selected.resolution_steps || 'Not documented yet.'}</p>
                )}
              </div>
            </div>

            <form onSubmit={handleLogOccurrence} className="space-y-2 pt-3 border-t border-separator">
              <label className={labelClass}>Log New Recurrence</label>
              <div className="flex gap-2">
                <input
                  value={occNote}
                  onChange={(e) => setOccNote(e.target.value)}
                  placeholder="Describe what happened and mitigation taken…"
                  className={inputClass}
                />
                <Button type="submit" loading={loggingOcc}>Log</Button>
              </div>
            </form>

            {selected.occurrences && selected.occurrences.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11.5px] font-semibold uppercase text-label-tertiary">
                  Occurrence Timeline
                </div>
                {selected.occurrences.map((o) => (
                  <div key={o.id} className="p-3 rounded-xl bg-surface-secondary/55 border border-separator text-[12.5px]">
                    <div className="flex justify-between text-[11.5px] text-label-tertiary">
                      <span>{o.logged_by_user?.name || 'Engineer'}</span>
                      <span>{formatDateTime(o.occurred_at)}</span>
                    </div>
                    {hasHtmlMarkup(o.notes) ? (
                      <RichHtmlContent html={o.notes} compact className="mt-1" />
                    ) : (
                      <p className="mt-1 text-label-primary">{o.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </SheetModal>

      <SheetModal open={createOpen} onClose={() => setCreateOpen(false)} title="Log Production Incident">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className={labelClass}>Incident Title *</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Product</label>
              <SelectField ariaLabel="Product" value={String(productId)} onChange={(v) => setProductId(Number(v))} className="w-full" options={toProductOptions(products)} />
            </div>
            <div>
              <label className={labelClass}>Type</label>
              <SelectField ariaLabel="Type" value={incType} onChange={setIncType} className="w-full" options={INCIDENT_TYPE_OPTIONS} />
            </div>
            <div>
              <label className={labelClass}>Severity</label>
              <SelectField ariaLabel="Severity" value={incSeverity} onChange={setIncSeverity} className="w-full" options={INCIDENT_SEVERITY_OPTIONS} />
            </div>
          </div>
          <div>
            <label className={labelClass}>Summary</label>
            <textarea rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} className={textareaClass} />
          </div>
          <div>
            <label className={labelClass}>Root Cause</label>
            <textarea rows={2} value={rootCause} onChange={(e) => setRootCause(e.target.value)} className={textareaClass} />
          </div>
          <div>
            <label className={labelClass}>Resolution / SOP Steps</label>
            <textarea rows={2} value={resolution} onChange={(e) => setResolution(e.target.value)} className={textareaClass} />
          </div>
          <div className="pt-2 flex justify-end gap-2 border-t border-separator">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={creating}>Log Incident</Button>
          </div>
        </form>
      </SheetModal>
    </div>
  );
}
