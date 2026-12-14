import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, Code2 } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { ProductResponse } from '@/types';
import { cn } from '@/lib/utils';
import { getProductShortCode, SPACE_COLORS } from './navConfig';

function ProductSpaceIcon({ product, index }: { product: ProductResponse; index: number }) {
  if (product.logo) {
    return (
      <img
        src={product.logo}
        alt={product.name}
        className="w-5 h-5 rounded-[6px] object-cover shrink-0"
      />
    );
  }
  return (
    <span
      className="w-5 h-5 rounded-[6px] text-[9.5px] font-bold tracking-tight text-white flex items-center justify-center shrink-0"
      style={{ backgroundColor: SPACE_COLORS[Math.max(0, index) % SPACE_COLORS.length] }}
    >
      {getProductShortCode(product.name)}
    </span>
  );
}

export function ProductSpacesNav({
  products,
  collapsed,
  activeProductId,
}: {
  products: ProductResponse[];
  collapsed: boolean;
  activeProductId: string | null;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [spacesOpen, setSpacesOpen] = useState(true);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [devSearch, setDevSearch] = useState('');

  const filteredProducts = products.filter(
    (p) => !devSearch.trim() || p.name.toLowerCase().includes(devSearch.trim().toLowerCase())
  );

  const isAnyProductSelected = location.pathname === '/tasks' && Boolean(activeProductId);

  if (collapsed) {
    return (
      <Popover
        open={popoverOpen}
        onOpenChange={(next) => {
          setPopoverOpen(next);
          if (next) setDevSearch('');
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            title="Development"
            aria-label="Development spaces"
            className={cn(
              'w-full relative flex items-center justify-center px-0 py-2 rounded-[9px] text-[13.5px] font-medium transition-colors cursor-pointer',
              isAnyProductSelected || popoverOpen
                ? 'bg-active text-sys-blue'
                : 'text-label-secondary hover:bg-hover hover:text-label-primary'
            )}
          >
            <Code2 className="w-4 h-4 shrink-0" />
          </button>
        </PopoverTrigger>

        <PopoverContent
          side="right"
          align="start"
          sideOffset={10}
          className="w-[228px] max-h-[min(380px,calc(100vh-24px))] p-1.5 rounded-[14px] flex flex-col gap-1"
        >
          <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-label-tertiary flex items-center justify-between shrink-0">
            <span>Development</span>
            <span className="tabular-nums">{products.length}</span>
          </div>
          {products.length > 8 && (
            <div className="px-1 shrink-0">
              <input
                type="text"
                autoFocus
                value={devSearch}
                onChange={(e) => setDevSearch(e.target.value)}
                placeholder="Filter development…"
                className="w-full h-7.5 px-2.5 rounded-[8px] bg-surface-secondary border border-separator text-[12px] text-label-primary placeholder:text-label-tertiary focus:outline-none focus:border-sys-blue"
              />
            </div>
          )}
          <div className="overflow-y-auto space-y-0.5 pr-0.5">
            {filteredProducts.map((p) => {
              const colorIdx = products.findIndex((x) => x.id === p.id);
              const isSelected = location.pathname === '/tasks' && activeProductId === String(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    navigate(`/tasks?product_id=${p.id}`);
                    setPopoverOpen(false);
                  }}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[9px] text-[13px] font-medium transition-colors cursor-pointer text-left',
                    isSelected
                      ? 'bg-active text-sys-blue'
                      : 'text-label-primary hover:bg-hover'
                  )}
                >
                  <ProductSpaceIcon product={p} index={colorIdx} />
                  <span className="truncate">{p.name}</span>
                </button>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={spacesOpen}
        onClick={() => setSpacesOpen((v) => !v)}
        className={cn(
          'w-full relative flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-[9px] text-[13.5px] font-medium transition-colors cursor-pointer',
          isAnyProductSelected
            ? 'bg-active text-sys-blue'
            : 'text-label-secondary hover:bg-hover hover:text-label-primary'
        )}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Code2 className="w-4 h-4 shrink-0" />
          <span className="truncate">Development</span>
        </span>
        <span className="flex items-center gap-1.5 shrink-0">
          <span className="px-1.5 py-0.2 rounded-full text-[10.5px] font-semibold tabular-nums bg-surface-secondary text-label-tertiary">
            {products.length}
          </span>
          {spacesOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-label-tertiary" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-label-tertiary" />
          )}
        </span>
      </button>

      {spacesOpen && (
        <div className="mt-1 ml-3.5 pl-2.5 border-l border-separator space-y-1">
          {products.length > 8 && (
            <div className="pr-1 pt-0.5">
              <input
                type="text"
                value={devSearch}
                onChange={(e) => setDevSearch(e.target.value)}
                placeholder="Filter development…"
                className="w-full h-7 px-2.5 rounded-[7px] bg-surface-secondary/80 border border-separator text-[11.5px] text-label-primary placeholder:text-label-tertiary focus:outline-none focus:border-sys-blue"
              />
            </div>
          )}
          <div className="max-h-[268px] overflow-y-auto pr-0.5 space-y-0.5">
            {filteredProducts.map((p) => {
              const colorIdx = products.findIndex((x) => x.id === p.id);
              const isSelected = location.pathname === '/tasks' && activeProductId === String(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigate(`/tasks?product_id=${p.id}`)}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-2 py-1.5 rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer text-left',
                    isSelected
                      ? 'bg-active text-sys-blue'
                      : 'text-label-secondary hover:bg-hover hover:text-label-primary'
                  )}
                >
                  <ProductSpaceIcon product={p} index={colorIdx} />
                  <span className="truncate">{p.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
