import React, { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowLeft, ChevronRight, Code2, FileText, Layers, Maximize2, Minimize2, Pencil, Plus, Trash2 } from 'lucide-react';
import { prdApi } from '@/services/api';
import { useProductsQuery } from '@/hooks/queries/useWorkspaceQueries';
import { usePrdsQuery } from '@/hooks/queries/usePlanningQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { GHERKIN_SCENARIO_TYPE_OPTIONS, getListItemMotion, toProductOptions } from '@/config';
import { queryKeys } from '@/lib/queryKeys';
import { getProductShortCode, SPACE_COLORS } from '@/components/layout/shell/navConfig';
import type { WorkspaceOutletContext } from '../components/layout/AppShell';
import {
  Button,
  EmptyState,
  GlassSurface,
  RichHtmlContent,
  RichTextField,
  SearchField,
  SelectField,
  SheetModal,
  SkeletonTransition,
  SplitInspectorDrawer,
  StatusPill,
  inputClass,
  labelClass,
} from '@/components/shared';
import { hasHtmlMarkup } from '@/lib/richHtml';
import { cn } from '@/lib/utils';
import { TableListSkeleton } from '../components/ui/PageSkeletons';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';

type GherkinKeyword = 'Given' | 'When' | 'Then' | 'And' | 'Or' | 'But';
type GherkinSubKeyword = 'And' | 'Or' | 'But';

interface GherkinSubStepDraft {
  id: string;
  keyword: GherkinSubKeyword;
  content: string;
}

interface GherkinStepDraft {
  id: string;
  keyword: GherkinKeyword;
  content: string;
  subSteps: GherkinSubStepDraft[];
}

const GHERKIN_KEYWORDS: readonly GherkinKeyword[] = ['Given', 'When', 'Then', 'And', 'Or', 'But'];
const GHERKIN_SUB_KEYWORDS: readonly GherkinSubKeyword[] = ['And', 'Or', 'But'];

function getNextGherkinKeyword(current: GherkinKeyword): GherkinKeyword {
  if (current === 'Given') return 'When';
  if (current === 'When') return 'Then';
  return 'And';
}

function hasTextContent(htmlOrText: string): boolean {
  return htmlOrText.replace(/<[^>]+>/g, '').trim().length > 0;
}

function createDefaultGherkinSteps(): GherkinStepDraft[] {
  return [{ id: 'step-1', keyword: 'Given', content: '', subSteps: [] }];
}

function parseContentToGherkinSteps(content: string): GherkinStepDraft[] {
  const trimmed = (content || '').trim();
  if (!trimmed) return createDefaultGherkinSteps();

  const segments = hasHtmlMarkup(trimmed)
    ? trimmed.split(/<hr\s*\/?>/i).map((s) => s.trim()).filter(Boolean)
    : trimmed
        .split(/\r?\n(?=(?:Given|When|Then|And|Or|But)\b)/i)
        .map((s) => s.trim())
        .filter(Boolean);

  const steps: GherkinStepDraft[] = [];
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    const htmlMatch = seg.match(
      /^\s*<p>\s*(?:<strong>|<b>)?\s*(Given|When|Then|And|Or|But)\b\s*(?:<\/strong>|<\/b>)?\s*<\/p>([\s\S]*)$/i
    );
    const plainMatch = seg.match(/^(Given|When|Then|And|Or|But)\b([\s\S]*)$/i);

    let kw: GherkinKeyword = 'Given';
    let body = seg;

    if (htmlMatch) {
      kw = (htmlMatch[1][0].toUpperCase() + htmlMatch[1].slice(1).toLowerCase()) as GherkinKeyword;
      body = htmlMatch[2].trim();
    } else if (plainMatch) {
      kw = (plainMatch[1][0].toUpperCase() + plainMatch[1].slice(1).toLowerCase()) as GherkinKeyword;
      body = plainMatch[2].trim();
    }

    if ((kw === 'And' || kw === 'Or' || kw === 'But') && steps.length > 0) {
      steps[steps.length - 1].subSteps.push({
        id: `sub-${Date.now()}-${i}`,
        keyword: kw,
        content: body,
      });
    } else {
      steps.push({
        id: `step-${Date.now()}-${i}`,
        keyword: kw,
        content: body,
        subSteps: [],
      });
    }
  }

  return steps.length > 0 ? steps : createDefaultGherkinSteps();
}

function stripLeadingKeyword(content: string, keyword: string): string {
  const trimmed = content.trim();
  const htmlRe = new RegExp(
    `^<(?:p|div)[^>]*>\\s*(?:<strong>|<b>)?\\s*${keyword}\\b\\s*(?:<\\/strong>|<\\/b>)?\\s*[:\\-]?\\s*<\\/(?:p|div)>`,
    'i'
  );
  if (htmlRe.test(trimmed)) {
    return trimmed.replace(htmlRe, '').trim();
  }
  const inlineHtmlRe = new RegExp(
    `^(<(?:p|div)[^>]*>\\s*)(?:<strong>|<b>)?\\s*${keyword}\\b\\s*(?:<\\/strong>|<\\/b>)?\\s*[:\\-]?\\s+`,
    'i'
  );
  if (inlineHtmlRe.test(trimmed)) {
    return trimmed.replace(inlineHtmlRe, '$1').trim();
  }
  const plainRe = new RegExp(`^${keyword}\\b\\s*[:\\-]?\\s*`, 'i');
  return trimmed.replace(plainRe, '').trim();
}

function isMultiStepGherkinText(rawHtmlOrText: string): boolean {
  const plain = rawHtmlOrText
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .trim();
  const lines = plain.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const kwLines = lines.filter((l) => /^(Given|When|Then|And|Or|But)\b/i.test(l));
  return kwLines.length >= 2 || (lines.length >= 1 && /^(Given|When|Then|And|Or|But)\b/i.test(lines[0]));
}

function serializeGherkinSteps(steps: GherkinStepDraft[]): string {
  const parts: string[] = [];
  for (const s of steps) {
    if (hasTextContent(s.content)) {
      const cleaned = stripLeadingKeyword(s.content, s.keyword);
      if (hasTextContent(cleaned)) {
        const body = hasHtmlMarkup(cleaned) ? cleaned : `<p>${cleaned}</p>`;
        parts.push(`<p><strong>${s.keyword}</strong></p>${body}`);
      }
    }
    for (const sub of s.subSteps) {
      if (hasTextContent(sub.content)) {
        const cleanedSub = stripLeadingKeyword(sub.content, sub.keyword);
        if (hasTextContent(cleanedSub)) {
          const subBody = hasHtmlMarkup(cleanedSub) ? cleanedSub : `<p>${cleanedSub}</p>`;
          parts.push(`<p><strong>${sub.keyword}</strong></p>${subBody}`);
        }
      }
    }
  }
  return parts.join('<hr />');
}

const GHERKIN_BADGE_MAP: Record<string, string> = {
  feature: 'gherkin-badge gherkin-badge-feature',
  scenario: 'gherkin-badge gherkin-badge-scenario',
  given: 'gherkin-badge gherkin-badge-given',
  when: 'gherkin-badge gherkin-badge-when',
  then: 'gherkin-badge gherkin-badge-then',
  and: 'gherkin-badge gherkin-badge-and',
  or: 'gherkin-badge gherkin-badge-or',
  but: 'gherkin-badge gherkin-badge-but',
};

function renderGherkinContent(content: string) {
  const lines = content.split(/\r?\n/);
  const blocks: Array<{ kw?: string; lines: Array<{ indent: string; text: string }> }> = [];

  for (const line of lines) {
    const match = line.match(/^(\s*)(Feature:|Scenario:|Given|When|Then|And|Or|But)(\b.*)/i);
    if (match) {
      const [, indent, kw, rest] = match;
      blocks.push({ kw, lines: [{ indent, text: rest.trimStart() }] });
    } else if (blocks.length > 0) {
      blocks[blocks.length - 1].lines.push({ indent: '', text: line });
    } else {
      blocks.push({ lines: [{ indent: '', text: line }] });
    }
  }

  return (
    <div className="divide-y divide-separator/80">
      {blocks.map((block, bIdx) => {
        const key = block.kw ? block.kw.replace(':', '').toLowerCase() : '';
        const badgeClass = GHERKIN_BADGE_MAP[key] || 'gherkin-badge';
        return (
          <div key={bIdx} className={bIdx > 0 ? 'pt-2 mt-2' : ''}>
            {block.lines.map((l, lIdx) => (
              <div key={lIdx} className="min-h-[1.45em] py-0.5">
                {lIdx === 0 && block.kw ? (
                  <>
                    {l.indent}
                    <span className={badgeClass}>{block.kw}</span>
                    <span>{l.text}</span>
                  </>
                ) : (
                  <span>{l.text}</span>
                )}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function decorateGherkinHtml(html: string): string {
  let stepIndex = 0;
  return html.replace(
    /(<(?:p|li)(?:[^>]*)>\s*(?:<strong>|<b>)?)(Feature:|Scenario:|Given|When|Then|And|Or|But)(\b\s*(?:<\/strong>|<\/b>)?)/gi,
    (_m, prefix: string, kw: string, suffix: string) => {
      const key = kw.replace(':', '').toLowerCase();
      const cls = GHERKIN_BADGE_MAP[key] || 'gherkin-badge';
      const divider = stepIndex > 0 && !html.includes('<hr') ? '<hr />' : '';
      stepIndex += 1;
      return `${divider}${prefix}<span class="${cls}">${kw}</span>${suffix}`;
    }
  );
}

export function PrdsPage() {
  const { openTaskInspector } = useOutletContext<WorkspaceOutletContext>();
  const { toast } = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [drawerPrdId, setDrawerPrdId] = useState<number | null>(null);
  const productFilter = searchParams.get('product_id') || '';
  const setProductFilter = (val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set('product_id', val);
    else next.delete('product_id');
    setSearchParams(next);
    setDrawerPrdId(null);
    setEditingPrdDesc(false);
  };

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 220);

  const [createPrdOpen, setCreatePrdOpen] = useState(false);
  const [prdTitle, setPrdTitle] = useState('');
  const [prdProductId, setPrdProductId] = useState(1);
  const [prdDesc, setPrdDesc] = useState('');

  const [gherkinOpen, setGherkinOpen] = useState(false);
  const [editingGherkinId, setEditingGherkinId] = useState<number | null>(null);
  const [ghScenario, setGhScenario] = useState('');
  const [ghType, setGhType] = useState('positive');
  const [ghSteps, setGhSteps] = useState<GherkinStepDraft[]>(() => createDefaultGherkinSteps());
  const [gherkinFilter, setGherkinFilter] = useState<'all' | 'positive' | 'negative' | 'edge'>('all');

  const [submittingForm, setSubmittingForm] = useState<'prd' | 'gherkin' | 'prd-desc' | null>(null);
  const [editingPrdDesc, setEditingPrdDesc] = useState(false);
  const [prdDescDraft, setPrdDescDraft] = useState('');
  const [prdExpanded, setPrdExpanded] = useState(false);

  const { data: products = [], isLoading: productsLoading } = useProductsQuery();
  const prdsQuery = usePrdsQuery(
    {
      product_id: productFilter || undefined,
      search: debouncedSearch || undefined,
      limit: 50,
    },
    Boolean(productFilter)
  );
  const prds = prdsQuery.data?.items ?? [];
  const loading = prdsQuery.isLoading;

  const activeProduct = products.find((p) => String(p.id) === productFilter) || null;
  const selectedPrd = prds.find((p) => p.id === drawerPrdId) || null;

  useEffect(() => {
    if (productFilter) {
      setPrdProductId(Number(productFilter));
    } else if (products.length > 0 && !products.some((p) => p.id === prdProductId)) {
      setPrdProductId(products[0].id);
    }
  }, [productFilter, products, prdProductId]);

  const handleCreatePrd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prdTitle.trim() || submittingForm) return;
    setSubmittingForm('prd');
    try {
      const created = await prdApi.create({
        product_id: prdProductId,
        feature: prdTitle.trim(),
        description: prdDesc.trim(),
      });
      toast('PRD created', 'success');
      setCreatePrdOpen(false);
      setPrdTitle('');
      setPrdDesc('');
      if (!productFilter) {
        setProductFilter(String(prdProductId));
      }
      setDrawerPrdId(created.id);
      await queryClient.invalidateQueries({ queryKey: queryKeys.prds.all });
    } catch (err) {
      toast('Failed creating PRD', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSubmittingForm(null);
    }
  };

  const openAddGherkinModal = () => {
    setEditingGherkinId(null);
    setGhScenario('');
    setGhType('positive');
    setGhSteps(createDefaultGherkinSteps());
    setGherkinOpen(true);
  };

  const openEditGherkinModal = (g: { id?: number; scenario: string; type?: string; content: string }) => {
    if (!g.id) return;
    setEditingGherkinId(g.id);
    setGhScenario(g.scenario);
    setGhType(g.type || 'positive');
    setGhSteps(parseContentToGherkinSteps(g.content));
    setGherkinOpen(true);
  };

  const handleAddGherkin = async (e: React.FormEvent) => {
    e.preventDefault();
    const serializedContent = serializeGherkinSteps(ghSteps);
    if (!selectedPrd || !ghScenario.trim() || !serializedContent || submittingForm) {
      if (!serializedContent) {
        toast('Isi minimal satu step Gherkin', 'error');
      }
      return;
    }
    setSubmittingForm('gherkin');
    try {
      if (editingGherkinId !== null) {
        await prdApi.updateGherkin(selectedPrd.id, editingGherkinId, {
          scenario: ghScenario.trim(),
          type: ghType,
          content: serializedContent,
        });
        toast('Gherkin scenario updated', 'success');
      } else {
        await prdApi.addGherkin(selectedPrd.id, {
          scenario: ghScenario.trim(),
          type: ghType,
          content: serializedContent,
        });
        toast('Gherkin scenario added', 'success');
      }
      setGherkinOpen(false);
      setEditingGherkinId(null);
      setGhScenario('');
      setGhSteps(createDefaultGherkinSteps());
      await queryClient.invalidateQueries({ queryKey: queryKeys.prds.all });
    } catch (err) {
      toast(
        editingGherkinId !== null ? 'Failed updating Gherkin' : 'Failed adding Gherkin',
        'error',
        err instanceof Error ? err.message : ''
      );
    } finally {
      setSubmittingForm(null);
    }
  };

  const handleSavePrdDesc = async () => {
    if (!selectedPrd || submittingForm) return;
    setSubmittingForm('prd-desc');
    try {
      await prdApi.update(selectedPrd.id, { description: prdDescDraft });
      toast('PRD description updated', 'success');
      setEditingPrdDesc(false);
      await queryClient.invalidateQueries({ queryKey: queryKeys.prds.all });
    } catch (err) {
      toast('Failed updating description', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSubmittingForm(null);
    }
  };

  const handleDeleteGherkin = async (prdId: number, gherkinId: number, scenario: string) => {
    await confirm({
      title: 'Hapus Gherkin Scenario?',
      description: `Skenario "${scenario}" akan dihapus permanen dari PRD ini.`,
      confirmLabel: 'Hapus',
      destructive: true,
      onConfirm: async () => {
        try {
          await prdApi.deleteGherkin(prdId, gherkinId);
          toast('Gherkin scenario deleted', 'success');
          await queryClient.invalidateQueries({ queryKey: queryKeys.prds.all });
        } catch (err) {
          toast('Delete failed', 'error', err instanceof Error ? err.message : '');
        }
      },
    });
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
          toast('PRD deleted', 'success');
          if (drawerPrdId === id) setDrawerPrdId(null);
          await queryClient.invalidateQueries({ queryKey: queryKeys.prds.all });
        } catch (err) {
          toast('Delete failed', 'error', err instanceof Error ? err.message : '');
        }
      },
    });
  };

  return (
    <div className="space-y-5 w-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {productFilter && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearch('');
                setProductFilter('');
              }}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Products</span>
            </Button>
          )}
          <div className="min-w-0">
            <h2 className="text-[20px] font-semibold font-display truncate">
              {activeProduct ? `${activeProduct.name} — PRDs` : 'Product Requirements (PRD)'}
            </h2>
            <p className="text-[13px] text-label-secondary truncate">
              {activeProduct
                ? 'Pilih PRD untuk melihat detail spesifikasi dan daftar Gherkin syntax.'
                : 'Pilih logo product untuk melihat seluruh PRD dan skenario Gherkin.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {productFilter && (
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Cari PRD…"
              className="w-56"
            />
          )}
          <Button onClick={() => setCreatePrdOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>New PRD</span>
          </Button>
        </div>
      </div>

      {/* Step 1: All Product Logos Grid */}
      {!productFilter ? (
        <SkeletonTransition loading={productsLoading} skeleton={<TableListSkeleton />}>
          {products.length === 0 ? (
            <EmptyState
              icon={<Layers className="w-6 h-6" />}
              title="Belum ada product"
              description="Buat product space terlebih dahulu di Workspace Settings."
            />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {products.map((product, index) => {
                const color = SPACE_COLORS[index % SPACE_COLORS.length];
                const shortCode = getProductShortCode(product.name);
                return (
                  <motion.div key={product.id} {...getListItemMotion(index)}>
                    <GlassSurface
                      as="button"
                      type="button"
                      variant="card"
                      interactive
                      onClick={() => setProductFilter(String(product.id))}
                      className="w-full p-5 flex flex-col items-center text-center gap-3 cursor-pointer group"
                    >
                      <div
                        className="w-16 h-16 rounded-[18px] flex items-center justify-center text-white text-[20px] font-bold font-display shadow-md transition-transform duration-200 group-hover:scale-105"
                        style={{ backgroundColor: color }}
                      >
                        {shortCode}
                      </div>
                      <div className="min-w-0 w-full">
                        <div className="text-[14px] font-semibold text-label-primary truncate">
                          {product.name}
                        </div>
                        <div className="text-[11.5px] text-label-tertiary mt-0.5 inline-flex items-center gap-1 group-hover:text-sys-blue transition-colors">
                          <span>Lihat PRD</span>
                          <ChevronRight className="w-3 h-3" />
                        </div>
                      </div>
                    </GlassSurface>
                  </motion.div>
                );
              })}
            </div>
          )}
        </SkeletonTransition>
      ) : (
        /* Step 2: PRDs List for Selected Product */
        <SkeletonTransition loading={loading} skeleton={<TableListSkeleton />}>
          {prds.length === 0 ? (
            <EmptyState
              icon={<FileText className="w-6 h-6" />}
              title={`Belum ada PRD untuk ${activeProduct?.name || 'product ini'}`}
              description="Buat PRD pertama untuk mendokumentasikan fitur dan skenario Gherkin."
              action={
                <Button onClick={() => setCreatePrdOpen(true)}>
                  <Plus className="w-4 h-4" />
                  <span>New PRD</span>
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {prds.map((prd, index) => (
                <motion.div key={prd.id} {...getListItemMotion(index)}>
                  <GlassSurface
                    as="div"
                    variant="card"
                    interactive
                    onClick={() => setDrawerPrdId(prd.id)}
                    className="p-4 flex flex-col gap-3 cursor-pointer h-full"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-code text-[11px] text-label-tertiary">
                            PRD #{prd.id}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-sys-blue/12 text-sys-blue">
                            {prd.gherkins?.length || 0} Gherkin
                          </span>
                        </div>
                        <h3 className="text-[14.5px] font-semibold text-label-primary mt-1 line-clamp-2">
                          {prd.feature}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDeletePrd(prd.id);
                        }}
                        aria-label="Delete PRD"
                        className="p-1.5 rounded-lg text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {prd.description && (
                      <p className="text-[12.5px] text-label-secondary line-clamp-2">
                        {prd.description.replace(/<[^>]+>/g, ' ').trim()}
                      </p>
                    )}

                    <div className="mt-auto pt-2 border-t border-separator flex items-center justify-between text-[11.5px] text-label-tertiary">
                      <span>{prd.linked_tasks?.length || 0} Linked Tasks</span>
                      <span className="text-sys-blue font-medium inline-flex items-center gap-0.5">
                        Buka Detail <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </GlassSurface>
                </motion.div>
              ))}
            </div>
          )}
        </SkeletonTransition>
      )}

      {/* Step 3: Global SplitInspectorDrawer (Left: PRD Detail, Right: Gherkin Syntax List) */}
      <SplitInspectorDrawer
        open={Boolean(selectedPrd)}
        onClose={() => {
          setDrawerPrdId(null);
          setEditingPrdDesc(false);
          setPrdExpanded(false);
        }}
        hideRightPane={prdExpanded}
        title={selectedPrd?.feature || 'PRD Detail'}
        description="Detail PRD dan daftar skenario Gherkin"
        header={
          selectedPrd && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11.5px] text-label-tertiary">
                  <span className="font-mono-code">PRD #{selectedPrd.id}</span>
                  <span>•</span>
                  <span>{selectedPrd.product?.name || activeProduct?.name || 'Product'}</span>
                </div>
                <h2 className="text-[18px] font-semibold font-display text-label-primary truncate mt-0.5">
                  {selectedPrd.feature}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setPrdExpanded((prev) => !prev)}
                  title={prdExpanded ? 'Collapse detail & show Gherkin' : 'Expand detail & hide Gherkin'}
                >
                  {prdExpanded ? (
                    <>
                      <Minimize2 className="w-3.5 h-3.5" />
                      <span>Collapse</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Expand</span>
                    </>
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => handleDeletePrd(selectedPrd.id)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </Button>
              </div>
            </div>
          )
        }
        leftPane={
          selectedPrd && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h4 className="text-[12px] font-semibold uppercase tracking-wider text-label-tertiary">
                    Specification & Description
                  </h4>
                  {!editingPrdDesc && (
                    <button
                      type="button"
                      onClick={() => {
                        setPrdDescDraft(selectedPrd.description || '');
                        setEditingPrdDesc(true);
                      }}
                      className="text-[12px] font-medium text-sys-blue hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  )}
                </div>
                {editingPrdDesc ? (
                  <div className="space-y-2.5">
                    <RichTextField
                      value={prdDescDraft}
                      onChange={setPrdDescDraft}
                      placeholder="Goals, scope, edge cases…"
                      minHeightClassName="min-h-[180px]"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => setEditingPrdDesc(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={submittingForm === 'prd-desc'}
                        onClick={handleSavePrdDesc}
                      >
                        {submittingForm === 'prd-desc' ? 'Saving…' : 'Save'}
                      </Button>
                    </div>
                  </div>
                ) : selectedPrd.description ? (
                  hasHtmlMarkup(selectedPrd.description) ? (
                    <RichHtmlContent html={selectedPrd.description} />
                  ) : (
                    <p className="text-[13.5px] text-label-primary whitespace-pre-wrap leading-relaxed">
                      {selectedPrd.description}
                    </p>
                  )
                ) : (
                  <p className="text-[13px] text-label-tertiary italic">
                    Belum ada deskripsi untuk PRD ini.
                  </p>
                )}
              </div>

              {selectedPrd.tags && selectedPrd.tags.length > 0 && (
                <div>
                  <h4 className="text-[12px] font-semibold uppercase tracking-wider text-label-tertiary mb-2">
                    Tags
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedPrd.tags.map((t) => (
                      <span
                        key={t.id}
                        className="px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-surface-secondary text-label-secondary border border-separator"
                      >
                        {t.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-[12px] font-semibold uppercase tracking-wider text-label-tertiary mb-2">
                  Linked Tasks ({selectedPrd.linked_tasks?.length || 0})
                </h4>
                {selectedPrd.linked_tasks && selectedPrd.linked_tasks.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedPrd.linked_tasks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => openTaskInspector(t.id)}
                        className="px-3 py-1.5 rounded-[10px] bg-surface-secondary hover:bg-surface-tertiary border border-separator text-[12px] text-label-primary flex items-center gap-2 cursor-pointer transition-colors"
                      >
                        <span className="font-mono-code text-label-tertiary">#{t.id}</span>
                        <span className="truncate max-w-[240px]">{t.title}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[12.5px] text-label-tertiary">
                    Belum ada task yang terhubung ke PRD ini.
                  </p>
                )}
              </div>
            </div>
          )
        }
        rightPane={
          selectedPrd && (() => {
            const allGherkins = selectedPrd.gherkins ?? [];
            const normalizeGherkinType = (t?: string) => {
              const v = (t || 'positive').toLowerCase().trim();
              if (v.includes('neg')) return 'negative';
              if (v.includes('edge')) return 'edge';
              return 'positive';
            };
            const counts = {
              all: allGherkins.length,
              positive: allGherkins.filter((g) => normalizeGherkinType(g.type) === 'positive').length,
              negative: allGherkins.filter((g) => normalizeGherkinType(g.type) === 'negative').length,
              edge: allGherkins.filter((g) => normalizeGherkinType(g.type) === 'edge').length,
            };
            const filteredGherkins =
              gherkinFilter === 'all'
                ? allGherkins
                : allGherkins.filter((g) => normalizeGherkinType(g.type) === gherkinFilter);

            return (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-[12px] font-semibold uppercase tracking-wider text-label-tertiary flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-sys-blue" />
                    <span>Gherkin Syntax ({allGherkins.length})</span>
                  </h4>
                  <button
                    type="button"
                    onClick={openAddGherkinModal}
                    className="text-[12px] font-medium text-sys-blue hover:underline cursor-pointer"
                  >
                    + Add
                  </button>
                </div>

                {allGherkins.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: `All (${counts.all})` },
                        { id: 'positive', label: `Positive (${counts.positive})` },
                        { id: 'negative', label: `Negative (${counts.negative})` },
                        { id: 'edge', label: `Edge Case (${counts.edge})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setGherkinFilter(tab.id)}
                        className={cn(
                          'px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer',
                          gherkinFilter === tab.id
                            ? 'bg-sys-blue/15 text-sys-blue border-sys-blue/35'
                            : 'bg-surface text-label-secondary border-separator hover:bg-hover'
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}

                {filteredGherkins.length > 0 ? (
                  <div className="space-y-2.5">
                    {filteredGherkins.map((g, i) => (
                      <div
                        key={g.id ?? i}
                        className="rounded-[12px] bg-surface border border-separator p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10.5px] font-mono-code text-label-tertiary mr-1.5">
                              #{i + 1}
                            </span>
                            <span className="text-[13px] font-semibold text-label-primary leading-snug">
                              {g.scenario}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <StatusPill status={g.type || 'positive'} size="xs" />
                            {g.id && (
                              <>
                                <button
                                  type="button"
                                  aria-label={`Edit Gherkin ${g.scenario}`}
                                  title="Edit Gherkin scenario"
                                  onClick={() => openEditGherkinModal(g)}
                                  className="p-1 rounded-lg text-label-tertiary hover:text-sys-blue hover:bg-sys-blue/10 cursor-pointer transition-colors"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete Gherkin ${g.scenario}`}
                                  title="Delete Gherkin scenario"
                                  onClick={() =>
                                    void handleDeleteGherkin(selectedPrd.id, g.id!, g.scenario)
                                  }
                                  className="p-1 rounded-lg text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="text-[12px] font-mono-code text-label-secondary leading-relaxed bg-surface-secondary/70 rounded-[9px] p-2.5 border border-separator/70 overflow-x-auto">
                          {hasHtmlMarkup(g.content) ? (
                            <RichHtmlContent html={decorateGherkinHtml(g.content)} gherkin />
                          ) : (
                            renderGherkinContent(g.content)
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={<Code2 className="w-5 h-5" />}
                    title={
                      allGherkins.length > 0
                        ? `Tidak ada skenario ${gherkinFilter}`
                        : 'Belum ada skenario Gherkin'
                    }
                    description={
                      allGherkins.length > 0
                        ? 'Pilih filter lain atau tambahkan skenario baru.'
                        : 'Tambahkan skenario Given / When / Then untuk PRD ini.'
                    }
                    action={
                      allGherkins.length > 0 ? (
                        <Button size="sm" variant="secondary" onClick={() => setGherkinFilter('all')}>
                          Tampilkan Semua
                        </Button>
                      ) : (
                        <Button size="sm" onClick={openAddGherkinModal}>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Gherkin</span>
                        </Button>
                      )
                    }
                  />
                )}
              </div>
            );
          })()
        }
      />

      {/* Create PRD Modal */}
      <SheetModal
        open={createPrdOpen}
        onClose={() => setCreatePrdOpen(false)}
        title="New PRD"
        subtitle="Document feature specs & acceptance criteria"
      >
        <form onSubmit={handleCreatePrd} className="space-y-4">
          <div>
            <label className={labelClass}>Product</label>
            <SelectField
              value={String(prdProductId)}
              onChange={(v) => setPrdProductId(Number(v))}
              options={toProductOptions(products)}
            />
          </div>
          <div>
            <label className={labelClass}>Feature / Title</label>
            <input
              type="text"
              required
              value={prdTitle}
              onChange={(e) => setPrdTitle(e.target.value)}
              placeholder="e.g. Xendit Split Payment"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <RichTextField
              value={prdDesc}
              onChange={setPrdDesc}
              placeholder="Goals, scope, edge cases…"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreatePrdOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submittingForm === 'prd'}>
              {submittingForm === 'prd' ? 'Creating…' : 'Create PRD'}
            </Button>
          </div>
        </form>
      </SheetModal>

      {/* Add / Edit Gherkin Modal */}
      <SheetModal
        open={gherkinOpen}
        onClose={() => {
          setGherkinOpen(false);
          setEditingGherkinId(null);
        }}
        title={editingGherkinId !== null ? 'Edit Gherkin Scenario' : 'Add Gherkin Scenario'}
        subtitle={selectedPrd?.feature}
      >
        <form onSubmit={handleAddGherkin} className="space-y-4">
          <div>
            <label className={labelClass}>Scenario Name</label>
            <input
              type="text"
              required
              value={ghScenario}
              onChange={(e) => setGhScenario(e.target.value)}
              placeholder="User completes payment with valid balance"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Type</label>
            <SelectField
              value={ghType}
              onChange={setGhType}
              options={[...GHERKIN_SCENARIO_TYPE_OPTIONS]}
            />
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <label className={`${labelClass} mb-0`}>Gherkin Steps</label>
                <p className="text-[11px] text-label-tertiary">
                  Step baru otomatis muncul saat step terakhir diisi.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setGhSteps((prev) => [
                    ...prev,
                    {
                      id: `step-${Date.now()}-${prev.length}`,
                      keyword: getNextGherkinKeyword(prev[prev.length - 1]?.keyword || 'Then'),
                      content: '',
                      subSteps: [],
                    },
                  ])
                }
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Step</span>
              </Button>
            </div>

            <div className="space-y-3 max-h-[44vh] overflow-y-auto pr-1">
              {ghSteps.map((step, idx) => (
                <div
                  key={step.id}
                  className="rounded-[12px] border border-separator bg-surface-secondary/40 p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono-code text-label-tertiary">
                        Step #{idx + 1}
                      </span>
                      <SelectField
                        value={step.keyword}
                        onChange={(kw) =>
                          setGhSteps((prev) =>
                            prev.map((item) =>
                              item.id === step.id ? { ...item, keyword: kw as GherkinKeyword } : item
                            )
                          )
                        }
                        options={GHERKIN_KEYWORDS.map((k) => ({ value: k, label: k }))}
                        className="w-28"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setGhSteps((prev) =>
                            prev.map((item) =>
                              item.id === step.id
                                ? {
                                    ...item,
                                    subSteps: [
                                      ...item.subSteps,
                                      {
                                        id: `sub-${Date.now()}-${item.subSteps.length}`,
                                        keyword: 'And',
                                        content: '',
                                      },
                                    ],
                                  }
                                : item
                            )
                          )
                        }
                        className="px-2 py-1 rounded-[7px] text-[11px] font-medium text-sys-blue bg-sys-blue/10 hover:bg-sys-blue/18 transition-colors cursor-pointer"
                      >
                        + Sub-step
                      </button>

                      {ghSteps.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove step ${idx + 1}`}
                          onClick={() =>
                            setGhSteps((prev) => prev.filter((item) => item.id !== step.id))
                          }
                          className="p-1.5 rounded-lg text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <RichTextField
                    value={step.content}
                    onChange={(html) =>
                      setGhSteps((prev) => {
                        // If user pastes full Gherkin syntax into an empty step, auto-parse into steps
                        if (
                          !hasTextContent(step.content) &&
                          isMultiStepGherkinText(html)
                        ) {
                          const plainText = html
                            .replace(/<br\s*\/?>/gi, '\n')
                            .replace(/<\/(?:p|div|li)>/gi, '\n')
                            .replace(/<[^>]+>/g, '');
                          const parsed = parseContentToGherkinSteps(plainText);
                          const before = prev.slice(0, idx);
                          const after = prev.slice(idx + 1);
                          const combined = [...before, ...parsed, ...after];
                          const last = combined[combined.length - 1];
                          if (last && hasTextContent(last.content)) {
                            combined.push({
                              id: `step-${Date.now()}-${combined.length}`,
                              keyword: getNextGherkinKeyword(last.keyword),
                              content: '',
                              subSteps: [],
                            });
                          }
                          return combined;
                        }

                        const updated = prev.map((item) =>
                          item.id === step.id ? { ...item, content: html } : item
                        );
                        // Auto-append a new step when the last step starts getting filled
                        const isLast = idx === updated.length - 1;
                        if (isLast && hasTextContent(html)) {
                          return [
                            ...updated,
                            {
                              id: `step-${Date.now()}-${updated.length}`,
                              keyword: getNextGherkinKeyword(step.keyword),
                              content: '',
                              subSteps: [],
                            },
                          ];
                        }
                        return updated;
                      })
                    }
                    placeholder={`Tulis kondisi untuk ${step.keyword}…`}
                    minHeightClassName="min-h-[70px]"
                  />

                  {/* Nested Sub-steps (And / Or / But) */}
                  {step.subSteps.length > 0 && (
                    <div className="pl-4 border-l-2 border-sys-blue/30 space-y-2 pt-1">
                      {step.subSteps.map((sub, sIdx) => (
                        <div
                          key={sub.id}
                          className="rounded-[10px] border border-separator bg-surface/70 p-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <SelectField
                              value={sub.keyword}
                              onChange={(kw) =>
                                setGhSteps((prev) =>
                                  prev.map((item) =>
                                    item.id === step.id
                                      ? {
                                          ...item,
                                          subSteps: item.subSteps.map((s) =>
                                            s.id === sub.id
                                              ? { ...s, keyword: kw as GherkinSubKeyword }
                                              : s
                                          ),
                                        }
                                      : item
                                  )
                                )
                              }
                              options={GHERKIN_SUB_KEYWORDS.map((k) => ({ value: k, label: k }))}
                              className="w-24"
                            />
                            <button
                              type="button"
                              aria-label={`Remove sub-step ${sIdx + 1}`}
                              onClick={() =>
                                setGhSteps((prev) =>
                                  prev.map((item) =>
                                    item.id === step.id
                                      ? {
                                          ...item,
                                          subSteps: item.subSteps.filter((s) => s.id !== sub.id),
                                        }
                                      : item
                                  )
                                )
                              }
                              className="p-1 rounded-lg text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <RichTextField
                            value={sub.content}
                            onChange={(html) =>
                              setGhSteps((prev) =>
                                prev.map((item) =>
                                  item.id === step.id
                                    ? {
                                        ...item,
                                        subSteps: item.subSteps.map((s) =>
                                          s.id === sub.id ? { ...s, content: html } : s
                                        ),
                                      }
                                    : item
                                )
                              )
                            }
                            placeholder={`Tulis sub-step ${sub.keyword}…`}
                            minHeightClassName="min-h-[56px]"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setGherkinOpen(false);
                setEditingGherkinId(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submittingForm === 'gherkin'}>
              {submittingForm === 'gherkin'
                ? editingGherkinId !== null
                  ? 'Saving…'
                  : 'Adding…'
                : editingGherkinId !== null
                  ? 'Save Changes'
                  : 'Add Scenario'}
            </Button>
          </div>
        </form>
      </SheetModal>
    </div>
  );
}
