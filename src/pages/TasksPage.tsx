import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { taskApi } from '@/services/api';
import {
  useProductsQuery,
  useProductStatusesQuery,
  useUsersQuery,
} from '@/hooks/queries/useWorkspaceQueries';
import { useTasksBoardQuery } from '@/hooks/queries/useTaskQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { APP_CONFIG } from '@/config';
import { queryKeys } from '@/lib/queryKeys';
import { DEFAULT_TASK_STATUSES } from '@/lib/status';
import type { BoardColumnResponse, TaskResponse } from '@/types';
import type { WorkspaceOutletContext } from '@/components/layout/AppShell';
import { SkeletonTransition } from '@/components/shared';
import { TasksSkeleton } from '@/components/ui/PageSkeletons';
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

const VIEW_MODE_STORAGE_KEY = APP_CONFIG.storageKeys.tasksViewMode;

export function TasksPage() {
  const { openTaskInspector, openCreateTask } = useOutletContext<WorkspaceOutletContext>();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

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
  const [exporting, setExporting] = useState(false);

  const selectedProductId = searchParams.get('product_id') || '';
  const deepLinkTaskId = searchParams.get('task_id');
  const debouncedSearch = useDebouncedValue(search.trim(), APP_CONFIG.debounceMs.search);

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
  const { data: productStatuses = [] } = useProductStatusesQuery(
    selectedProductId ? Number(selectedProductId) : null
  );

  const boardQueryFilters = useMemo(
    () => ({
      product_id: selectedProductId || undefined,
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
      limit: APP_CONFIG.pagination.defaultLimit,
    }),
    [selectedProductId, priority, debouncedSearch, advancedFilters]
  );

  // Both List and Board views consume the same /tasks/board endpoint
  const boardQuery = useTasksBoardQuery(boardQueryFilters, true);

  const board = useMemo(() => boardQuery.data ?? {}, [boardQuery.data]);
  const loading = boardQuery.isLoading;

  const boardQueryKey = useMemo(() => queryKeys.tasks.board(boardQueryFilters), [boardQueryFilters]);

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

  const canonicalStatuses = useMemo<string[]>(() => {
    if (productStatuses.length > 0) {
      return productStatuses.map((s) => s.name.toLowerCase().trim());
    }
    return [...DEFAULT_TASK_STATUSES];
  }, [productStatuses]);

  const boardStatuses = useMemo(() => {
    const extras = Object.keys(board)
      .map((k) => k.toLowerCase().trim())
      .filter((k) => k && !canonicalStatuses.includes(k));
    return [...canonicalStatuses, ...extras];
  }, [board, canonicalStatuses]);

  const tasks = useMemo<TaskResponse[]>(() => {
    const seen = new Set<number>();
    const all: TaskResponse[] = [];
    boardStatuses.forEach((st) => {
      (board[st]?.tasks ?? []).forEach((t) => {
        if (!seen.has(t.id)) {
          seen.add(t.id);
          all.push(t);
        }
      });
    });
    return all;
  }, [board, boardStatuses]);

  const setTasksCache = useCallback(
    (updater: (prev: TaskResponse[]) => TaskResponse[]) => {
      setBoardCache((curr) => {
        const flat = Object.values(curr).flatMap((col) => col.tasks ?? []);
        const nextFlat = updater(flat);
        const nextBoard: Record<string, BoardColumnResponse> = {};
        Object.entries(curr).forEach(([key, col]) => {
          nextBoard[key] = { ...col, tasks: [], total: 0 };
        });
        nextFlat.forEach((t) => {
          const st = (t.status || 'backlog').toLowerCase().trim();
          if (!nextBoard[st]) {
            nextBoard[st] = { tasks: [], total: 0, page: 1, limit: 100 };
          }
          nextBoard[st].tasks.push(t);
          nextBoard[st].total = nextBoard[st].tasks.length;
        });
        return nextBoard;
      });
    },
    [setBoardCache]
  );

  const invalidateTasks = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.kpi.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.inbox.all }),
    ]);
  }, [queryClient]);

  const actions = useTasksBoardActions({ tasks, setTasksCache, invalidateTasks });
  const dnd = useTasksDragAndDrop({ board, tasks, setBoardCache, invalidateTasks });

  const groupedList = useMemo(() => {
    return boardStatuses
      .map((st) => ({
        status: st,
        items: board[st]?.tasks ?? [],
      }))
      .filter((g) => g.items.length > 0);
  }, [board, boardStatuses]);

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
      />

      <ImportClickUpModal
        open={importClickUpOpen}
        onClose={() => setImportClickUpOpen(false)}
        products={products}
        defaultProductId={selectedProductId}
        onImported={invalidateTasks}
      />

      <SkeletonTransition loading={loading} skeleton={<TasksSkeleton />}>
        {viewMode === 'list' ? (
          <TasksGroupedList
            groupedList={groupedList}
            users={users}
            selectedProductId={selectedProductId}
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
