import React, { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Inbox as InboxIcon, CheckCheck, Trash2, Archive } from 'lucide-react';
import { MOTION_EASE, getListItemMotion } from '@/config';
import { inboxApi } from '@/services/api';
import { useInfiniteInboxQuery } from '@/hooks/queries/useOperationsQueries';
import { queryKeys } from '@/lib/queryKeys';
import type { InboxResponse } from '@/types';
import type { WorkspaceOutletContext } from '@/components/layout/AppShell';
import { formatRelativeTime } from '@/lib/utils';
import { stripHtmlToText } from '@/lib/richHtml';
import {
  Avatar,
  Button,
  EmptyState,
  SegmentedControl,
  Skeleton,
  StatusPill,
} from '@/components/shared';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';

type InboxTab = 'primary' | 'other' | 'cleared';

export function InboxPage() {
  const { openTaskInspector } = useOutletContext<WorkspaceOutletContext>();
  const { toast } = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<InboxTab>('primary');

  const queryParams = useMemo(
    () =>
      tab === 'cleared'
        ? { is_cleared: true, limit: 20 }
        : { type: tab, is_cleared: false, limit: 20 },
    [tab]
  );

  const inboxQuery = useInfiniteInboxQuery(queryParams);
  const firstPage = inboxQuery.data?.pages[0] ?? null;
  const items = useMemo(
    () => inboxQuery.data?.pages.flatMap((p) => p.inboxes ?? []) ?? [],
    [inboxQuery.data]
  );
  const loading = inboxQuery.isLoading;

  const invalidateInbox = () => queryClient.invalidateQueries({ queryKey: queryKeys.inbox.all });

  const handleOpen = async (item: InboxResponse) => {
    if (!item.is_read) {
      await inboxApi.markRead(item.id).catch(() => {});
      await invalidateInbox();
    }
    if (item.task_id) openTaskInspector(item.task_id);
  };

  const handleClear = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    try {
      await inboxApi.clear(id);
      await invalidateInbox();
    } catch (err) {
      toast('Failed to clear notification', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleReadAll = async () => {
    try {
      await inboxApi.markAllRead(tab === 'cleared' ? undefined : tab);
      toast('Marked all as read', 'success');
      await invalidateInbox();
    } catch (err) {
      toast('Failed to mark all as read', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleClearAll = async () => {
    await confirm({
      title: 'Bersihkan semua notifikasi?',
      description: 'Semua notifikasi aktif pada tab ini akan dipindahkan ke tab Cleared.',
      confirmLabel: 'Clear All',
      onConfirm: async () => {
        try {
          await inboxApi.clearAll(tab === 'cleared' ? undefined : tab);
          toast('All inbox notifications cleared', 'info');
          await invalidateInbox();
        } catch (err) {
          toast('Failed to clear inbox', 'error', err instanceof Error ? err.message : '');
        }
      },
    });
  };

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[20px] font-semibold font-display">Inbox</h2>
          <p className="text-[13px] text-label-secondary">
            Mentions &amp; comments land in Primary; status and GitLab updates land in Other.
          </p>
        </div>
        {tab !== 'cleared' && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" onClick={handleReadAll}>
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={items.length === 0}
              onClick={() => void handleClearAll()}
            >
              <Archive className="w-4 h-4" /> Clear All
            </Button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto max-w-full">
        <SegmentedControl
          value={tab}
          onChange={setTab}
          options={[
            {
              value: 'primary',
              label: 'Primary',
              badge: firstPage?.primary_unread_count || 0,
            },
            {
              value: 'other',
              label: 'Other',
              badge: firstPage?.other_unread_count || 0,
            },
            {
              value: 'cleared',
              label: 'Cleared',
            },
          ]}
        />
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<InboxIcon className="w-6 h-6" />}
          title={tab === 'cleared' ? 'No cleared notifications' : 'Inbox Zero — You’re all caught up!'}
          description={
            tab === 'cleared'
              ? 'Cleared notifications will be archived here for reference.'
              : 'New comments, mentions, and task status transitions will appear right here.'
          }
        />
      ) : (
        <div className="space-y-3">
          <div className="apple-card divide-y divide-separator overflow-hidden">
            <AnimatePresence initial={false}>
              {items.map((item, idx) => {
                const cascade = getListItemMotion(idx);
                return (
                <motion.div
                  key={item.id}
                  layout="position"
                  initial={cascade.initial}
                  animate={cascade.animate}
                  exit={{ opacity: 0, x: 24, height: 0, transition: { duration: 0.18, ease: MOTION_EASE } }}
                  transition={cascade.transition}
                  className="overflow-hidden"
                >
                  <div
                    onClick={() => handleOpen(item)}
                    className={`p-3.5 sm:p-4 flex items-start justify-between gap-3 sm:gap-4 hover:bg-hover transition-colors cursor-pointer ${
                      !item.is_read && tab !== 'cleared' ? 'bg-sys-blue/[0.04]' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="relative mt-0.5 shrink-0">
                        <Avatar
                          name={item.activity?.user?.name || item.activity?.user_name || 'System'}
                          src={item.activity?.user?.profile_picture || item.activity?.profile_picture}
                          size="sm"
                        />
                        {!item.is_read && tab !== 'cleared' && (
                          <span className="w-2.5 h-2.5 rounded-full bg-sys-blue ring-2 ring-surface absolute -top-0.5 -right-0.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-[13.5px] font-semibold text-label-primary break-words">
                            {item.task_title || `Task #${item.task_id}`}
                          </span>
                          {item.task_status && <StatusPill status={item.task_status} size="xs" />}
                        </div>
                        <p className="text-[13px] text-label-secondary leading-snug break-words [overflow-wrap:anywhere] line-clamp-3">
                          <span className="font-medium text-label-primary">
                            {item.activity?.user?.name || item.activity?.user_name || 'System'}:{' '}
                          </span>
                          {stripHtmlToText(item.activity?.content || '')}
                        </p>
                        <div className="text-[11.5px] text-label-tertiary">
                          {formatRelativeTime(item.created_at)}
                        </div>
                      </div>
                    </div>

                    {tab !== 'cleared' && (
                      <button
                        type="button"
                        onClick={(e) => handleClear(e, item.id)}
                        title="Clear notification"
                        aria-label="Clear notification"
                        className="p-1.5 rounded-lg text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {inboxQuery.hasNextPage && (
            <div className="flex justify-center pt-1">
              <Button
                variant="secondary"
                size="sm"
                loading={inboxQuery.isFetchingNextPage}
                onClick={() => void inboxQuery.fetchNextPage()}
              >
                Load More Notifications
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
