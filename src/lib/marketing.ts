import { getTaskDateMeta, saveTaskDateMeta, toISODateLocal } from '@/components/shared/taskDateMeta';
import { MARKETING_TASK_STATUSES } from './status';

export const DEFAULT_MARKETING_POINT_MAP: Record<string, number> = {
  icon: 1,
  header: 2,
  'cover video': 2,
  'desain artikel': 2,
  'asset lp': 2,
  carousel: 2,
  'video konten ringan': 3,
  'slide & proposal': 3,
  'hero lp': 4,
  motion: 4,
  'claude motion': 6,
  logo: 6,
  'video monolog': 6,
  dimensi: 1,
  'poster ads': 3,
  'poster organik': 2,
  'video konten ai': 2,
  'video tutorial': 1,
  'motion text': 2,
  podcast: 1,
};

export interface MarketingCategoryDefinition {
  key: string;
  label: string;
  weight: number;
}

export interface MarketingCategorySelection {
  key: string;
  label: string;
  weight: number;
  qty: number;
}

export interface MarketingTaskMeta {
  v: 1;
  isMarketing: true;
  startDate?: string | null;
  categories: MarketingCategorySelection[];
}

const MKT_META_REGEX = /\n*<!--\s*mkt_meta:(\{[\s\S]*?\})\s*-->\s*$/;
const MARKETING_STATUS_SET = new Set<string>(MARKETING_TASK_STATUSES);

const UPPERCASE_WORDS = new Set(['lp', 'ai']);

export function normalizeCategoryKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function formatCategoryLabel(key: string): string {
  return normalizeCategoryKey(key)
    .split(' ')
    .filter(Boolean)
    .map((word) =>
      UPPERCASE_WORDS.has(word) ? word.toUpperCase() : word[0].toUpperCase() + word.slice(1)
    )
    .join(' ');
}

export function buildDefaultMarketingCatalog(): MarketingCategoryDefinition[] {
  return Object.entries(DEFAULT_MARKETING_POINT_MAP).map(([key, weight]) => ({
    key,
    label: formatCategoryLabel(key),
    weight,
  }));
}

export function calculateMarketingPoints(categories: MarketingCategorySelection[]): number {
  const total = categories.reduce((sum, item) => {
    const qty = Math.max(0, Number(item.qty) || 0);
    const weight = Math.max(0, Number(item.weight) || 0);
    return sum + qty * weight;
  }, 0);
  return Math.round(total * 100) / 100;
}

export function parseMarketingMeta(rawDescription?: string | null): {
  cleanDescription: string;
  meta: MarketingTaskMeta | null;
} {
  if (!rawDescription) return { cleanDescription: '', meta: null };
  const match = rawDescription.match(MKT_META_REGEX);
  if (!match) return { cleanDescription: rawDescription, meta: null };

  const cleanDescription = rawDescription.slice(0, match.index).trimEnd();
  try {
    const parsed = JSON.parse(match[1]) as Partial<MarketingTaskMeta>;
    if (!parsed || parsed.isMarketing !== true) {
      return { cleanDescription, meta: null };
    }
    const categories: MarketingCategorySelection[] = Array.isArray(parsed.categories)
      ? parsed.categories
          .filter((c) => c && typeof c.key === 'string')
          .map((c) => ({
            key: normalizeCategoryKey(c.key),
            label: typeof c.label === 'string' && c.label.trim() ? c.label.trim() : formatCategoryLabel(c.key),
            weight: Math.max(0, Number(c.weight) || 0),
            qty: Math.max(1, Math.floor(Number(c.qty) || 1)),
          }))
      : [];
    return {
      cleanDescription,
      meta: {
        v: 1,
        isMarketing: true,
        startDate: parsed.startDate ?? null,
        categories,
      },
    };
  } catch {
    return { cleanDescription, meta: null };
  }
}

export function serializeMarketingMeta(
  cleanDescription: string,
  meta: Omit<MarketingTaskMeta, 'v' | 'isMarketing'> & { v?: 1; isMarketing?: true }
): string {
  const normalizedMeta: MarketingTaskMeta = {
    v: 1,
    isMarketing: true,
    startDate: meta.startDate ?? null,
    categories: meta.categories.map((c) => ({
      key: normalizeCategoryKey(c.key),
      label: c.label.trim() || formatCategoryLabel(c.key),
      weight: Math.max(0, Number(c.weight) || 0),
      qty: Math.max(1, Math.floor(Number(c.qty) || 1)),
    })),
  };
  const body = parseMarketingMeta(cleanDescription).cleanDescription.trim();
  const marker = `<!-- mkt_meta:${JSON.stringify(normalizedMeta)} -->`;
  return body ? `${body}\n\n${marker}` : marker;
}

export function isMarketingTask(task?: {
  status?: string | null;
  description?: string | null;
} | null): boolean {
  if (!task) return false;
  if (parseMarketingMeta(task.description).meta?.isMarketing) return true;
  const st = (task.status || '').trim().toLowerCase();
  return MARKETING_STATUS_SET.has(st);
}

export function getMarketingTaskPoints(task?: {
  total_points?: number;
  description?: string | null;
} | null): number {
  if (!task) return 0;
  const { meta } = parseMarketingMeta(task.description);
  if (meta && meta.categories.length > 0) {
    return calculateMarketingPoints(meta.categories);
  }
  return task.total_points || 0;
}

export function formatMarketingCategorySummary(
  description?: string | null,
  maxVisible = 2
): string | undefined {
  const categories = parseMarketingMeta(description).meta?.categories ?? [];
  if (categories.length === 0) return undefined;
  const head = categories
    .slice(0, maxVisible)
    .map((c) => `${c.label} ×${c.qty}`)
    .join(', ');
  return categories.length > maxVisible
    ? `${head} +${categories.length - maxVisible}`
    : head;
}

export function buildEditingStartDateMeta(task: {
  id: number;
  description?: string | null;
}): { startDate: string; description: string } {
  const today = toISODateLocal(new Date());
  const prevLocal = getTaskDateMeta(`task-${task.id}`);
  saveTaskDateMeta(`task-${task.id}`, { ...prevLocal, startDate: today });
  const { cleanDescription, meta } = parseMarketingMeta(task.description);
  const description = serializeMarketingMeta(cleanDescription, {
    startDate: today,
    categories: meta?.categories ?? [],
  });
  return { startDate: today, description };
}
