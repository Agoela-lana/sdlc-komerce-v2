import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronUp, Loader2, LogOut, Palette, Pencil } from 'lucide-react';
import { Avatar } from '@/components/shared';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useAuth } from '@/context/AuthContext';
import { useTheme, type ThemePreference } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { uploadApi, validateUploadFile } from '@/services/api/upload.api';
import { cn } from '@/lib/utils';

const AVATAR_STORAGE_PREFIX = 'kpi_profile_avatar_v1:';

const THEME_BADGE_LABELS: Record<ThemePreference, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'System',
  'glass-light': 'Glass Day',
  'glass-dark': 'Glass Night',
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export function ProfileMenu({ collapsed }: { collapsed: boolean }) {
  const { user, logout } = useAuth();
  const { preference } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const storageKey = `${AVATAR_STORAGE_PREFIX}${user?.id ?? 'guest'}`;
  const [customAvatar, setCustomAvatar] = useState<string | null>(() => {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      setCustomAvatar(localStorage.getItem(storageKey));
    } catch {
      setCustomAvatar(null);
    }
  }, [storageKey]);

  const avatarSrc = customAvatar || user?.profile_picture;

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationError = validateUploadFile(file, { imagesOnly: true });
    if (validationError) {
      toast('Format tidak valid', 'error', validationError);
      return;
    }

    setUploading(true);
    try {
      let nextUrl = '';
      try {
        const uploaded = await uploadApi.uploadImage(file, 'general');
        nextUrl = uploaded.url;
      } catch {
        // Fallback to local data URL when offline or in preview mode
        nextUrl = await readFileAsDataUrl(file);
      }

      if (nextUrl) {
        setCustomAvatar(nextUrl);
        try {
          localStorage.setItem(storageKey, nextUrl);
        } catch {
          // ignore storage quota errors
        }
        toast('Foto profil diperbarui', 'success');
      }
    } catch (err) {
      toast(
        'Gagal mengganti foto profil',
        'error',
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Open profile menu"
          className={cn(
            'w-full flex items-center gap-2.5 rounded-[12px] transition-all duration-150 active:scale-[0.98] cursor-pointer text-left hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sys-blue/40',
            collapsed ? 'justify-center p-1.5' : 'justify-between px-2 py-1.5'
          )}
        >
          <div className={cn('flex items-center gap-2.5 min-w-0', collapsed && 'justify-center')}>
            <Avatar name={user?.name} src={avatarSrc} size="sm" />
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-label-primary truncate leading-tight">
                  {user?.name || 'Member'}
                </div>
                <div className="text-[11px] text-label-secondary truncate">
                  {user?.role_name || 'Team Member'}
                </div>
              </div>
            )}
          </div>
          {!collapsed && (
            <ChevronUp
              className={cn(
                'w-3.5 h-3.5 text-label-tertiary shrink-0 transition-transform duration-150',
                open && 'rotate-180'
              )}
            />
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        side={collapsed ? 'right' : 'top'}
        align="start"
        sideOffset={10}
        className="w-[248px] p-3.5"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
          onChange={handleAvatarChange}
          className="hidden"
        />

        {/* 120x120 px Circular Profile with Hover Edit Button */}
        <div className="flex flex-col items-center text-center">
          <div className="relative group w-[120px] h-[120px] rounded-full overflow-hidden ring-2 ring-separator shadow-md transition-transform duration-200 hover:scale-[1.03]">
            <Avatar
              name={user?.name}
              src={avatarSrc}
              className="w-[120px] h-[120px] text-[36px] ring-0"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              aria-label="Edit profile picture"
              className={cn(
                'absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-full bg-black/55 text-white text-[12px] font-medium backdrop-blur-[2px] transition-opacity duration-150 cursor-pointer',
                uploading
                  ? 'opacity-100'
                  : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
              )}
            >
              {uploading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <Pencil className="w-4 h-4" />
                  <span>Edit</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-3 w-full min-w-0">
            <div className="text-[14px] font-semibold text-label-primary truncate">
              {user?.name || 'Member'}
            </div>
            <div className="text-[11.5px] text-label-secondary truncate">
              {user?.role_name || 'Team Member'}
            </div>
          </div>
        </div>

        <div className="my-3 border-t border-separator" />

        {/* Menu Items: Theme & Destructive Logout */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              navigate('/settings/theme');
            }}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[9px] text-[13px] font-medium text-label-primary hover:bg-hover transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Palette className="w-4 h-4 text-sys-blue" />
              <span>Theme</span>
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface-secondary text-label-secondary border border-separator">
              {THEME_BADGE_LABELS[preference]}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              logout();
              navigate('/login');
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[9px] text-[13px] font-medium text-sys-red hover:bg-sys-red/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
