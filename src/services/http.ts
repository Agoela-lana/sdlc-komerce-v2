import type { APIResponse } from '@/types';
import { clearAuthToken, getAuthToken } from './authStorage';

function normalizeApiBaseUrl(raw?: string): string {
  const trimmed = (raw || '/api/v1').trim().replace(/\/+$/, '');
  if (!trimmed) return '/api/v1';
  if (/\/api$/i.test(trimmed)) return `${trimmed}/v1`;
  return trimmed;
}

export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL as string | undefined);

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();
let redirectingToLogin = false;

export function registerUnauthorizedHandler(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export function handleUnauthorized(): void {
  if (
    typeof window !== 'undefined' &&
    window.sessionStorage.getItem('kpi_marketing_preview_role_v1')
  ) {
    return;
  }
  clearAuthToken();
  unauthorizedListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore listener errors during auth teardown
    }
  });

  if (typeof window === 'undefined' || redirectingToLogin) return;
  const { pathname, search } = window.location;
  if (pathname.startsWith('/login') || pathname.startsWith('/public')) return;

  redirectingToLogin = true;
  const target = encodeURIComponent(`${pathname}${search}`);
  window.location.href = `/login?to=${target}`;
}

export function buildQuery(
  params?: Record<string, string | number | boolean | undefined | null>
): string {
  if (!params) return '';
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export interface RequestOptions extends RequestInit {
  rawJson?: boolean;
  skipAuth?: boolean;
}

const UPSTREAM_INTEGRATION_PREFIXES = ['/gitlab/', '/xendit/', '/monit/'];

function isUpstreamProxyPath(path: string): boolean {
  const lower = path.toLowerCase();
  return UPSTREAM_INTEGRATION_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

function sanitizeHttpErrorText(rawText: string, status: number): string {
  const trimmed = rawText.trim();
  if (!trimmed || /^<!doctype|^<html/i.test(trimmed)) {
    return `Request failed (${status})`;
  }
  return trimmed.length > 240 ? `${trimmed.slice(0, 240)}…` : trimmed;
}

export function toSafeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { rawJson, skipAuth, headers: customHeaders, ...rest } = options;
  const headers: Record<string, string> = {
    ...(customHeaders as Record<string, string>),
  };

  if (
    rest.body !== undefined &&
    rest.body !== null &&
    !(rest.body instanceof FormData) &&
    !headers['Content-Type']
  ) {
    headers['Content-Type'] = 'application/json';
  }
  if (!skipAuth) {
    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
  });

  if (res.status === 401 && !skipAuth && !isUpstreamProxyPath(path)) {
    handleUnauthorized();
  }

  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    if (!res.ok) throw new ApiError(sanitizeHttpErrorText(text, res.status), res.status);
    return text as unknown as T;
  }

  if (!res.ok) {
    const env = parsed as (APIResponse<unknown> & { message?: string }) | null;
    throw new ApiError(
      env?.meta?.message || env?.message || `Request failed (${res.status})`,
      res.status
    );
  }

  if (parsed === null || parsed === undefined) {
    return null as unknown as T;
  }

  if (rawJson) {
    return parsed as T;
  }

  const envelope = parsed as APIResponse<T>;
  return (envelope?.data ?? null) as T;
}

function extractFilename(contentDisposition: string | null, fallback: string): string {
  if (!contentDisposition) return fallback;
  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;\n]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return utf8Match[1];
    }
  }
  const plainMatch = contentDisposition.match(/filename="?([^";\n]+)"?/i);
  return plainMatch?.[1] || fallback;
}

export async function downloadBlob(
  path: string,
  fallbackFilename: string,
  options: { skipAuth?: boolean; signal?: AbortSignal } = {}
): Promise<void> {
  const headers: Record<string, string> = {};
  if (!options.skipAuth) {
    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'GET',
    headers,
    signal: options.signal,
  });

  if (res.status === 401 && !options.skipAuth && !isUpstreamProxyPath(path)) {
    handleUnauthorized();
    throw new ApiError('Unauthorized', 401);
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new ApiError(sanitizeHttpErrorText(errText, res.status), res.status);
  }

  const blob = await res.blob();
  const filename = extractFilename(res.headers.get('Content-Disposition'), fallbackFilename);
  const blobUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

export async function uploadFile<T>(
  path: string,
  formData: FormData,
  options: { skipAuth?: boolean; signal?: AbortSignal } = {}
): Promise<T> {
  return request<T>(path, {
    method: 'POST',
    body: formData,
    skipAuth: options.skipAuth,
    signal: options.signal,
  });
}

export function buildFileUrl(objectPath: string): string {
  if (!objectPath) return '';
  const trimmed = objectPath.trim();
  if (/^https?:\/\//i.test(trimmed)) return toSafeExternalUrl(trimmed) || '';
  if (trimmed.includes('..') || /[\r\n\t\\]/.test(trimmed)) return '';
  const cleaned = trimmed.replace(/^\/+/, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('files/') || cleaned.startsWith('images/')) {
    return `${API_BASE_URL}/${cleaned}`;
  }
  return `${API_BASE_URL}/files/${cleaned}`;
}
