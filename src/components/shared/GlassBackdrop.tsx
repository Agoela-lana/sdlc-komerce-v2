import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';

/**
 * Global ambient backdrop rendered only in Liquid Glass modes.
 * Supports either a solid background color OR an image wallpaper (mutually exclusive),
 * defaulting to the daytime/nighttime torii reflection with an Apple HIG legibility scrim.
 */
export function GlassBackdrop() {
  const { isGlass, theme, glassBackground, glassSolidColor } = useTheme();

  if (!isGlass) return null;

  const isDark = theme === 'dark';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden select-none transition-colors duration-300"
      style={glassSolidColor ? { backgroundColor: glassSolidColor } : undefined}
    >
      {glassSolidColor ? (
        /* Subtle ambient depth sheen over solid color so frosted glass retains dimension */
        <div
          className={cn(
            'absolute -inset-4 transition-opacity duration-300 animate-glass-sheen-drift',
            isDark
              ? 'bg-[radial-gradient(ellipse_at_top_left,rgba(56,189,248,0.18),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(99,102,241,0.16),transparent_60%)]'
              : 'bg-[radial-gradient(ellipse_at_top_left,rgba(255,255,255,0.38),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(14,165,233,0.18),transparent_60%)]'
          )}
        />
      ) : (
        <>
          {glassBackground ? (
            <img
              src={glassBackground}
              alt=""
              className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500 scale-[1.02]"
            />
          ) : (
            <>
              <img
                src="/backgrounds/liquid-glass-day.jpg"
                alt=""
                className={cn(
                  'absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500 scale-[1.02]',
                  isDark ? 'opacity-0' : 'opacity-100'
                )}
              />
              <img
                src="/backgrounds/liquid-glass-night.jpg"
                alt=""
                className={cn(
                  'absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500 scale-[1.02]',
                  isDark ? 'opacity-100' : 'opacity-0'
                )}
              />
            </>
          )}
          {/* Subtle atmospheric dimming scrim per Apple HIG to keep glass panels and text crisp */}
          <div
            className={cn(
              'absolute inset-0 transition-colors duration-500',
              isDark
                ? 'bg-gradient-to-b from-[#040a18]/45 via-[#071128]/35 to-[#040a18]/55'
                : 'bg-gradient-to-b from-sky-950/20 via-sky-950/15 to-sky-950/28'
            )}
          />
        </>
      )}
    </div>
  );
}
