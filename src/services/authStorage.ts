export const AUTH_COOKIE_NAME = 'accessToken';
export const LEGACY_TOKEN_KEY = 'kpi_auth_token';

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days (matches backend JWT expiry)

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const raw of parts) {
    const entry = raw.trim();
    if (entry.startsWith(prefix)) {
      const value = entry.slice(prefix.length);
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return null;
}

function writeCookie(name: string, value: string, maxAgeSeconds: number): void {
  if (typeof document === 'undefined') return;
  const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax${secureFlag}`;
}

export function getAuthToken(): string | null {
  const cookieToken = readCookie(AUTH_COOKIE_NAME);
  if (cookieToken) return cookieToken;

  // One-time migration from legacy localStorage token to cookie
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem('kpi_demo_mode');
    localStorage.removeItem('kpi_demo_role');
    const legacyToken = localStorage.getItem(LEGACY_TOKEN_KEY);
    if (legacyToken) {
      setAuthToken(legacyToken);
      localStorage.removeItem(LEGACY_TOKEN_KEY);
      return legacyToken;
    }
  }
  return null;
}

export function setAuthToken(token: string): void {
  writeCookie(AUTH_COOKIE_NAME, token, COOKIE_MAX_AGE_SECONDS);
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.removeItem('kpi_demo_mode');
    localStorage.removeItem('kpi_demo_role');
  }
}

export function clearAuthToken(): void {
  writeCookie(AUTH_COOKIE_NAME, '', 0);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(LEGACY_TOKEN_KEY);
      localStorage.removeItem('kpi_demo_mode');
      localStorage.removeItem('kpi_demo_role');
      localStorage.removeItem('kpi_dashboard_pov');
      localStorage.removeItem('kpi_task_dates_meta_v1');
      localStorage.removeItem('kpi_tasks_view_mode');
    } catch {
      // ignore storage restrictions
    }
  }
}

export function getSafeRedirectTarget(rawTo?: string | null): string {
  if (!rawTo) return '/';
  const trimmed = rawTo.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    trimmed.startsWith('/login') ||
    /[\r\n\t\\]/.test(trimmed)
  ) {
    return '/';
  }
  if (typeof window !== 'undefined') {
    try {
      const parsed = new URL(trimmed, window.location.origin);
      if (parsed.origin !== window.location.origin) return '/';
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
      return '/';
    }
  }
  return trimmed;
}
