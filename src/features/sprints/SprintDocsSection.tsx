import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bug, ExternalLink, FileText, FlaskConical, GitPullRequest, Plus, Trash2 } from 'lucide-react';
import { gitlabApi, sprintApi } from '@/services/api';
import { Button, inputClass } from '@/components/shared';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';
import type { InternalSprintResponse } from '@/types';

export function SprintDocsSection({
  sprint,
  onChanged,
}: {
  sprint: InternalSprintResponse;
  onChanged: () => Promise<void>;
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const confirm = useConfirm();
  const [docType, setDocType] = useState('Dokumentasi');
  const [docUrl, setDocUrl] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [saving, setSaving] = useState(false);

  const testStatsQuery = useQuery({
    queryKey: ['sprints', sprint.id, 'test-stats', 'development'],
    queryFn: ({ signal }) => sprintApi.testStats(sprint.id, 'development', signal),
  });
  const bugStatsQuery = useQuery({
    queryKey: ['sprints', sprint.id, 'bug-stats'],
    queryFn: ({ signal }) => sprintApi.bugStats(sprint.id, signal),
  });
  const gitQuery = useQuery({
    queryKey: ['sprints', sprint.id, 'gitlab-summary'],
    queryFn: ({ signal }) => gitlabApi.sprintSummary(sprint.id, signal),
  });

  const handleAddDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docUrl.trim()) return;
    setSaving(true);
    try {
      await sprintApi.addDocumentation(sprint.id, {
        user_id: user?.id,
        doc_type: docType,
        links: docUrl.trim(),
        notes: docTitle.trim(),
      });
      toast('Documentation link added', 'success');
      setDocUrl('');
      setDocTitle('');
      await onChanged();
    } catch (err) {
      toast('Failed to add documentation', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDoc = async (docId: number) => {
    await confirm({
      title: 'Hapus Dokumentasi Sprint?',
      description: 'Link dokumentasi ini akan dihapus dari sprint.',
      confirmLabel: 'Hapus',
      destructive: true,
      onConfirm: async () => {
        try {
          await sprintApi.deleteDocumentation(sprint.id, docId);
          toast('Documentation removed', 'info');
          await onChanged();
        } catch (err) {
          toast('Failed to delete doc', 'error', err instanceof Error ? err.message : '');
        }
      },
    });
  };

  const docs = sprint.documentations || [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2.5 text-[12px]">
        <div className="p-2.5 rounded-xl bg-surface-secondary/60 border border-separator">
          <div className="flex items-center gap-1 text-label-tertiary text-[11px]">
            <FlaskConical className="w-3.5 h-3.5 text-sys-green" /> QA Pass
          </div>
          <div className="font-semibold text-[14px] tabular-nums mt-0.5">
            {testStatsQuery.data ? `${testStatsQuery.data.passed}/${testStatsQuery.data.total}` : '—'}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-surface-secondary/60 border border-separator">
          <div className="flex items-center gap-1 text-label-tertiary text-[11px]">
            <Bug className="w-3.5 h-3.5 text-sys-red" /> Open Bugs
          </div>
          <div className="font-semibold text-[14px] tabular-nums mt-0.5">
            {bugStatsQuery.data ? `${bugStatsQuery.data.open}/${bugStatsQuery.data.total}` : '—'}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-surface-secondary/60 border border-separator">
          <div className="flex items-center gap-1 text-label-tertiary text-[11px]">
            <GitPullRequest className="w-3.5 h-3.5 text-sys-blue" /> Merged MRs
          </div>
          <div className="font-semibold text-[14px] tabular-nums mt-0.5">
            {gitQuery.data ? `${gitQuery.data.merged_mrs}/${gitQuery.data.total_mrs}` : '—'}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-[11.5px] font-semibold uppercase tracking-wider text-label-tertiary">
          Sprint Documentations ({docs.length})
        </div>
        {docs.length > 0 && (
          <div className="space-y-1.5">
            {docs.map((d) => {
              const linkUrl = d.links || '';
              return (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-secondary/50 border border-separator text-[12.5px]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-sys-blue shrink-0" />
                      <span className="uppercase text-[10.5px] font-semibold px-1.5 py-0.2 rounded bg-sys-blue/12 text-sys-blue shrink-0">
                        {d.doc_type}
                      </span>
                      <span className="text-label-primary font-medium truncate">
                        {d.notes || d.user_name}
                      </span>
                    </div>
                    {linkUrl && (
                      <a
                        href={linkUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11.5px] text-sys-blue hover:underline mt-0.5 truncate max-w-full"
                      >
                        <span className="truncate">{linkUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteDoc(d.id)}
                    className="p-1 rounded text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <form onSubmit={handleAddDoc} className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            className={`${inputClass} sm:col-span-3 h-8.5 text-[12px]`}
          >
            <option value="Dokumentasi">Dokumentasi</option>
            <option value="ERD">ERD</option>
            <option value="Swagger">Swagger</option>
            <option value="TC">TC</option>
            <option value="Bugs">Bugs</option>
          </select>
          <input
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            placeholder="Notes / label"
            className={`${inputClass} sm:col-span-3 h-8.5 text-[12px]`}
          />
          <input
            type="url"
            required
            value={docUrl}
            onChange={(e) => setDocUrl(e.target.value)}
            placeholder="https://docs.komerce.id/…"
            className={`${inputClass} sm:col-span-4 h-8.5 text-[12px]`}
          />
          <Button type="submit" size="sm" loading={saving} className="sm:col-span-2 h-8.5">
            <Plus className="w-3.5 h-3.5" /> Add
          </Button>
        </form>
      </div>
    </div>
  );
}
