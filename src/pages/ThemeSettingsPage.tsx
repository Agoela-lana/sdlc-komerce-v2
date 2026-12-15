import React, { useRef } from 'react';
import {
  Check,
  Droplets,
  Image as ImageIcon,
  ImagePlus,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Button, GlassSurface, PageHeader, SegmentedControl } from '@/components/shared';
import { useTheme, type ThemePreference } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { uploadApi, validateUploadFile } from '@/services/api/upload.api';
import { cn } from '@/lib/utils';

interface ThemeCardDef {
  id: Exclude<ThemePreference, 'system'>;
  title: string;
  description: string;
  icon: typeof Sun;
  badge: string;
}

const THEME_CARDS: ThemeCardDef[] = [
  {
    id: 'light',
    title: 'Light Mode',
    description: 'Clean Apple HIG light canvas with crisp high-contrast surfaces.',
    icon: Sun,
    badge: 'Classic',
  },
  {
    id: 'dark',
    title: 'Dark Mode',
    description: 'Elevated obsidian charcoal surfaces with warm amber accents.',
    icon: Moon,
    badge: 'Classic',
  },
  {
    id: 'glass-light',
    title: 'Liquid Glass Day',
    description: 'Frosted translucent glass over sunlit cerulean sky & torii water.',
    icon: Sparkles,
    badge: 'Liquid Glass',
  },
  {
    id: 'glass-dark',
    title: 'Liquid Glass Night',
    description: 'Midnight-tinted liquid glass over starry moonlit torii water.',
    icon: Droplets,
    badge: 'Liquid Glass',
  },
];

const LIGHT_SOLID_COLORS = [
  { label: 'Apple Canvas', hex: '#f5f5f7' },
  { label: 'Soft Sky', hex: '#eef4ff' },
  { label: 'Warm Paper', hex: '#f4f1ea' },
  { label: 'Mint Mist', hex: '#eef7f2' },
  { label: 'Soft Lavender', hex: '#f5f0ff' },
];

const DARK_SOLID_COLORS = [
  { label: 'Obsidian', hex: '#0d0e10' },
  { label: 'Midnight Slate', hex: '#0b1120' },
  { label: 'Deep Plum', hex: '#12101a' },
  { label: 'Deep Pine', hex: '#0b1614' },
  { label: 'Warm Charcoal', hex: '#141210' },
];

const GLASS_DAY_SOLID_COLORS = [
  { label: 'Cerulean Sky', hex: '#1d7afc' },
  { label: 'Ocean Teal', hex: '#0ea5e9' },
  { label: 'Periwinkle', hex: '#6366f1' },
  { label: 'Mint Breeze', hex: '#10b981' },
  { label: 'Rose Quartz', hex: '#ec4899' },
];

const GLASS_NIGHT_SOLID_COLORS = [
  { label: 'Midnight Indigo', hex: '#0f172a' },
  { label: 'Deep Sapphire', hex: '#0c234a' },
  { label: 'Abyssal Teal', hex: '#082f3a' },
  { label: 'Cosmic Violet', hex: '#1e1136' },
  { label: 'Obsidian Slate', hex: '#111827' },
];

const GLASS_PRESET_BACKGROUNDS = [
  {
    id: 'day-torii',
    label: 'Torii Day (Default)',
    url: '/backgrounds/liquid-glass-day.jpg',
  },
  {
    id: 'night-torii',
    label: 'Torii Night (Default)',
    url: '/backgrounds/liquid-glass-night.jpg',
  },
];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

function ThemeCardPreview({ id }: { id: ThemeCardDef['id'] }) {
  if (id === 'light') {
    return (
      <div className="h-24 rounded-[12px] bg-[#f5f5f7] border border-black/10 p-2.5 flex gap-2 overflow-hidden">
        <div className="w-8 rounded-[8px] bg-white border border-black/8 shrink-0" />
        <div className="flex-1 flex flex-col gap-1.5">
          <div className="h-3.5 rounded-[6px] bg-white border border-black/8" />
          <div className="flex-1 grid grid-cols-2 gap-1.5">
            <div className="rounded-[7px] bg-white border border-black/8 p-1.5">
              <div className="w-6 h-1.5 rounded-full bg-[#007aff]" />
            </div>
            <div className="rounded-[7px] bg-white border border-black/8" />
          </div>
        </div>
      </div>
    );
  }

  if (id === 'dark') {
    return (
      <div className="h-24 rounded-[12px] bg-[#0d0e10] border border-white/10 p-2.5 flex gap-2 overflow-hidden">
        <div className="w-8 rounded-[8px] bg-[#16171a] border border-white/10 shrink-0" />
        <div className="flex-1 flex flex-col gap-1.5">
          <div className="h-3.5 rounded-[6px] bg-[#16171a] border border-white/10" />
          <div className="flex-1 grid grid-cols-2 gap-1.5">
            <div className="rounded-[7px] bg-[#16171a] border border-white/10 p-1.5">
              <div className="w-6 h-1.5 rounded-full bg-[#f5ce47]" />
            </div>
            <div className="rounded-[7px] bg-[#16171a] border border-white/10" />
          </div>
        </div>
      </div>
    );
  }

  const isGlassNight = id === 'glass-dark';
  const bgUrl = isGlassNight
    ? '/backgrounds/liquid-glass-night.jpg'
    : '/backgrounds/liquid-glass-day.jpg';

  return (
    <div className="relative h-24 rounded-[12px] overflow-hidden border border-white/25 p-2.5 flex gap-2">
      <img
        src={bgUrl}
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div
        className={cn(
          'relative z-10 w-8 rounded-[8px] backdrop-blur-md border shrink-0',
          isGlassNight
            ? 'bg-[#080f20]/60 border-sky-200/20'
            : 'bg-white/55 border-white/70'
        )}
      />
      <div className="relative z-10 flex-1 flex flex-col gap-1.5">
        <div
          className={cn(
            'h-3.5 rounded-[6px] backdrop-blur-md border',
            isGlassNight
              ? 'bg-[#0b1428]/60 border-sky-200/20'
              : 'bg-white/60 border-white/70'
          )}
        />
        <div className="flex-1 grid grid-cols-2 gap-1.5">
          <div
            className={cn(
              'rounded-[7px] backdrop-blur-md border p-1.5',
              isGlassNight
                ? 'bg-[#0b1428]/60 border-sky-200/20'
                : 'bg-white/60 border-white/70'
            )}
          >
            <div
              className={cn(
                'w-6 h-1.5 rounded-full',
                isGlassNight ? 'bg-[#38bdf8]' : 'bg-[#0284c7]'
              )}
            />
          </div>
          <div
            className={cn(
              'rounded-[7px] backdrop-blur-md border',
              isGlassNight
                ? 'bg-[#0b1428]/60 border-sky-200/20'
                : 'bg-white/60 border-white/70'
            )}
          />
        </div>
      </div>
    </div>
  );
}

export function ThemeSettingsPage() {
  const {
    preference,
    theme,
    isGlass,
    glassBackground,
    glassSolidColor,
    solidBgColor,
    setTheme,
    setGlassBackground,
    setGlassSolidColor,
    setSolidBgColor,
  } = useTheme();
  const { toast } = useToast();
  const bgInputRef = useRef<HTMLInputElement>(null);

  const solidPresets = theme === 'dark' ? DARK_SOLID_COLORS : LIGHT_SOLID_COLORS;
  const activeSolidHex = solidBgColor || solidPresets[0].hex;

  const glassSolidPresets =
    theme === 'dark' ? GLASS_NIGHT_SOLID_COLORS : GLASS_DAY_SOLID_COLORS;
  const activeGlassSolidHex = glassSolidColor || glassSolidPresets[0].hex;
  const glassBackdropMode: 'image' | 'color' = glassSolidColor ? 'color' : 'image';

  const handleUploadGlassBackground = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationError = validateUploadFile(file, { imagesOnly: true });
    if (validationError) {
      toast('Format gambar tidak valid', 'error', validationError);
      return;
    }

    try {
      let url = '';
      try {
        const uploaded = await uploadApi.uploadImage(file, 'general');
        url = uploaded.url;
      } catch {
        url = await readFileAsDataUrl(file);
      }

      if (url) {
        setGlassBackground(url);
        toast('Background Liquid Glass diperbarui', 'success');
      }
    } catch (err) {
      toast(
        'Gagal mengganti background',
        'error',
        err instanceof Error ? err.message : undefined
      );
    }
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        title="Theme & Appearance"
        description="Pilih mode tampilan dan atur background workspace sesuai preferensi kamu."
        actions={
          <Button
            type="button"
            variant={preference === 'system' ? 'default' : 'secondary'}
            size="sm"
            onClick={() => setTheme('system')}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>{preference === 'system' ? `System (${theme})` : 'Sync with OS'}</span>
          </Button>
        }
      />

      {/* 4 Theme Mode Cards in a Row */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-label-primary flex items-center gap-2">
            <Palette className="w-4 h-4 text-sys-blue" />
            <span>Pilih Mode Tema</span>
          </h2>
          <span className="text-[12px] text-label-secondary">
            4 mode tersedia (Classic & Liquid Glass)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {THEME_CARDS.map((card) => {
            const Icon = card.icon;
            const active = preference === card.id;
            return (
              <GlassSurface
                key={card.id}
                as="button"
                type="button"
                variant="card"
                interactive
                onClick={() => setTheme(card.id)}
                className={cn(
                  'p-3.5 text-left flex flex-col gap-3 cursor-pointer',
                  active && 'border-sys-blue ring-2 ring-sys-blue/30'
                )}
              >
                <ThemeCardPreview id={card.id} />

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-sys-blue shrink-0" />
                      <span className="text-[13.5px] font-semibold text-label-primary truncate">
                        {card.title}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-label-secondary mt-1 leading-snug">
                      {card.description}
                    </p>
                  </div>

                  {active && (
                    <span className="w-5 h-5 rounded-full bg-sys-blue text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>

                <div className="mt-auto pt-1 flex items-center justify-between">
                  <span className="text-[10.5px] font-medium px-2 py-0.5 rounded-full bg-surface-secondary text-label-secondary border border-separator">
                    {card.badge}
                  </span>
                  {active && (
                    <span className="text-[11px] font-semibold text-sys-blue">Aktif</span>
                  )}
                </div>
              </GlassSurface>
            );
          })}
        </div>
      </section>

      {/* Conditional Background Settings */}
      {isGlass ? (
        <GlassSurface variant="card" className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-label-primary">
                Liquid Glass Background
              </h3>
              <p className="text-[12.5px] text-label-secondary mt-0.5">
                Pilih salah satu: gunakan wallpaper gambar atau warna solid di balik panel Liquid Glass.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SegmentedControl<'image' | 'color'>
                value={glassBackdropMode}
                onChange={(mode) => {
                  if (mode === 'image') {
                    setGlassSolidColor(null);
                  } else {
                    setGlassSolidColor(glassSolidPresets[0].hex);
                  }
                }}
                options={[
                  { value: 'image', label: 'Image Wallpaper', icon: <ImageIcon className="w-3.5 h-3.5" /> },
                  { value: 'color', label: 'Background Color', icon: <Palette className="w-3.5 h-3.5" /> },
                ]}
              />

              {(glassBackground || glassSolidColor) && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setGlassBackground(null);
                    setGlassSolidColor(null);
                    toast('Background dikembalikan ke default mode', 'success');
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Default</span>
                </Button>
              )}
            </div>
          </div>

          {glassBackdropMode === 'image' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-label-secondary">
                  Pilih preset wallpaper atau upload gambar sendiri
                </span>
                <div>
                  <input
                    ref={bgInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/avif"
                    onChange={handleUploadGlassBackground}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => bgInputRef.current?.click()}
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Upload Background</span>
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {GLASS_PRESET_BACKGROUNDS.map((preset) => {
                  const isSelected =
                    !glassSolidColor &&
                    (glassBackground === preset.url ||
                      (!glassBackground &&
                        ((theme === 'light' && preset.id === 'day-torii') ||
                          (theme === 'dark' && preset.id === 'night-torii'))));

                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setGlassBackground(preset.url)}
                      className={cn(
                        'group relative h-28 rounded-[14px] overflow-hidden border text-left transition-all cursor-pointer',
                        isSelected
                          ? 'border-sys-blue ring-2 ring-sys-blue/35'
                          : 'border-separator hover:border-sys-blue/50'
                      )}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/75 via-black/35 to-transparent flex items-center justify-between gap-2">
                        <span className="text-[12px] font-medium text-white truncate">
                          {preset.label}
                        </span>
                        {isSelected && (
                          <span className="w-4.5 h-4.5 rounded-full bg-sys-blue text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}

                {glassBackground &&
                  !GLASS_PRESET_BACKGROUNDS.some((p) => p.url === glassBackground) && (
                    <div className="relative h-28 rounded-[14px] overflow-hidden border border-sys-blue ring-2 ring-sys-blue/35">
                      <img
                        src={glassBackground}
                        alt="Custom background"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/75 via-black/35 to-transparent flex items-center justify-between gap-2">
                        <span className="text-[12px] font-medium text-white truncate">
                          Custom Wallpaper
                        </span>
                        <span className="w-4.5 h-4.5 rounded-full bg-sys-blue text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  )}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              {glassSolidPresets.map((preset) => {
                const isSelected =
                  glassSolidColor?.toLowerCase() === preset.hex.toLowerCase();

                return (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setGlassSolidColor(preset.hex)}
                    className={cn(
                      'flex items-center gap-2.5 px-3 py-2 rounded-[12px] border transition-all cursor-pointer',
                      isSelected
                        ? 'border-sys-blue ring-2 ring-sys-blue/25 bg-surface-secondary'
                        : 'border-separator hover:border-sys-blue/45 bg-surface'
                    )}
                  >
                    <span
                      className="w-6 h-6 rounded-full border border-separator-strong shrink-0 flex items-center justify-center"
                      style={{ backgroundColor: preset.hex }}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                    </span>
                    <div className="text-left">
                      <div className="text-[12px] font-medium text-label-primary leading-tight">
                        {preset.label}
                      </div>
                      <div className="text-[10.5px] font-mono-code text-label-tertiary">
                        {preset.hex}
                      </div>
                    </div>
                  </button>
                );
              })}

              {/* Pick Color Adjustment for Liquid Glass Solid Background */}
              <label
                className={cn(
                  'flex items-center gap-2.5 px-3 py-2 rounded-[12px] border transition-all cursor-pointer',
                  glassSolidColor &&
                    !glassSolidPresets.some(
                      (p) => p.hex.toLowerCase() === glassSolidColor.toLowerCase()
                    )
                    ? 'border-sys-blue ring-2 ring-sys-blue/25 bg-surface-secondary'
                    : 'border-separator hover:border-sys-blue/45 bg-surface'
                )}
              >
                <input
                  type="color"
                  value={activeGlassSolidHex}
                  onChange={(e) => setGlassSolidColor(e.target.value)}
                  aria-label="Pick custom liquid glass background color"
                  className="w-6 h-6 rounded-full border-0 p-0 bg-transparent cursor-pointer shrink-0"
                />
                <div className="text-left">
                  <div className="text-[12px] font-medium text-label-primary leading-tight">
                    Pick Color
                  </div>
                  <div className="text-[10.5px] font-mono-code text-label-tertiary">
                    {activeGlassSolidHex}
                  </div>
                </div>
              </label>
            </div>
          )}
        </GlassSurface>
      ) : (
        <GlassSurface variant="card" className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-label-primary">
                Background Color ({theme === 'dark' ? 'Dark Mode' : 'Light Mode'})
              </h3>
              <p className="text-[12.5px] text-label-secondary mt-0.5">
                Pilih salah satu dari 5 warna solid atau gunakan color picker untuk warna kustom.
              </p>
            </div>

            {solidBgColor && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSolidBgColor(null);
                  toast('Warna background dikembalikan ke default', 'success');
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* 5 Solid Color Presets */}
            {solidPresets.map((preset, index) => {
              const isSelected =
                solidBgColor?.toLowerCase() === preset.hex.toLowerCase() ||
                (!solidBgColor && index === 0);

              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => setSolidBgColor(index === 0 ? null : preset.hex)}
                  className={cn(
                    'flex items-center gap-2.5 px-3 py-2 rounded-[12px] border transition-all cursor-pointer',
                    isSelected
                      ? 'border-sys-blue ring-2 ring-sys-blue/25 bg-surface-secondary'
                      : 'border-separator hover:border-sys-blue/45 bg-surface'
                  )}
                >
                  <span
                    className="w-6 h-6 rounded-full border border-separator-strong shrink-0 flex items-center justify-center"
                    style={{ backgroundColor: preset.hex }}
                  >
                    {isSelected && (
                      <Check
                        className={cn(
                          'w-3.5 h-3.5',
                          theme === 'dark' ? 'text-white' : 'text-slate-900'
                        )}
                      />
                    )}
                  </span>
                  <div className="text-left">
                    <div className="text-[12px] font-medium text-label-primary leading-tight">
                      {preset.label}
                    </div>
                    <div className="text-[10.5px] font-mono-code text-label-tertiary">
                      {preset.hex}
                    </div>
                  </div>
                </button>
              );
            })}

            {/* Pick Color (Custom Solid Color Picker) */}
            <label
              className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-[12px] border transition-all cursor-pointer',
                solidBgColor &&
                  !solidPresets.some(
                    (p) => p.hex.toLowerCase() === solidBgColor.toLowerCase()
                  )
                  ? 'border-sys-blue ring-2 ring-sys-blue/25 bg-surface-secondary'
                  : 'border-separator hover:border-sys-blue/45 bg-surface'
              )}
            >
              <input
                type="color"
                value={activeSolidHex}
                onChange={(e) => setSolidBgColor(e.target.value)}
                aria-label="Pick custom background color"
                className="w-6 h-6 rounded-full border-0 p-0 bg-transparent cursor-pointer shrink-0"
              />
              <div className="text-left">
                <div className="text-[12px] font-medium text-label-primary leading-tight">
                  Pick Color
                </div>
                <div className="text-[10.5px] font-mono-code text-label-tertiary">
                  {activeSolidHex}
                </div>
              </div>
            </label>
          </div>
        </GlassSurface>
      )}
    </div>
  );
}
