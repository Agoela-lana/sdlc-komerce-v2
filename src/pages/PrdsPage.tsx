import React, { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { FileText, Plus, Code2, Trash2 } from 'lucide-react';
import { prdApi } from '@/services/api';
import { useProductsQuery } from '@/hooks/queries/useWorkspaceQueries';
import { usePrdsQuery } from '@/hooks/queries/usePlanningQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { queryKeys } from '@/lib/queryKeys';
import type { WorkspaceOutletContext } from '../components/layout/AppShell';
import {
  Button,
  EmptyState,
  RichHtmlContent,
  SearchField,
  SheetModal,
  SkeletonTransition,
  StatusPill,
  inputClass,
  labelClass,
  textareaClass,
} from '@/components/shared';
import { hasHtmlMarkup } from '@/lib/richHtml';
import { TableListSkeleton } from '../components/ui/PageSkeletons';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';

export function PrdsPage() {
  const { openTaskInspector } = useOutletContext<WorkspaceOutletContext>();
  const { toast } = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const productFilter = searchParams.get('product_id') || '';
  const setProductFilter = (val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set('product_id', val);
    else next.delete('product_id');
    setSearchParams(next);
  };
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 220);

  const [createPrdOpen, setCreatePrdOpen] = useState(false);
  const [prdTitle, setPrdTitle] = useState('');
  const [prdProductId, setPrdProductId] = useState(1);
  const [prdDesc, setPrdDesc] = useState('');

  const [gherkinOpen, setGherkinOpen] = useState(false);
  const [ghScenario, setGhScenario] = useState('');
  const [ghType, setGhType] = useState('positive');
  const [ghContent, setGhContent] = useState('Given \nWhen \nThen ');

  const { data: products = [] } = useProductsQuery();
  const prdsQuery = usePrdsQuery({
    product_id: productFilter || undefined,
    search: debouncedSearch || undefined,
    limit: 50,
  });
  const prds = prdsQuery.data?.items ?? [];
  const loading = prdsQuery.isLoading;

  useEffect(() => {
    if (products.length > 0 && !products.some((p) => p.id === prdProductId)) {
      setPrdProductId(products[0].id);
    }
  }, [products, prdProductId]);

  useEffect(() => {
    if (prds.length > 0 && !prds.some((x) => x.id === selectedId)) {
      setSelectedId(prds[0].id);
    }
  }, [prds, selectedId]);

  const selected = prds.find((p) => p.id === selectedId) || null;

  const [submittingForm, setSubmittingForm] = useState<'prd' | 'gherkin' | null>(null);

  const handleCreatePrd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prdTitle.trim() || submittingForm) return;
    setSubmittingForm('prd');
    try {
      const created = await prdApi.create({ product_id: prdProductId, feature: prdTitle.trim(), description: prdDesc.trim() });
      toast('PRD created', 'success');
      setCreatePrdOpen(false);
      setPrdTitle('');
      setPrdDesc('');
      setSelectedId(created.id);
      await queryClient.invalidateQueries({ queryKey: queryKeys.prds.all });
    } catch (err) { toast('Failed creating PRD', 'error', err instanceof Error ? err.message : ''); }
    finally { setSubmittingForm(null); }
  };

  const handleAddGherkin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !ghScenario.trim() || submittingForm) return;
    setSubmittingForm('gherkin');
    try {
      await prdApi.addGherkin(selected.id, { scenario: ghScenario.trim(), type: ghType, content: ghContent.trim() });
      toast('Gherkin scenario added', 'success');
      setGherkinOpen(false);
      setGhScenario('');
      setGhContent('Given \nWhen \nThen ');
      await queryClient.invalidateQueries({ queryKey: queryKeys.prds.all });
    } catch (err) { toast('Failed adding Gherkin', 'error', err instanceof Error ? err.message : ''); }
    finally { setSubmittingForm(null); }
  };

  const handleDeletePrd = async (id: number) => {
    await confirm({
      title: 'Hapus PRD?',
      description: 'PRD beserta skenario Gherkin terkait akan dihapus permanen.',
      confirmLabel: 'Hapus',
      destructive: true,
      onConfirm: async () => {
        try {
          await prdApi.delete(id);
          toast('PRD deleted', 'info');
          setSelectedId(null);
          await queryClient.invalidateQueries({ queryKey: queryKeys.prds.all });
        } catch (err) { toast('Could not delete PRD', 'error', err instanceof Error ? err.message : ''); }
      },
    });
  };

  const handleDeleteGherkin = async (ghId: number) => {
    if (!selected) return;
    await confirm({
      title: 'Hapus Gherkin Scenario?',
      description: 'Skenario acceptance criteria ini akan dihapus dari PRD.',
      confirmLabel: 'Hapus',
      destructive: true,
      onConfirm: async () => {
        try {
          await prdApi.deleteGherkin(selected.id, ghId);
          toast('Scenario deleted', 'info');
          await queryClient.invalidateQueries({ queryKey: queryKeys.prds.all });
        } catch (err) { toast('Could not delete scenario', 'error', err instanceof Error ? err.message : ''); }
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">PRDs & Gherkin Specs</h2>
          <p className="text-[13px] text-label-secondary">
            Product specifications paired with verifiable Given/When/Then acceptance criteria.
          </p>
        </div>
        <Button onClick={() => setCreatePrdOpen(true)}>
          <Plus className="w-4 h-4" /> New PRD
        </Button>
      </div>

      <div className="apple-card p-3 flex flex-wrap items-center justify-between gap-3">
        <select
          aria-label="Filter PRDs by product"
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
        <SearchField value={search} onChange={setSearch} placeholder="Search PRDs…" className="w-full sm:w-64" />
      </div>

      <SkeletonTransition loading={loading} skeleton={<TableListSkeleton rows={5} />}>
      {prds.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" />}
          title="No PRDs documented yet"
          description="Create a lean PRD and add Gherkin scenarios so engineering and QA share the exact acceptance criteria."
          action={
            <Button onClick={() => setCreatePrdOpen(true)}>
              <Plus className="w-4 h-4" /> Write First PRD
            </Button>
          }
        />
      ) : (
        /* Apple macOS Master-Detail Split View */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 lg:h-[calc(100vh-16.5rem)] lg:overflow-y-auto lg:pr-1.5 overscroll-contain space-y-2">
            {prds.map((prd) => {
              const active = prd.id === selectedId;
              return (
                <button
                  key={prd.id}
                  type="button"
                  onClick={() => setSelectedId(prd.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-surface border-sys-blue ring-2 ring-sys-blue/15'
                      : 'bg-surface border-separator hover:border-separator-strong'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11.5px] text-label-secondary">
                    <span className="font-semibold">{prd.product_name}</span>
                    {prd.module && <span className="px-2 py-0.2 rounded-full bg-surface-secondary">{prd.module.name}</span>}
                  </div>
                  <div className="text-[14px] font-semibold text-label-primary mt-1">{prd.feature}</div>
                  <div className="text-[12px] text-label-tertiary mt-1.5 tabular-nums">{prd.gherkins.length} scenarios · {prd.linked_tasks.length} linked tasks</div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 lg:h-[calc(100vh-16.5rem)] lg:flex lg:flex-col min-h-0">
            {selected && (
              <div className="apple-card flex flex-col lg:h-full overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-3 p-6 pb-4 border-b border-separator shrink-0">
                  <div>
                    <div className="flex items-center gap-2 text-[12px] text-label-secondary">
                      <span className="font-semibold text-sys-blue">{selected.product_name}</span>
                      {selected.module && <span>· {selected.module.name}</span>}
                    </div>
                    <h3 className="text-[19px] font-semibold font-display mt-1">{selected.feature}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={() => setGherkinOpen(true)}><Plus className="w-3.5 h-3.5" /> Add Gherkin Scenario</Button>
                    <Button size="sm" variant="destructive" onClick={() => void handleDeletePrd(selected.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>

                <div key={selected.id} className="p-6 pt-5 space-y-6 flex-1 min-h-0 lg:overflow-y-auto overscroll-contain">
                <div>
                  <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-label-tertiary mb-1.5">
                    Specification Summary
                  </h4>
                  {selected.description && hasHtmlMarkup(selected.description) ? (
                    <RichHtmlContent html={selected.description} />
                  ) : (
                    <p className="text-[14px] text-label-primary leading-relaxed whitespace-pre-wrap">
                      {selected.description || 'No description provided.'}
                    </p>
                  )}
                </div>

                {/* Gherkin Scenarios */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[12px] font-semibold uppercase tracking-wider text-label-tertiary flex items-center gap-1.5">
                      <Code2 className="w-3.5 h-3.5" /> Gherkin Acceptance Criteria ({selected.gherkins.length})
                    </h4>
                  </div>

                  {selected.gherkins.length === 0 ? (
                    <p className="text-[13px] text-label-secondary py-4">
                      No Gherkin scenarios yet. Add positive, negative, and edge cases.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {selected.gherkins.map((g) => (
                        <div
                          key={g.id}
                          className="p-4 rounded-xl bg-surface-secondary/65 border border-separator space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                                  g.type === 'positive'
                                    ? 'bg-sys-green/12 text-sys-green'
                                    : g.type === 'negative'
                                    ? 'bg-sys-red/12 text-sys-red'
                                    : 'bg-sys-orange/12 text-sys-orange'
                                }`}
                              >
                                {g.type}
                              </span>
                              <span className="text-[13.5px] font-semibold">{g.scenario}</span>
                            </div>
                            <button type="button" onClick={() => void handleDeleteGherkin(g.id)} className="text-label-tertiary hover:text-sys-red p-1 cursor-pointer" aria-label="Delete scenario">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {hasHtmlMarkup(g.content) ? (
                            <RichHtmlContent html={g.content} gherkin className="bg-surface p-3 rounded-lg border border-separator" />
                          ) : (
                            <pre className="font-mono-code text-[12px] text-label-secondary whitespace-pre-wrap leading-relaxed bg-surface p-3 rounded-lg border border-separator">
                              {g.content}
                            </pre>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Linked Engineering Tasks */}
                {selected.linked_tasks.length > 0 && (
                  <div className="pt-4 border-t border-separator space-y-2">
                    <h4 className="text-[12px] font-semibold uppercase tracking-wider text-label-tertiary">
                      Linked Tasks ({selected.linked_tasks.length})
                    </h4>
                    <div className="space-y-2">
                      {selected.linked_tasks.map((lt) => (
                        <button
                          key={lt.id}
                          type="button"
                          onClick={() => openTaskInspector(lt.task_id)}
                          className="w-full flex items-center justify-between p-3 rounded-xl bg-surface-secondary/55 hover:bg-surface-secondary border border-separator cursor-pointer text-left"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono-code text-[11.5px] text-sys-blue">{lt.task_code}</span>
                            <span className="text-[13.5px] font-medium truncate">{lt.title}</span>
                          </div>
                          <StatusPill status={lt.status} size="xs" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      </SkeletonTransition>

      {/* New PRD Sheet */}
      <SheetModal open={createPrdOpen} onClose={() => setCreatePrdOpen(false)} title="Create PRD">
        <form onSubmit={handleCreatePrd} className="space-y-4">
          <div>
            <label className={labelClass}>Product *</label>
            <select value={prdProductId} onChange={(e) => setPrdProductId(Number(e.target.value))} className={inputClass}>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Feature / PRD Title *</label>
            <input required value={prdTitle} onChange={(e) => setPrdTitle(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Problem & Specification</label>
            <textarea rows={4} value={prdDesc} onChange={(e) => setPrdDesc(e.target.value)} className={textareaClass} />
          </div>
          <div className="pt-2 flex justify-end gap-2 border-t border-separator">
            <Button type="button" variant="secondary" onClick={() => setCreatePrdOpen(false)}>Cancel</Button>
            <Button type="submit" loading={submittingForm === 'prd'}>Create PRD</Button>
          </div>
        </form>
      </SheetModal>

      {/* Add Gherkin Sheet */}
      <SheetModal open={gherkinOpen} onClose={() => setGherkinOpen(false)} title="Add Gherkin Scenario">
        <form onSubmit={handleAddGherkin} className="space-y-4">
          <div>
            <label className={labelClass}>Scenario Title *</label>
            <input required value={ghScenario} onChange={(e) => setGhScenario(e.target.value)} className={inputClass} placeholder="e.g., Decline card authorization above daily cap" />
          </div>
          <div>
            <label className={labelClass}>Scenario Type</label>
            <select value={ghType} onChange={(e) => setGhType(e.target.value)} className={inputClass}>
              <option value="positive">Positive</option>
              <option value="negative">Negative</option>
              <option value="edge">Edge Case</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Given / When / Then *</label>
            <textarea required rows={5} value={ghContent} onChange={(e) => setGhContent(e.target.value)} className={`${textareaClass} font-mono-code text-[12.5px]`} />
          </div>
          <div className="pt-2 flex justify-end gap-2 border-t border-separator">
            <Button type="button" variant="secondary" onClick={() => setGherkinOpen(false)}>Cancel</Button>
            <Button type="submit" loading={submittingForm === 'gherkin'}>Save Scenario</Button>
          </div>
        </form>
      </SheetModal>
    </div>
  );
}
