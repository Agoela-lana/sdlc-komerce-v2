import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { GitBranch, GitPullRequest, Link2 } from 'lucide-react';
import { DEFAULT_GIT_REF_BRANCH } from '@/config';
import { gitlabApi, taskApi } from '@/services/api';
import { Button, SegmentedControl, SelectField, inputClass, labelClass, textareaClass } from '@/components/shared';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/context/ToastContext';
import type { TaskResponse } from '@/types';

type GitModalMode = 'branch' | 'mr' | 'manual';

export function GitLinkModal({
  open,
  onClose,
  task,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  task: TaskResponse;
  onSaved: () => Promise<void>;
}) {
  const { toast } = useToast();
  const [mode, setMode] = useState<GitModalMode>('branch');
  const [projectId, setProjectId] = useState('');
  const [branchName, setBranchName] = useState(`feat/${task.task_code.toLowerCase()}`);
  const [refBranch, setRefBranch] = useState<string>(DEFAULT_GIT_REF_BRANCH);
  const [sourceBranch, setSourceBranch] = useState(
    task.git_links?.[0]?.branch_name || `feat/${task.task_code.toLowerCase()}`
  );
  const [targetBranch, setTargetBranch] = useState('main');
  const [mrTitle, setMrTitle] = useState(`[${task.task_code}] ${task.title}`);
  const [mrDesc, setMrDesc] = useState('');
  const [manualService, setManualService] = useState('');
  const [manualRepoUrl, setManualRepoUrl] = useState('');
  const [manualBranch, setManualBranch] = useState(`feat/${task.task_code.toLowerCase()}`);
  const [submitting, setSubmitting] = useState(false);

  const projectsQuery = useQuery({
    queryKey: ['gitlab', 'projects'],
    queryFn: ({ signal }) => gitlabApi.listProjects(undefined, signal),
    enabled: open,
  });

  const projects = projectsQuery.data ?? [];
  const selectedProjectId = Number(projectId || projects[0]?.id || 0);
  const selectedProject = projects.find((p) => p.id === selectedProjectId);

  const branchesQuery = useQuery({
    queryKey: ['gitlab', 'branches', selectedProjectId],
    queryFn: ({ signal }) => gitlabApi.listBranches(selectedProjectId, undefined, signal),
    enabled: open && selectedProjectId > 0,
  });
  const branches = branchesQuery.data ?? [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode !== 'manual' && !selectedProjectId) return;
    setSubmitting(true);
    try {
      if (mode === 'manual') {
        await gitlabApi.addTaskGitLink(task.id, {
          service_name: manualService.trim(),
          repo_url: manualRepoUrl.trim(),
          branch_name: manualBranch.trim(),
        });
        toast('Git branch link saved', 'success');
      } else if (mode === 'branch') {
        await gitlabApi.createBranch(selectedProjectId, {
          task_id: task.id,
          branch_name: branchName.trim(),
          ref_branch: refBranch || selectedProject?.default_branch || 'main',
        });
        toast('GitLab branch created & linked', 'success');
      } else {
        const mr = await gitlabApi.createMergeRequest({
          task_id: task.id,
          project_id: selectedProjectId,
          repo_url: selectedProject?.web_url,
          source_branch: sourceBranch.trim(),
          target_branch: targetBranch.trim(),
          title: mrTitle.trim(),
          description: mrDesc.trim(),
        });
        await taskApi
          .addActivity(task.id, `Created Merge Request: ${mrTitle.trim()}`, {
            activity_type: 'gitlab_mr_created',
            new_value: mr?.web_url || '',
          })
          .catch(() => {});
        toast('Merge Request created on GitLab', 'success');
      }
      await onSaved();
      onClose();
    } catch (err) {
      toast('GitLab action failed', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[480px] p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-5 py-4 border-b border-separator text-left">
          <DialogTitle className="text-[15.5px] font-semibold font-display">
            GitLab Integration · {task.task_code}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <SegmentedControl<GitModalMode>
            value={mode}
            onChange={setMode}
            options={[
              { value: 'branch', label: 'Create Branch', icon: <GitBranch className="w-3.5 h-3.5" /> },
              { value: 'mr', label: 'Create MR', icon: <GitPullRequest className="w-3.5 h-3.5" /> },
              { value: 'manual', label: 'Manual Link', icon: <Link2 className="w-3.5 h-3.5" /> },
            ]}
          />

          {mode !== 'manual' && (
            <div>
              <label className={labelClass}>GitLab Repository *</label>
              <SelectField
                ariaLabel="GitLab Repository"
                value={selectedProjectId ? String(selectedProjectId) : ''}
                onChange={setProjectId}
                placeholder="Loading projects…"
                className="w-full"
                options={
                  projects.length === 0
                    ? [{ value: '', label: 'Loading projects…' }]
                    : projects.map((p) => ({ value: String(p.id), label: p.path_with_namespace }))
                }
              />
            </div>
          )}

          {mode === 'manual' ? (
            <>
              <div>
                <label className={labelClass}>Service Name *</label>
                <input
                  required
                  value={manualService}
                  onChange={(e) => setManualService(e.target.value)}
                  placeholder="e.g. kpi-management-backend"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Repository / Branch URL *</label>
                <input
                  required
                  type="url"
                  value={manualRepoUrl}
                  onChange={(e) => setManualRepoUrl(e.target.value)}
                  placeholder="https://gitlab.komerce.id/..."
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Branch Name *</label>
                <input
                  required
                  value={manualBranch}
                  onChange={(e) => setManualBranch(e.target.value)}
                  className={`${inputClass} font-mono-code`}
                />
              </div>
            </>
          ) : mode === 'branch' ? (
            <>
              <div>
                <label className={labelClass}>New Branch Name *</label>
                <input
                  required
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  className={`${inputClass} font-mono-code`}
                />
              </div>
              <div>
                <label className={labelClass}>Create From (Ref Branch) *</label>
                <SelectField
                  ariaLabel="Create From Branch"
                  value={refBranch}
                  onChange={setRefBranch}
                  className="w-full"
                  options={
                    branches.length === 0
                      ? [{ value: DEFAULT_GIT_REF_BRANCH, label: DEFAULT_GIT_REF_BRANCH }]
                      : branches.map((b) => ({ value: b.name, label: b.name }))
                  }
                />
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Source Branch *</label>
                  <input
                    required
                    value={sourceBranch}
                    onChange={(e) => setSourceBranch(e.target.value)}
                    className={`${inputClass} font-mono-code`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Target Branch *</label>
                  <SelectField
                    ariaLabel="Target Branch"
                    value={targetBranch}
                    onChange={setTargetBranch}
                    className="w-full"
                    options={
                      branches.length === 0
                        ? [{ value: DEFAULT_GIT_REF_BRANCH, label: DEFAULT_GIT_REF_BRANCH }]
                        : branches.map((b) => ({ value: b.name, label: b.name }))
                    }
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>MR Title *</label>
                <input
                  required
                  value={mrTitle}
                  onChange={(e) => setMrTitle(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Description</label>
                <textarea
                  rows={3}
                  value={mrDesc}
                  onChange={(e) => setMrDesc(e.target.value)}
                  className={textareaClass}
                  placeholder="Summary of changes…"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              loading={submitting}
              disabled={mode !== 'manual' && !selectedProjectId}
            >
              {mode === 'manual'
                ? 'Save Git Link'
                : mode === 'branch'
                  ? 'Create & Link Branch'
                  : 'Create Merge Request'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
