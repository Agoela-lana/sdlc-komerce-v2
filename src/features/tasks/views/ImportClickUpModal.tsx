import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, CloudDownload, FolderKanban } from 'lucide-react';
import { clickupApi, type ClickUpRemoteTask } from '@/services/api/clickup.api';
import { Button, StatusPill, inputClass, labelClass } from '@/components/shared';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/lib/utils';
import type { ClickUpHierarchyItem, ProductResponse } from '@/types';

function flattenLists(nodes: ClickUpHierarchyItem[], prefix = ''): { id: string; label: string }[] {
  const out: { id: string; label: string }[] = [];
  for (const node of nodes) {
    const label = prefix ? `${prefix} / ${node.name}` : node.name;
    const nested = [
      ...(node.folders || []),
      ...(node.lists || []),
      ...(node.children || []),
    ];
    if (node.type === 'list' || (nested.length === 0 && !node.type)) {
      out.push({ id: node.id, label });
    }
    if (nested.length > 0) {
      out.push(...flattenLists(nested, label));
    }
  }
  return out;
}

function resolveStatus(st: ClickUpRemoteTask['status']): string {
  if (!st) return 'backlog';
  return typeof st === 'string' ? st : st.status || 'backlog';
}

function resolvePriority(pr: ClickUpRemoteTask['priority']): string {
  if (!pr) return 'normal';
  return typeof pr === 'string' ? pr : pr.priority || 'normal';
}

export function ImportClickUpModal({
  open,
  onClose,
  products,
  defaultProductId,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  products: ProductResponse[];
  defaultProductId?: string;
  onImported: () => Promise<void>;
}) {
  const { toast } = useToast();
  const [selectedListId, setSelectedListId] = useState('');
  const [targetProductId, setTargetProductId] = useState(defaultProductId || String(products[0]?.id || ''));
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);

  const hierarchyQuery = useQuery({
    queryKey: ['clickup', 'hierarchy'],
    queryFn: ({ signal }) => clickupApi.hierarchy(signal),
    enabled: open,
  });

  const lists = useMemo(() => flattenLists(hierarchyQuery.data ?? []), [hierarchyQuery.data]);
  const activeListId = selectedListId || lists[0]?.id || '';

  const tasksQuery = useQuery({
    queryKey: ['clickup', 'tasks', activeListId],
    queryFn: ({ signal }) => clickupApi.tasks({ list_id: activeListId }, signal),
    enabled: open && Boolean(activeListId),
  });

  const rawRemoteTasks = tasksQuery.data ?? [];
  const remoteTasks = useMemo(() => {
    const withParent = rawRemoteTasks as (ClickUpRemoteTask & { parent?: string | null })[];
    const hasFlatSubtasks = withParent.some((t) => Boolean(t.parent));
    if (!hasFlatSubtasks) return rawRemoteTasks;
    const byParent = new Map<string, ClickUpRemoteTask[]>();
    withParent.forEach((t) => {
      if (t.parent) {
        byParent.set(t.parent, [...(byParent.get(t.parent) || []), t]);
      }
    });
    return withParent
      .filter((t) => !t.parent)
      .map((t) => ({
        ...t,
        subtasks: [...(t.subtasks || []), ...(byParent.get(t.id) || [])],
      }));
  }, [rawRemoteTasks]);

  const toggleTask = (id: string) => {
    setSelectedTaskIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleImport = async () => {
    const prodId = Number(targetProductId || products[0]?.id);
    if (!prodId || selectedTaskIds.length === 0) return;
    setImporting(true);
    try {
      const chosen = remoteTasks.filter((t) => selectedTaskIds.includes(t.id));
      await clickupApi.importTasks({
        product_id: prodId,
        tasks: chosen.map((t) => ({
          name: t.name,
          description: t.description || '',
          status: resolveStatus(t.status),
          points: Number(t.points || 0),
          priority: resolvePriority(t.priority),
          date_created: t.date_created,
          date_updated: t.date_updated,
          assignees: (t.assignees || []).map((a) => ({
            id: a.id,
            username: a.username,
            profilePicture: a.profilePicture || '',
          })),
          subtasks: (t.subtasks || []).map((s) => ({
            name: s.name,
            description: s.description || '',
            status: resolveStatus(s.status),
            points: Number(s.points || 0),
            priority: resolvePriority(s.priority),
            date_created: s.date_created,
            date_updated: s.date_updated,
            assignees: (s.assignees || []).map((a) => ({
              id: a.id,
              username: a.username,
              profilePicture: a.profilePicture || '',
            })),
          })),
        })),
      });
      toast(`Imported ${chosen.length} ClickUp task(s)`, 'success');
      setSelectedTaskIds([]);
      await onImported();
      onClose();
    } catch (err) {
      toast('Import failed', 'error', err instanceof Error ? err.message : '');
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[560px] p-0 gap-0 overflow-hidden max-h-[85vh] flex flex-col">
        <DialogHeader className="px-5 py-4 border-b border-separator text-left">
          <DialogTitle className="flex items-center gap-2 text-[15.5px] font-semibold font-display">
            <CloudDownload className="w-4 h-4 text-sys-blue" /> Import Tasks from ClickUp
          </DialogTitle>
          <DialogDescription className="text-[12px] text-label-secondary">
            Choose a ClickUp list and target product to import tasks into your workspace.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>ClickUp List</label>
              <select
                value={activeListId}
                onChange={(e) => {
                  setSelectedListId(e.target.value);
                  setSelectedTaskIds([]);
                }}
                className={inputClass}
              >
                {lists.length === 0 && <option value="">Loading lists…</option>}
                {lists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Target Product</label>
              <select
                value={targetProductId}
                onChange={(e) => setTargetProductId(e.target.value)}
                className={inputClass}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium text-label-secondary">
                Tasks in List ({remoteTasks.length})
              </span>
              {remoteTasks.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedTaskIds(
                      selectedTaskIds.length === remoteTasks.length
                        ? []
                        : remoteTasks.map((t) => t.id)
                    )
                  }
                  className="text-sys-blue hover:underline font-medium cursor-pointer"
                >
                  {selectedTaskIds.length === remoteTasks.length ? 'Deselect all' : 'Select all'}
                </button>
              )}
            </div>

            <div className="max-h-[280px] overflow-y-auto rounded-[12px] border border-separator divide-y divide-separator/70">
              {tasksQuery.isLoading ? (
                <div className="p-6 text-center text-[12.5px] text-label-tertiary">
                  Fetching ClickUp tasks…
                </div>
              ) : remoteTasks.length === 0 ? (
                <div className="p-6 text-center text-[12.5px] text-label-tertiary flex flex-col items-center gap-1.5">
                  <FolderKanban className="w-5 h-5" />
                  <span>No tasks found in this ClickUp list.</span>
                </div>
              ) : (
                remoteTasks.map((task) => {
                  const checked = selectedTaskIds.includes(task.id);
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-hover text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            'w-4.5 h-4.5 rounded-[5px] border flex items-center justify-center shrink-0',
                            checked ? 'bg-sys-blue border-sys-blue text-white' : 'border-separator-strong'
                          )}
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-label-primary truncate">
                            {task.name}
                          </div>
                          <div className="text-[11px] text-label-tertiary">
                            {task.points ? `${task.points} pts · ` : ''}
                            {resolvePriority(task.priority)}
                          </div>
                        </div>
                      </div>
                      <StatusPill status={resolveStatus(task.status)} size="xs" />
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-separator flex items-center justify-end gap-2 bg-surface">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            loading={importing}
            disabled={selectedTaskIds.length === 0}
            onClick={() => void handleImport()}
          >
            Import {selectedTaskIds.length > 0 ? `(${selectedTaskIds.length})` : ''}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
