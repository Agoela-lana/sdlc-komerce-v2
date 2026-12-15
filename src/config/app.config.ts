import type { SelectOption } from '@/components/shared/SelectField';

export const APP_CONFIG = {
  pagination: {
    defaultLimit: 100,
    performanceLimit: 50,
    logsLimit: 20,
  },
  debounceMs: {
    search: 220,
    logs: 250,
  },
  queryStaleMs: {
    short: 15_000,
    default: 60_000,
    long: 5 * 60_000,
    inboxRefetch: 60_000,
  },
  ui: {
    dropdownMaxVisibleItems: 5,
    dropdownMaxHeightClass: 'max-h-[168px]',
    popoverListMaxHeightClass: 'max-h-[176px]',
    dashboardMinVisibleStatusTabs: 4,
    dashboardDesktopMaxStatusTabs: 5,
    dashboardDesktopBreakpointPx: 760,
  },
  storageKeys: {
    tasksViewMode: 'kpi_tasks_view_mode_v1',
  },
  quarters: [1, 2, 3, 4] as const,
} as const;

export const QUARTER_OPTIONS: SelectOption<string>[] = APP_CONFIG.quarters.map((q) => ({
  value: String(q),
  label: `Q${q}`,
}));

export function buildYearOptions(centerYear: number): SelectOption<string>[] {
  return [centerYear - 1, centerYear, centerYear + 1].map((y) => ({
    value: String(y),
    label: String(y),
  }));
}

export function withAllOption<T extends string = string>(
  allLabel: string,
  options: readonly SelectOption<T>[]
): SelectOption<string>[] {
  return [{ value: '', label: allLabel }, ...options];
}

export function toProductOptions(
  products: { id: number; name: string }[],
  allLabel?: string
): SelectOption<string>[] {
  const mapped = products.map((p) => ({ value: String(p.id), label: p.name }));
  return allLabel ? [{ value: '', label: allLabel }, ...mapped] : mapped;
}
