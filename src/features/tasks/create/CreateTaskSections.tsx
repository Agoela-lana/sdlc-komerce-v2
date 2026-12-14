import { useState } from 'react';
import {
  Bug,
  Check,
  CornerDownRight,
  FileText,
  FlaskConical,
  GitBranch,
  Link2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Button, SegmentedControl, inputClass } from '@/components/shared';
import { getStatusMeta } from '@/lib/status';
import { cn } from '@/lib/utils';
import type { PrdResponse } from '@/types';

type SectionTab = 'acceptance' | 'subtasks' | 'testCases' | 'bugs' | 'git';

export interface DraftAcceptanceCriteria {
  id: number;
  feature: string;
  product_name?: string;
}

export interface DraftSubtask {
  id: number;
  title: string;
}

export function CreateTaskSections({
  productId,
  selectedProductName,
  availablePrds,
  draftACs,
  newACTitle,
  draftSubtasks,
  onChangeDraftACs,
  onChangeNewACTitle,
  onChangeDraftSubtasks,
}: {
  productId: number | null;
  selectedProductName?: string;
  availablePrds: PrdResponse[];
  draftACs: DraftAcceptanceCriteria[];
  newACTitle: string;
  draftSubtasks: DraftSubtask[];
  onChangeDraftACs: (
    updater: (prev: DraftAcceptanceCriteria[]) => DraftAcceptanceCriteria[]
  ) => void;
  onChangeNewACTitle: (val: string) => void;
  onChangeDraftSubtasks: (updater: (prev: DraftSubtask[]) => DraftSubtask[]) => void;
}) {
  const [activeTab, setActiveTab] = useState<SectionTab>('acceptance');
  const [addingAC, setAddingAC] = useState(false);
  const [linkingPrdOpen, setLinkingPrdOpen] = useState(false);
  const [addingSubtask, setAddingSubtask] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  const addDraftAC = () => {
    if (!newACTitle.trim()) return;
    onChangeDraftACs((prev) => [
      ...prev,
      { id: Date.now(), feature: newACTitle.trim(), product_name: selectedProductName },
    ]);
    onChangeNewACTitle('');
  };

  const addDraftSubtask = () => {
    if (!newSubtaskTitle.trim()) return;
    onChangeDraftSubtasks((prev) => [...prev, { id: Date.now(), title: newSubtaskTitle.trim() }]);
    setNewSubtaskTitle('');
    setAddingSubtask(false);
  };

  return (
    <div className="space-y-3.5">
      <div className="overflow-x-auto pb-0.5">
        <SegmentedControl<SectionTab>
          size="sm"
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { value: 'acceptance', label: 'Acceptance Criteria', icon: <FileText className="w-3.5 h-3.5" />, badge: draftACs.length },
            { value: 'subtasks', label: 'Subtasks', icon: <CornerDownRight className="w-3.5 h-3.5" />, badge: draftSubtasks.length },
            { value: 'testCases', label: 'Test Cases', icon: <FlaskConical className="w-3.5 h-3.5" />, badge: 0 },
            { value: 'bugs', label: 'Bugs', icon: <Bug className="w-3.5 h-3.5" />, badge: 0 },
            { value: 'git', label: 'Git', icon: <GitBranch className="w-3.5 h-3.5" />, badge: 0 },
          ]}
        />
      </div>

      {activeTab === 'acceptance' ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-label-secondary">
              Acceptance Criteria ({draftACs.length})
            </span>
            <div className="flex items-center gap-1.5">
              {availablePrds.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setLinkingPrdOpen((v) => !v)}
                >
                  <Link2 className="w-3.5 h-3.5" /> Link From PRD
                </Button>
              )}
              <Button type="button" size="sm" variant="ghost" onClick={() => setAddingAC(true)}>
                <Plus className="w-3.5 h-3.5" /> Add AC
              </Button>
            </div>
          </div>

          {linkingPrdOpen && availablePrds.length > 0 && (
            <div className="p-2 rounded-xl bg-surface-secondary/55 border border-separator space-y-1 max-h-[160px] overflow-y-auto">
              <div className="flex items-center justify-between px-1.5 pb-1">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-label-tertiary">
                  Pilih dari PRD Existing
                </span>
                <button
                  type="button"
                  onClick={() => setLinkingPrdOpen(false)}
                  className="text-label-tertiary hover:text-label-primary cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {availablePrds
                .filter((p) => !productId || p.product_id === productId)
                .map((p) => {
                  const alreadyAdded = draftACs.some((a) => a.id === p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        if (alreadyAdded) {
                          onChangeDraftACs((prev) => prev.filter((x) => x.id !== p.id));
                        } else {
                          onChangeDraftACs((prev) => [
                            ...prev,
                            { id: p.id, feature: p.feature, product_name: p.product_name },
                          ]);
                        }
                      }}
                      className={cn(
                        'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer',
                        alreadyAdded
                          ? 'bg-active text-sys-blue font-medium'
                          : 'hover:bg-hover text-label-primary'
                      )}
                    >
                      <span className="truncate">{p.feature}</span>
                      {alreadyAdded && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
            </div>
          )}

          {draftACs.length > 0 ? (
            <div className="space-y-1.5">
              {draftACs.map((ac) => (
                <div
                  key={ac.id}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-surface-secondary/50 border border-separator text-[13px]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-sys-blue shrink-0" />
                    <span className="font-medium text-label-primary truncate">
                      {ac.feature}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {ac.product_name && (
                      <span className="text-[11px] px-2 py-0.5 rounded-md bg-surface border border-separator text-label-secondary">
                        {ac.product_name}
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label="Remove acceptance criteria"
                      onClick={() => onChangeDraftACs((prev) => prev.filter((x) => x.id !== ac.id))}
                      className="w-6 h-6 rounded-md text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : !addingAC ? (
            <div className="py-5 px-4 rounded-xl bg-surface-secondary/35 border border-dashed border-separator text-center space-y-2">
              <p className="text-[12.5px] text-label-secondary">
                Belum ada acceptance criteria
              </p>
              <Button type="button" size="sm" variant="secondary" onClick={() => setAddingAC(true)}>
                <Plus className="w-3.5 h-3.5" /> Tambah Acceptance Criteria
              </Button>
            </div>
          ) : null}

          {addingAC && (
            <div className="p-2.5 rounded-xl border border-separator bg-surface-secondary/35 flex items-center gap-2">
              <input
                type="text"
                autoFocus
                value={newACTitle}
                onChange={(e) => onChangeNewACTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newACTitle.trim()) {
                    e.preventDefault();
                    addDraftAC();
                  } else if (e.key === 'Escape') {
                    setAddingAC(false);
                    onChangeNewACTitle('');
                  }
                }}
                placeholder="Tulis acceptance criteria… (Enter untuk tambah)"
                className={inputClass}
              />
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setAddingAC(false);
                  onChangeNewACTitle('');
                }}
              >
                Cancel
              </Button>
              <Button type="button" size="sm" onClick={addDraftAC}>
                Add
              </Button>
            </div>
          )}
        </div>
      ) : activeTab === 'subtasks' ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-label-secondary">
              Subtasks ({draftSubtasks.length})
            </span>
            <Button type="button" size="sm" variant="ghost" onClick={() => setAddingSubtask(true)}>
              <Plus className="w-3.5 h-3.5" /> Add Subtask
            </Button>
          </div>

          <div className="border border-separator rounded-xl bg-surface overflow-hidden">
            {draftSubtasks.length === 0 && !addingSubtask ? (
              <div className="py-5 text-center space-y-2">
                <p className="text-[12.5px] text-label-secondary">Belum ada subtask</p>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setAddingSubtask(true)}
                >
                  <Plus className="w-3.5 h-3.5" /> Add Subtask
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-separator/60">
                {draftSubtasks.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-[12.5px] hover:bg-hover"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full border-[1.5px] border-dashed shrink-0"
                        style={{ borderColor: getStatusMeta('backlog').dotColor }}
                      />
                      <span className="truncate font-medium text-label-primary">
                        {sub.title}
                      </span>
                    </span>
                    <button
                      type="button"
                      aria-label="Remove draft subtask"
                      onClick={() =>
                        onChangeDraftSubtasks((prev) => prev.filter((x) => x.id !== sub.id))
                      }
                      className="w-6 h-6 rounded-md text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {addingSubtask && (
              <div className="p-2.5 border-t border-separator bg-surface-secondary/35 flex items-center gap-2">
                <input
                  type="text"
                  autoFocus
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newSubtaskTitle.trim()) {
                      e.preventDefault();
                      addDraftSubtask();
                    }
                  }}
                  placeholder="Subtask name…"
                  className={inputClass}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setAddingSubtask(false);
                    setNewSubtaskTitle('');
                  }}
                >
                  Cancel
                </Button>
                <Button type="button" size="sm" onClick={addDraftSubtask}>
                  Add
                </Button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="py-5 px-4 rounded-xl bg-surface-secondary/35 border border-dashed border-separator text-center">
          <p className="text-[12.5px] text-label-secondary">
            Tersedia setelah task dibuat (klik <strong>Create Task</strong>).
          </p>
        </div>
      )}
    </div>
  );
}
