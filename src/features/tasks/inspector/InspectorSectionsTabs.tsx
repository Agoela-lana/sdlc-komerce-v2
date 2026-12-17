import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { fadeSlideVariants } from '@/config';
import {
  Bug,
  CornerDownRight,
  ExternalLink,
  FileText,
  FlaskConical,
  GitBranch,
  GitPullRequest,
  Link2,
  Plus,
  Trash2,
} from 'lucide-react';
import { gitlabApi } from '@/services/api';
import { Button, SegmentedControl, StatusPill } from '@/components/shared';
import { useConfirm } from '@/context/ConfirmContext';
import { useToast } from '@/context/ToastContext';
import type {
  BugResponse,
  SubtaskResponse,
  TaskResponse,
  TestCaseResponse,
  UserResponse,
} from '@/types';
import { InspectorSubtasksTab } from './InspectorSubtasksTab';
import { InspectorBugsTab, InspectorTestCasesTab } from './InspectorQaTabs';
import { InspectorScenariosSection } from './InspectorScenariosSection';
import { GitLinkModal } from './GitLinkModal';

type SectionTab = 'acceptance' | 'subtasks' | 'testCases' | 'bugs' | 'git';

export function InspectorSectionsTabs({
  task,
  activeSubtask,
  subtasks,
  users,
  testCases,
  bugs,
  busy,
  onCloseDrawer,
  onSelectSubtask,
  onAddSubtask,
  onPatchSubtask,
  onDeleteSubtask,
  onAddTestCase,
  onRunTest,
  onDeleteTestCase,
  onAddBug,
  onBugStatus,
  onDeleteBug,
  onRefresh,
}: {
  task: TaskResponse;
  activeSubtask: SubtaskResponse | null;
  subtasks: SubtaskResponse[];
  users: UserResponse[];
  testCases: TestCaseResponse[];
  bugs: BugResponse[];
  busy: boolean;
  onCloseDrawer: () => void;
  onSelectSubtask: (subId: number) => void;
  onAddSubtask: (title: string) => Promise<void>;
  onPatchSubtask: (
    subId: number,
    patch: { total_points?: number; priority?: string; assigneeIds?: number[] }
  ) => Promise<void>;
  onDeleteSubtask: (subId: number) => Promise<void>;
  onAddTestCase: (title: string, behavior: 'positive' | 'negative') => Promise<void>;
  onRunTest: (
    tcId: number,
    status: 'passed' | 'failed',
    environment: 'development' | 'staging' | 'production'
  ) => Promise<void>;
  onDeleteTestCase: (tcId: number) => Promise<void>;
  onAddBug: (
    title: string,
    severity: 'critical' | 'major' | 'minor' | 'trivial',
    category: 'frontend' | 'backend' | 'all' | 'other'
  ) => Promise<void>;
  onBugStatus: (bugId: number, status: string) => Promise<void>;
  onDeleteBug: (bugId: number) => Promise<void>;
  onRefresh?: () => Promise<void>;
}) {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState<SectionTab>('acceptance');
  const [gitModalOpen, setGitModalOpen] = useState(false);

  const scopedPrds = activeSubtask ? [] : task.prds || [];
  const scopedSubtasks = activeSubtask ? [] : subtasks;
  const scopedTestCases = activeSubtask ? [] : testCases;
  const scopedBugs = activeSubtask ? [] : bugs;
  const scopedGitLinks = activeSubtask ? [] : task.git_links || [];
  const scopedMergeRequests = activeSubtask ? [] : task.merge_requests || [];
  const scopedGitCount = scopedGitLinks.length + scopedMergeRequests.length;

  return (
    <div className="space-y-3.5">
      <div className="overflow-x-auto pb-0.5">
        <SegmentedControl<SectionTab>
          size="sm"
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { value: 'acceptance', label: 'Acceptance Criteria', icon: <FileText className="w-3.5 h-3.5" />, badge: scopedPrds.length },
            { value: 'subtasks', label: 'Subtasks', icon: <CornerDownRight className="w-3.5 h-3.5" />, badge: scopedSubtasks.length },
            { value: 'testCases', label: 'Test Cases', icon: <FlaskConical className="w-3.5 h-3.5" />, badge: scopedTestCases.length },
            { value: 'bugs', label: 'Bugs', icon: <Bug className="w-3.5 h-3.5" />, badge: scopedBugs.length },
            { value: 'git', label: 'Git', icon: <GitBranch className="w-3.5 h-3.5" />, badge: scopedGitCount },
          ]}
        />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeTab}
          variants={fadeSlideVariants}
          initial="initial"
          animate="animate"
          exit="exit"
        >
      {activeTab === 'acceptance' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-label-secondary">
              Linked PRDs & Scenarios ({scopedPrds.length})
            </span>
            <Link
              to={task.product_id ? `/prds?product_id=${task.product_id}` : '/prds'}
              onClick={onCloseDrawer}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-sys-blue hover:underline"
            >
              <Link2 className="w-3.5 h-3.5" /> Link From PRD
            </Link>
          </div>
          {scopedPrds.length > 0 ? (
            <div className="space-y-1.5">
              {scopedPrds.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-surface-secondary/50 border border-separator text-[13px]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-sys-blue shrink-0" />
                    <span className="font-medium text-label-primary truncate">
                      {p.feature}
                    </span>
                  </div>
                  {p.product_name && (
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-surface border border-separator text-label-secondary shrink-0">
                      {p.product_name}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="py-5 px-4 rounded-xl bg-surface-secondary/35 border border-dashed border-separator text-center space-y-2">
              <p className="text-[12.5px] text-label-secondary">
                Belum ada acceptance criteria
              </p>
              <Link
                to={task.product_id ? `/prds?product_id=${task.product_id}` : '/prds'}
                onClick={onCloseDrawer}
              >
                <Button size="sm" variant="secondary">
                  <Link2 className="w-3.5 h-3.5" /> Link Scenario Dari PRD
                </Button>
              </Link>
            </div>
          )}
          {!activeSubtask && <InspectorScenariosSection taskId={task.id} />}
        </div>
      )}

      {activeTab === 'subtasks' && (
        <InspectorSubtasksTab
          parentStatus={task.status || 'backlog'}
          subtasks={scopedSubtasks}
          users={users}
          busy={busy}
          onSelectSubtask={onSelectSubtask}
          onAddSubtask={onAddSubtask}
          onPatchSubtask={onPatchSubtask}
          onDeleteSubtask={onDeleteSubtask}
        />
      )}

      {activeTab === 'testCases' && (
        <InspectorTestCasesTab
          taskId={task.id}
          testCases={scopedTestCases}
          busy={busy}
          onAddTestCase={onAddTestCase}
          onRunTest={onRunTest}
          onDeleteTestCase={onDeleteTestCase}
          onRefresh={onRefresh}
        />
      )}

      {activeTab === 'bugs' && (
        <InspectorBugsTab
          bugs={scopedBugs}
          busy={busy}
          onAddBug={onAddBug}
          onBugStatus={onBugStatus}
          onDeleteBug={onDeleteBug}
        />
      )}

      {activeTab === 'git' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-label-secondary">
              Git Branches &amp; Merge Requests ({scopedGitCount})
            </span>
            {!activeSubtask && (
              <Button size="sm" variant="secondary" onClick={() => setGitModalOpen(true)}>
                <Plus className="w-3.5 h-3.5" /> Branch / MR
              </Button>
            )}
          </div>
          <div className="space-y-2">
            {scopedGitCount === 0 ? (
              <div className="py-5 px-4 rounded-xl bg-surface-secondary/35 border border-dashed border-separator text-center">
                <p className="text-[12.5px] text-label-tertiary">
                  No git branches or merge requests linked.
                </p>
              </div>
            ) : (
              <>
                {scopedGitLinks.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-secondary/55 border border-separator hover:border-sys-blue/40"
                  >
                    <a
                      href={g.repo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="min-w-0 flex-1"
                    >
                      <div className="text-[12.5px] font-medium text-label-primary">
                        {g.service_name}
                      </div>
                      <div className="font-mono-code text-[11px] text-label-secondary truncate">
                        {g.branch_name}
                      </div>
                    </a>
                    <div className="flex items-center gap-1 shrink-0">
                      <a
                        href={g.repo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 text-label-tertiary hover:text-sys-blue"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        title="Unlink branch"
                        onClick={() =>
                          void confirm({
                            title: 'Lepas Git Link?',
                            description: `Branch "${g.branch_name}" (${g.service_name}) akan dilepas dari task ini.`,
                            confirmLabel: 'Lepas',
                            destructive: true,
                            onConfirm: async () => {
                              try {
                                await gitlabApi.deleteTaskGitLink(task.id, g.id);
                                await onRefresh?.();
                              } catch (err) {
                                toast('Gagal melepas Git link', 'error', err instanceof Error ? err.message : '');
                              }
                            },
                          })
                        }
                        className="p-1 rounded text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {scopedMergeRequests.map((mr) => (
                  <a
                    key={mr.id}
                    href={mr.web_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-secondary/55 border border-separator hover:border-sys-blue/40"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <GitPullRequest className="w-3.5 h-3.5 text-sys-blue shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-medium text-label-primary truncate">
                          {mr.title}
                        </div>
                        <div className="font-mono-code text-[11px] text-label-secondary truncate">
                          {mr.source_branch} → {mr.target_branch}
                        </div>
                      </div>
                    </div>
                    <StatusPill status={mr.status || mr.state || 'opened'} size="xs" />
                  </a>
                ))}
              </>
            )}
          </div>
        </div>
      )}
        </motion.div>
      </AnimatePresence>

      <GitLinkModal
        open={gitModalOpen}
        onClose={() => setGitModalOpen(false)}
        task={task}
        onSaved={async () => {
          await onRefresh?.();
        }}
      />
    </div>
  );
}
