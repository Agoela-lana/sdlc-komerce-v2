import { CheckCircle2, ExternalLink, FileDown, Pencil, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { toSafeExternalUrl } from '@/services/http';
import { hasHtmlMarkup } from '@/lib/richHtml';
import { Avatar, Button, RichHtmlContent, SheetModal, Skeleton, StatusPill } from '@/components/shared';
import type { DeploymentDetailResponse } from '@/types';
import { DeploymentStatsBar } from './DeploymentStatsBar';

export function DeploymentDetailSheet({
  open,
  onClose,
  detail,
  loading,
  isError,
  errorMessage,
  exporting,
  onRetry,
  onExportDocx,
  onSync,
  onEditTech,
  onReview,
  onCloseDeployment,
}: {
  open: boolean;
  onClose: () => void;
  detail: DeploymentDetailResponse | null;
  loading: boolean;
  isError: boolean;
  errorMessage?: string;
  exporting: boolean;
  onRetry: () => void;
  onExportDocx: (id: number) => void;
  onSync: (id: number) => void;
  onEditTech: () => void;
  onReview: (action: 'ACCEPT' | 'REJECT') => void;
  onCloseDeployment: () => void;
}) {
  return (
    <SheetModal
      open={open}
      onClose={onClose}
      title={detail?.title || 'Loading release…'}
      subtitle={detail ? `${detail.productName} · Requested by ${detail.createdByUserName}` : undefined}
      maxWidth="max-w-2xl"
    >
      {isError ? (
        <div className="p-6 text-center space-y-2">
          <p className="text-[13px] text-label-secondary">
            {errorMessage || 'Gagal memuat detail deployment.'}
          </p>
          <Button size="sm" variant="secondary" onClick={onRetry}>
            Coba Lagi
          </Button>
        </div>
      ) : loading || !detail ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="space-y-5">
          {/* Review / Close Action Bar */}
          <div className="p-3.5 rounded-2xl bg-surface-secondary/70 border border-separator flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={detail.status} />
              <button
                type="button"
                disabled={exporting}
                onClick={() => onExportDocx(detail.id)}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-sys-blue hover:underline ml-2 cursor-pointer disabled:opacity-50"
              >
                <FileDown className="w-3.5 h-3.5" /> {exporting ? 'Exporting…' : 'Export .docx'}
              </button>
              <button
                type="button"
                onClick={() => onSync(detail.id)}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-label-secondary hover:text-label-primary ml-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Sync
              </button>
              <button
                type="button"
                onClick={onEditTech}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-label-secondary hover:text-label-primary ml-1 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" /> Tech Details
              </button>
            </div>

            <div className="flex items-center gap-2">
              {detail.status === 'REQUEST' && (
                <>
                  <Button size="sm" onClick={() => onReview('ACCEPT')}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => onReview('REJECT')}>
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </Button>
                </>
              )}
              {detail.status === 'ACTIVE' && (
                <Button size="sm" onClick={onCloseDeployment}>
                  <ShieldCheck className="w-3.5 h-3.5" /> Close Deployment
                </Button>
              )}
            </div>
          </div>

          {detail.description &&
            (hasHtmlMarkup(detail.description) ? (
              <RichHtmlContent html={detail.description} />
            ) : (
              <p className="text-[13.5px] text-label-secondary leading-relaxed">
                {detail.description}
              </p>
            ))}

          <DeploymentStatsBar deploymentId={detail.id} />

          {/* Reviewers */}
          <div>
            <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-label-tertiary mb-2">
              Reviewers
            </h4>
            <div className="flex flex-wrap gap-2">
              {detail.reviewers.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-secondary/60 border border-separator"
                >
                  <Avatar name={r.name} src={r.avatar} size="xs" />
                  <span className="text-[12.5px] font-medium">{r.name}</span>
                  <StatusPill
                    status={r.status === 'ACCEPTED' ? 'live' : r.status === 'REJECTED' ? 'rejected' : 'request'}
                    size="xs"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Technical Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
            <div className="p-3 rounded-xl bg-surface-secondary/55 border border-separator">
              <div className="text-[11px] font-semibold uppercase text-label-tertiary mb-1">Affected Services</div>
              <div className="font-mono-code text-[12px]">{detail.affectedServices || 'None'}</div>
            </div>
            <div className="p-3 rounded-xl bg-surface-secondary/55 border border-separator">
              <div className="text-[11px] font-semibold uppercase text-label-tertiary mb-1">Affected Databases</div>
              <div className="font-mono-code text-[12px]">{detail.affectedDatabases || 'None'}</div>
            </div>
            {detail.envChanges && (
              <div className="sm:col-span-2 p-3 rounded-xl bg-surface-secondary/55 border border-separator">
                <div className="text-[11px] font-semibold uppercase text-label-tertiary mb-1">Environment Changes</div>
                <pre className="font-mono-code text-[11.5px] whitespace-pre-wrap text-label-primary">{detail.envChanges}</pre>
              </div>
            )}
          </div>

          {/* Tasks */}
          <div>
            <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-label-tertiary mb-2">
              Included Tasks ({detail.tasks.length})
            </h4>
            <div className="space-y-2">
              {detail.tasks.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-xl bg-surface-secondary/55 border border-separator flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-mono-code text-[11.5px] text-sys-blue mr-2">{t.task_code}</span>
                    <span className="text-[13px] font-medium">{t.name}</span>
                  </div>
                  <StatusPill status={t.status} size="xs" />
                </div>
              ))}
            </div>
          </div>

          {detail.mergeRequests && detail.mergeRequests.length > 0 && (
            <div>
              <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-label-tertiary mb-2">
                Merge Requests
              </h4>
              <div className="space-y-1.5">
                {detail.mergeRequests.map((mr, i) => {
                  const safeUrl = toSafeExternalUrl(mr.url);
                  if (!safeUrl) return null;
                  return (
                    <a
                      key={i}
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-surface-secondary/55 hover:bg-surface-secondary text-[12.5px] text-sys-blue"
                    >
                      <span className="truncate">{mr.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </SheetModal>
  );
}
