import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type ThemePreference = 'system' | 'light' | 'dark' | 'glass-light' | 'glass-dark';
export type ResolvedTheme = 'light' | 'dark';

interface ThemeContextValue {
  preference: ThemePreference;
  theme: ResolvedTheme;
  isGlass: boolean;
  glassBackground: string | null;
  glassSolidColor: string | null;
  solidBgColor: string | null;
  setTheme: (mode: ThemePreference) => void;
  toggleTheme: () => void;
  setGlassBackground: (url: string | null) => void;
  setGlassSolidColor: (color: string | null) => void;
  setSolidBgColor: (color: string | null) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

// Versioned key so any previous forced 'light'/'dark' value resets cleanly to 'system'
const THEME_STORAGE_KEY = 'kpi_theme_pref_v2';
const GLASS_BG_STORAGE_KEY = 'kpi_glass_bg_v1';
const GLASS_SOLID_STORAGE_KEY = 'kpi_glass_solid_v1';
const SOLID_BG_STORAGE_KEY = 'kpi_solid_bg_v1';

interface SolidBgMap {
  light: string | null;
  dark: string | null;
}

function readStoredColorMap(key: string): SolidBgMap {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { light: null, dark: null };
    const parsed = JSON.parse(raw) as Partial<SolidBgMap>;
    return {
      light: typeof parsed.light === 'string' ? parsed.light : null,
      dark: typeof parsed.dark === 'string' ? parsed.dark : null,
    };
  } catch {
    return { light: null, dark: null };
  }
}

function getSystemTheme(): ResolvedTheme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreference] = useState<ThemePreference>(() => {
    try {
      localStorage.removeItem('kpi_theme_mode');
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (
        saved === 'light' ||
        saved === 'dark' ||
        saved === 'system' ||
        saved === 'glass-light' ||
        saved === 'glass-dark'
      ) {
        return saved;
      }
    } catch {
      // ignore storage restrictions
    }
    return 'system';
  });

  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => getSystemTheme());
  const [glassBackground, setGlassBackgroundState] = useState<string | null>(() => {
    try {
      return localStorage.getItem(GLASS_BG_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [glassSolidMap, setGlassSolidMap] = useState<SolidBgMap>(() =>
    readStoredColorMap(GLASS_SOLID_STORAGE_KEY)
  );
  const [solidBgMap, setSolidBgMap] = useState<SolidBgMap>(() =>
    readStoredColorMap(SOLID_BG_STORAGE_KEY)
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setSystemTheme(mq.matches ? 'dark' : 'light');
    sync();

    const handleChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };

    mq.addEventListener('change', handleChange);
    // Also re-check on window focus in case OS theme changed while tab/window was unfocused
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);

    return () => {
      mq.removeEventListener('change', handleChange);
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  const isGlass = preference === 'glass-light' || preference === 'glass-dark';
  const resolvedTheme: ResolvedTheme =
    preference === 'system'
      ? systemTheme
      : preference === 'glass-light'
        ? 'light'
        : preference === 'glass-dark'
          ? 'dark'
          : preference;

  const activeSolidBg = isGlass ? null : solidBgMap[resolvedTheme];
  const activeGlassSolid = isGlass ? glassSolidMap[resolvedTheme] : null;
  const activeCustomBg = isGlass ? activeGlassSolid : activeSolidBg;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', resolvedTheme === 'dark');
    root.classList.toggle('light', resolvedTheme === 'light');
    root.classList.toggle('glass', isGlass);
    root.classList.toggle('glass-light', preference === 'glass-light');
    root.classList.toggle('glass-dark', preference === 'glass-dark');
    root.classList.toggle('custom-bg-active', Boolean(activeCustomBg));
    root.dataset.theme = preference === 'system' ? 'system' : preference;

    if (activeCustomBg) {
      root.style.setProperty('--custom-bg', activeCustomBg);
    } else {
      root.style.removeProperty('--custom-bg');
    }

    if (!isGlass && activeSolidBg) {
      root.style.setProperty('--bg-canvas', activeSolidBg);
    } else {
      root.style.removeProperty('--bg-canvas');
    }

    try {
      if (preference === 'system') {
        localStorage.removeItem(THEME_STORAGE_KEY);
      } else {
        localStorage.setItem(THEME_STORAGE_KEY, preference);
      }
    } catch {
      // ignore storage restrictions
    }
  }, [resolvedTheme, preference, isGlass, activeSolidBg, activeCustomBg]);

  const runThemeTransition = useCallback((update: () => void) => {
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => unknown;
    };
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && typeof doc.startViewTransition === 'function') {
      doc.startViewTransition(update);
    } else {
      update();
    }
  }, []);

  const setTheme = useCallback(
    (mode: ThemePreference) => runThemeTransition(() => setPreference(mode)),
    [runThemeTransition]
  );
  const toggleTheme = useCallback(
    () =>
      runThemeTransition(() =>
        setPreference((prev) => {
          if (prev === 'glass-dark') return 'glass-light';
          if (prev === 'glass-light') return 'glass-dark';
          return prev === 'dark' || (prev === 'system' && resolvedTheme === 'dark') ? 'light' : 'dark';
        })
      ),
    [resolvedTheme, runThemeTransition]
  );

  const setGlassBackground = useCallback(
    (url: string | null) => {
      setGlassBackgroundState(url);
      try {
        if (url) {
          localStorage.setItem(GLASS_BG_STORAGE_KEY, url);
        } else {
          localStorage.removeItem(GLASS_BG_STORAGE_KEY);
        }
      } catch {
        // ignore storage quota errors
      }
      // Mutually exclusive: selecting an image background clears solid color for this glass mode
      if (url) {
        setGlassSolidMap((prev) => {
          if (!prev[resolvedTheme]) return prev;
          const next: SolidBgMap = { ...prev, [resolvedTheme]: null };
          try {
            if (!next.light && !next.dark) {
              localStorage.removeItem(GLASS_SOLID_STORAGE_KEY);
            } else {
              localStorage.setItem(GLASS_SOLID_STORAGE_KEY, JSON.stringify(next));
            }
          } catch {
            // ignore
          }
          return next;
        });
      }
    },
    [resolvedTheme]
  );

  const setGlassSolidColor = useCallback(
    (color: string | null) => {
      setGlassSolidMap((prev) => {
        const next: SolidBgMap = { ...prev, [resolvedTheme]: color };
        try {
          if (!next.light && !next.dark) {
            localStorage.removeItem(GLASS_SOLID_STORAGE_KEY);
          } else {
            localStorage.setItem(GLASS_SOLID_STORAGE_KEY, JSON.stringify(next));
          }
        } catch {
          // ignore storage restrictions
        }
        return next;
      });
      // Mutually exclusive: selecting a solid color clears custom image background
      if (color) {
        setGlassBackgroundState(null);
        try {
          localStorage.removeItem(GLASS_BG_STORAGE_KEY);
        } catch {
          // ignore
        }
      }
    },
    [resolvedTheme]
  );

  const setSolidBgColor = useCallback(
    (color: string | null) => {
      setSolidBgMap((prev) => {
        const next: SolidBgMap = { ...prev, [resolvedTheme]: color };
        try {
          if (!next.light && !next.dark) {
            localStorage.removeItem(SOLID_BG_STORAGE_KEY);
          } else {
            localStorage.setItem(SOLID_BG_STORAGE_KEY, JSON.stringify(next));
          }
        } catch {
          // ignore storage restrictions
        }
        return next;
      });
    },
    [resolvedTheme]
  );

  const value = useMemo(
    () => ({
      preference,
      theme: resolvedTheme,
      isGlass,
      glassBackground,
      glassSolidColor: activeGlassSolid,
      solidBgColor: activeSolidBg,
      setTheme,
      toggleTheme,
      setGlassBackground,
      setGlassSolidColor,
      setSolidBgColor,
    }),
    [
      preference,
      resolvedTheme,
      isGlass,
      glassBackground,
      activeGlassSolid,
      activeSolidBg,
      setTheme,
      toggleTheme,
      setGlassBackground,
      setGlassSolidColor,
      setSolidBgColor,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
