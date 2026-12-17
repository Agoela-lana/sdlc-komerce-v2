import { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Plus, Zap } from 'lucide-react';
import { sprintApi } from '@/services/api';
import { useProductsQuery } from '@/hooks/queries/useWorkspaceQueries';
import {
  useClickUpSprintsQuery,
  useInternalSprintDetailQuery,
  useInternalSprintsQuery,
} from '@/hooks/queries/usePlanningQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { SPRINT_STATUS_OPTIONS, getListItemMotion, toProductOptions, withAllOption } from '@/config';
import { queryKeys } from '@/lib/queryKeys';
import type { WorkspaceOutletContext } from '@/components/layout/AppShell';
import {
  Button,
  EmptyState,
  SearchField,
  SegmentedControl,
  SelectField,
  SkeletonTransition,
} from '@/components/shared';
import { CardGridSkeleton } from '@/components/ui/PageSkeletons';
import { useToast } from '@/context/ToastContext';
import { ClickUpSprintCard, InternalSprintCard } from '@/features/sprints/SprintCards';
import { SprintDetailDialog } from '@/features/sprints/SprintDetailDialog';
import {
  CreateSprintDialog,
  type CreateSprintInput,
} from '@/features/sprints/CreateSprintDialog';

type SprintSource = 'internal' | 'clickup';

export function SprintsPage() {
  const { openTaskInspector } = useOutletContext<WorkspaceOutletContext>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const initialSource: SprintSource =
    searchParams.get('source') === 'clickup' ? 'clickup' : 'internal';
  const [source, setSource] = useState<SprintSource>(initialSource);
  const [statusFilter, setStatusFilter] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 220);
  const [selectedSprintId, setSelectedSprintId] = useState<number | null>(() => {
    const raw = Number(searchParams.get('sprintId'));
    return initialSource === 'internal' && Number.isFinite(raw) && raw > 0 ? raw : null;
  });

  useEffect(() => {
    const paramSource = searchParams.get('source');
    const rawId = Number(searchParams.get('sprintId'));
    if (paramSource === 'clickup') {
      setSource('clickup');
      setSelectedSprintId(null);
    } else if (paramSource === 'internal' || (Number.isFinite(rawId) && rawId > 0)) {
      setSource('internal');
      if (Number.isFinite(rawId) && rawId > 0) {
        setSelectedSprintId(rawId);
      }
    }
  }, [searchParams]);

  const handleCloseSprintDialog = () => {
    setSelectedSprintId(null);
    if (searchParams.has('sprintId') || searchParams.has('source')) {
      const next = new URLSearchParams(searchParams);
      next.delete('sprintId');
      next.delete('source');
      setSearchParams(next, { replace: true });
    }
  };
  const [closing, setClosing] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const { data: products = [] } = useProductsQuery();
  const filterParams = {
    status: statusFilter || undefined,
    product_id: productFilter || undefined,
    search: debouncedSearch || undefined,
    limit: 30,
  };
  const internalQuery = useInternalSprintsQuery(filterParams, source === 'internal');
  const clickupQuery = useClickUpSprintsQuery(filterParams, source === 'clickup');
  const detailQuery = useInternalSprintDetailQuery(selectedSprintId);

  const internalSprints = internalQuery.data?.sprints ?? [];
  const clickupSprints = clickupQuery.data?.sprints ?? [];
  const selectedSprint = detailQuery.data ?? null;
  const loading = source === 'internal' ? internalQuery.isLoading : clickupQuery.isLoading;

  const handleCreate = async (payload: CreateSprintInput) => {
    try {
      await sprintApi.createInternal({ ...payload, status: 'ACTIVE' });
      toast('Internal sprint created', 'success');
      setCreateOpen(false);
      await queryClient.invalidateQueries({ queryKey: queryKeys.sprints.all });
    } catch (err) {
      toast('Could not create sprint', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleCloseSprint = async (id: number, notes: string) => {
    setClosing(true);
    try {
      await sprintApi.closeInternal(id, notes);
      toast('Sprint closed & KPI snapshot saved', 'success');
      setSelectedSprintId(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.sprints.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.kpi.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.performance.all }),
      ]);
    } catch (err) {
      toast('Could not close sprint', 'error', err instanceof Error ? err.message : '');
    } finally {
      setClosing(false);
    }
  };

  const handleSync = async (id: number) => {
    try {
      await sprintApi.syncInternal(id);
      toast('Sprint snapshot synced', 'success');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.sprints.internalDetail(id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.sprints.all }),
      ]);
    } catch (err) {
      toast('Sync failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">Sprints</h2>
          <p className="text-[13px] text-label-secondary">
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
          <SelectField
            ariaLabel="Filter sprint status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={withAllOption('All Statuses', SPRINT_STATUS_OPTIONS)}
          />
          <SelectField
            ariaLabel="Filter sprint product"
            value={productFilter}
            onChange={setProductFilter}
            options={toProductOptions(products, 'All Products')}
          />
        </div>
        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="Search sprints…"
          className="w-full sm:w-64"
        />
      </div>

      <SkeletonTransition loading={loading} skeleton={<CardGridSkeleton cards={3} />}>
        {source === 'internal' ? (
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
              {internalSprints.map((sp, idx) => (
                <motion.div key={sp.id} {...getListItemMotion(idx)}>
                  <InternalSprintCard sprint={sp} onSelect={setSelectedSprintId} />
                </motion.div>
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
            {clickupSprints.map((sp, idx) => (
              <motion.div key={sp.id} {...getListItemMotion(idx)}>
                <ClickUpSprintCard sprint={sp} />
              </motion.div>
            ))}
          </div>
        )}
      </SkeletonTransition>

      <SprintDetailDialog
        sprint={selectedSprint}
        closing={closing}
        onClose={handleCloseSprintDialog}
        onSync={(id) => void handleSync(id)}
        onCloseSprint={(id, notes) => void handleCloseSprint(id, notes)}
        onOpenTask={openTaskInspector}
      />

      <CreateSprintDialog
        open={createOpen}
        products={products}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
      />
    </div>
  );
}
