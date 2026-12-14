import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { mongologApi } from '@/services/api';
import { useMongoCollectionsQuery } from '@/hooks/queries/useOperationsQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatDateTime, toLocalISODate } from '@/lib/utils';
import { Button, SearchField, SkeletonTransition } from '@/components/shared';
import { TableListSkeleton } from '@/components/ui/PageSkeletons';
import { useToast } from '@/context/ToastContext';

function defaultDateRange() {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 7);
  return {
    start: toLocalISODate(start),
    end: toLocalISODate(end),
  };
}

export function MongoLogTab() {
  const { toast } = useToast();
  const initialRange = defaultDateRange();
  const [collection, setCollection] = useState('');
  const [search, setSearch] = useState('');
  const [searchField, setSearchField] = useState('');
  const [level, setLevel] = useState('');
  const [startDate, setStartDate] = useState(initialRange.start);
  const [endDate, setEndDate] = useState(initialRange.end);
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search.trim(), 250);

  const collectionsQuery = useMongoCollectionsQuery(true);
  const collections = collectionsQuery.data ?? [];
  const activeCollection = collection || collections[0] || '';

  useEffect(() => {
    if (!collection && collections.length > 0) setCollection(collections[0]);
  }, [collection, collections]);

  useEffect(() => {
    if (collectionsQuery.isError) {
      toast(
        'MongoLog access requires Lead/Backend/PM role',
        'error',
        collectionsQuery.error instanceof Error ? collectionsQuery.error.message : ''
      );
    }
  }, [collectionsQuery.isError, collectionsQuery.error, toast]);

  const logsQuery = useQuery({
    queryKey: [
      'ops',
      'mongologs',
      activeCollection,
      debouncedSearch,
      searchField,
      level,
      startDate,
      endDate,
      page,
    ],
    queryFn: ({ signal }) =>
      mongologApi.logs(
        {
          collection: activeCollection,
          search: debouncedSearch || undefined,
          search_field: searchField || undefined,
          level: level || undefined,
          start_date: startDate || undefined,
          end_date: endDate || undefined,
          page,
          limit: 20,
        },
        signal
      ),
    enabled: Boolean(activeCollection),
  });

  const logs = logsQuery.data ?? null;
  const loading = collectionsQuery.isLoading || logsQuery.isLoading;

  return (
    <div className="space-y-4">
      <div className="apple-card p-3 flex flex-wrap items-center gap-2.5">
        <select
          aria-label="MongoDB collection"
          value={collection}
          onChange={(e) => {
            setCollection(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 rounded-[10px] bg-surface-secondary border border-separator text-[13px] font-mono-code"
        >
          {collections.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Search field"
          value={searchField}
          onChange={(e) => {
            setSearchField(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 rounded-[10px] bg-surface-secondary border border-separator text-[13px]"
        >
          <option value="">All Fields</option>
          <option value="message">message</option>
          <option value="body">body</option>
          <option value="feature">feature</option>
          <option value="source">source</option>
        </select>

        <select
          aria-label="Log level"
          value={level}
          onChange={(e) => {
            setLevel(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 rounded-[10px] bg-surface-secondary border border-separator text-[13px]"
        >
          <option value="">All Levels</option>
          <option value="info">info</option>
          <option value="warn">warn</option>
          <option value="error">error</option>
        </select>

        <input
          type="date"
          aria-label="Start date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            setPage(1);
          }}
          className="h-9 px-2.5 rounded-[10px] bg-surface-secondary border border-separator text-[12.5px]"
        />
        <input
          type="date"
          aria-label="End date"
          value={endDate}
          onChange={(e) => {
            setEndDate(e.target.value);
            setPage(1);
          }}
          className="h-9 px-2.5 rounded-[10px] bg-surface-secondary border border-separator text-[12.5px]"
        />

        <SearchField
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search message or key:value…"
          className="flex-1 min-w-[200px]"
        />

        <Button size="sm" variant="secondary" onClick={() => void logsQuery.refetch()}>
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </Button>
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
                        ? 'bg-sys-red/12 text-sys-red'
                        : item.level === 'warn'
                          ? 'bg-sys-orange/12 text-sys-orange'
                          : 'bg-sys-blue/12 text-sys-blue'
                    }`}
                  >
                    {item.level || 'info'}
                  </span>
                  <span className="font-mono-code text-label-secondary">{item.source}</span>
                  {item.feature && <span className="text-label-tertiary">· {item.feature}</span>}
                </div>
                <span className="font-mono-code text-[11.5px] text-label-tertiary">
                  {formatDateTime(item.created_at)}
                </span>
              </div>
              <p className="text-[13.5px] font-medium">{item.message}</p>
              <pre className="font-mono-code text-[11.5px] p-3 rounded-xl bg-surface-secondary/70 border border-separator overflow-x-auto text-label-secondary">
                {JSON.stringify(item.body, null, 2)}
              </pre>
            </div>
          ))}
        </div>

        {logs && logs.total_pages > 1 && (
          <div className="flex items-center justify-between pt-2 text-[12.5px] text-label-secondary">
            <span>
              Page {logs.page} of {logs.total_pages} ({logs.total} logs)
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={page >= logs.total_pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}
      </SkeletonTransition>
    </div>
  );
}
