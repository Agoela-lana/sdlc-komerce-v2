import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, RefreshCw, Zap } from 'lucide-react';
import { xenditApi } from '@/services/api';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { Button, SearchField, SegmentedControl, SkeletonTransition } from '@/components/shared';
import { TableListSkeleton } from '@/components/ui/PageSkeletons';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/context/ToastContext';

type XenditEntity = 'invoices' | 'disbursements' | 'qrcodes';

function extractRows(payload: Record<string, unknown> | undefined): Record<string, unknown>[] {
  if (!payload) return [];
  const data = payload.data;
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  if (data && typeof data === 'object') {
    const nested = data as Record<string, unknown>;
    if (Array.isArray(nested.data)) return nested.data as Record<string, unknown>[];
    if (Array.isArray(nested.items)) return nested.items as Record<string, unknown>[];
  }
  return [];
}

function extractTotal(payload: Record<string, unknown> | undefined): number | null {
  if (!payload) return null;
  const data = payload.data;
  if (data && typeof data === 'object' && typeof (data as Record<string, unknown>).total === 'number') {
    return (data as Record<string, unknown>).total as number;
  }
  return typeof payload.total === 'number' ? payload.total : null;
}

export function XenditOpsTab() {
  const { toast } = useToast();
  const [entity, setEntity] = useState<XenditEntity>('invoices');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 250);

  const [detailModal, setDetailModal] = useState<{ title: string; payload: unknown } | null>(null);
  const [inspecting, setInspecting] = useState(false);

  const params = {
    search: debouncedSearch || undefined,
    status: status || undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    limit: 25,
  };

  const listQuery = useQuery({
    queryKey: ['ops', 'xendit', entity, params],
    queryFn: ({ signal }) => {
      if (entity === 'disbursements') return xenditApi.disbursements(params, signal);
      if (entity === 'qrcodes') {
        return xenditApi.qrcodes(
          {
            search: debouncedSearch || undefined,
            status_active: status === 'ACTIVE' || status === 'INACTIVE' ? status : undefined,
            status_payment:
              status && status !== 'ACTIVE' && status !== 'INACTIVE' ? status : undefined,
            date_from: dateFrom || undefined,
            date_to: dateTo || undefined,
            limit: 25,
          },
          signal
        );
      }
      return xenditApi.invoices(params, signal);
    },
  });

  const rows = extractRows(listQuery.data);
  const totalCount = extractTotal(listQuery.data);

  const inspectDetail = async (row: Record<string, unknown>, liveXendit: boolean) => {
    const id = String(row.id ?? '');
    const xenditId = String(
      row.disbursement_xendit_id ?? row.xendit_id ?? row.reference_id ?? row.id ?? ''
    );
    if (!id && !xenditId) return;
    setInspecting(true);
    try {
      let data: unknown;
      if (entity === 'disbursements') {
        data = liveXendit
          ? await xenditApi.disbursementXenditDetail(xenditId)
          : await xenditApi.disbursementDetail(id);
      } else if (entity === 'qrcodes') {
        data = liveXendit
          ? await xenditApi.qrcodeXenditDetail(xenditId)
          : await xenditApi.qrcodeDetail(id);
      } else {
        data = liveXendit
          ? await xenditApi.invoiceXenditDetail(xenditId)
          : await xenditApi.invoiceDetail(id);
      }
      setDetailModal({
        title: `${liveXendit ? 'Live Xendit' : 'Local DB'} Detail · ${xenditId || id}`,
        payload: data,
      });
    } catch (err) {
      toast('Could not inspect Xendit detail', 'error', err instanceof Error ? err.message : '');
    } finally {
      setInspecting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="apple-card p-3 flex flex-wrap items-center justify-between gap-2.5">
        <SegmentedControl<XenditEntity>
          value={entity}
          onChange={setEntity}
          options={[
            { value: 'invoices', label: 'Invoices' },
            { value: 'disbursements', label: 'Disbursements' },
            { value: 'qrcodes', label: 'QR Codes' },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Date from"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-9 px-2.5 rounded-[10px] bg-surface-secondary border border-separator text-[12.5px]"
          />
          <input
            type="date"
            aria-label="Date to"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-9 px-2.5 rounded-[10px] bg-surface-secondary border border-separator text-[12.5px]"
          />
          <select
            aria-label="Xendit status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 px-2.5 rounded-[10px] bg-surface-secondary border border-separator text-[12.5px]"
          >
            <option value="">All Status</option>
            <option value="PAID">PAID</option>
            <option value="PENDING">PENDING</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="EXPIRED">EXPIRED</option>
            <option value="FAILED">FAILED</option>
          </select>
          <SearchField value={search} onChange={setSearch} placeholder="Search external ID…" className="w-48" />
          <Button size="sm" variant="secondary" onClick={() => void listQuery.refetch()}>
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </Button>
        </div>
      </div>

      <SkeletonTransition loading={listQuery.isLoading} skeleton={<TableListSkeleton rows={4} />}>
        {rows.length > 0 ? (
          <div className="apple-card divide-y divide-separator overflow-hidden">
            {rows.map((row, idx) => (
              <div
                key={String(row.id ?? row.xendit_id ?? idx)}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-hover"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-[13px]">
                    <span className="font-mono-code font-semibold text-sys-blue">
                      {String(
                        row.external_id ?? row.reference_id ?? row.xendit_id ?? row.id ?? '-'
                      )}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface-secondary text-label-primary">
                      {String(
                        row.status ??
                          row.status_payment ??
                          row.status_active ??
                          'UNKNOWN'
                      )}
                    </span>
                    {row.amount !== undefined && Number.isFinite(Number(row.amount)) && (
                      <span className="font-mono-code text-[12.5px] text-label-secondary tabular-nums">
                        Rp {Number(row.amount).toLocaleString('id-ID')}
                      </span>
                    )}
                  </div>
                  <div className="text-[11.5px] font-mono-code text-label-tertiary truncate">
                    xendit_id: {String(row.disbursement_xendit_id ?? row.xendit_id ?? row.id ?? '-')}
                    {totalCount !== null ? ` · total: ${totalCount}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={inspecting}
                    onClick={() => void inspectDetail(row, false)}
                  >
                    <Eye className="w-3.5 h-3.5" /> DB Detail
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={inspecting}
                    onClick={() => void inspectDetail(row, true)}
                  >
                    <Zap className="w-3.5 h-3.5 text-sys-orange" /> Live Xendit
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="apple-card p-5">
            <pre className="font-mono-code text-[12px] p-4 rounded-xl bg-surface-secondary/70 border border-separator overflow-x-auto text-label-primary">
              {JSON.stringify(listQuery.data ?? null, null, 2)}
            </pre>
          </div>
        )}
      </SkeletonTransition>

      <Dialog open={Boolean(detailModal)} onOpenChange={(o) => !o && setDetailModal(null)}>
        <DialogContent className="max-w-[640px] max-h-[82vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-[15px] font-semibold font-display">
              {detailModal?.title}
            </DialogTitle>
          </DialogHeader>
          <pre className="flex-1 overflow-auto font-mono-code text-[11.5px] p-3.5 rounded-xl bg-surface-secondary/70 border border-separator text-label-primary">
            {JSON.stringify(detailModal?.payload ?? null, null, 2)}
          </pre>
        </DialogContent>
      </Dialog>
    </div>
  );
}
