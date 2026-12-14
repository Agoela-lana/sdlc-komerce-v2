import { AtSign, Inbox, X } from 'lucide-react';
import { Avatar } from '@/components/shared';
import type { AppNotificationItem } from '@/lib/notificationSound';
import { cn } from '@/lib/utils';

export function NotificationItem({
  item,
  onSelect,
}: {
  item: AppNotificationItem;
  onSelect: (item: AppNotificationItem) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={cn(
        'w-full text-left p-3 rounded-[14px] border transition-all cursor-pointer flex items-start gap-2.5',
        item.unread
          ? 'bg-surface/95 border-separator shadow-xs hover:border-sys-blue/35'
          : 'bg-surface-secondary/55 border-transparent hover:bg-hover'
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
          <div className="w-7 h-7 rounded-[8px] bg-sys-blue/12 text-sys-blue flex items-center justify-center">
            <Inbox className="w-3.5 h-3.5" />
          </div>
        )}
        {item.unread && (
          <span className="w-2 h-2 rounded-full bg-sys-blue ring-2 ring-surface absolute -top-0.5 -right-0.5" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-semibold text-label-primary truncate">
            {item.title}
          </span>
          <span className="text-[10.5px] text-label-tertiary shrink-0">
            {item.timestamp}
          </span>
        </div>
        <p className="text-[12px] text-label-secondary line-clamp-2 mt-0.5 leading-snug">
          {item.body}
        </p>
      </div>
    </button>
  );
}

export function FloatingNotificationBanner({
  banner,
  onOpen,
  onDismiss,
}: {
  banner: AppNotificationItem;
  onOpen: (item: AppNotificationItem) => void;
  onDismiss: () => void;
}) {
  return (
    <div
      role="status"
      onClick={() => onOpen(banner)}
      className="fixed top-16 right-4 z-[70] w-[340px] max-w-[calc(100vw-32px)] rounded-[16px] bg-glass-elevated backdrop-blur-2xl border border-separator shadow-2xl p-3 flex items-start gap-2.5 cursor-pointer hover:scale-[1.01] transition-all"
    >
      <div className="shrink-0 mt-0.5">
        <Avatar name={banner.title} size="sm" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-semibold text-label-primary truncate">
            {banner.title}
          </span>
          <span className="text-[10.5px] text-label-tertiary shrink-0">now</span>
        </div>
        <p className="text-[12px] text-label-secondary line-clamp-2 mt-0.5 leading-snug">
          {banner.body}
        </p>
      </div>
      <button
        type="button"
        aria-label="Tutup notifikasi"
        onClick={(e) => {
          e.stopPropagation();
          onDismiss();
        }}
        className="p-1 rounded-full text-label-tertiary hover:text-label-primary hover:bg-hover cursor-pointer shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
