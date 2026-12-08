import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AtSign,
  Bell,
  CheckCheck,
  Inbox,
  ListTodo,
  MessageSquare,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  APP_NOTIFICATION_EVENT,
  emitAppNotification,
  getSystemNotificationPermission,
  isNotificationSoundEnabled,
  playAppleNotificationSound,
  requestSystemNotificationPermission,
  setNotificationSoundEnabled,
  type AppNotificationItem,
} from '../../lib/notificationSound';
import { Avatar } from '../ui/Primitives';
import { cn } from '../../lib/utils';

const INITIAL_NOTIFICATIONS: AppNotificationItem[] = [
  {
    id: 'seed-mention-1',
    kind: 'mention',
    mentionSource: 'task',
    title: 'Bima Santoso menyebut kamu di #KC-101',
    subtitle: 'Task Comment · Komcards',
    body: '@Alya Pratama boleh bantu review rule Virtual Card Spending Limit sebelum demo?',
    timestamp: '2m lalu',
    unread: true,
    taskId: 101,
  },
  {
    id: 'seed-1',
    kind: 'chat',
    title: 'Dewi Anggraini · #Komcards',
    subtitle: 'Group Development',
    body: 'Halo tim, untuk fitur Virtual Card Spending Limit target demo masih aman minggu ini ya?',
    timestamp: '5m lalu',
    unread: true,
  },
  {
    id: 'seed-2',
    kind: 'chat',
    title: 'Nofi Bayu Darmawan · #Komship Web',
    subtitle: 'Group Development',
    body: 'Sudah siap di staging Pak Hendra, Citra & Dimas sedang final regression test.',
    timestamp: '18m lalu',
    unread: true,
  },
  {
    id: 'seed-3',
    kind: 'task',
    title: 'Task #KC-101 diperbarui',
    subtitle: 'SDLC Workspace',
    body: 'Bima Santoso menautkan #KC-101 ke diskusi #Komcards.',
    timestamp: '32m lalu',
    unread: false,
    taskId: 101,
  },
];

type NotificationTab = 'all' | 'task' | 'mention' | 'chat';

export function AppleNotificationCenter({
  onOpenTask,
}: {
  onOpenTask: (taskId: number) => void;
}) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isNotificationSoundEnabled());
  const [sysPermission, setSysPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getSystemNotificationPermission()
  );
  const [items, setItems] = useState<AppNotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [activeTab, setActiveTab] = useState<NotificationTab>('all');
  const [activeBanner, setActiveBanner] = useState<AppNotificationItem | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const bannerTimerRef = useRef<number | null>(null);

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

  const tabs: { id: NotificationTab; label: string; count: number; icon: React.ReactNode }[] = [
    { id: 'all', label: 'All', count: items.length, icon: <Bell className="w-3 h-3" /> },
    { id: 'task', label: 'Activity Task', count: taskItems.length, icon: <ListTodo className="w-3 h-3" /> },
    { id: 'mention', label: 'Mentions', count: mentionItems.length, icon: <AtSign className="w-3 h-3" /> },
    { id: 'chat', label: 'Chat', count: chatItems.length, icon: <MessageSquare className="w-3 h-3" /> },
  ];

  useEffect(() => {
    const onNotif = (e: Event) => {
      const detail = (e as CustomEvent<AppNotificationItem>).detail;
      if (!detail) return;
      setItems((prev) => [detail, ...prev].slice(0, 30));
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

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setNotificationSoundEnabled(next);
    if (next) playAppleNotificationSound(true);
  };

  const handleOpenItem = (item: AppNotificationItem) => {
    setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, unread: false } : x)));
    setOpen(false);
    setActiveBanner(null);
    if (item.kind === 'chat' || item.mentionSource === 'chat') {
      navigate('/chat');
    } else if (item.taskId) {
      onOpenTask(item.taskId);
    }
  };

  const handleMarkAllRead = () => {
    setItems((prev) => prev.map((x) => ({ ...x, unread: false })));
  };

  const handleClearAll = () => {
    setItems([]);
  };

  const handleTestIncomingMessage = async () => {
    if (sysPermission === 'default') {
      const next = await requestSystemNotificationPermission();
      setSysPermission(next);
    }
    emitAppNotification({
      kind: 'chat',
      title: 'Nofi Bayu Darmawan · Personal Chat',
      subtitle: 'Pesan masuk',
      body: 'Halo, bisa cek update room chat terbaru? Notifikasi suara & sistem sudah aktif.',
    });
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

  return (
    <>
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Notifikasi"
          title="Notifikasi"
          className={cn(
            'relative inline-flex items-center justify-center w-8.5 h-8.5 rounded-[10px] border transition-colors cursor-pointer',
            open
              ? 'bg-[var(--bg-active)] border-[var(--sys-blue)]/35 text-[var(--sys-blue)]'
              : 'bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-tertiary)] border-[var(--separator)] text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
          )}
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[var(--sys-red)] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums ring-2 ring-[var(--bg-surface)]">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* Apple macOS Liquid Glass Notification Center Popover */}
        {open && (
          <div className="absolute right-0 top-11 z-50 w-[392px] max-w-[calc(100vw-24px)] rounded-[18px] bg-[var(--glass-elevated)] backdrop-blur-2xl border border-[var(--separator)] shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 border-b border-[var(--separator)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-semibold font-display text-[var(--label-primary)]">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10.5px] font-semibold bg-[var(--sys-blue)]/12 text-[var(--sys-blue)] tabular-nums">
                    {unreadCount} baru
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleSound}
                  title={soundEnabled ? 'Matikan suara notifikasi' : 'Nyalakan suara notifikasi'}
                  className={cn(
                    'p-1.5 rounded-lg transition-colors cursor-pointer',
                    soundEnabled
                      ? 'text-[var(--sys-blue)] hover:bg-[var(--sys-blue)]/10'
                      : 'text-[var(--label-tertiary)] hover:bg-[var(--bg-hover)]'
                  )}
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={handleTestIncomingMessage}
                  title="Tes suara & banner notifikasi"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-[var(--sys-blue)]" /> Tes
                </button>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    title="Tandai semua dibaca"
                    className="p-1.5 rounded-lg text-[var(--label-secondary)] hover:text-[var(--sys-blue)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* System OS Notification Permission Banner */}
            {sysPermission !== 'unsupported' && sysPermission !== 'granted' && (
              <div className="px-3.5 py-2.5 border-b border-[var(--separator)] bg-[var(--sys-blue)]/[0.06] flex items-center justify-between gap-2">
                <div className="text-[11.5px] text-[var(--label-secondary)] leading-snug">
                  {sysPermission === 'denied'
                    ? 'Izin notifikasi sistem diblokir di browser. Aktifkan lewat pengaturan situs.'
                    : 'Aktifkan notifikasi sistem agar muncul di macOS/Windows saat buka aplikasi lain.'}
                </div>
                {sysPermission === 'default' && (
                  <button
                    type="button"
                    onClick={handleEnableSystemNotif}
                    className="px-2.5 py-1 rounded-[8px] bg-[var(--sys-blue)] hover:bg-[var(--sys-blue-hover)] text-white text-[11.5px] font-medium shrink-0 cursor-pointer"
                  >
                    Aktifkan
                  </button>
                )}
              </div>
            )}

            {/* Category Tabs (All | Activity Task | Mentions | Chat) with count badges */}
            <div
              role="tablist"
              aria-label="Filter notifikasi"
              className="px-2.5 py-2 border-b border-[var(--separator)] bg-[var(--bg-surface-secondary)]/45 flex items-center gap-1 overflow-x-auto no-scrollbar"
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'inline-flex items-center gap-1 px-2 py-1 rounded-[8px] text-[11.5px] font-medium whitespace-nowrap transition-all cursor-pointer shrink-0',
                      isActive
                        ? 'bg-[var(--bg-surface)] text-[var(--label-primary)] shadow-xs'
                        : 'text-[var(--label-secondary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)]'
                    )}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        'px-1.5 py-0.2 rounded-full text-[10.5px] font-semibold tabular-nums',
                        isActive
                          ? 'bg-[var(--sys-blue)]/15 text-[var(--sys-blue)]'
                          : 'bg-[var(--bg-surface-tertiary)] text-[var(--label-secondary)]'
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Notification Stack */}
            <div className="max-h-[360px] overflow-y-auto p-2 space-y-1.5">
              {visibleItems.length === 0 ? (
                <div className="py-10 text-center">
                  <div className="w-10 h-10 rounded-[12px] bg-[var(--bg-surface-secondary)] flex items-center justify-center text-[var(--label-tertiary)] mx-auto mb-2.5">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div className="text-[13px] font-medium text-[var(--label-primary)]">
                    {activeTab === 'all'
                      ? 'Tidak ada notifikasi'
                      : `Belum ada notifikasi ${tabs.find((t) => t.id === activeTab)?.label}`}
                  </div>
                  <p className="text-[11.5px] text-[var(--label-tertiary)] mt-0.5">
                    Pesan masuk, mention, dan update task akan tampil di sini.
                  </p>
                </div>
              ) : (
                visibleItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className={cn(
                      'w-full text-left p-3 rounded-[14px] border transition-all cursor-pointer flex items-start gap-2.5',
                      item.unread
                        ? 'bg-[var(--bg-surface)]/95 border-[var(--separator)] shadow-xs hover:border-[var(--sys-blue)]/35'
                        : 'bg-[var(--bg-surface-secondary)]/55 border-transparent hover:bg-[var(--bg-hover)]'
                    )}
                  >
                    <div className="relative shrink-0 mt-0.5">
                      {item.kind === 'chat' ? (
                        <Avatar name={item.title} size="xs" />
                      ) : item.kind === 'mention' ? (
                        <div className="w-7 h-7 rounded-[8px] bg-[var(--sys-purple,#AF52DE)]/12 text-[#AF52DE] dark:text-[#DA8FFF] flex items-center justify-center">
                          <AtSign className="w-3.5 h-3.5" />
                        </div>
                      ) : (
                        <div className="w-7 h-7 rounded-[8px] bg-[var(--sys-blue)]/12 text-[var(--sys-blue)] flex items-center justify-center">
                          <Inbox className="w-3.5 h-3.5" />
                        </div>
                      )}
                      {item.unread && (
                        <span className="w-2 h-2 rounded-full bg-[var(--sys-blue)] ring-2 ring-[var(--bg-surface)] absolute -top-0.5 -right-0.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-semibold text-[var(--label-primary)] truncate">
                          {item.title}
                        </span>
                        <span className="text-[10.5px] text-[var(--label-tertiary)] shrink-0">
                          {item.timestamp}
                        </span>
                      </div>
                      <p className="text-[12px] text-[var(--label-secondary)] line-clamp-2 mt-0.5 leading-snug">
                        {item.body}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="px-3.5 py-2 border-t border-[var(--separator)] flex items-center justify-between text-[11.5px] text-[var(--label-tertiary)]">
                <span>Suara: {soundEnabled ? 'Aktif' : 'Mati'}</span>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-[var(--label-secondary)] hover:text-[var(--sys-red)] cursor-pointer"
                >
                  Clear all
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Apple macOS-style Floating Notification Banner (Top-Right) */}
      {activeBanner && (
        <div
          role="status"
          onClick={() => handleOpenItem(activeBanner)}
          className="fixed top-16 right-4 z-[70] w-[340px] max-w-[calc(100vw-32px)] rounded-[16px] bg-[var(--glass-elevated)] backdrop-blur-2xl border border-[var(--separator)] shadow-2xl p-3 flex items-start gap-2.5 cursor-pointer hover:scale-[1.01] transition-all"
        >
          <div className="shrink-0 mt-0.5">
            <Avatar name={activeBanner.title} size="sm" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-semibold text-[var(--label-primary)] truncate">
                {activeBanner.title}
              </span>
              <span className="text-[10.5px] text-[var(--label-tertiary)] shrink-0">now</span>
            </div>
            <p className="text-[12px] text-[var(--label-secondary)] line-clamp-2 mt-0.5 leading-snug">
              {activeBanner.body}
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup notifikasi"
            onClick={(e) => {
              e.stopPropagation();
              setActiveBanner(null);
            }}
            className="p-1 rounded-full text-[var(--label-tertiary)] hover:text-[var(--label-primary)] hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
