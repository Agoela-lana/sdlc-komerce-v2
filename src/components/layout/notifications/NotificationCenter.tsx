import React, { useEffect, useRef, useState } from 'react';
import {
  AtSign,
  Bell,
  CheckCheck,
  ListTodo,
  MessageSquare,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { FloatingNotificationBanner, NotificationItem } from './NotificationItem';
import { useNotificationFeed, type NotificationTab } from './useNotificationFeed';

export function NotificationCenter({ onOpenTask }: { onOpenTask: (taskId: number) => void }) {
  const {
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
    counts,
    toggleSound,
    handleOpenItem,
    handleMarkAllRead,
    handleClearAll,
    handleEnableSystemNotif,
  } = useNotificationFeed(onOpenTask);

  const prevUnreadRef = useRef(unreadCount);
  const [bellPulseKey, setBellPulseKey] = useState(0);

  useEffect(() => {
    if (unreadCount > prevUnreadRef.current) {
      setBellPulseKey((k) => k + 1);
    }
    prevUnreadRef.current = unreadCount;
  }, [unreadCount]);

  const tabs: { id: NotificationTab; label: string; count: number; icon: React.ReactNode }[] = [
    { id: 'all', label: 'All', count: counts.all, icon: <Bell className="w-3 h-3" /> },
    { id: 'task', label: 'Activity Task', count: counts.task, icon: <ListTodo className="w-3 h-3" /> },
    { id: 'mention', label: 'Mentions', count: counts.mention, icon: <AtSign className="w-3 h-3" /> },
    { id: 'chat', label: 'Chat', count: counts.chat, icon: <MessageSquare className="w-3 h-3" /> },
  ];

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Notifikasi"
            title="Notifikasi"
            className={cn(
              'relative inline-flex items-center justify-center w-8.5 h-8.5 rounded-[10px] border transition-colors cursor-pointer',
              open
                ? 'bg-active border-sys-blue/35 text-sys-blue'
                : 'bg-surface-secondary hover:bg-surface-tertiary border-separator text-label-secondary hover:text-label-primary'
            )}
          >
            <Bell
              key={bellPulseKey}
              className={cn('w-4 h-4', bellPulseKey > 0 && 'animate-bell-wiggle')}
            />
            {unreadCount > 0 && (
              <span
                key={unreadCount}
                className="animate-badge-pop absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-sys-red text-white text-[10px] font-semibold flex items-center justify-center tabular-nums ring-2 ring-surface"
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </PopoverTrigger>

        <PopoverContent
          align="end"
          sideOffset={8}
          className="w-[392px] max-w-[calc(100vw-24px)] p-0 rounded-[18px] bg-glass-elevated backdrop-blur-2xl border border-separator shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-separator flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-semibold font-display text-label-primary">
                Notifications
              </span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10.5px] font-semibold bg-sys-blue/12 text-sys-blue tabular-nums">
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
                    ? 'text-sys-blue hover:bg-sys-blue/10'
                    : 'text-label-tertiary hover:bg-hover'
                )}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  title="Tandai semua dibaca"
                  className="p-1.5 rounded-lg text-label-secondary hover:text-sys-blue hover:bg-hover cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* System OS Notification Permission Banner */}
          {sysPermission !== 'unsupported' && sysPermission !== 'granted' && (
            <div className="px-3.5 py-2.5 border-b border-separator bg-sys-blue/[0.06] flex items-center justify-between gap-2">
              <div className="text-[11.5px] text-label-secondary leading-snug">
                {sysPermission === 'denied'
                  ? 'Izin notifikasi sistem diblokir di browser. Aktifkan lewat pengaturan situs.'
                  : 'Aktifkan notifikasi sistem agar muncul di macOS/Windows saat buka aplikasi lain.'}
              </div>
              {sysPermission === 'default' && (
                <button
                  type="button"
                  onClick={handleEnableSystemNotif}
                  className="px-2.5 py-1 rounded-[8px] bg-sys-blue hover:bg-sys-blue-hover text-white text-[11.5px] font-medium shrink-0 cursor-pointer"
                >
                  Aktifkan
                </button>
              )}
            </div>
          )}

          {/* Category Tabs */}
          <div
            role="tablist"
            aria-label="Filter notifikasi"
            className="px-2.5 py-2 border-b border-separator bg-surface-secondary/45 flex items-center gap-1 overflow-x-auto no-scrollbar"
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
                      ? 'bg-surface text-label-primary shadow-xs'
                      : 'text-label-secondary hover:text-label-primary hover:bg-hover'
                  )}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'px-1.5 py-0.2 rounded-full text-[10.5px] font-semibold tabular-nums',
                      isActive
                        ? 'bg-sys-blue/15 text-sys-blue'
                        : 'bg-surface-tertiary text-label-secondary'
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
                <div className="w-10 h-10 rounded-[12px] bg-surface-secondary flex items-center justify-center text-label-tertiary mx-auto mb-2.5">
                  <Bell className="w-5 h-5" />
                </div>
                <div className="text-[13px] font-medium text-label-primary">
                  {activeTab === 'chat'
                    ? 'Data belum tersedia di server'
                    : activeTab === 'all'
                      ? 'Tidak ada notifikasi'
                      : `Belum ada notifikasi ${tabs.find((t) => t.id === activeTab)?.label}`}
                </div>
                <p className="text-[11.5px] text-label-tertiary mt-0.5">
                  {activeTab === 'chat'
                    ? 'Notifikasi Chat belum memiliki endpoint di server backend.'
                    : 'Mention dan update task dari server akan tampil di sini.'}
                </p>
              </div>
            ) : (
              visibleItems.map((item) => (
                <NotificationItem key={item.id} item={item} onSelect={handleOpenItem} />
              ))
            )}
          </div>

          {/* Footer */}
          {items.length > 0 && (
            <div className="px-3.5 py-2 border-t border-separator flex items-center justify-between text-[11.5px] text-label-tertiary">
              <span>Suara: {soundEnabled ? 'Aktif' : 'Mati'}</span>
              <button
                type="button"
                onClick={handleClearAll}
                className="text-label-secondary hover:text-sys-red cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}
        </PopoverContent>
      </Popover>

      {activeBanner && (
        <FloatingNotificationBanner
          banner={activeBanner}
          onOpen={handleOpenItem}
          onDismiss={() => setActiveBanner(null)}
        />
      )}
    </>
  );
}
