import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { FlaskConical, Plus, Download, FileSpreadsheet, FolderCog, Trash2 } from 'lucide-react';
import { qaApi } from '@/services/api';
import { useProductsQuery } from '@/hooks/queries/useWorkspaceQueries';
import { useMasterTestCasesQuery, useQaModulesQuery } from '@/hooks/queries/usePlanningQueries';
import { QaExcelImportButton, QaModulesModal } from '@/features/qa/QaModuleAndImportModal';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { queryKeys } from '@/lib/queryKeys';
import { stripHtmlToText } from '@/lib/richHtml';
import {
  Button,
  EmptyState,
  PriorityBadge,
  SearchField,
  SheetModal,
  SkeletonTransition,
  inputClass,
  labelClass,
  textareaClass,
} from '@/components/shared';
import { TableListSkeleton } from '../components/ui/PageSkeletons';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';

export function QaPage() {
  const { toast } = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const [productFilter, setProductFilter] = useState('');
  const [priority, setPriority] = useState('');
  const [behavior, setBehavior] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 220);
  const [downloading, setDownloading] = useState<'template' | 'export' | null>(null);
  const [creating, setCreating] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [modulesOpen, setModulesOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [moduleId, setModuleId] = useState(1);
  const [formPriority, setFormPriority] = useState('high');
  const [formBehavior, setFormBehavior] = useState('positive');
  const [steps, setSteps] = useState('');
  const [expected, setExpected] = useState('');

  const { data: products = [] } = useProductsQuery();
  const { data: modules = [] } = useQaModulesQuery();
  const masterQuery = useMasterTestCasesQuery({
    product_id: productFilter || undefined,
    priority: priority || undefined,
    behavior: behavior || undefined,
    search: debouncedSearch || undefined,
    limit: 100,
  });
  const items = masterQuery.data?.items ?? [];
  const loading = masterQuery.isLoading;

  useEffect(() => {
    if (modules.length > 0 && !modules.some((m) => m.id === moduleId)) {
      setModuleId(modules[0].id);
    }
  }, [modules, moduleId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || creating) return;
    setCreating(true);
    try {
      await qaApi.createMaster({
        module_id: moduleId,
        title: title.trim(),
        priority: formPriority,
        behavior: formBehavior,
        steps_content: steps,
        expected_result: expected,
      });
      toast('Master test case added', 'success');
      setCreateOpen(false);
      setTitle('');
      setSteps('');
      setExpected('');
      await queryClient.invalidateQueries({ queryKey: queryKeys.qa.all });
    } catch (err) {
      toast('Could not create test case', 'error', err instanceof Error ? err.message : '');
    } finally {
      setCreating(false);
    }
  };

  const handleDownload = async (kind: 'template' | 'export') => {
    setDownloading(kind);
    try {
      if (kind === 'template') {
        await qaApi.downloadTemplate();
      } else {
        await qaApi.exportExcel({
          product_id: productFilter || undefined,
          search: debouncedSearch || undefined,
        });
      }
    } catch (err) {
      toast('Download failed', 'error', err instanceof Error ? err.message : '');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">QA Master Test Cases</h2>
          <p className="text-[13px] text-label-secondary">
            Reusable regression test library organized by module, with Excel import/export.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setModulesOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[10px] bg-surface border border-separator text-[13px] font-medium hover:bg-surface-secondary cursor-pointer"
          >
            <FolderCog className="w-4 h-4 text-sys-indigo" /> Modules
          </button>
          <QaExcelImportButton
            productId={productFilter}
            onImported={async () => {
              await queryClient.invalidateQueries({ queryKey: queryKeys.qa.all });
            }}
          />
          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => void handleDownload('template')}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[10px] bg-surface border border-separator text-[13px] font-medium hover:bg-surface-secondary cursor-pointer disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-sys-green" />{' '}
            {downloading === 'template' ? 'Downloading…' : 'Template'}
          </button>
          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => void handleDownload('export')}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[10px] bg-surface border border-separator text-[13px] font-medium hover:bg-surface-secondary cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />{' '}
            {downloading === 'export' ? 'Exporting…' : 'Export'}
          </button>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" /> New Test Case
          </Button>
        </div>
      </div>

      <div className="apple-card p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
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
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="h-9 px-3 rounded-[10px] bg-surface-secondary border border-separator text-[13px] cursor-pointer"
          >
            <option value="">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select
            value={behavior}
            onChange={(e) => setBehavior(e.target.value)}
            className="h-9 px-3 rounded-[10px] bg-surface-secondary border border-separator text-[13px] cursor-pointer"
          >
            <option value="">All Behaviors</option>
            <option value="positive">Positive</option>
            <option value="negative">Negative</option>
          </select>
        </div>
        <SearchField value={search} onChange={setSearch} placeholder="Search test cases…" className="w-full sm:w-64" />
      </div>

      <SkeletonTransition loading={loading} skeleton={<TableListSkeleton rows={5} />}>
      {items.length === 0 ? (
        <EmptyState
          icon={<FlaskConical className="w-6 h-6" />}
          title="No master test cases found"
          description="Build a reusable QA catalog by module so every sprint and release can verify critical journeys."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" /> Add Test Case
            </Button>
          }
        />
      ) : (
        <div className="apple-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-separator bg-surface-secondary/55 text-[11.5px] font-semibold uppercase tracking-wider text-label-tertiary">
                  <th className="py-3 pl-5 pr-3">Test Case</th>
                  <th className="py-3 px-3 w-48">Module</th>
                  <th className="py-3 px-3 w-28">Behavior</th>
                  <th className="py-3 px-3 w-28">Priority</th>
                  <th className="py-3 pl-3 pr-5 w-44">Author</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-separator text-[13.5px]">
                {items.map((tc) => (
                  <tr key={tc.id} className="hover:bg-hover transition-colors">
                    <td className="py-3.5 pl-5 pr-3">
                      <div className="font-medium text-label-primary">{tc.title}</div>
                      {tc.expected_result && (
                        <div className="text-[12px] text-label-secondary mt-0.5 line-clamp-1">
                          Expected: {stripHtmlToText(tc.expected_result)}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-[13px] text-label-secondary">
                      {tc.module?.name || 'General'}
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`text-[11.5px] font-semibold px-2 py-0.5 rounded-full ${
                          tc.behavior === 'positive'
                            ? 'bg-sys-green/12 text-sys-green'
                            : 'bg-sys-red/12 text-sys-red'
                        }`}
                      >
                        {tc.behavior}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <PriorityBadge priority={tc.priority} />
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-[13px] text-label-secondary">
                      <div className="flex items-center justify-between gap-2">
                        <span>{tc.created_by_name}</span>
                        <button
                          type="button"
                          title="Delete master test case"
                          onClick={() =>
                            void confirm({
                              title: 'Hapus Master Test Case?',
                              description: `Test case "${tc.title}" akan dihapus permanen dari repositori QA.`,
                              confirmLabel: 'Hapus',
                              destructive: true,
                              onConfirm: async () => {
                                try {
                                  await qaApi.deleteMaster(tc.id);
                                  toast('Test case deleted', 'info');
                                  await queryClient.invalidateQueries({ queryKey: queryKeys.qa.all });
                                } catch (err) {
                                  toast('Delete failed', 'error', err instanceof Error ? err.message : '');
                                }
                              },
                            })
                          }
                          className="p-1 rounded text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </SkeletonTransition>

      <SheetModal open={createOpen} onClose={() => setCreateOpen(false)} title="New Master Test Case">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className={labelClass}>Test Case Title *</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Module</label>
              <select value={moduleId} onChange={(e) => setModuleId(Number(e.target.value))} className={inputClass}>
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Behavior</label>
              <select value={formBehavior} onChange={(e) => setFormBehavior(e.target.value)} className={inputClass}>
                <option value="positive">Positive</option>
                <option value="negative">Negative</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Priority</label>
              <select value={formPriority} onChange={(e) => setFormPriority(e.target.value)} className={inputClass}>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>Steps</label>
            <textarea rows={3} value={steps} onChange={(e) => setSteps(e.target.value)} className={textareaClass} />
          </div>
          <div>
            <label className={labelClass}>Expected Result</label>
            <textarea rows={2} value={expected} onChange={(e) => setExpected(e.target.value)} className={textareaClass} />
          </div>
          <div className="pt-2 flex justify-end gap-2 border-t border-separator">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={creating}>Save Test Case</Button>
          </div>
        </form>
      </SheetModal>

      <QaModulesModal
        open={modulesOpen}
        onClose={() => setModulesOpen(false)}
        modules={modules}
        products={products}
        onChanged={async () => {
          await queryClient.invalidateQueries({ queryKey: queryKeys.qa.all });
        }}
      />
    </div>
  );
}
