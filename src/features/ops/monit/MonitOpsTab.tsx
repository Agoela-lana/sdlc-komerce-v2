import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CreditCard, Eye, RefreshCw, Send } from 'lucide-react';
import { monitApi } from '@/services/api';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  Button,
  SearchField,
  SegmentedControl,
  SkeletonTransition,
} from '@/components/shared';
import { TableListSkeleton } from '@/components/ui/PageSkeletons';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';

type MonitSubTab = 'transactions' | 'cards';

function extractRows(payload: Record<string, unknown> | undefined): Record<string, unknown>[] {
  if (!payload) return [];
  const data = payload.data;
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  return [];
}

export function MonitOpsTab() {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [subTab, setSubTab] = useState<MonitSubTab>('transactions');
  const [cardId, setCardId] = useState('');
  const [status, setStatus] = useState('');
  const [txType, setTxType] = useState('');
  const [refId, setRefId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const debouncedRef = useDebouncedValue(refId.trim(), 250);
  const debouncedCardId = useDebouncedValue(cardId.trim(), 250);

  const [cardDetail, setCardDetail] = useState<{ id: string; payload: unknown } | null>(null);

  const txParams = {
    card_id: debouncedCardId || undefined,
    status: status || undefined,
    type: txType || undefined,
    reference_id: debouncedRef || undefined,
    start_date: startDate || undefined,
    end_date: endDate || undefined,
    data_per_page: 25,
  };

  const txQuery = useQuery({
    queryKey: ['ops', 'monit', 'transactions', txParams],
    queryFn: ({ signal }) => monitApi.transactions(txParams, signal),
    enabled: subTab === 'transactions',
  });

  const cardsQuery = useQuery({
    queryKey: ['ops', 'monit', 'cards', debouncedRef, status, startDate, endDate],
    queryFn: ({ signal }) =>
      monitApi.cards(
        {
          search: debouncedRef || undefined,
          card_status: status || undefined,
          start_date: startDate || undefined,
          end_date: endDate || undefined,
          data_per_page: 25,
        },
        signal
      ),
    enabled: subTab === 'cards',
  });

  const activePayload = subTab === 'transactions' ? txQuery.data : cardsQuery.data;
  const rows = extractRows(activePayload);
  const totalData =
    typeof activePayload?.total_data === 'number' ? activePayload.total_data : rows.length;
  const loading = subTab === 'transactions' ? txQuery.isLoading : cardsQuery.isLoading;

  const inspectCard = async (id: string) => {
    try {
      const data = await monitApi.cardDetail(id);
      setCardDetail({ id, payload: data });
    } catch (err) {
      toast('Could not load card detail', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleResendCallback = async (row: Record<string, unknown>) => {
    await confirm({
      title: 'Kirim Ulang Monit Webhook Callback?',
      description: `Payload webhook untuk transaksi ${String(row.id ?? '')} akan dikirim ulang ke production webhook consumer.`,
      confirmLabel: 'Resend Callback',
      onConfirm: async () => {
        try {
          await monitApi.resendCallback(row);
          toast('Monit webhook callback resent', 'success', `Transaction ${String(row.id ?? '')}`);
        } catch (err) {
          toast('Resend callback failed', 'error', err instanceof Error ? err.message : '');
        }
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="apple-card p-3 flex flex-wrap items-center justify-between gap-2.5">
        <SegmentedControl<MonitSubTab>
          value={subTab}
          onChange={setSubTab}
          options={[
            { value: 'transactions', label: 'Transactions' },
            { value: 'cards', label: 'Cards', icon: <CreditCard className="w-3.5 h-3.5" /> },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          {subTab === 'transactions' && (
            <>
              <input
                value={cardId}
                onChange={(e) => setCardId(e.target.value)}
                placeholder="Card ID…"
                className="h-9 w-32 px-2.5 rounded-[10px] bg-surface-secondary border border-separator text-[12.5px] font-mono-code"
              />
              <select
                aria-label="Transaction type"
                value={txType}
                onChange={(e) => setTxType(e.target.value)}
                className="h-9 px-2.5 rounded-[10px] bg-surface-secondary border border-separator text-[12.5px]"
              >
                <option value="">All Types</option>
                <option value="AUTHORIZATION">AUTHORIZATION</option>
                <option value="SETTLEMENT">SETTLEMENT</option>
                <option value="REFUND">REFUND</option>
              </select>
              <input
                type="date"
                aria-label="Start date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 px-2.5 rounded-[10px] bg-surface-secondary border border-separator text-[12.5px]"
              />
              <input
                type="date"
                aria-label="End date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 px-2.5 rounded-[10px] bg-surface-secondary border border-separator text-[12.5px]"
              />
            </>
          )}
          <select
            aria-label="Monit status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 px-2.5 rounded-[10px] bg-surface-secondary border border-separator text-[12.5px]"
          >
            <option value="">All Status</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="SETTLED">SETTLED</option>
            <option value="DECLINED">DECLINED</option>
            <option value="FROZEN">FROZEN</option>
          </select>
          <SearchField
            value={refId}
            onChange={setRefId}
            placeholder={subTab === 'cards' ? 'Search card…' : 'Reference ID…'}
            className="w-44"
          />
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void (subTab === 'transactions' ? txQuery.refetch() : cardsQuery.refetch())}
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </Button>
        </div>
      </div>

      <SkeletonTransition loading={loading} skeleton={<TableListSkeleton rows={4} />}>
        {rows.length > 0 ? (
          <div className="apple-card divide-y divide-separator overflow-hidden">
            {rows.map((row, idx) => (
              <div
                key={String(row.id ?? idx)}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-hover"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-[13px]">
                    <span className="font-mono-code font-semibold text-sys-blue">
                      {String(row.id ?? '-')}
                    </span>
                    <span className="font-medium text-label-primary">
                      {String(row.merchant ?? row.card_name ?? '')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface-secondary text-label-primary">
                      {String(row.card_status ?? row.status ?? 'UNKNOWN')}
                    </span>
                    {(row.amount !== undefined || row.balance !== undefined) &&
                      Number.isFinite(Number(row.amount ?? row.balance)) && (
                      <span className="font-mono-code text-[12.5px] text-label-secondary tabular-nums">
                        Rp {Number(row.amount ?? row.balance).toLocaleString('id-ID')}
                      </span>
                    )}
                  </div>
                  <div className="text-[11.5px] font-mono-code text-label-tertiary">
                    {subTab === 'transactions'
                      ? `card: ${String(row.card_id ?? '-')} · type: ${String(row.type ?? '-')} · total: ${totalData}`
                      : `last four: •••• ${String(row.last_four ?? '****')} · total: ${totalData}`}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {subTab === 'cards' ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void inspectCard(String(row.id ?? ''))}
                    >
                      <Eye className="w-3.5 h-3.5" /> Card Detail
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleResendCallback(row)}
                    >
                      <Send className="w-3.5 h-3.5 text-sys-orange" /> Resend Callback
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="apple-card p-5">
            <pre className="font-mono-code text-[12px] p-4 rounded-xl bg-surface-secondary/70 border border-separator overflow-x-auto text-label-primary">
              {JSON.stringify((subTab === 'transactions' ? txQuery.data : cardsQuery.data) ?? null, null, 2)}
            </pre>
          </div>
        )}
      </SkeletonTransition>

      <Dialog open={Boolean(cardDetail)} onOpenChange={(o) => !o && setCardDetail(null)}>
        <DialogContent className="max-w-[560px] max-h-[82vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-[15px] font-semibold font-display">
              Monit Card · {cardDetail?.id}
            </DialogTitle>
          </DialogHeader>
          <pre className="flex-1 overflow-auto font-mono-code text-[11.5px] p-3.5 rounded-xl bg-surface-secondary/70 border border-separator text-label-primary">
            {JSON.stringify(cardDetail?.payload ?? null, null, 2)}
          </pre>
        </DialogContent>
      </Dialog>
    </div>
  );
}
