import { useMemo, useState } from 'react';
import { Minus, Plus, Search, SlidersHorizontal, Tag, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useMarketingCategoriesQuery } from '@/hooks/queries/useMarketingQueries';
import {
  calculateMarketingPoints,
  type MarketingCategoryDefinition,
  type MarketingCategorySelection,
} from '@/lib/marketing';
import { cn } from '@/lib/utils';

export function MarketingCategoryPointsPicker({
  value,
  onChange,
  disabled = false,
  canManageCatalog = false,
  onOpenManageCatalog,
  compact = false,
}: {
  value: MarketingCategorySelection[];
  onChange: (next: MarketingCategorySelection[]) => void;
  disabled?: boolean;
  canManageCatalog?: boolean;
  onOpenManageCatalog?: () => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const { data: catalog = [] } = useMarketingCategoriesQuery();

  const selectedMap = useMemo(() => {
    const map = new Map<string, MarketingCategorySelection>();
    for (const item of value) map.set(item.key, item);
    return map;
  }, [value]);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (c) => c.label.toLowerCase().includes(q) || c.key.toLowerCase().includes(q)
    );
  }, [catalog, search]);

  const totalPoints = useMemo(() => calculateMarketingPoints(value), [value]);

  const toggleCategory = (cat: MarketingCategoryDefinition) => {
    if (disabled) return;
    if (selectedMap.has(cat.key)) {
      onChange(value.filter((item) => item.key !== cat.key));
      return;
    }
    onChange([...value, { key: cat.key, label: cat.label, weight: cat.weight, qty: 1 }]);
  };

  const updateQty = (key: string, nextQty: number) => {
    if (disabled) return;
    const clamped = Math.max(1, Math.floor(Number(nextQty) || 1));
    onChange(value.map((item) => (item.key === key ? { ...item, qty: clamped } : item)));
  };

  const removeCategory = (key: string) => {
    if (disabled) return;
    onChange(value.filter((item) => item.key !== key));
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (disabled) return;
        setOpen(next);
        if (next) setSearch('');
      }}
    >
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
        {value.map((item) => (
          <span
            key={item.key}
            title={`${item.label}: ${item.weight} pts × ${item.qty} = ${Math.round(item.weight * item.qty * 100) / 100} pts`}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11.5px] font-medium bg-surface-secondary border border-separator text-label-primary max-w-[220px]"
          >
            <span className="truncate">{item.label}</span>
            <span className="text-sys-blue font-semibold tabular-nums shrink-0">×{item.qty}</span>
            {!disabled && (
              <button
                type="button"
                aria-label={`Remove ${item.label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  removeCategory(item.key);
                }}
                className="ml-0.5 text-label-tertiary hover:text-sys-red cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </span>
        ))}

        {!disabled && (
          <PopoverTrigger asChild>
            <button
              type="button"
              className={cn(
                'inline-flex items-center gap-1 rounded-lg hover:bg-hover text-[12px] text-label-secondary cursor-pointer transition-colors',
                value.length === 0 ? 'px-2 py-0.5 -ml-1 text-label-tertiary' : 'px-1.5 py-0.5'
              )}
            >
              {value.length === 0 ? (
                <>
                  <Tag className="w-3 h-3" />
                  <span>{compact ? 'Category' : 'Select category…'}</span>
                </>
              ) : (
                <>
                  <Plus className="w-3 h-3" />
                  <span>Add</span>
                </>
              )}
            </button>
          </PopoverTrigger>
        )}

        {disabled && value.length === 0 && (
          <span className="text-[12px] text-label-tertiary">Belum ada category</span>
        )}
      </div>

      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[340px] p-2.5 rounded-[14px] space-y-2 z-[60]"
      >
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-label-tertiary absolute left-2.5 pointer-events-none" />
          <input
            type="text"
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search category task…"
            className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-surface-secondary border border-separator text-[12px] text-label-primary focus:outline-none focus:border-sys-blue"
          />
        </div>

        <div className="max-h-[260px] overflow-y-auto space-y-1 pr-0.5">
          {filteredCatalog.length === 0 ? (
            <div className="py-5 text-center text-[12px] text-label-tertiary">
              Category tidak ditemukan
            </div>
          ) : (
            filteredCatalog.map((cat) => {
              const selected = selectedMap.get(cat.key);
              const isSelected = Boolean(selected);
              const subtotal = selected
                ? Math.round(selected.weight * selected.qty * 100) / 100
                : 0;
              return (
                <div
                  key={cat.key}
                  className={cn(
                    'rounded-lg px-2 py-1.5 transition-colors space-y-1.5',
                    isSelected ? 'bg-active/70 border border-sys-blue/30' : 'hover:bg-hover'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <Checkbox checked={isSelected} className="pointer-events-none" tabIndex={-1} />
                      <span className="text-[12.5px] font-medium text-label-primary truncate">
                        {cat.label}
                      </span>
                    </button>
                    <span className="text-[11px] font-semibold tabular-nums text-label-tertiary shrink-0">
                      {cat.weight} pt
                    </span>
                  </div>

                  {selected && (
                    <div className="flex items-center justify-between gap-2 pl-6 pt-1 border-t border-separator/60">
                      <span className="text-[11px] text-label-secondary">Quantity</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Decrease quantity for ${cat.label}`}
                          onClick={() => updateQty(cat.key, selected.qty - 1)}
                          disabled={selected.qty <= 1}
                          className="w-6 h-6 rounded-md bg-surface border border-separator hover:border-sys-blue flex items-center justify-center text-label-primary disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          value={selected.qty}
                          onChange={(e) => updateQty(cat.key, Number(e.target.value))}
                          className="w-12 h-6 text-center rounded-md bg-surface border border-separator text-[12px] font-semibold tabular-nums text-label-primary focus:outline-none focus:border-sys-blue"
                        />
                        <button
                          type="button"
                          aria-label={`Increase quantity for ${cat.label}`}
                          onClick={() => updateQty(cat.key, selected.qty + 1)}
                          className="w-6 h-6 rounded-md bg-surface border border-separator hover:border-sys-blue flex items-center justify-center text-label-primary cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <span className="text-[11.5px] font-semibold tabular-nums text-sys-blue min-w-[46px] text-right">
                          = {subtotal} pt
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="pt-2 border-t border-separator flex items-center justify-between gap-2">
          <div className="text-[11.5px] text-label-secondary tabular-nums">
            <span className="font-medium text-label-primary">{value.length}</span> category ·{' '}
            <strong className="text-sys-blue">{totalPoints} pts</strong>
          </div>
          <div className="flex items-center gap-1.5">
            {canManageCatalog && onOpenManageCatalog && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setOpen(false);
                  onOpenManageCatalog();
                }}
              >
                <SlidersHorizontal className="w-3 h-3" /> Manage
              </Button>
            )}
            <Button type="button" size="sm" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
