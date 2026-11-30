import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Zap, Plus, RefreshCw, CheckCircle2, FileText, AlertTriangle, Calendar } from 'lucide-react';
import { productApi, sprintApi } from '../lib/api';
import type { ClickUpSprintResponse, InternalSprintResponse, ProductResponse } from '../types/api';
import type { WorkspaceOutletContext } from '../components/layout/AppShell';
import { formatShortDate } from '../lib/utils';
import {
  Button,
  EmptyState,
  SearchField,
  SegmentedControl,
  SheetModal,
  Skeleton,
  StatusPill,
  inputClass,
  labelClass,
  textareaClass,
} from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';

type SprintSource = 'internal' | 'clickup';

export function SprintsPage() {
  const { openTaskInspector } = useOutletContext<WorkspaceOutletContext>();
  const { toast } = useToast();

  const [source, setSource] = useState<SprintSource>('internal');
  const [internalSprints, setInternalSprints] = useState<InternalSprintResponse[]>([]);
  const [clickupSprints, setClickupSprints] = useState<ClickUpSprintResponse[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedSprint, setSelectedSprint] = useState<InternalSprintResponse | null>(null);
  const [closeNotes, setCloseNotes] = useState('');
  const [closing, setClosing] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formProductId, setFormProductId] = useState(1);
  const [formStart, setFormStart] = useState('');
  const [formEnd, setFormEnd] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [reqBackend, setReqBackend] = useState(true);
  const [reqQa, setReqQa] = useState(true);

  useEffect(() => {
    productApi.list().then((p) => {
      setProducts(p);
      if (p.length > 0) setFormProductId(p[0].id);
    }).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (source === 'internal') {
        const res = await sprintApi.listInternal({ status: statusFilter || undefined, search: search || undefined, limit: 30 });
        setInternalSprints(res.sprints);
      } else {
        const res = await sprintApi.listClickUp({ status: statusFilter || undefined, search: search || undefined, limit: 30 });
        setClickupSprints(res.sprints);
      }
    } catch (err) {
      toast('Could not load sprints', 'error', err instanceof Error ? err.message : '');
    } finally {
      setLoading(false);
    }
  }, [source, statusFilter, search, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (id: number) => {
    try {
      const detail = await sprintApi.getInternal(id);
      setSelectedSprint(detail);
      setCloseNotes(detail.close_notes || '');
    } catch (err) {
      toast('Could not load sprint details', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formStart || !formEnd) return;
    try {
      await sprintApi.createInternal({
        title: formTitle.trim(),
        product_id: formProductId,
        start_date: `${formStart}T00:00:00Z`,
        end_date: `${formEnd}T23:59:59Z`,
        notes: formNotes,
        status: 'ACTIVE',
        require_docs_backend: reqBackend,
        require_docs_qa: reqQa,
      });
      toast('Internal sprint created', 'success');
      setCreateOpen(false);
      setFormTitle('');
      setFormNotes('');
      load();
    } catch (err) {
      toast('Could not create sprint', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleCloseSprint = async () => {
    if (!selectedSprint) return;
    setClosing(true);
    try {
      await sprintApi.closeInternal(selectedSprint.id, closeNotes);
      toast('Sprint closed & KPI snapshot saved', 'success');
      setSelectedSprint(null);
      load();
    } catch (err) {
      toast('Could not close sprint', 'error', err instanceof Error ? err.message : '');
    } finally {
      setClosing(false);
    }
  };

  const handleSync = async (id: number) => {
    try {
      const updated = await sprintApi.syncInternal(id);
      setSelectedSprint(updated);
      toast('Sprint snapshot synced', 'success');
      load();
    } catch (err) {
      toast('Sync failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">Sprints</h2>
          <p className="text-[13px] text-[var(--label-secondary)]">
            Track live sprint scope, required documentation, revisions, and KPI snapshots.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" /> New Internal Sprint
        </Button>
      </div>

      <div className="apple-card p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl<SprintSource>
            value={source}
            onChange={setSource}
            options={[
              { value: 'internal', label: 'Internal Sprints' },
              { value: 'clickup', label: 'ClickUp Sprints' },
            ]}
          />
          <select
            aria-label="Filter sprint status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13px] cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="PLANNING">Planning</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
        <SearchField value={search} onChange={setSearch} placeholder="Search sprints…" className="w-full sm:w-64" />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      ) : source === 'internal' ? (
        internalSprints.length === 0 ? (
          <EmptyState
            icon={<Zap className="w-6 h-6" />}
            title="No internal sprints yet"
            description="Create an internal sprint to group tasks, enforce docs requirements, and calculate KPI scores."
            action={
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="w-4 h-4" /> Create First Sprint
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {internalSprints.map((sp) => (
              <div
                key={sp.id}
                onClick={() => openDetail(sp.id)}
                className="apple-card p-5 space-y-3.5 hover:border-[var(--sys-blue)]/45 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)]">
                      {sp.product_name}
                    </span>
                    <StatusPill status={sp.status} size="xs" />
                  </div>
                  <h3 className="text-[15px] font-semibold text-[var(--label-primary)] leading-snug">
                    {sp.title}
                  </h3>
                  {sp.notes && (
                    <p className="text-[12.5px] text-[var(--label-secondary)] line-clamp-2">{sp.notes}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-[var(--separator)] space-y-2">
                  <div className="flex items-center justify-between text-[12px] text-[var(--label-secondary)]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatShortDate(sp.start_date)} – {formatShortDate(sp.end_date)}
                    </span>
                    <span className="font-mono-code font-medium text-[var(--label-primary)]">
                      {sp.total_tasks} tasks · {sp.total_subtasks} sub
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {sp.require_docs_erd && (
                      <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-[var(--sys-indigo)]/10 text-[var(--sys-indigo)] font-medium">
                        ERD
                      </span>
                    )}
                    {sp.require_docs_swagger && (
                      <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-[var(--sys-blue)]/10 text-[var(--sys-blue)] font-medium">
                        Swagger
                      </span>
                    )}
                    {sp.require_docs_tc && (
                      <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-[var(--sys-purple)]/10 text-[var(--sys-purple)] font-medium">
                        TC
                      </span>
                    )}
                    {sp.require_docs_bugs && (
                      <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-[var(--sys-orange)]/10 text-[var(--sys-orange)] font-medium">
                        Bugs
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : clickupSprints.length === 0 ? (
        <EmptyState
          icon={<Zap className="w-6 h-6" />}
          title="No ClickUp sprints synced"
          description="Legacy ClickUp sprints appear here once created or synced from your ClickUp Space."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {clickupSprints.map((sp) => (
            <div key={sp.id} className="apple-card p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-medium text-[var(--label-secondary)]">{sp.product_name || 'ClickUp'}</span>
                <StatusPill status={sp.status} size="xs" />
              </div>
              <h3 className="text-[15px] font-semibold">{sp.title}</h3>
              <p className="text-[12.5px] text-[var(--label-secondary)]">
                {formatShortDate(sp.start_date)} – {formatShortDate(sp.end_date)} · {sp.total_tasks || 0} tasks
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Sprint Detail Sheet */}
      <SheetModal
        open={Boolean(selectedSprint)}
        onClose={() => setSelectedSprint(null)}
        title={selectedSprint?.title || ''}
        subtitle={
          selectedSprint
            ? `${selectedSprint.product_name} · ${formatShortDate(selectedSprint.start_date)} – ${formatShortDate(selectedSprint.end_date)}`
            : ''
        }
        maxWidth="max-w-2xl"
      >
        {selectedSprint && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusPill status={selectedSprint.status} />
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => handleSync(selectedSprint.id)}>
                  <RefreshCw className="w-3.5 h-3.5" /> Sync Snapshot
                </Button>
              </div>
            </div>

            <div>
              <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] mb-2">
                Sprint Tasks ({selectedSprint.tasks?.length || 0})
              </h4>
              {selectedSprint.tasks && selectedSprint.tasks.length > 0 ? (
                <div className="space-y-2">
                  {selectedSprint.tasks.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => {
                        setSelectedSprint(null);
                        openTaskInspector(t.task_id);
                      }}
                      className="p-3 rounded-xl bg-[var(--bg-surface-secondary)]/60 border border-[var(--separator)] hover:border-[var(--sys-blue)]/40 cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-code text-[11.5px] text-[var(--label-secondary)]">{t.task_code}</span>
                          <span className="text-[13.5px] font-medium truncate">{t.title}</span>
                          {t.is_revision && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sys-red)]">
                              <AlertTriangle className="w-3 h-3" /> Revised
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-code text-[12px] font-semibold text-[var(--sys-blue)]">
                          {t.total_points} pts
                        </span>
                        <StatusPill status={t.status} size="xs" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-[var(--label-secondary)]">No tasks attached to this sprint.</p>
              )}
            </div>

            <div>
              <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] mb-2 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" /> Sprint Documentation ({selectedSprint.documentations?.length || 0})
              </h4>
              {selectedSprint.documentations && selectedSprint.documentations.length > 0 ? (
                <div className="space-y-2">
                  {selectedSprint.documentations.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3 rounded-xl bg-[var(--bg-surface-secondary)]/55 border border-[var(--separator)] flex items-center justify-between gap-2"
                    >
                      <div>
                        <span className="text-[12px] font-semibold px-2 py-0.5 rounded bg-[var(--sys-blue)]/10 text-[var(--sys-blue)] mr-2">
                          {doc.doc_type}
                        </span>
                        <span className="text-[13px] font-medium">{doc.user_name}</span>
                        <p className="text-[12px] text-[var(--label-secondary)] mt-1">{doc.notes}</p>
                      </div>
                      {doc.links && (
                        <a
                          href={doc.links}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[12px] text-[var(--sys-blue)] hover:underline shrink-0"
                        >
                          Open Link →
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-[var(--label-secondary)]">No documentation links submitted yet.</p>
              )}
            </div>

            {selectedSprint.status !== 'COMPLETED' && (
              <div className="pt-4 border-t border-[var(--separator)] space-y-3">
                <label className={labelClass}>Close Sprint & Freeze KPI Performance</label>
                <textarea
                  rows={2}
                  value={closeNotes}
                  onChange={(e) => setCloseNotes(e.target.value)}
                  placeholder="Optional retrospective or release notes…"
                  className={textareaClass}
                />
                <Button onClick={handleCloseSprint} loading={closing}>
                  <CheckCircle2 className="w-4 h-4" /> Close Sprint & Calculate KPI
                </Button>
              </div>
            )}
          </div>
        )}
      </SheetModal>

      {/* Create Internal Sprint Sheet */}
      <SheetModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Internal Sprint"
        subtitle="Configure sprint timeline and documentation scoring rules."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className={labelClass}>Sprint Title *</label>
            <input
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g., Sprint 25 — Card Controls v2"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Product Space *</label>
            <select
              value={formProductId}
              onChange={(e) => setFormProductId(Number(e.target.value))}
              className={inputClass}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Start Date *</label>
              <input required type="date" value={formStart} onChange={(e) => setFormStart(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>End Date *</label>
              <input required type="date" value={formEnd} onChange={(e) => setFormEnd(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
              <input type="checkbox" checked={reqBackend} onChange={(e) => setReqBackend(e.target.checked)} />
              Require Backend Docs (ERD/Swagger)
            </label>
            <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
              <input type="checkbox" checked={reqQa} onChange={(e) => setReqQa(e.target.checked)} />
              Require QA Docs (TC/Bugs)
            </label>
          </div>
          <div>
            <label className={labelClass}>Sprint Goal / Notes</label>
            <textarea rows={3} value={formNotes} onChange={(e) => setFormNotes(e.target.value)} className={textareaClass} />
          </div>
          <div className="pt-2 flex justify-end gap-2 border-t border-[var(--separator)]">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Sprint</Button>
          </div>
        </form>
      </SheetModal>
    </div>
  );
}
