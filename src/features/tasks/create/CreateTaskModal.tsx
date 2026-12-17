import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CircleDot, Layers, Plus, X } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import {
  Button,
  ManageMarketingCategoriesModal,
  StatusPill,
  saveTaskDateMeta,
  type TaskRecurringConfig,
} from '@/components/shared';
import { prdApi, taskApi } from '@/services/api';
import { useProductsQuery, useUsersQuery } from '@/hooks/queries/useWorkspaceQueries';
import { queryKeys } from '@/lib/queryKeys';
import {
  calculateMarketingPoints,
  type MarketingCategorySelection,
} from '@/lib/marketing';
import { isMarketingLead, isWorkspaceAdmin } from '@/lib/rbac';
import { emitAppNotification } from '@/lib/notificationSound';
import { buildCreateTaskDescription, persistCreateTaskFollowups } from './createTaskHelpers';
import {
  DEFAULT_TASK_STATUSES,
  MARKETING_TASK_STATUSES,
  UIUX_TASK_STATUSES,
  getStatusMeta,
} from '@/lib/status';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { TaskResponse } from '@/types';
import { TaskDescriptionEditor } from '@/features/tasks/shared/TaskDescriptionEditor';
import type { AssigneePointEntry } from '@/features/tasks/shared/AssigneePointsPopover';
import { CreateTaskMetadataGrid } from './CreateTaskMetadataGrid';
import {
  CreateTaskSections,
  type DraftAcceptanceCriteria,
  type DraftSubtask,
} from './CreateTaskSections';
import { CreateTaskCommentsPane, type DraftComment } from './CreateTaskCommentsPane';

export function CreateTaskModal({
  open,
  onClose,
  defaultProductId,
  defaultStatus,
  isUiUxRoom = false,
  isMarketingMode = false,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  defaultProductId?: number;
  defaultStatus?: string;
  isUiUxRoom?: boolean;
  isMarketingMode?: boolean;
  onCreated?: (task: TaskResponse) => void;
}) {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canManageCategories =
    isMarketingLead(user?.role_name) || (isMarketingMode && isWorkspaceAdmin(user?.role_name));
  const { data: products = [] } = useProductsQuery(open);
  const { data: users = [] } = useUsersQuery(undefined, open);
  const { data: prdListData } = useQuery({
    queryKey: queryKeys.prds.list({ limit: 200 }),
    queryFn: ({ signal }) => prdApi.list({ limit: 200 }, signal),
    enabled: open && !isMarketingMode,
  });
  const availablePrds = prdListData?.items ?? [];

  const [productId, setProductId] = useState<number | null>(null);
  const [productPopoverOpen, setProductPopoverOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const liveDescDraftRef = useRef<{ draft: string; editing: boolean }>({ draft: '', editing: false });
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [startDate, setStartDate] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [recurring, setRecurring] = useState<TaskRecurringConfig | null>(null);
  const [assignees, setAssignees] = useState<AssigneePointEntry[]>([]);
  const [totalPoints, setTotalPoints] = useState<number>(0);
  const [marketingCategories, setMarketingCategories] = useState<MarketingCategorySelection[]>([]);
  const [manageCategoriesOpen, setManageCategoriesOpen] = useState(false);
  const [draftACs, setDraftACs] = useState<DraftAcceptanceCriteria[]>([]);
  const [newACTitle, setNewACTitle] = useState('');
  const [draftSubtasks, setDraftSubtasks] = useState<DraftSubtask[]>([]);
  const [draftComments, setDraftComments] = useState<DraftComment[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [sessionId, setSessionId] = useState(0);

  const titleInputRef = useRef<HTMLInputElement>(null);

  const roleStatuses = useMemo(
    () =>
      isMarketingMode
        ? [...MARKETING_TASK_STATUSES]
        : isUiUxRoom
          ? [...UIUX_TASK_STATUSES]
          : [...DEFAULT_TASK_STATUSES],
    [isMarketingMode, isUiUxRoom]
  );

  const resetDraft = useCallback(() => {
    setProductId(null); setProductPopoverOpen(false);
    setTitle(''); setDescription('');
    liveDescDraftRef.current = { draft: '', editing: false };
    setStatus(''); setPriority(''); setStartDate(null); setDueDate(null); setRecurring(null);
    setAssignees([]); setTotalPoints(0); setMarketingCategories([]);
    setDraftACs([]); setNewACTitle(''); setDraftSubtasks([]); setDraftComments([]);
    setSessionId((v) => v + 1);
  }, []);

  useEffect(() => {
    if (!open) return;
    setStatus(defaultStatus || '');
    setProductId(defaultProductId ?? null);
    window.setTimeout(() => titleInputRef.current?.focus(), 60);
  }, [open, defaultProductId, defaultStatus]);

  const handleClose = () => {
    if (submitting) return;
    resetDraft();
    onClose();
  };

  const selectedProduct = products.find((p) => p.id === productId);

  const handleAssigneesChange = (next: AssigneePointEntry[]) => {
    if (isMarketingMode) {
      const single = next.slice(0, 1).map((item) => ({ ...item, points: totalPoints }));
      setAssignees(single);
      return;
    }
    setAssignees(next);
    setTotalPoints(next.reduce((acc, item) => acc + (item.points || 0), 0));
  };

  const handleMarketingCategoriesChange = (next: MarketingCategorySelection[]) => {
    setMarketingCategories(next);
    const nextPts = calculateMarketingPoints(next);
    setTotalPoints(nextPts);
    if (assignees.length > 0) {
      setAssignees([{ ...assignees[0], points: nextPts }]);
    }
  };

  const handlePointsChange = (fp: number) => {
    setTotalPoints(fp);
    if (assignees.length === 1) {
      setAssignees([{ ...assignees[0], points: fp }]);
    }
  };

  const handleCreate = async () => {
    if (!title.trim()) {
      toast('Judul task wajib diisi', 'info');
      titleInputRef.current?.focus();
      return;
    }
    const resolvedProductId = isMarketingMode
      ? (productId ?? products[0]?.id ?? 1)
      : (productId ?? products[0]?.id);
    if (!resolvedProductId) {
      toast('Pilih Product terlebih dahulu', 'info');
      setProductPopoverOpen(true);
      return;
    }
    const resolvedStatus = status || (isMarketingMode ? 'to do' : isUiUxRoom ? 'design request' : 'backlog');
    const resolvedPriority = priority || 'normal';
    const baseDesc = liveDescDraftRef.current.editing ? liveDescDraftRef.current.draft : description;
    const { effectiveDesc, linkedPrds } = buildCreateTaskDescription({
      isMarketingMode, baseDesc, startDate, marketingCategories, draftACs, newACTitle,
      selectedProductName: selectedProduct?.name, availablePrds,
    });

    setSubmitting(true);
    try {
      const created = await taskApi.create({
        product_id: Number(resolvedProductId),
        title: title.trim(),
        description: effectiveDesc || undefined,
        status: resolvedStatus,
        priority: resolvedPriority,
        due_date: dueDate || undefined,
        assignees:
          assignees.length > 0
            ? assignees.map((a) => ({ user_id: a.user_id, points: a.points }))
            : undefined,
        prds: linkedPrds.length > 0 ? linkedPrds : undefined,
      });

      if (startDate || recurring) {
        saveTaskDateMeta(`task-${created.id}`, { startDate, recurring });
      }

      const { failedSubtasks, failedComments } = await persistCreateTaskFollowups({
        created,
        draftSubtasks: isMarketingMode ? [] : draftSubtasks,
        draftComments,
        users,
      });

      if (failedSubtasks > 0 || failedComments > 0) {
        toast(
          'Task dibuat dengan catatan',
          'info',
          `${failedSubtasks ? `${failedSubtasks} subtask ` : ''}${failedComments ? `${failedComments} komentar ` : ''}gagal tersimpan.`
        );
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.kpi.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.inbox.all }),
      ]);
      emitAppNotification(
        {
          kind: 'task',
          title: `Task baru #${created.task_code}`,
          subtitle: created.product_name || 'SDLC Workspace',
          body: `${created.title} ditambahkan ke ${getStatusMeta(created.status).label}.`,
          taskId: created.id,
        },
        { playSound: false, showSystem: false }
      );
      toast('Task created', 'success', `${created.task_code} added to ${getStatusMeta(created.status).label}`);
      onCreated?.(created);
      resetDraft();
      onClose();
    } catch (err) {
      toast('Could not create task', 'error', err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
    <Sheet open={open} onOpenChange={(v) => !v && handleClose()}>
      <SheetContent
        side="right"
        hideClose
        className="w-full sm:max-w-[1040px] p-0 sm:rounded-l-[20px] flex flex-col overflow-hidden"
      >
        <SheetTitle className="sr-only">Create Task Drawer</SheetTitle>

        {/* Top Drawer Bar */}
        <div className="px-4 py-3 border-b border-separator flex items-center justify-between gap-3 shrink-0 bg-surface">
          <div className="flex items-center gap-2 min-w-0 text-[12.5px] text-label-secondary">
            <Layers className="w-3.5 h-3.5 text-sys-blue shrink-0" />
            <span className="truncate font-medium">
              {isMarketingMode ? 'Marketing' : selectedProduct?.name || 'Workspace'}
            </span>
            {status && (
              <>
                <span>/</span>
                <StatusPill status={status} size="xs" />
              </>
            )}
            <span>/</span>
            <span className="font-mono-code text-[12px] font-semibold text-label-primary shrink-0">
              New Task
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={submitting}
              onClick={handleClose}
            >
              Cancel
            </Button>
            <Button type="button" size="sm" loading={submitting} onClick={() => void handleCreate()}>
              <Plus className="w-3.5 h-3.5" /> Create Task
            </Button>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close create task drawer"
              className="w-7 h-7 rounded-full bg-surface-secondary hover:bg-surface-tertiary flex items-center justify-center text-label-secondary cursor-pointer shrink-0 ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main 2-Column Split Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0">
          <div className="lg:col-span-8 flex flex-col min-h-0 overflow-y-auto p-6 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-surface-secondary border border-separator text-label-secondary">
                  <CircleDot className="w-3 h-3 text-sys-blue" /> Task
                </span>
                <span className="font-mono-code text-[12px] font-semibold text-label-tertiary">
                  DRAFT
                </span>
              </div>

              <input
                ref={titleInputRef}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    void handleCreate();
                  }
                }}
                placeholder="Task Name…"
                className="w-full bg-transparent text-[21px] font-semibold text-label-primary placeholder:text-label-quaternary font-display leading-snug focus:outline-none"
              />
            </div>

            <CreateTaskMetadataGrid
              status={status}
              priority={priority}
              startDate={startDate}
              dueDate={dueDate}
              recurring={recurring}
              assignees={assignees}
              totalPoints={totalPoints}
              productId={productId}
              products={products}
              users={users}
              roleStatuses={roleStatuses}
              isUiUxRoom={isUiUxRoom}
              isMarketingMode={isMarketingMode}
              marketingCategories={marketingCategories}
              canManageCategories={canManageCategories}
              onOpenManageCategories={() => setManageCategoriesOpen(true)}
              productPopoverOpen={productPopoverOpen}
              onProductPopoverOpenChange={setProductPopoverOpen}
              onChangeStatus={setStatus}
              onChangePriority={setPriority}
              onChangeDates={(s, d) => {
                setStartDate(s);
                setDueDate(d);
              }}
              onChangeRecurring={setRecurring}
              onChangeAssignees={handleAssigneesChange}
              onChangeTotalPoints={handlePointsChange}
              onChangeProductId={setProductId}
              onChangeMarketingCategories={handleMarketingCategoriesChange}
            />

            <TaskDescriptionEditor
              value={description}
              resetKey={sessionId}
              onSave={(val) => setDescription(val)}
              onDraftChange={(d, editing) => {
                liveDescDraftRef.current = { draft: d, editing };
              }}
            />

            {!isMarketingMode && (
              <CreateTaskSections
                productId={productId}
                selectedProductName={selectedProduct?.name}
                availablePrds={availablePrds}
                draftACs={draftACs}
                newACTitle={newACTitle}
                draftSubtasks={draftSubtasks}
                onChangeDraftACs={setDraftACs}
                onChangeNewACTitle={setNewACTitle}
                onChangeDraftSubtasks={setDraftSubtasks}
              />
            )}
          </div>

          <CreateTaskCommentsPane
            draftComments={draftComments}
            onAddComment={(content) =>
              setDraftComments((prev) => [...prev, { id: Date.now(), content }])
            }
            onRemoveComment={(id) =>
              setDraftComments((prev) => prev.filter((x) => x.id !== id))
            }
          />
        </div>
      </SheetContent>
    </Sheet>
    {canManageCategories && (
      <ManageMarketingCategoriesModal
        open={manageCategoriesOpen}
        onClose={() => setManageCategoriesOpen(false)}
      />
    )}
    </>
  );
}
