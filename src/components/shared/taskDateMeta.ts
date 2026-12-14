export interface TaskRecurringConfig {
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly';
  trigger: 'on_complete' | 'on_schedule' | 'when_done';
  createNewTask: boolean;
  recurForever: boolean;
  updateStatus: boolean;
  targetStatus: string;
  syncToDueDate: boolean;
}

export interface TaskDateMeta {
  startDate: string | null;
  recurring: TaskRecurringConfig | null;
}

export const DEFAULT_RECURRING: TaskRecurringConfig = {
  enabled: false,
  frequency: 'weekly',
  trigger: 'on_complete',
  createNewTask: false,
  recurForever: true,
  updateStatus: true,
  targetStatus: 'backlog',
  syncToDueDate: false,
};

const DATE_META_STORAGE_KEY = 'kpi_task_dates_meta_v1';
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const EMPTY_DATE_META: TaskDateMeta = { startDate: null, recurring: null };
let cachedDateMetaMap: Record<string, TaskDateMeta> | null = null;
let storageListenerAttached = false;

function readDateMetaMap(): Record<string, TaskDateMeta> {
  if (typeof window === 'undefined') return {};
  if (cachedDateMetaMap) return cachedDateMetaMap;
  if (!storageListenerAttached) {
    storageListenerAttached = true;
    window.addEventListener('storage', (e) => {
      if (e.key === DATE_META_STORAGE_KEY || e.key === null) {
        cachedDateMetaMap = null;
      }
    });
  }
  try {
    const raw = window.localStorage.getItem(DATE_META_STORAGE_KEY);
    cachedDateMetaMap = raw ? (JSON.parse(raw) as Record<string, TaskDateMeta>) : {};
  } catch {
    cachedDateMetaMap = {};
  }
  return cachedDateMetaMap;
}

export function getTaskDateMeta(entityKey: string): TaskDateMeta {
  if (typeof window === 'undefined') return EMPTY_DATE_META;
  return readDateMetaMap()[entityKey] || EMPTY_DATE_META;
}

export function saveTaskDateMeta(entityKey: string, next: TaskDateMeta): void {
  if (typeof window === 'undefined') return;
  try {
    const map = { ...readDateMetaMap(), [entityKey]: next };
    cachedDateMetaMap = map;
    window.localStorage.setItem(DATE_META_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function toISODateLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISODateLocal(iso?: string | null): Date | null {
  if (!iso) return null;
  const clean = iso.slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function addDaysLocal(base: Date, days: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

export function formatDayMonthShort(iso?: string | null): string {
  const d = parseISODateLocal(iso);
  if (!d) return '';
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

export function isRecurringHit(
  date: Date,
  anchorDate: Date,
  config: TaskRecurringConfig | null | undefined
): boolean {
  if (!config) return false;
  const diffDays = Math.round((date.getTime() - anchorDate.getTime()) / 86400000);
  if (diffDays <= 0) return false;
  switch (config.frequency) {
    case 'daily':
      return true;
    case 'weekly':
      return diffDays % 7 === 0;
    case 'biweekly':
      return diffDays % 14 === 0;
    case 'monthly':
      return date.getDate() === anchorDate.getDate();
    case 'yearly':
      return date.getDate() === anchorDate.getDate() && date.getMonth() === anchorDate.getMonth();
    default:
      return false;
  }
}
