import { useState } from 'react';
import { Check, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SheetModal } from './SheetModal';
import {
  useMarketingCategoriesQuery,
  useMarketingCategoryMutations,
} from '@/hooks/queries/useMarketingQueries';
import { useConfirm } from '@/context/ConfirmContext';
import { useToast } from '@/context/ToastContext';

export function ManageMarketingCategoriesModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const confirm = useConfirm();
  const { data: categories = [] } = useMarketingCategoriesQuery(open);
  const { createCategory, updateCategory, deleteCategory, resetCategories, busy } =
    useMarketingCategoryMutations();

  const [newName, setNewName] = useState('');
  const [newWeight, setNewWeight] = useState('2');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editWeight, setEditWeight] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createCategory({ name: newName, weight: Number(newWeight) });
      setNewName('');
      setNewWeight('2');
      toast('Category ditambahkan', 'success');
    } catch (err) {
      toast('Gagal menambah category', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleSaveEdit = async (originalKey: string) => {
    try {
      await updateCategory({ originalKey, name: editName, weight: Number(editWeight) });
      setEditingKey(null);
      toast('Category diperbarui', 'success');
    } catch (err) {
      toast('Gagal memperbarui category', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleDelete = (key: string, label: string) => {
    void confirm({
      title: `Hapus category "${label}"?`,
      description:
        'Task lama yang sudah memakai category ini tetap mempertahankan histori poinnya.',
      confirmLabel: 'Hapus',
      destructive: true,
      onConfirm: async () => {
        try {
          await deleteCategory(key);
          toast('Category dihapus', 'success');
        } catch (err) {
          toast('Gagal menghapus category', 'error', err instanceof Error ? err.message : '');
        }
      },
    });
  };

  const handleReset = () => {
    void confirm({
      title: 'Reset ke 20 Category Default?',
      description: 'Daftar category dan bobot poin akan dikembalikan ke konfigurasi standar awal.',
      confirmLabel: 'Reset Default',
      onConfirm: async () => {
        await resetCategories();
        setEditingKey(null);
        toast('Katalog di-reset ke default', 'success');
      },
    });
  };

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      title="Marketing Category & Point Map"
      subtitle="Kelola daftar category konten/ads dan bobot poin per unit (khusus Marketing Lead)."
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="p-3 rounded-[14px] bg-surface-secondary/70 border border-separator flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5"
        >
          <div className="flex-1 space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-label-tertiary">
              Category Name
            </label>
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Contoh: Video Konten AI"
            />
          </div>
          <div className="w-full sm:w-28 space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-label-tertiary">
              Point / Item
            </label>
            <Input
              type="number"
              min="0.5"
              step="0.5"
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              className="tabular-nums"
            />
          </div>
          <Button type="submit" size="sm" loading={busy} className="h-9 shrink-0">
            <Plus className="w-3.5 h-3.5" /> Add Category
          </Button>
        </form>

        <div className="rounded-[14px] border border-separator overflow-hidden">
          <div className="grid grid-cols-12 px-3.5 py-2 bg-surface-secondary/60 border-b border-separator text-[11px] font-semibold uppercase tracking-wider text-label-tertiary">
            <span className="col-span-7">Category Task ({categories.length})</span>
            <span className="col-span-3 text-right">Bobot Poin</span>
            <span className="col-span-2 text-right">Aksi</span>
          </div>

          <div className="max-h-[340px] overflow-y-auto divide-y divide-separator/70">
            {categories.map((cat) => {
              const isEditing = editingKey === cat.key;
              return (
                <div
                  key={cat.key}
                  className="grid grid-cols-12 items-center gap-2 px-3.5 py-2 text-[13px] hover:bg-hover/50"
                >
                  {isEditing ? (
                    <>
                      <div className="col-span-7">
                        <Input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="h-8 text-[12.5px]"
                        />
                      </div>
                      <div className="col-span-3">
                        <Input
                          type="number"
                          min="0.5"
                          step="0.5"
                          value={editWeight}
                          onChange={(e) => setEditWeight(e.target.value)}
                          className="h-8 text-[12.5px] text-right tabular-nums"
                        />
                      </div>
                      <div className="col-span-2 flex items-center justify-end gap-1">
                        <button
                          type="button"
                          aria-label="Save category"
                          onClick={() => void handleSaveEdit(cat.key)}
                          className="p-1.5 rounded-lg text-sys-green hover:bg-sys-green/10 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Cancel edit"
                          onClick={() => setEditingKey(null)}
                          className="p-1.5 rounded-lg text-label-tertiary hover:bg-hover cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="col-span-7 font-medium text-label-primary truncate">
                        {cat.label}
                      </span>
                      <span className="col-span-3 text-right font-semibold tabular-nums text-sys-blue">
                        {cat.weight} pts
                      </span>
                      <div className="col-span-2 flex items-center justify-end gap-1">
                        <button
                          type="button"
                          aria-label={`Edit ${cat.label}`}
                          onClick={() => {
                            setEditingKey(cat.key);
                            setEditName(cat.label);
                            setEditWeight(String(cat.weight));
                          }}
                          className="p-1.5 rounded-lg text-label-secondary hover:text-sys-blue hover:bg-hover cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${cat.label}`}
                          onClick={() => handleDelete(cat.key, cat.label)}
                          className="p-1.5 rounded-lg text-label-secondary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-separator flex items-center justify-between gap-2">
          <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={handleReset}>
            <RotateCcw className="w-3.5 h-3.5" /> Reset Default
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </SheetModal>
  );
}
