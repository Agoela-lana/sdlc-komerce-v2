import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Plus, Repeat, CheckCircle2, Flame, ShieldAlert } from 'lucide-react';
import { incidentApi, productApi } from '../lib/api';
import type { IncidentResponse, IncidentStatsResponse, ProductResponse } from '../types/api';
import { formatDateTime } from '../lib/utils';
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
} from '../components/ui/Primitives';
import { TableListSkeleton } from '../components/ui/PageSkeletons';
import { useToast } from '../context/ToastContext';

export function IncidentsPage() {
  const { toast } = useToast();
  const [stats, setStats] = useState<IncidentStatsResponse | null>(null);
  const [items, setItems] = useState<IncidentResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [severity, setSeverity] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    productApi.list().then((p) => {
      setProducts(p);
      if (p.length > 0) setProductId(p[0].id);
    }).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [st, list] = await Promise.all([
        incidentApi.stats().catch(() => null),
        incidentApi.list({ severity: severity || undefined, search: search || undefined }),
      ]);
      setStats(st);
      setItems(list.items);
    } catch (err) {
      toast('Could not load incidents', 'error', err instanceof Error ? err.message : '');
    } finally {
      setLoading(false);
    }
  }, [severity, search, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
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
      load();
    } catch (err) {
      toast('Could not create incident', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleLogOccurrence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !occNote.trim()) return;
    try {
      const updated = await incidentApi.logOccurrence(selected.id, occNote.trim());
      setSelected(updated);
      setOccNote('');
      toast('Occurrence recorded', 'info', `Total count: ${updated.occurrence_count}`);
      load();
    } catch (err) {
      toast('Could not log occurrence', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleResolve = async (id: number) => {
    try {
      await incidentApi.updateStatus(id, 'RESOLVED');
      toast('Incident marked resolved', 'success');
      setSelected(null);
      load();
    } catch (err) {
      toast('Update failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">Production Incidents & SOPs</h2>
          <p className="text-[13px] text-[var(--label-secondary)]">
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
                <div className="flex items-center justify-between text-[12px] text-[var(--label-secondary)]">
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
        <select
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          className="h-9 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13px] cursor-pointer"
        >
          <option value="">All Severities</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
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
          {items.map((inc) => (
            <div
              key={inc.id}
              onClick={() => setSelected(inc)}
              className="apple-card p-4 hover:border-[var(--sys-blue)]/45 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-code text-[12px] font-semibold px-2 py-0.5 rounded bg-[var(--sys-red)]/10 text-[var(--sys-red)]">
                    {inc.code}
                  </span>
                  <PriorityBadge priority={inc.severity} />
                  <StatusPill status={inc.status} size="xs" />
                  {inc.product && (
                    <span className="text-[12px] text-[var(--label-secondary)]">· {inc.product.name}</span>
                  )}
                </div>
                <h3 className="text-[15px] font-semibold text-[var(--label-primary)]">{inc.title}</h3>
                {inc.summary && <p className="text-[13px] text-[var(--label-secondary)] line-clamp-1">{inc.summary}</p>}
              </div>

              <div className="text-right shrink-0 space-y-1">
                <div className="font-mono-code text-[13px] font-semibold tabular-nums">
                  {inc.occurrence_count}× occurred
                </div>
                <div className="text-[11.5px] text-[var(--label-tertiary)]">
                  {formatDateTime(inc.last_occurred_at || inc.occurred_at)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      </SkeletonTransition>

      {/* Incident Detail & Occurrence Logger */}
      <SheetModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.code} — ${selected.title}` : ''}
        subtitle={selected ? `${selected.type.replace(/_/g, ' ')} · ${selected.occurrence_count} occurrence(s)` : undefined}
        maxWidth="max-w-2xl"
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PriorityBadge priority={selected.severity} />
                <StatusPill status={selected.status} />
              </div>
              {selected.status !== 'RESOLVED' && selected.status !== 'PERMANENTLY_FIXED' && (
                <Button size="sm" onClick={() => handleResolve(selected.id)}>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                </Button>
              )}
            </div>

            <div className="space-y-3 text-[13.5px]">
              <div className="p-3.5 rounded-xl bg-[var(--bg-surface-secondary)]/60 border border-[var(--separator)]">
                <div className="text-[11px] font-semibold uppercase text-[var(--label-tertiary)] mb-1">Root Cause</div>
                <p className="whitespace-pre-wrap">{selected.root_cause || 'Under investigation.'}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-surface-secondary)]/60 border border-[var(--separator)]">
                <div className="text-[11px] font-semibold uppercase text-[var(--label-tertiary)] mb-1">Resolution / SOP Playbook</div>
                <p className="whitespace-pre-wrap">{selected.resolution_steps || 'Not documented yet.'}</p>
              </div>
            </div>

            <form onSubmit={handleLogOccurrence} className="space-y-2 pt-3 border-t border-[var(--separator)]">
              <label className={labelClass}>Log New Recurrence</label>
              <div className="flex gap-2">
                <input
                  value={occNote}
                  onChange={(e) => setOccNote(e.target.value)}
                  placeholder="Describe what happened and mitigation taken…"
                  className={inputClass}
                />
                <Button type="submit">Log</Button>
              </div>
            </form>

            {selected.occurrences && selected.occurrences.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11.5px] font-semibold uppercase text-[var(--label-tertiary)]">
                  Occurrence Timeline
                </div>
                {selected.occurrences.map((o) => (
                  <div key={o.id} className="p-3 rounded-xl bg-[var(--bg-surface-secondary)]/55 border border-[var(--separator)] text-[12.5px]">
                    <div className="flex justify-between text-[11.5px] text-[var(--label-tertiary)]">
                      <span>{o.logged_by_user?.name || 'Engineer'}</span>
                      <span>{formatDateTime(o.occurred_at)}</span>
                    </div>
                    <p className="mt-1 text-[var(--label-primary)]">{o.notes}</p>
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
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Product</label>
              <select value={productId} onChange={(e) => setProductId(Number(e.target.value))} className={inputClass}>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Type</label>
              <select value={incType} onChange={(e) => setIncType(e.target.value)} className={inputClass}>
                <option value="SYSTEM_BUG">System Bug</option>
                <option value="CRITICAL_HOTFIX">Critical Hotfix</option>
                <option value="RECURRING_ISSUE">Recurring Issue</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Severity</label>
              <select value={incSeverity} onChange={(e) => setIncSeverity(e.target.value)} className={inputClass}>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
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
          <div className="pt-2 flex justify-end gap-2 border-t border-[var(--separator)]">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Log Incident</Button>
          </div>
        </form>
      </SheetModal>
    </div>
  );
}
