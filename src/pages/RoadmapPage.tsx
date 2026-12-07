import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Map, Plus, Link2, Trash2 } from 'lucide-react';
import { productApi, roadmapApi } from '../lib/api';
import type { ProductResponse, RoadmapQuarterGroup } from '../types/api';
import type { WorkspaceOutletContext } from '../components/layout/AppShell';
import {
  Button,
  EmptyState,
  ProgressBar,
  SearchField,
  SheetModal,
  SkeletonTransition,
  StatusPill,
  inputClass,
  labelClass,
  textareaClass,
} from '../components/ui/Primitives';
import { TableListSkeleton } from '../components/ui/PageSkeletons';
import { useToast } from '../context/ToastContext';

export function RoadmapPage() {
  const { openTaskInspector } = useOutletContext<WorkspaceOutletContext>();
  const { toast } = useToast();

  const [groups, setGroups] = useState<RoadmapQuarterGroup[]>([]);
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [productFilter, setProductFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [feature, setFeature] = useState('');
  const [userStory, setUserStory] = useState('');
  const [productId, setProductId] = useState(1);
  const [quarter, setQuarter] = useState(4);
  const [year, setYear] = useState(new Date().getFullYear());
  const [taskLevel, setTaskLevel] = useState('M');
  const [estPoints, setEstPoints] = useState(13);

  useEffect(() => {
    productApi.list().then((p) => {
      setProducts(p);
      if (p.length > 0) setProductId(p[0].id);
    }).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await roadmapApi.list({
        product_id: productFilter || undefined,
        search: search || undefined,
      });
      setGroups(res);
    } catch (err) {
      toast('Could not load roadmap', 'error', err instanceof Error ? err.message : '');
    } finally {
      setLoading(false);
    }
  }, [productFilter, search, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feature.trim()) return;
    try {
      await roadmapApi.create({
        product_id: productId,
        feature: feature.trim(),
        user_story: userStory.trim(),
        quarter,
        year,
        task_level: taskLevel,
        estimated_points: estPoints,
      });
      toast('Roadmap item added', 'success');
      setCreateOpen(false);
      setFeature('');
      setUserStory('');
      load();
    } catch (err) {
      toast('Could not add roadmap item', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await roadmapApi.delete(id);
      toast('Roadmap item deleted', 'info');
      load();
    } catch (err) {
      toast('Delete failed', 'error', err instanceof Error ? err.message : '');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">Product Roadmap</h2>
          <p className="text-[13px] text-[var(--label-secondary)]">
            Quarterly feature milestones with live progress computed automatically from linked tasks.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" /> Add Roadmap Item
        </Button>
      </div>

      <div className="apple-card p-3 flex flex-wrap items-center justify-between gap-3">
        <select
          aria-label="Filter by product"
          value={productFilter}
          onChange={(e) => setProductFilter(e.target.value)}
          className="h-9 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13px] cursor-pointer"
        >
          <option value="">All Products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <SearchField value={search} onChange={setSearch} placeholder="Search features…" className="w-full sm:w-64" />
      </div>

      <SkeletonTransition loading={loading} skeleton={<TableListSkeleton rows={5} />}>
      {groups.length === 0 ? (
        <EmptyState
          icon={<Map className="w-6 h-6" />}
          title="No roadmap milestones found"
          description="Plan upcoming quarterly initiatives and link tasks to track release readiness automatically."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" /> Add Milestone
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {groups.map((grp) => (
            <section key={`${grp.year}-Q${grp.quarter}`} className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="px-3 py-1 rounded-full bg-[var(--sys-blue)] text-white text-[12.5px] font-semibold tabular-nums">
                  Q{grp.quarter} {grp.year}
                </span>
                <span className="text-[12.5px] text-[var(--label-secondary)] tabular-nums">
                  {grp.count} milestone{grp.count === 1 ? '' : 's'}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {grp.items.map((item) => (
                  <div key={item.id} className="apple-card p-5 space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-surface-secondary)] text-[var(--label-secondary)]">
                          {item.product_name}
                        </span>
                        <StatusPill status={item.phase} size="xs" />
                        <StatusPill status={item.release_status} size="xs" />
                        {item.task_level && (
                          <span className="font-mono-code text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--sys-indigo)]/10 text-[var(--sys-indigo)]">
                            Size {item.task_level}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label="Delete roadmap item"
                        className="text-[var(--label-tertiary)] hover:text-[var(--sys-red)] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div>
                      <h3 className="text-[15.5px] font-semibold text-[var(--label-primary)]">{item.feature}</h3>
                      {item.user_story && (
                        <p className="text-[13px] text-[var(--label-secondary)] mt-1 leading-relaxed">
                          {item.user_story}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="text-[var(--label-secondary)]">
                          Completion {item.linked_task_count > 0 ? '(Live tasks auto-calc)' : '(Manual)'}
                        </span>
                        <span className="font-mono-code font-semibold tabular-nums">{item.progress}%</span>
                      </div>
                      <ProgressBar
                        value={item.progress}
                        color={item.progress >= 80 ? 'var(--sys-green)' : 'var(--sys-blue)'}
                      />
                    </div>

                    {item.linked_tasks.length > 0 && (
                      <div className="pt-2.5 border-t border-[var(--separator)] space-y-1.5">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--label-tertiary)] flex items-center gap-1">
                          <Link2 className="w-3 h-3" /> Linked Tasks ({item.linked_tasks.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {item.linked_tasks.map((lt) => (
                            <button
                              key={lt.id}
                              type="button"
                              onClick={() => openTaskInspector(lt.task_id)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-tertiary)] text-[12px] cursor-pointer"
                            >
                              <span className="font-mono-code text-[11px] text-[var(--sys-blue)]">{lt.task_code}</span>
                              <span className="truncate max-w-[180px]">{lt.task_title}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      </SkeletonTransition>

      <SheetModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Roadmap Milestone"
        subtitle="Group strategic features into quarterly outcomes."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className={labelClass}>Feature Name *</label>
            <input required value={feature} onChange={(e) => setFeature(e.target.value)} className={inputClass} placeholder="e.g., Automated Reconciliation Engine" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Product</label>
              <select value={productId} onChange={(e) => setProductId(Number(e.target.value))} className={inputClass}>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Quarter</label>
              <select value={quarter} onChange={(e) => setQuarter(Number(e.target.value))} className={inputClass}>
                {[1, 2, 3, 4].map((q) => (
                  <option key={q} value={q}>
                    Q{q}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Year</label>
              <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>T-Shirt Size</label>
              <select value={taskLevel} onChange={(e) => setTaskLevel(e.target.value)} className={inputClass}>
                <option value="S">S (Small)</option>
                <option value="M">M (Medium)</option>
                <option value="L">L (Large)</option>
                <option value="XL">XL (Epic)</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Estimated Points</label>
              <input type="number" value={estPoints} onChange={(e) => setEstPoints(Number(e.target.value))} className={inputClass} />
            </div>
          </div>
          <div>
            <label className={labelClass}>User Story / Outcome</label>
            <textarea rows={3} value={userStory} onChange={(e) => setUserStory(e.target.value)} className={textareaClass} placeholder="As a [persona], I want [capability] so that [outcome]…" />
          </div>
          <div className="pt-2 flex justify-end gap-2 border-t border-[var(--separator)]">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Milestone</Button>
          </div>
        </form>
      </SheetModal>
    </div>
  );
}
