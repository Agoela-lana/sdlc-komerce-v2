import {
  Heading1,
  Heading2,
  Heading3,
  Link2,
  List,
  ListOrdered,
  Minus,
  Paperclip,
} from 'lucide-react';
import { Button } from '@/components/shared';
import { cn } from '@/lib/utils';
import { DESC_SLASH_ITEMS, type DescSlashAction } from './descriptionUtils';

const SLASH_ICONS: Record<DescSlashAction, typeof Heading1> = {
  h1: Heading1,
  h2: Heading2,
  h3: Heading3,
  link: Link2,
  file: Paperclip,
  bullet: List,
  number: ListOrdered,
  divider: Minus,
};

export function DescriptionSlashMenu({
  activeIdx,
  className,
  onHoverIdx,
  onSelect,
  onClose,
}: {
  activeIdx: number;
  className?: string;
  onHoverIdx: (idx: number) => void;
  onSelect: (action: DescSlashAction) => void;
  onClose: () => void;
}) {
  return (
    <div
      className={cn(
        'absolute left-0 top-full z-40 w-[240px] rounded-[14px] bg-surface border border-separator shadow-2xl overflow-hidden',
        className
      )}
    >
      <div className="px-3 pt-2.5 pb-1 text-[11px] font-semibold text-label-tertiary">
        Basic blocks
      </div>
      <div className="p-1 space-y-0.5 max-h-[168px] overflow-y-auto">
        {DESC_SLASH_ITEMS.map((item, idx) => {
          const Icon = SLASH_ICONS[item.id];
          return (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => onHoverIdx(idx)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onSelect(item.id)}
              className={cn(
                'w-full px-2.5 py-1.5 rounded-lg text-left text-[12.5px] flex items-center justify-between gap-2 cursor-pointer transition-colors',
                idx === activeIdx
                  ? 'bg-hover text-label-primary font-medium'
                  : 'text-label-secondary hover:bg-hover'
              )}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-3.5 h-3.5 text-label-secondary shrink-0" />
                <span>{item.label}</span>
              </span>
              <span className="text-[11px] font-mono-code text-label-tertiary">
                {item.hint}
              </span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClose}
        className="w-full px-3 py-2 border-t border-separator flex items-center justify-between text-[12px] text-label-secondary hover:bg-hover cursor-pointer"
      >
        <span>Close menu</span>
        <span className="text-[11px] font-mono-code text-label-tertiary">esc</span>
      </button>
    </div>
  );
}

export function DescriptionHeadingPrompt({
  heading,
  onChange,
  onCommit,
  onCancel,
}: {
  heading: { level: 1 | 2 | 3; text: string };
  onChange: (text: string) => void;
  onCommit: () => void;
  onCancel: () => void;
}) {
  return (
    <input
      type="text"
      autoFocus
      value={heading.text}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          onCommit();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          onCancel();
        }
      }}
      placeholder={`Heading ${heading.level}`}
      className={cn(
        'w-full bg-transparent border-0 focus:outline-none px-1 py-0.5 text-label-primary placeholder:text-label-tertiary',
        heading.level === 1
          ? 'text-[18px] font-bold'
          : heading.level === 2
            ? 'text-[15.5px] font-semibold'
            : 'text-[14px] font-semibold'
      )}
    />
  );
}

export function DescriptionLinkPrompt({
  url,
  onChange,
  onInsert,
  onCancel,
}: {
  url: string;
  onChange: (url: string) => void;
  onInsert: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="flex items-center gap-2 p-2 rounded-[10px] bg-surface-secondary border border-separator">
      <Link2 className="w-3.5 h-3.5 text-sys-blue shrink-0" />
      <input
        type="url"
        autoFocus
        value={url}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onInsert();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            onCancel();
          }
        }}
        placeholder="Tempel URL (https://…) lalu Enter"
        className="flex-1 bg-transparent text-[12.5px] text-label-primary placeholder:text-label-tertiary focus:outline-none"
      />
      <Button type="button" size="sm" onClick={onInsert}>
        Insert
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  );
}
