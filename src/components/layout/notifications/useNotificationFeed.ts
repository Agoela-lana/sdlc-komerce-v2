import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { inboxApi } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useInboxListQuery } from '@/hooks/queries/useOperationsQueries';
import { useToast } from '@/context/ToastContext';
import { queryKeys } from '@/lib/queryKeys';
import {
  APP_NOTIFICATION_EVENT,
  emitAppNotification,
  getSystemNotificationPermission,
  isNotificationSoundEnabled,
  playAppleNotificationSound,
  requestSystemNotificationPermission,
  setNotificationSoundEnabled,
  type AppNotificationItem,
} from '@/lib/notificationSound';
import { formatRelativeTime } from '@/lib/utils';
import { stripHtmlToText } from '@/lib/richHtml';

export type NotificationTab = 'all' | 'task' | 'mention' | 'chat';

export function useNotificationFeed(onOpenTask: (taskId: number) => void) {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isNotificationSoundEnabled());
  const [sysPermission, setSysPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getSystemNotificationPermission()
  );
  const [localItems, setLocalItems] = useState<AppNotificationItem[]>([]);
  const [activeTab, setActiveTab] = useState<NotificationTab>('all');
  const [activeBanner, setActiveBanner] = useState<AppNotificationItem | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  const inboxQuery = useInboxListQuery({ is_cleared: false, limit: 25 }, Boolean(user));
  const inboxItems = useMemo<AppNotificationItem[]>(() => {
    return (inboxQuery.data?.inboxes ?? []).map((item) => {
      const actor = item.activity?.user?.name || item.activity?.user_name || 'System';
      const isMention = item.type === 'primary';
      return {
        id: `inbox-${item.id}`,
        kind: isMention ? 'mention' : 'task',
        mentionSource: isMention ? 'task' : undefined,
        title: `${actor} · ${item.task_title || `Task #${item.task_id ?? item.id}`}`,
        subtitle: item.task_status ? `Inbox · ${item.task_status}` : 'Inbox Activity',
        body: stripHtmlToText(item.activity?.content) || 'Activity updated',
        timestamp: formatRelativeTime(item.created_at),
        unread: !item.is_read,
        taskId: item.task_id ?? undefined,
      };
    });
  }, [inboxQuery.data]);

  const items = useMemo(
    () => [...localItems, ...inboxItems].slice(0, 40),
    [localItems, inboxItems]
  );

  const unreadCount = items.filter((i) => i.unread).length;
  const taskItems = items.filter((i) => i.kind === 'task');
  const mentionItems = items.filter((i) => i.kind === 'mention');
  const chatItems = items.filter((i) => i.kind === 'chat');

  const visibleItems =
    activeTab === 'all'
      ? items
      : activeTab === 'task'
        ? taskItems
        : activeTab === 'mention'
          ? mentionItems
          : chatItems;

  useEffect(() => {
    const onNotif = (e: Event) => {
      const detail = (e as CustomEvent<AppNotificationItem>).detail;
      if (!detail) return;
      setLocalItems((prev) => [detail, ...prev].slice(0, 20));
      setActiveBanner(detail);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = window.setTimeout(() => {
        setActiveBanner(null);
      }, 4500);
    };
    window.addEventListener(APP_NOTIFICATION_EVENT, onNotif);
    return () => {
      window.removeEventListener(APP_NOTIFICATION_EVENT, onNotif);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setNotificationSoundEnabled(next);
    if (next) playAppleNotificationSound(true);
  };

  const handleOpenItem = (item: AppNotificationItem) => {
    if (item.id.startsWith('inbox-')) {
      const inboxId = Number(item.id.replace('inbox-', ''));
      if (item.unread && !Number.isNaN(inboxId)) {
        void inboxApi
          .markRead(inboxId)
          .then(() => queryClient.invalidateQueries({ queryKey: queryKeys.inbox.all }))
          .catch(() => {});
      }
    } else {
      setLocalItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, unread: false } : x)));
    }
    setOpen(false);
    setActiveBanner(null);
    if (item.kind === 'chat' || item.mentionSource === 'chat') {
      navigate('/chat');
    } else if (item.taskId) {
      onOpenTask(item.taskId);
    }
  };

  const handleMarkAllRead = async () => {
    const prevLocal = localItems;
    setLocalItems((prev) => prev.map((x) => ({ ...x, unread: false })));
    try {
      await inboxApi.markAllRead();
      await queryClient.invalidateQueries({ queryKey: queryKeys.inbox.all });
    } catch (err) {
      setLocalItems(prevLocal);
      toast('Gagal menandai semua terbaca', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleClearAll = async () => {
    const prevLocal = localItems;
    setLocalItems([]);
    try {
      await inboxApi.clearAll();
      await queryClient.invalidateQueries({ queryKey: queryKeys.inbox.all });
    } catch (err) {
      setLocalItems(prevLocal);
      toast('Gagal membersihkan notifikasi', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleEnableSystemNotif = async () => {
    const next = await requestSystemNotificationPermission();
    setSysPermission(next);
    if (next === 'granted') {
      emitAppNotification({
        kind: 'system',
        title: 'Notifikasi Sistem Aktif',
        subtitle: 'KPI Workspace',
        body: 'Pesan masuk sekarang akan tampil juga di notifikasi macOS/OS kamu.',
      });
    }
  };

  return {
    open,
    setOpen,
    soundEnabled,
    sysPermission,
    activeTab,
    setActiveTab,
    activeBanner,
    setActiveBanner,
    items,
    visibleItems,
    unreadCount,
    counts: {
      all: items.length,
      task: taskItems.length,
      mention: mentionItems.length,
      chat: chatItems.length,
    },
    toggleSound,
    handleOpenItem,
    handleMarkAllRead,
    handleClearAll,
    handleEnableSystemNotif,
  };
}
