import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Rocket, Clock, Plus, Download } from 'lucide-react';
import { deploymentApi } from '@/services/api';
import { useProductsQuery } from '@/hooks/queries/useWorkspaceQueries';
import {
  useDeploymentDetailQuery,
  useDeploymentsQuery,
} from '@/hooks/queries/usePlanningQueries';
import { CreateDeploymentModal, EditTechnicalDetailsModal } from '@/features/deployments/CreateDeploymentModal';
import { DeploymentDetailSheet } from '@/features/deployments/DeploymentDetailSheet';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { queryKeys } from '@/lib/queryKeys';
import { formatDateTime } from '../lib/utils';
import {
  Button,
  EmptyState,
  SearchField,
  SkeletonTransition,
  StatusPill,
} from '@/components/shared';
import { CardGridSkeleton } from '../components/ui/PageSkeletons';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';

export function DeploymentsPage() {
  const { toast } = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [deployDate, setDeployDate] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 220);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingTech, setEditingTech] = useState(false);
  const [exporting, setExporting] = useState(false);

  const { data: products = [] } = useProductsQuery();
  const listQuery = useDeploymentsQuery({
    status: statusFilter || undefined,
    product_id: productFilter || undefined,
    deploy_date: deployDate || undefined,
    search: debouncedSearch || undefined,
    limit: 30,
  });
  const detailQuery = useDeploymentDetailQuery(selectedId);

  const rows = listQuery.data?.deployments ?? [];
  const loading = listQuery.isLoading;
  const detail = detailQuery.data ?? null;
  const detailLoading = detailQuery.isLoading;

  const openDetail = (id: number) => {
    setSelectedId(id);
  };

  const handleReview = async (action: 'ACCEPT' | 'REJECT') => {
    if (!detail) return;
    try {
      await deploymentApi.review(detail.id, action);
      toast(`Deployment ${action === 'ACCEPT' ? 'approved' : 'rejected'}`, action === 'ACCEPT' ? 'success' : 'error');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.deployments.detail(detail.id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.deployments.all }),
      ]);
    } catch (err) {
      toast('Review action failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleClose = async () => {
    if (!detail) return;
    await confirm({
      title: 'Tutup Deployment?',
      description: 'Snapshot seluruh task pada deployment ini akan dibekukan dan tidak dapat diubah lagi.',
      confirmLabel: 'Tutup Deployment',
      destructive: true,
      onConfirm: async () => {
        try {
          await deploymentApi.close(detail.id, { has_understandable_bugs: false, understandable_bugs_notes: '' });
          toast('Deployment closed & task snapshots frozen', 'success');
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: queryKeys.deployments.detail(detail.id) }),
            queryClient.invalidateQueries({ queryKey: queryKeys.deployments.all }),
          ]);
        } catch (err) { toast('Cannot close deployment', 'error', err instanceof Error ? err.message : ''); }
      },
    });
  };

  const handleExportDocx = async (id: number) => {
    setExporting(true);
    try {
      await deploymentApi.exportDocx(id);
    } catch (err) {
      toast('Export failed', 'error', err instanceof Error ? err.message : '');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">Deployments</h2>
          <p className="text-[13px] text-label-secondary">
            Release approval pipeline: <span className="font-mono-code text-[12px]">REQUEST → ACTIVE → COMPLETED</span> (requires all internal tasks live to close).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={exporting}
            onClick={async () => {
              setExporting(true);
              try {
                await deploymentApi.exportExcel({ product_id: productFilter || undefined, deploy_date: deployDate || undefined, search: debouncedSearch || undefined });
              } catch (err) { toast('Export Excel failed', 'error', err instanceof Error ? err.message : ''); }
              finally { setExporting(false); }
            }}
          >
            <Download className="w-3.5 h-3.5" /> Export Excel
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" /> New Deployment
          </Button>
        </div>
      </div>

      <div className="apple-card p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter deployment status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-[10px] bg-surface-secondary border border-separator text-[13px] cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="REQUEST">Pending Review (REQUEST)</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
            <option value="REVISI">Revisi</option>
          </select>
          <select
            aria-label="Filter deployment product"
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            className="h-9 px-3 rounded-[10px] bg-surface-secondary border border-separator text-[13px] cursor-pointer"
          >
            <option value="">All Products</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Filter by deploy date"
            value={deployDate}
            onChange={(e) => setDeployDate(e.target.value)}
            className="h-9 px-3 rounded-[10px] bg-surface-secondary border border-separator text-[13px]"
          />
        </div>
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
              className="apple-card p-5 space-y-3.5 hover:border-sys-blue/45 transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded-md bg-surface-secondary text-label-secondary">
                  {dep.productName}
                </span>
                <StatusPill status={dep.status} size="xs" />
              </div>
              <h3 className="text-[15.5px] font-semibold text-label-primary">{dep.title}</h3>
              <div className="grid grid-cols-2 gap-3 text-[12px] text-label-secondary pt-1">
                <div>
                  <div className="text-[11px] text-label-tertiary">Staging Window</div>
                  <div className="font-medium text-label-primary">{formatDateTime(dep.stagingDate)}</div>
                </div>
                <div>
                  <div className="text-[11px] text-label-tertiary">Production Deploy</div>
                  <div className="font-medium text-label-primary">{formatDateTime(dep.deploymentDate)}</div>
                </div>
              </div>
              <div className="pt-3 border-t border-separator flex items-center justify-between text-[12px]">
                <span className="tabular-nums text-label-secondary">
                  {dep.completedTasks}/{dep.totalTasks} tasks live
                </span>
                <span className="inline-flex items-center gap-1 text-label-tertiary tabular-nums">
                  <Clock className="w-3.5 h-3.5" /> Est. downtime: {dep.estimatedDowntime}m
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
      </SkeletonTransition>

      {/* Deployment Detail Sheet */}
      <DeploymentDetailSheet
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        detail={detail}
        loading={detailLoading}
        isError={detailQuery.isError}
        errorMessage={detailQuery.error instanceof Error ? detailQuery.error.message : undefined}
        exporting={exporting}
        onRetry={() => void detailQuery.refetch()}
        onExportDocx={(id) => void handleExportDocx(id)}
        onSync={async (id) => {
          try {
            await deploymentApi.sync(id);
            toast('Deployment synced', 'success');
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: queryKeys.deployments.detail(id) }),
              queryClient.invalidateQueries({ queryKey: queryKeys.sprints.testStats('deployments', id) }),
              queryClient.invalidateQueries({ queryKey: queryKeys.sprints.bugStats('deployments', id) }),
              queryClient.invalidateQueries({ queryKey: queryKeys.deployments.gitlabSummary(id) }),
            ]);
          } catch (err) {
            toast('Sync failed', 'error', err instanceof Error ? err.message : '');
          }
        }}
        onEditTech={() => setEditingTech(true)}
        onReview={(action) => void handleReview(action)}
        onCloseDeployment={() => void handleClose()}
      />

      <CreateDeploymentModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        products={products}
        onCreated={async () => {
          await queryClient.invalidateQueries({ queryKey: queryKeys.deployments.all });
        }}
      />

      <EditTechnicalDetailsModal
        detail={editingTech ? detail : null}
        onClose={() => setEditingTech(false)}
        onSaved={async () => {
          if (detail) {
            await queryClient.invalidateQueries({ queryKey: queryKeys.deployments.detail(detail.id) });
          }
        }}
      />
    </div>
  );
}
