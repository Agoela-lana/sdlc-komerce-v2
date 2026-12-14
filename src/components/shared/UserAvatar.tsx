import { AvatarFallback, AvatarImage, AvatarRoot } from '@/components/ui/avatar';
import { cn, getInitials } from '@/lib/utils';

const AVATAR_COLORS = [
  'bg-[#1BA958]',
  'bg-[#1C75E8]',
  'bg-[#EE8B2E]',
  'bg-[#DE429A]',
  'bg-[#6366F1]',
];

const SIZE_CLASSES = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-9 h-9 text-[12.5px]',
  lg: 'w-12 h-12 text-[15px]',
};

export function UserAvatar({
  name,
  src,
  size = 'sm',
  className,
}: {
  name?: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const hash = (name || 'A').split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const bgColor = AVATAR_COLORS[hash % AVATAR_COLORS.length];

  return (
    <AvatarRoot
      title={name}
      className={cn(
        src ? 'ring-1 ring-separator' : 'ring-2 ring-surface',
        SIZE_CLASSES[size],
        className
      )}
    >
      {src ? <AvatarImage src={src} alt={name || 'Avatar'} /> : null}
      <AvatarFallback className={bgColor}>{getInitials(name)}</AvatarFallback>
    </AvatarRoot>
  );
}

export const Avatar = UserAvatar;
