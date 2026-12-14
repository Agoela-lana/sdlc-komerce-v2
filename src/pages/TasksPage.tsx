import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { taskApi } from '@/services/api';
import {
  useProductsQuery,
  useProductStatusesQuery,
  useUsersQuery,
} from '@/hooks/queries/useWorkspaceQueries';
import { useTasksBoardQuery, useTasksListQuery } from '@/hooks/queries/useTaskQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { queryKeys } from '@/lib/queryKeys';
import { isMarketingTask } from '@/lib/marketing';
import { isMarketingLead, isMarketingRole, isMarketingStaff } from '@/lib/rbac';
import { DEFAULT_TASK_STATUSES, MARKETING_TASK_STATUSES } from '@/lib/status';
import type { BoardColumnResponse, TaskListResponse, TaskResponse } from '@/types';
import type { WorkspaceOutletContext } from '@/components/layout/AppShell';
import { ManageMarketingCategoriesModal, SkeletonTransition } from '@/components/shared';
import { TasksSkeleton } from '@/components/ui/PageSkeletons';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { TasksToolbar, type TaskViewMode } from '@/features/tasks/views/TasksToolbar';
import {
  EMPTY_ADVANCED_FILTERS,
  type TasksAdvancedFilters,
} from '@/features/tasks/views/TasksAdvancedFilterPopover';
import { ImportClickUpModal } from '@/features/tasks/views/ImportClickUpModal';
import { TasksGroupedList } from '@/features/tasks/views/TasksGroupedList';
import { TasksKanbanBoard } from '@/features/tasks/views/TasksKanbanBoard';
import { useTasksBoardActions } from '@/features/tasks/views/useTasksBoardActions';
import { useTasksDragAndDrop } from '@/features/tasks/views/useTasksDragAndDrop';

const VIEW_MODE_STORAGE_KEY = 'kpi_tasks_view_mode_v1';

export function TasksPage() {
  const { openTaskInspector, openCreateTask } = useOutletContext<WorkspaceOutletContext>();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const isMarketing = isMarketingRole(user?.role_name);
  const canManageCategories = isMarketingLead(user?.role_name);
  const canCreateTasks = !isMarketingStaff(user?.role_name);
  const canDeleteTasks = !isMarketingStaff(user?.role_name);

  const [viewMode, setViewModeState] = useState<TaskViewMode>(() => {
    try {
      const saved = sessionStorage.getItem(VIEW_MODE_STORAGE_KEY);
      return saved === 'board' || saved === 'list' ? saved : 'list';
    } catch {
      return 'list';
    }
  });
  const setViewMode = (mode: TaskViewMode) => {
    setViewModeState(mode);
    try {
      sessionStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  };

  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('');
  const [advancedFilters, setAdvancedFilters] = useState<TasksAdvancedFilters>(EMPTY_ADVANCED_FILTERS);
  const [importClickUpOpen, setImportClickUpOpen] = useState(false);
  const [manageCategoriesOpen, setManageCategoriesOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const selectedProductId = searchParams.get('product_id') || '';
  const deepLinkTaskId = searchParams.get('task_id');
  const debouncedSearch = useDebouncedValue(search.trim(), 220);

  useEffect(() => {
    if (!deepLinkTaskId) return;
    const numericId = Number(deepLinkTaskId);
    if (numericId > 0) {
      openTaskInspector(numericId);
    }
    const next = new URLSearchParams(searchParams);
    next.delete('task_id');
    setSearchParams(next, { replace: true });
  }, [deepLinkTaskId, openTaskInspector, searchParams, setSearchParams]);

  const { data: products = [] } = useProductsQuery();
  const { data: users = [] } = useUsersQuery();
  const effectiveBoardProductId = selectedProductId || (products[0]?.id ? String(products[0].id) : '');
  const { data: productStatuses = [] } = useProductStatusesQuery(
    selectedProductId ? Number(selectedProductId) : null
  );

  const queryFilters = useMemo(
    () => ({
      product_id: isMarketing ? undefined : selectedProductId || undefined,
      status: isMarketing ? MARKETING_TASK_STATUSES.join(',') : undefined,
      priority: priority || undefined,
      search: debouncedSearch || undefined,
      status_not: advancedFilters.status_not || undefined,
      exclude_status: advancedFilters.exclude_status || undefined,
      created_by: advancedFilters.created_by || undefined,
      tag_id: advancedFilters.tag_id || undefined,
      created_at_start: advancedFilters.created_at_start || undefined,
      created_at_end: advancedFilters.created_at_end || undefined,
      updated_at_start: advancedFilters.updated_at_start || undefined,
      updated_at_end: advancedFilters.updated_at_end || undefined,
      limit: 100,
    }),
    [isMarketing, selectedProductId, priority, debouncedSearch, advancedFilters]
  );

  const boardQueryFilters = useMemo(
    () => ({
      ...queryFilters,
      product_id: effectiveBoardProductId || undefined,
    }),
    [queryFilters, effectiveBoardProductId]
  );

  const listQuery = useTasksListQuery(queryFilters, isMarketing || viewMode === 'list');
  const boardQuery = useTasksBoardQuery(
    boardQueryFilters,
    !isMarketing && viewMode === 'board' && Boolean(effectiveBoardProductId)
  );

  const rawTasks = listQuery.data?.tasks ?? [];
  const tasks = useMemo(
    () => (isMarketing ? rawTasks.filter((t) => isMarketingTask(t)) : rawTasks),
    [isMarketing, rawTasks]
  );
  const board = useMemo<Record<string, BoardColumnResponse>>(() => {
    if (!isMarketing) return boardQuery.data ?? {};
    const grouped: Record<string, BoardColumnResponse> = {};
    for (const st of MARKETING_TASK_STATUSES) {
      const items = tasks.filter((t) => t.status.toLowerCase() === st);
      grouped[st] = { tasks: items, total: items.length, page: 1, limit: 100 };
    }
    return grouped;
  }, [isMarketing, boardQuery.data, tasks]);
  const loading = isMarketing || viewMode === 'list' ? listQuery.isLoading : boardQuery.isLoading;

  const listQueryKey = useMemo(() => queryKeys.tasks.list(queryFilters), [queryFilters]);
  const boardQueryKey = useMemo(() => queryKeys.tasks.board(boardQueryFilters), [boardQueryFilters]);

  const setTasksCache = useCallback(
    (updater: (prev: TaskResponse[]) => TaskResponse[]) => {
      queryClient.setQueryData<TaskListResponse>(listQueryKey, (curr) => {
        const nextTasks = updater(curr?.tasks ?? []);
        return {
          tasks: nextTasks,
          total: nextTasks.length,
          page: curr?.page ?? 1,
          total_pages: curr?.total_pages ?? 1,
        };
      });
    },
    [queryClient, listQueryKey]
  );

  const setBoardCache = useCallback(
    (
      updater: (curr: Record<string, BoardColumnResponse>) => Record<string, BoardColumnResponse>
    ) => {
      queryClient.setQueryData<Record<string, BoardColumnResponse>>(boardQueryKey, (curr) =>
        updater(curr ?? {})
      );
    },
    [queryClient, boardQueryKey]
  );

  const invalidateTasks = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.kpi.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.inbox.all }),
    ]);
  }, [queryClient]);

  const actions = useTasksBoardActions({ tasks, setTasksCache, invalidateTasks });
  const dnd = useTasksDragAndDrop({ board, tasks, setBoardCache, setTasksCache, invalidateTasks });

  const canonicalStatuses = useMemo<string[]>(() => {
    if (isMarketing) return [...MARKETING_TASK_STATUSES];
    if (productStatuses.length > 0) {
      return productStatuses.map((s) => s.name.toLowerCase());
    }
    return [...DEFAULT_TASK_STATUSES];
  }, [isMarketing, productStatuses]);

  const boardStatuses = useMemo(() => {
    const extras = Object.keys(board)
      .map((k) => k.toLowerCase())
      .filter((k) => !canonicalStatuses.includes(k));
    return [...canonicalStatuses, ...extras];
  }, [board, canonicalStatuses]);

  const groupedList = useMemo(() => {
    const canonical = canonicalStatuses
      .map((st) => ({
        status: st,
        items: tasks.filter((t) => t.status.toLowerCase() === st),
      }))
      .filter((g) => g.items.length > 0);

    const extraStatuses = Array.from(
      new Set(
        tasks
          .map((t) => t.status.toLowerCase())
          .filter((st) => !canonicalStatuses.includes(st))
      )
    );
    extraStatuses.forEach((st) => {
      canonical.push({
        status: st,
        items: tasks.filter((t) => t.status.toLowerCase() === st),
      });
    });
    return canonical;
  }, [tasks, canonicalStatuses]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await taskApi.exportExcel({
        product_id: selectedProductId || undefined,
        priority: priority || undefined,
        search: search || undefined,
        status_not: advancedFilters.status_not || undefined,
        created_by: advancedFilters.created_by || undefined,
        created_at_start: advancedFilters.created_at_start || undefined,
        created_at_end: advancedFilters.created_at_end || undefined,
        updated_at_start: advancedFilters.updated_at_start || undefined,
        updated_at_end: advancedFilters.updated_at_end || undefined,
      });
    } catch (err) {
      toast('Export failed', 'error', err instanceof Error ? err.message : '');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <TasksToolbar
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        selectedProductId={selectedProductId}
        onChangeProductId={(val) => {
          const next = new URLSearchParams(searchParams);
          if (val) next.set('product_id', val);
          else next.delete('product_id');
          setSearchParams(next);
        }}
        priority={priority}
        onChangePriority={setPriority}
        search={search}
        onChangeSearch={setSearch}
        products={products}
        users={users}
        advancedFilters={advancedFilters}
        onChangeAdvancedFilters={setAdvancedFilters}
        exporting={exporting}
        onExport={() => void handleExport()}
        onOpenImportClickUp={() => setImportClickUpOpen(true)}
        isMarketingMode={isMarketing}
        canManageCategories={canManageCategories}
        onOpenManageCategories={() => setManageCategoriesOpen(true)}
      />

      {!isMarketing && (
        <ImportClickUpModal
          open={importClickUpOpen}
          onClose={() => setImportClickUpOpen(false)}
          products={products}
          defaultProductId={selectedProductId}
          onImported={invalidateTasks}
        />
      )}

      {canManageCategories && (
        <ManageMarketingCategoriesModal
          open={manageCategoriesOpen}
          onClose={() => setManageCategoriesOpen(false)}
        />
      )}

      <SkeletonTransition loading={loading} skeleton={<TasksSkeleton />}>
        {viewMode === 'list' ? (
          <TasksGroupedList
            groupedList={groupedList}
            users={users}
            selectedProductId={selectedProductId}
            isMarketingMode={isMarketing}
            canCreateTasks={canCreateTasks}
            canDeleteTasks={canDeleteTasks}
            draggingTaskId={dnd.draggingTaskId}
            draggingSourceStatus={dnd.draggingSourceStatus}
            dragOverStatus={dnd.dragOverStatus}
            dragOverIndex={dnd.dragOverIndex}
            onOpenCreateTask={openCreateTask}
            onOpenTaskInspector={openTaskInspector}
            onInlineUpdateTask={actions.handleInlineUpdateTask}
            onInlineUpdateSubtask={actions.handleInlineUpdateSubtask}
            onDuplicateTask={actions.handleDuplicateTask}
            onDeleteTask={actions.handleDeleteTask}
            onCopyLink={actions.handleCopyLink}
            onDragStart={dnd.handleDragStart}
            onDragEnd={dnd.handleDragEnd}
            onColumnDragOver={dnd.handleColumnDragOver}
            onDropOnStatus={dnd.handleDropOnStatus}
          />
        ) : (
          <TasksKanbanBoard
            boardScrollRef={dnd.boardScrollRef}
            justDraggedRef={dnd.justDraggedRef}
            boardStatuses={boardStatuses}
            board={board}
            selectedProductId={selectedProductId}
            isMarketingMode={isMarketing}
            canCreateTasks={canCreateTasks}
            draggingTaskId={dnd.draggingTaskId}
            justDroppedTaskId={dnd.justDroppedTaskId}
            justDroppedStatus={dnd.justDroppedStatus}
            draggingSourceStatus={dnd.draggingSourceStatus}
            dragOverStatus={dnd.dragOverStatus}
            dragOverIndex={dnd.dragOverIndex}
            onClearDragOverStatus={(st) =>
              dnd.setDragOverStatus((curr) => (curr === st ? null : curr))
            }
            onOpenCreateTask={openCreateTask}
            onOpenTaskInspector={(id) => openTaskInspector(id)}
            onDragStart={dnd.handleDragStart}
            onDragEnd={dnd.handleDragEnd}
            onColumnDragOver={dnd.handleColumnDragOver}
            onCardDragOver={dnd.handleCardDragOver}
            onDropOnStatus={dnd.handleDropOnStatus}
          />
        )}
      </SkeletonTransition>
    </div>
  );
}
