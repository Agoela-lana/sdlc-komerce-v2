import { Link } from 'react-router-dom';
import { Calendar, Layers, TrendingUp } from 'lucide-react';
import { Button, SegmentedControl, SelectField } from '@/components/shared';
import type { DashboardPovMeta } from '@/lib/dashboardPov';
import type { ProductResponse } from '@/types';

export function DashboardHeader({
  displayName,
  povMeta,
  selectedQuarter,
  selectedYear,
  currentYear,
  selectedProjectId,
  products,
  onSelectQuarter,
  onSelectYear,
  onSelectProject,
}: {
  displayName: string;
  povMeta: DashboardPovMeta;
  selectedQuarter: number;
  selectedYear: number;
  currentYear: number;
  selectedProjectId: string;
  products: ProductResponse[];
  onSelectQuarter: (q: number) => void;
  onSelectYear: (y: number) => void;
  onSelectProject: (id: string) => void;
}) {
  const quarterTabOptions = [1, 2, 3, 4].map((q) => ({ value: String(q), label: `Q${q}` }));
  const yearOptions = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map(
    (y) => ({ value: String(y), label: String(y) })
  );
  const projectOptions = [
    { value: 'all', label: `Semua Project (${products.length})` },
    ...products.map((p) => ({ value: String(p.id), label: p.name })),
  ];

  return (
    <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold bg-sys-blue/12 text-sys-blue">
            Q{selectedQuarter} {selectedYear} · {povMeta.shortLabel}
          </span>
          {povMeta.isUiUxRoom && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-sys-purple/12 text-sys-purple">
              Single Room UI/UX
            </span>
          )}
        </div>
        <h2 className="text-[22px] font-semibold text-label-primary font-display mt-1 truncate">
          Good to see you, {displayName}
        </h2>
        <p className="text-[12.5px] text-label-secondary mt-0.5">{povMeta.description}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <SegmentedControl
          size="sm"
          value={String(selectedQuarter)}
          onChange={(val) => onSelectQuarter(Number(val))}
          options={quarterTabOptions}
        />
        <SelectField
          ariaLabel="Pilih Tahun"
          value={String(selectedYear)}
          onChange={(val) => onSelectYear(Number(val))}
          options={yearOptions}
          icon={<Calendar className="w-3.5 h-3.5" />}
          size="sm"
          className="min-w-[100px]"
        />
        {!povMeta.hideProjectFilter && (
          <SelectField
            ariaLabel="Filter Project"
            value={selectedProjectId}
            onChange={onSelectProject}
            options={projectOptions}
            icon={<Layers className="w-3.5 h-3.5" />}
            size="sm"
            className="min-w-[165px]"
          />
        )}
        {povMeta.category === 'lead' && (
          <Link to="/performance">
            <Button variant="secondary" size="sm">
              <TrendingUp className="w-3.5 h-3.5" /> KPI Report
            </Button>
          </Link>
        )}
      </div>
    </header>
  );
}
