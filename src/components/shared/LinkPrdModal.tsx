import { useEffect, useState } from 'react';
import { Check, FileText, Loader2 } from 'lucide-react';
import { useProductsQuery } from '@/hooks/queries/useWorkspaceQueries';
import { usePrdsQuery } from '@/hooks/queries/usePlanningQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { toProductOptions } from '@/config';
import { cn } from '@/lib/utils';
import type { PrdResponse } from '@/types';
import { Button } from '@/components/ui/button';
import { SearchField } from './SearchInput';
import { SelectField } from './SelectField';
import { SheetModal } from './SheetModal';
import { labelClass } from '@/components/ui/label';

export interface LinkPrdModalProps {
  open: boolean;
  onClose: () => void;
  defaultProductId?: number | null;
  selectedPrdIds: number[];
  onTogglePrd: (prd: PrdResponse) => void;
}

/**
 * Global modal popup to pick a Product, search PRDs, and link PRDs as Acceptance Criteria.
 */
export function LinkPrdModal({
  open,
  onClose,
  defaultProductId,
  selectedPrdIds,
  onTogglePrd,
}: LinkPrdModalProps) {
  const [selectedProductId, setSelectedProductId] = useState<string>(
    defaultProductId ? String(defaultProductId) : ''
  );
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 220);

  useEffect(() => {
    if (open) {
      setSelectedProductId(defaultProductId ? String(defaultProductId) : '');
      setSearch('');
    }
  }, [open, defaultProductId]);

  const { data: products = [] } = useProductsQuery(open);
  const prdsQuery = usePrdsQuery(
    {
      product_id: selectedProductId || undefined,
      search: debouncedSearch || undefined,
      limit: 50,
    },
    open
  );
  const prds = prdsQuery.data?.items ?? [];

  const productOptions = [
    { value: '', label: 'Semua Product' },
    ...toProductOptions(products),
  ];

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      title="Link From PRD"
      subtitle="Pilih product lalu cari dan pilih PRD yang ingin ditambahkan ke Acceptance Criteria"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Product</label>
            <SelectField
              value={selectedProductId}
              onChange={setSelectedProductId}
              options={productOptions}
            />
          </div>
          <div>
            <label className={labelClass}>Cari PRD</label>
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Cari nama fitur / PRD…"
            />
          </div>
        </div>

        <div className="rounded-[12px] border border-separator bg-surface-secondary/35 max-h-[320px] overflow-y-auto divide-y divide-separator/70">
          {prdsQuery.isLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-[13px] text-label-secondary">
              <Loader2 className="w-4 h-4 animate-spin text-sys-blue" />
              <span>Memuat daftar PRD…</span>
            </div>
          ) : prds.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-label-tertiary">
              Tidak ada PRD yang cocok dengan filter saat ini.
            </div>
          ) : (
            prds.map((prd) => {
              const isSelected = selectedPrdIds.includes(prd.id);
              const prodName = prd.product?.name || prd.product_name;
              return (
                <button
                  key={prd.id}
                  type="button"
                  onClick={() => onTogglePrd(prd)}
                  className={cn(
                    'w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-active text-sys-blue'
                      : 'hover:bg-hover text-label-primary'
                  )}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 mt-0.5 shrink-0 text-sys-blue" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium truncate">
                        {prd.feature}
                      </div>
                      <div className="text-[11px] text-label-tertiary flex items-center gap-2 mt-0.5">
                        <span className="font-mono-code">PRD #{prd.id}</span>
                        {prodName && (
                          <>
                            <span>•</span>
                            <span>{prodName}</span>
                          </>
                        )}
                        <span>•</span>
                        <span>{prd.gherkins?.length || 0} Gherkin</span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={cn(
                      'w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors',
                      isSelected
                        ? 'bg-sys-blue border-sys-blue text-white'
                        : 'border-separator-strong'
                    )}
                  >
                    {isSelected && <Check className="w-3 h-3" />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-[12px] text-label-secondary">
            {selectedPrdIds.length} PRD dipilih
          </span>
          <Button type="button" size="sm" onClick={onClose}>
            Selesai
          </Button>
        </div>
      </div>
    </SheetModal>
  );
}
