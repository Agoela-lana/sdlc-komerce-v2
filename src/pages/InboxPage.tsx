import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Inbox as InboxIcon, CheckCheck, Trash2 } from 'lucide-react';
import { inboxApi } from '../lib/api';
import type { InboxListResponse, InboxResponse } from '../types/api';
import type { WorkspaceOutletContext } from '../components/layout/AppShell';
import { formatRelativeTime } from '../lib/utils';
import {
  Avatar,
  Button,
  EmptyState,
  SegmentedControl,
  Skeleton,
  StatusPill,
} from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';

export function InboxPage() {
  const { openTaskInspector } = useOutletContext<WorkspaceOutletContext>();
  const { toast } = useToast();
  const [type, setType] = useState<'primary' | 'other'>('primary');
  const [data, setData] = useState<InboxListResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await inboxApi.list({ type, is_cleared: false });
      setData(res);
    } catch (err) {
      toast('Could not load inbox', 'error', err instanceof Error ? err.message : '');
    } finally {
      setLoading(false);
    }
  }, [type, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleOpen = async (item: InboxResponse) => {
    if (!item.is_read) {
      await inboxApi.markRead(item.id).catch(() => {});
      load();
    }
    if (item.task_id) openTaskInspector(item.task_id);
  };

  const handleClear = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    await inboxApi.clear(id).catch(() => {});
    load();
  };

  const handleReadAll = async () => {
    await inboxApi.markAllRead(type).catch(() => {});
    toast('Marked all as read', 'success');
    load();
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold font-display">Inbox</h2>
          <p className="text-[13px] text-[var(--label-secondary)]">
            Mentions & comments land in Primary; status and GitLab updates land in Other.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={handleReadAll}>
          <CheckCheck className="w-4 h-4" /> Mark All Read
        </Button>
      </div>

      <SegmentedControl
        value={type}
        onChange={setType}
        options={[
          { value: 'primary', label: 'Primary (Mentions & Comments)', badge: data?.primary_unread_count || 0 },
          { value: 'other', label: 'Other (Status & System)', badge: data?.other_unread_count || 0 },
        ]}
      />

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : !data || data.inboxes.length === 0 ? (
        <EmptyState
          icon={<InboxIcon className="w-6 h-6" />}
          title="Inbox Zero — You’re all caught up!"
          description="New comments, mentions, and task status transitions will appear right here."
        />
      ) : (
        <div className="apple-card divide-y divide-[var(--separator)] overflow-hidden">
          {data.inboxes.map((item) => (
            <div
              key={item.id}
              onClick={() => handleOpen(item)}
              className={`p-4 flex items-start justify-between gap-4 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer ${
                !item.is_read ? 'bg-[var(--sys-blue)]/[0.04]' : ''
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="relative mt-0.5">
                  <Avatar name={item.activity?.user_name || 'System'} src={item.activity?.profile_picture} size="sm" />
                  {!item.is_read && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--sys-blue)] ring-2 ring-[var(--bg-surface)] absolute -top-0.5 -right-0.5" />
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13.5px] font-semibold text-[var(--label-primary)]">
                      {item.task_title || `Task #${item.task_id}`}
                    </span>
                    {item.task_status && <StatusPill status={item.task_status} size="xs" />}
                  </div>
                  <p className="text-[13px] text-[var(--label-secondary)] leading-snug">
                    <span className="font-medium text-[var(--label-primary)]">
                      {item.activity?.user_name}:{' '}
                    </span>
                    {item.activity?.content}
                  </p>
                  <div className="text-[11.5px] text-[var(--label-tertiary)]">
                    {formatRelativeTime(item.created_at)}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => handleClear(e, item.id)}
                title="Clear notification"
                aria-label="Clear notification"
                className="p-1.5 rounded-lg text-[var(--label-tertiary)] hover:text-[var(--sys-red)] hover:bg-[var(--sys-red)]/10 cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
