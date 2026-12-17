import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { directionalSlideVariants } from '@/config';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { ManageMarketingCategoriesModal, Skeleton } from '@/components/shared';
import { queryKeys } from '@/lib/queryKeys';
import { formatDate } from '@/lib/utils';
import type { TaskSprintResponse } from '@/types';
import { useTaskInspectorController } from './useTaskInspectorController';
import { InspectorTitleHeader, InspectorTopBar } from './InspectorTopBar';
import { InspectorMetadataGrid } from './InspectorMetadataGrid';
import { InspectorWatchersAndTags } from './InspectorWatchersAndTags';
import { InspectorDescriptionSection } from './InspectorDescriptionSection';
import { InspectorSectionsTabs } from './InspectorSectionsTabs';
import { InspectorCommentsPane } from './InspectorCommentsPane';
import { FilePreviewModal } from './FilePreviewModal';

export function TaskInspectorDrawer({
  taskId,
  initialSubtaskId = null,
  orderedTaskIds = [],
  onNavigateTask,
  onClose,
  onUpdated,
  isUiUxRoom = false,
  isMarketingMode = false,
}: {
  taskId: number | null;
  initialSubtaskId?: number | null;
  orderedTaskIds?: number[];
  onNavigateTask?: (taskId: number) => void;
  onClose: () => void;
  onUpdated?: () => void;
  isUiUxRoom?: boolean;
  isMarketingMode?: boolean;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [previewFileName, setPreviewFileName] = useState<string | null>(null);
  const [manageCategoriesOpen, setManageCategoriesOpen] = useState(false);
  const refreshTask = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.all });
    onUpdated?.();
  };

  const ctrl = useTaskInspectorController({
    taskId,
    initialSubtaskId,
    orderedTaskIds,
    isUiUxRoom,
    isMarketingMode,
    onNavigateTask,
    onClose,
    onUpdated,
  });

  useEffect(() => {
    setPreviewFileName(null);
  }, [taskId, ctrl.activeSubtaskId]);

  const lastTaskRef = useRef(ctrl.task);
  if (ctrl.task) lastTaskRef.current = ctrl.task;
  const task = ctrl.task ?? (!taskId ? lastTaskRef.current : null);
  const { activeSubtask } = ctrl;
  const linkedSprints = useMemo<TaskSprintResponse[]>(() => {
    const seen = new Set<string>();
    const list: TaskSprintResponse[] = [];
    const append = (items?: TaskSprintResponse[]) => {
      if (!Array.isArray(items)) return;
      for (const sp of items) {
        if (!sp || !sp.id) continue;
        const key = `${sp.type || 'internal'}-${sp.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        list.push(sp);
      }
    };
    if (activeSubtask) append(activeSubtask.sprints);
    append(task?.sprints);
    return list;
  }, [activeSubtask, task?.sprints]);

  const handleSelectSprint = (sprint: TaskSprintResponse) => {
    const source = (sprint.type || 'internal').toLowerCase() === 'clickup' ? 'clickup' : 'internal';
    onClose();
    navigate(`/sprints?source=${source}&sprintId=${sprint.id}`);
  };

  const currentStatus = task?.status || 'backlog';
  const currentDescription = activeSubtask
    ? activeSubtask.description || ''
    : ctrl.cleanDescription;
  const createdByName =
    task && typeof task.created_by === 'object' && task.created_by?.name
      ? task.created_by.name
      : task?.created_by_name;

  return (
    <>
      <Sheet open={Boolean(taskId)} onOpenChange={(v) => !v && onClose()}>
        <SheetContent
          side="right"
          hideClose
          className="w-full sm:max-w-[1040px] p-0 sm:rounded-l-[20px] flex flex-col overflow-hidden"
        >
          <SheetTitle className="sr-only">
            {activeSubtask ? 'Subtask Detail Drawer' : 'Task Detail Drawer'}
          </SheetTitle>

          <InspectorTopBar
            task={task}
            activeSubtask={activeSubtask}
            currentStatus={currentStatus}
            navState={ctrl.navState}
            onClearSubtask={() => ctrl.setActiveSubtaskId(null)}
            onClose={onClose}
          />

          {ctrl.loading && !task ? (
            <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
              <div className="lg:col-span-8 space-y-4">
                <Skeleton className="h-8 w-2/3" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-28 w-full" />
              </div>
              <div className="lg:col-span-4 space-y-3">
                <Skeleton className="h-6 w-1/2" />
                <Skeleton className="h-64 w-full" />
              </div>
            </div>
          ) : task ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0">
              <div className="lg:col-span-8 flex flex-col min-h-0 overflow-y-auto p-6">
                <AnimatePresence mode="wait" initial={false} custom={activeSubtask ? 1 : -1}>
                  <motion.div
                    key={`${task.id}-${activeSubtask?.id ?? 'main'}`}
                    custom={activeSubtask ? 1 : -1}
                    variants={directionalSlideVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="space-y-5"
                  >
                    <InspectorTitleHeader
                      task={task}
                      activeSubtask={activeSubtask}
                      onClearSubtask={() => ctrl.setActiveSubtaskId(null)}
                    />

                <InspectorMetadataGrid
                  task={task}
                  activeSubtask={activeSubtask}
                  roleStatuses={ctrl.roleStatuses}
                  useUiUxStatuses={ctrl.useUiUxStatuses}
                  useMarketingMode={ctrl.useMarketingMode}
                  marketingCategories={ctrl.marketingCategories}
                  marketingStartDate={ctrl.marketingStartDate}
                  canManageMarketingCategories={ctrl.canManageMarketingCategories}
                  onOpenManageCategories={() => setManageCategoriesOpen(true)}
                  onMarketingMetaUpdate={ctrl.handleMarketingMetaUpdate}
                  users={ctrl.users}
                  products={ctrl.products}
                  onStatusChange={ctrl.handleStatusChange}
                  onFieldUpdate={ctrl.handleFieldUpdate}
                />

                {!ctrl.useMarketingMode && (
                  <InspectorWatchersAndTags
                    task={task}
                    activeSubtask={activeSubtask}
                    users={ctrl.users}
                    onChanged={refreshTask}
                  />
                )}

                <InspectorDescriptionSection
                  description={currentDescription}
                  isSubtask={Boolean(activeSubtask)}
                  canEdit={ctrl.canEditDescription}
                  resetKey={`${task.id}-${activeSubtask?.id ?? 'main'}`}
                  localFiles={ctrl.localFiles}
                  onRegisterLocalFiles={ctrl.registerLocalFiles}
                  onSaveDescription={(nextDesc, label) =>
                    ctrl.handleFieldUpdate({ description: nextDesc }, label)
                  }
                  onPreviewFile={setPreviewFileName}
                />

                {!ctrl.useMarketingMode && (
                  <InspectorSectionsTabs
                    task={task}
                    activeSubtask={activeSubtask}
                    subtasks={ctrl.subtasks}
                    users={ctrl.users}
                    testCases={ctrl.testCases}
                    bugs={ctrl.bugs}
                    busy={ctrl.busy}
                    onCloseDrawer={onClose}
                    onSelectSubtask={(subId) => ctrl.setActiveSubtaskId(subId)}
                    onAddSubtask={ctrl.handleAddSubtask}
                    onPatchSubtask={ctrl.handleSubtaskPatch}
                    onDeleteSubtask={ctrl.handleDeleteSubtask}
                    onAddTestCase={ctrl.handleAddTestCase}
                    onRunTest={ctrl.handleRunTest}
                    onDeleteTestCase={ctrl.handleDeleteTestCase}
                    onAddBug={ctrl.handleAddBug}
                    onBugStatus={ctrl.handleBugStatus}
                    onDeleteBug={ctrl.handleDeleteBug}
                    onRefresh={refreshTask}
                  />
                )}

                    <div className="pt-3 border-t border-separator flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-label-tertiary">
                      <span className="font-mono-code font-medium">
                        # {activeSubtask ? activeSubtask.subtask_code : task.task_code}
                      </span>
                      {createdByName && <span>Created by {createdByName}</span>}
                      <span>Created {formatDate(activeSubtask?.created_at || task.created_at)}</span>
                      <span>Updated {formatDate(activeSubtask?.updated_at || task.updated_at)}</span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <InspectorCommentsPane
                createdAt={activeSubtask?.created_at || task.created_at}
                sprints={ctrl.useMarketingMode ? undefined : linkedSprints}
                onSelectSprint={handleSelectSprint}
                scopedActivities={ctrl.scopedActivities}
                users={ctrl.users}
                busy={ctrl.busy}
                localFiles={ctrl.localFiles}
                onRegisterLocalFiles={ctrl.registerLocalFiles}
                onPreviewFile={setPreviewFileName}
                onPostComment={ctrl.handlePostComment}
                onUpdateActivities={ctrl.updateScopedActivities}
              />
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      <FilePreviewModal
        fileName={previewFileName}
        localFiles={ctrl.localFiles}
        onClose={() => setPreviewFileName(null)}
      />
      {ctrl.canManageMarketingCategories && (
        <ManageMarketingCategoriesModal
          open={manageCategoriesOpen}
          onClose={() => setManageCategoriesOpen(false)}
        />
      )}
    </>
  );
}
