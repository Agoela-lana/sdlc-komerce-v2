import React, { useEffect, useState } from 'react';
import { Terminal, Database, CreditCard, RefreshCw } from 'lucide-react';
import { opsApi } from '../lib/api';
import type { MongoLogListResponse } from '../types/api';
import { formatDateTime } from '../lib/utils';
import { Button, SearchField, SegmentedControl, SkeletonTransition } from '../components/ui/Primitives';
import { TableListSkeleton } from '../components/ui/PageSkeletons';
import { useToast } from '../context/ToastContext';

type OpsTab = 'mongolog' | 'xendit' | 'monit';

export function OpsPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<OpsTab>('mongolog');
  const [collections, setCollections] = useState<string[]>([]);
  const [collection, setCollection] = useState('');
  const [search, setSearch] = useState('');
  const [logs, setLogs] = useState<MongoLogListResponse | null>(null);
  const [rawData, setRawData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (tab === 'mongolog') {
      setLoading(true);
      opsApi
        .mongoCollections()
        .then((cols) => {
          setCollections(cols);
          const target = collection || cols[0] || '';
          setCollection(target);
          if (target) return opsApi.mongoLogs({ collection: target, search: search || undefined });
          return null;
        })
        .then((res) => setLogs(res))
        .catch((err) => toast('MongoLog access requires Lead/Backend/PM role', 'error', err instanceof Error ? err.message : ''))
        .finally(() => setLoading(false));
    } else if (tab === 'xendit') {
      setLoading(true);
      opsApi
        .xenditInvoices()
        .then(setRawData)
        .catch((err) => toast('Could not fetch Xendit invoices', 'error', err instanceof Error ? err.message : ''))
        .finally(() => setLoading(false));
    } else {
      setLoading(true);
      opsApi
        .monitTransactions()
        .then(setRawData)
        .catch((err) => toast('Could not fetch Monit transactions', 'error', err instanceof Error ? err.message : ''))
        .finally(() => setLoading(false));
    }
  }, [tab, collection, search, toast]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[20px] font-semibold font-display">Ops & Observability Tools</h2>
        <p className="text-[13px] text-[var(--label-secondary)]">
          Inspect MongoDB application logs, Xendit proxy invoices, and Monit card transactions.
        </p>
      </div>

      <SegmentedControl<OpsTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'mongolog', label: 'MongoLog Explorer', icon: <Database className="w-3.5 h-3.5" /> },
          { value: 'xendit', label: 'Xendit Invoices', icon: <CreditCard className="w-3.5 h-3.5" /> },
          { value: 'monit', label: 'Monit Transactions', icon: <Terminal className="w-3.5 h-3.5" /> },
        ]}
      />

      {tab === 'mongolog' ? (
        <div className="space-y-4">
          <div className="apple-card p-3 flex flex-wrap items-center gap-3">
            <select
              value={collection}
              onChange={(e) => setCollection(e.target.value)}
              className="h-9 px-3 rounded-[10px] bg-[var(--bg-surface-secondary)] border border-[var(--separator)] text-[13px] font-mono-code"
            >
              {collections.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <SearchField value={search} onChange={setSearch} placeholder="Search message or key:value…" className="flex-1 min-w-[220px]" />
          </div>

          <SkeletonTransition loading={loading} skeleton={<TableListSkeleton rows={5} />}>
            <div className="space-y-3">
              {(logs?.items || []).map((item) => (
                <div key={item.id} className="apple-card p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono-code uppercase px-2 py-0.5 rounded font-semibold ${
                          item.level === 'error'
                            ? 'bg-[var(--sys-red)]/12 text-[var(--sys-red)]'
                            : item.level === 'warn'
                            ? 'bg-[var(--sys-orange)]/12 text-[var(--sys-orange)]'
                            : 'bg-[var(--sys-blue)]/12 text-[var(--sys-blue)]'
                        }`}
                      >
                        {item.level || 'info'}
                      </span>
                      <span className="font-mono-code text-[var(--label-secondary)]">{item.source}</span>
                      {item.feature && <span className="text-[var(--label-tertiary)]">· {item.feature}</span>}
                    </div>
                    <span className="font-mono-code text-[11.5px] text-[var(--label-tertiary)]">
                      {formatDateTime(item.created_at)}
                    </span>
                  </div>
                  <p className="text-[13.5px] font-medium">{item.message}</p>
                  <pre className="font-mono-code text-[11.5px] p-3 rounded-xl bg-[var(--bg-surface-secondary)]/70 border border-[var(--separator)] overflow-x-auto text-[var(--label-secondary)]">
                    {JSON.stringify(item.body, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          </SkeletonTransition>
        </div>
      ) : (
        <div className="apple-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-semibold">
              {tab === 'xendit' ? 'Xendit Proxy Payload (/api/v1/xendit/invoices)' : 'Monit Proxy Payload (/api/v1/monit/transactions)'}
            </h3>
            <Button size="sm" variant="secondary" onClick={() => setTab((t) => t)}>
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </Button>
          </div>
          <SkeletonTransition loading={loading} skeleton={<TableListSkeleton rows={3} />}>
            <pre className="font-mono-code text-[12px] p-4 rounded-xl bg-[var(--bg-surface-secondary)]/70 border border-[var(--separator)] overflow-x-auto text-[var(--label-primary)]">
              {JSON.stringify(rawData, null, 2)}
            </pre>
          </SkeletonTransition>
        </div>
      )}
    </div>
  );
}
