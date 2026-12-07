import React, { useCallback, useEffect, useState } from 'react';
import { Rocket, CheckCircle2, XCircle, FileDown, ShieldCheck, Clock, ExternalLink } from 'lucide-react';
import { deploymentApi } from '../lib/api';
import type { DeploymentDetailResponse, DeploymentListResponse } from '../types/api';
import { formatDateTime } from '../lib/utils';
import {
  Avatar,
  Button,
  EmptyState,
  SearchField,
  SheetModal,
  Skeleton,
  SkeletonTransition,
  StatusPill,
} from '../components/ui/Primitives';
import { CardGridSkeleton } from '../components/ui/PageSkeletons';
import { useToast } from '../context/ToastContext';

export function DeploymentsPage() {
  const { toast } = useToast();
  const [rows, setRows] = useState<DeploymentListResponse[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [detail, setDetail] = useState<DeploymentDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await deploymentApi.list({
        status: statusFilter || undefined,
        search: search || undefined,
        limit: 30,
      });
      setRows(res.deployments);
    } catch (err) {
      toast('Could not load deployments', 'error', err instanceof Error ? err.message : '');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (id: number) => {
    setDetailLoading(true);
    try {
      const d = await deploymentApi.get(id);
      setDetail(d);
    } catch (err) {
      toast('Failed to load deployment details', 'error', err instanceof Error ? err.message : '');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleReview = async (action: 'ACCEPT' | 'REJECT') => {
    if (!detail) return;
    try {
      await deploymentApi.review(detail.id, action);
      toast(`Deployment ${action === 'ACCEPT' ? 'approved' : 'rejected'}`, action === 'ACCEPT' ? 'success' : 'error');
      await openDetail(detail.id);
      load();
    } catch (err) {
      toast('Review action failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleClose = async () => {
    if (!detail) return;
    try {
      await deploymentApi.close(detail.id, { has_understandable_bugs: false, understandable_bugs_notes: '' });
      toast('Deployment closed & task snapshots frozen', 'success');
      await openDetail(detail.id);
      load();
    } catch (err) {
      toast('Cannot close deployment', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[20px] font-semibold font-display">Deployments</h2>
        <p className="text-[13px] text-[var(--label-secondary)]">
          Release approval pipeline: <span className="font-mono-code text-[12px]">REQUEST → ACTIVE → COMPLETED</span> (requires all internal tasks live to close).
        </p>
      </div>

      <div className="apple-card p-3 flex flex-wrap items-center justify-between gap-3">
        <select
          aria-label="Filter deployment status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13px] cursor-pointer"
        >
          <option value="">All Statuses</option>
          <option value="REQUEST">Pending Review (REQUEST)</option>
          <option value="ACTIVE">Active</option>
          <option value="STAGING">Staging</option>
          <option value="COMPLETED">Completed</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <SearchField value={search} onChange={setSearch} placeholder="Search release title…" className="w-full sm:w-64" />
      </div>

      <SkeletonTransition loading={loading} skeleton={<CardGridSkeleton cards={4} />}>
      {rows.length === 0 ? (
        <EmptyState
          icon={<Rocket className="w-6 h-6" />}
          title="No deployments scheduled"
          description="Deployment requests will appear here once submitted with reviewers, staging date, and target tasks."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {rows.map((dep) => (
            <div
              key={dep.id}
              onClick={() => openDetail(dep.id)}
              className="apple-card p-5 space-y-3.5 hover:border-[var(--sys-blue)]/45 transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)]">
                  {dep.productName}
                </span>
                <StatusPill status={dep.status} size="xs" />
              </div>
              <h3 className="text-[15.5px] font-semibold text-[var(--label-primary)]">{dep.title}</h3>
              <div className="grid grid-cols-2 gap-3 text-[12px] text-[var(--label-secondary)] pt-1">
                <div>
                  <div className="text-[11px] text-[var(--label-tertiary)]">Staging Window</div>
                  <div className="font-medium text-[var(--label-primary)]">{formatDateTime(dep.stagingDate)}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--label-tertiary)]">Production Deploy</div>
                  <div className="font-medium text-[var(--label-primary)]">{formatDateTime(dep.deploymentDate)}</div>
                </div>
              </div>
              <div className="pt-3 border-t border-[var(--separator)] flex items-center justify-between text-[12px]">
                <span className="tabular-nums text-[var(--label-secondary)]">
                  {dep.completedTasks}/{dep.totalTasks} tasks live
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--label-tertiary)] tabular-nums">
                  <Clock className="w-3.5 h-3.5" /> Est. downtime: {dep.estimatedDowntime}m
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
      </SkeletonTransition>

      {/* Deployment Detail Sheet */}
      <SheetModal
        open={Boolean(detail) || detailLoading}
        onClose={() => setDetail(null)}
        title={detail?.title || 'Loading release…'}
        subtitle={detail ? `${detail.productName} · Requested by ${detail.createdByUserName}` : undefined}
        maxWidth="max-w-2xl"
      >
        {detailLoading || !detail ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="space-y-5">
            {/* Review / Close Action Bar */}
            <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-secondary)]/70 border border-[var(--separator)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <StatusPill status={detail.status} />
                <a
                  href={deploymentApi.exportDocxUrl(detail.id)}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--sys-blue)] hover:underline ml-2"
                >
                  <FileDown className="w-3.5 h-3.5" /> Export .docx
                </a>
              </div>

              <div className="flex items-center gap-2">
                {detail.status === 'REQUEST' && (
                  <>
                    <Button size="sm" onClick={() => handleReview('ACCEPT')}>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => handleReview('REJECT')}>
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </Button>
                  </>
                )}
                {detail.status === 'ACTIVE' && (
                  <Button size="sm" onClick={handleClose}>
                    <ShieldCheck className="w-3.5 h-3.5" /> Close Deployment
                  </Button>
                )}
              </div>
            </div>

            {detail.description && (
              <p className="text-[13.5px] text-[var(--label-secondary)] leading-relaxed">{detail.description}</p>
            )}

            {/* Reviewers */}
            <div>
              <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] mb-2">
                Reviewers
              </h4>
              <div className="flex flex-wrap gap-2">
                {detail.reviewers.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-surface-secondary)]/60 border border-[var(--separator)]"
                  >
                    <Avatar name={r.name} src={r.avatar} size="xs" />
                    <span className="text-[12.5px] font-medium">{r.name}</span>
                    <StatusPill status={r.status === 'ACCEPTED' ? 'live' : r.status === 'REJECTED' ? 'rejected' : 'request'} size="xs" />
                  </div>
                ))}
              </div>
            </div>

            {/* Technical Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
              <div className="p-3 rounded-xl bg-[var(--bg-surface-secondary)]/55 border border-[var(--separator)]">
                <div className="text-[11px] font-semibold uppercase text-[var(--label-tertiary)] mb-1">Affected Services</div>
                <div className="font-mono-code text-[12px]">{detail.affectedServices || 'None'}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-surface-secondary)]/55 border border-[var(--separator)]">
                <div className="text-[11px] font-semibold uppercase text-[var(--label-tertiary)] mb-1">Affected Databases</div>
                <div className="font-mono-code text-[12px]">{detail.affectedDatabases || 'None'}</div>
              </div>
              {detail.envChanges && (
                <div className="sm:col-span-2 p-3 rounded-xl bg-[var(--bg-surface-secondary)]/55 border border-[var(--separator)]">
                  <div className="text-[11px] font-semibold uppercase text-[var(--label-tertiary)] mb-1">Environment Changes</div>
                  <pre className="font-mono-code text-[11.5px] whitespace-pre-wrap text-[var(--label-primary)]">{detail.envChanges}</pre>
                </div>
              )}
            </div>

            {/* Tasks */}
            <div>
              <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] mb-2">
                Included Tasks ({detail.tasks.length})
              </h4>
              <div className="space-y-2">
                {detail.tasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-[var(--bg-surface-secondary)]/55 border border-[var(--separator)] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="font-mono-code text-[11.5px] text-[var(--sys-blue)] mr-2">{t.task_code}</span>
                      <span className="text-[13px] font-medium">{t.name}</span>
                    </div>
                    <StatusPill status={t.status} size="xs" />
                  </div>
                ))}
              </div>
            </div>

            {detail.mergeRequests && detail.mergeRequests.length > 0 && (
              <div>
                <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] mb-2">
                  Merge Requests
                </h4>
                <div className="space-y-1.5">
                  {detail.mergeRequests.map((mr, i) => (
                    <a
                      key={i}
                      href={mr.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--bg-surface-secondary)]/55 hover:bg-[var(--bg-surface-secondary)] text-[12.5px] text-[var(--sys-blue)]"
                    >
                      <span className="truncate">{mr.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </SheetModal>
    </div>
  );
}
