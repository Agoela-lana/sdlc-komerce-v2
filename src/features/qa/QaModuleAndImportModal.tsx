import React, { useRef, useState } from 'react';
import { FolderPlus, Trash2, Upload } from 'lucide-react';
import { qaApi } from '@/services/api';
import { validateExcelFile } from '@/services/api/upload.api';
import { Button, inputClass, labelClass } from '@/components/shared';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';
import type { MasterTestCaseModule, ProductResponse } from '@/types';

export function QaModulesModal({
  open,
  onClose,
  modules,
  products,
  onChanged,
}: {
  open: boolean;
  onClose: () => void;
  modules: MasterTestCaseModule[];
  products: ProductResponse[];
  onChanged: () => Promise<void>;
}) {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [name, setName] = useState('');
  const [productId, setProductId] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await qaApi.createModule({
        name: name.trim(),
        product_id: productId ? Number(productId) : null,
      });
      toast('QA module created', 'success');
      setName('');
      await onChanged();
    } catch (err) {
      toast('Could not create module', 'error', err instanceof Error ? err.message : '');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await confirm({
      title: 'Hapus QA Module?',
      description: 'Modul QA ini akan dihapus dari daftar.',
      confirmLabel: 'Hapus',
      destructive: true,
      onConfirm: async () => {
        try {
          await qaApi.deleteModule(id);
          toast('QA module deleted', 'info');
          await onChanged();
        } catch (err) {
          toast('Delete failed', 'error', err instanceof Error ? err.message : '');
        }
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[480px] p-0 gap-0 overflow-hidden max-h-[80vh] flex flex-col">
        <DialogHeader className="px-5 py-4 border-b border-separator text-left">
          <DialogTitle className="flex items-center gap-2 text-[15.5px] font-semibold font-display">
            <FolderPlus className="w-4 h-4 text-sys-blue" /> Manage QA Modules
          </DialogTitle>
        </DialogHeader>
        <div className="p-5 space-y-4 overflow-y-auto">
          <form onSubmit={handleAdd} className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelClass}>Module Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Checkout & Payment"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Product</label>
                <select
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">All Products</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <Button type="submit" size="sm" loading={saving}>
              Add Module
            </Button>
          </form>

          <div className="divide-y divide-separator rounded-xl border border-separator overflow-hidden">
            {modules.map((m) => (
              <div key={m.id} className="px-3.5 py-2.5 flex items-center justify-between text-[13px]">
                <span className="font-medium text-label-primary">{m.name}</span>
                <button
                  type="button"
                  onClick={() => void handleDelete(m.id)}
                  className="p-1 rounded text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function QaExcelImportButton({
  productId,
  onImported,
}: {
  productId?: string;
  onImported: () => Promise<void>;
}) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const validationError = validateExcelFile(file);
    if (validationError) {
      toast('File tidak valid', 'error', validationError);
      return;
    }
    setImporting(true);
    try {
      await qaApi.importMasterExcel(file, productId ? Number(productId) : undefined);
      toast('Master test cases imported', 'success');
      await onImported();
    } catch (err) {
      toast('Import failed', 'error', err instanceof Error ? err.message : '');
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={handleFile}
        className="hidden"
      />
      <button
        type="button"
        disabled={importing}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[10px] bg-surface border border-separator text-[13px] font-medium hover:bg-surface-secondary cursor-pointer disabled:opacity-50"
      >
        <Upload className="w-4 h-4 text-sys-blue" />
        {importing ? 'Importing…' : 'Import'}
      </button>
    </>
  );
}
