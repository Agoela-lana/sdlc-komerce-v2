import {
  buildDefaultMarketingCatalog,
  formatCategoryLabel,
  normalizeCategoryKey,
  type MarketingCategoryDefinition,
} from '@/lib/marketing';

const CATALOG_STORAGE_KEY = 'kpi_marketing_category_catalog_v1';

function readCatalog(): MarketingCategoryDefinition[] {
  if (typeof window === 'undefined') return buildDefaultMarketingCatalog();
  try {
    const raw = window.localStorage.getItem(CATALOG_STORAGE_KEY);
    if (!raw) return buildDefaultMarketingCatalog();
    const parsed = JSON.parse(raw) as MarketingCategoryDefinition[];
    if (!Array.isArray(parsed) || parsed.length === 0) return buildDefaultMarketingCatalog();
    return parsed
      .filter((item) => item && typeof item.key === 'string' && Number(item.weight) > 0)
      .map((item) => ({
        key: normalizeCategoryKey(item.key),
        label: item.label?.trim() || formatCategoryLabel(item.key),
        weight: Math.round(Number(item.weight) * 100) / 100,
      }));
  } catch {
    return buildDefaultMarketingCatalog();
  }
}

function writeCatalog(items: MarketingCategoryDefinition[]): MarketingCategoryDefinition[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore quota errors
    }
  }
  return items;
}

/**
 * FE-only API adapter for Marketing Category & Point Map catalog.
 * Designed with async service contract matching `services/api/*` so swapping
 * to real backend endpoints in V2 requires changing only this file.
 */
export const marketingApi = {
  async listCategories(): Promise<MarketingCategoryDefinition[]> {
    return readCatalog();
  },

  async createCategory(payload: {
    name: string;
    weight: number;
  }): Promise<MarketingCategoryDefinition[]> {
    const key = normalizeCategoryKey(payload.name);
    if (!key) throw new Error('Nama category wajib diisi');
    const weight = Math.round(Number(payload.weight) * 100) / 100;
    if (!Number.isFinite(weight) || weight <= 0) {
      throw new Error('Bobot poin harus lebih dari 0');
    }
    const current = readCatalog();
    if (current.some((c) => c.key === key)) {
      throw new Error(`Category "${payload.name.trim()}" sudah ada`);
    }
    const next: MarketingCategoryDefinition[] = [
      ...current,
      { key, label: payload.name.trim(), weight },
    ];
    return writeCatalog(next);
  },

  async updateCategory(
    originalKey: string,
    payload: { name: string; weight: number }
  ): Promise<MarketingCategoryDefinition[]> {
    const prevKey = normalizeCategoryKey(originalKey);
    const nextKey = normalizeCategoryKey(payload.name);
    if (!nextKey) throw new Error('Nama category wajib diisi');
    const weight = Math.round(Number(payload.weight) * 100) / 100;
    if (!Number.isFinite(weight) || weight <= 0) {
      throw new Error('Bobot poin harus lebih dari 0');
    }
    const current = readCatalog();
    if (nextKey !== prevKey && current.some((c) => c.key === nextKey)) {
      throw new Error(`Category "${payload.name.trim()}" sudah ada`);
    }
    const next = current.map((c) =>
      c.key === prevKey ? { key: nextKey, label: payload.name.trim(), weight } : c
    );
    return writeCatalog(next);
  },

  async deleteCategory(key: string): Promise<MarketingCategoryDefinition[]> {
    const norm = normalizeCategoryKey(key);
    const current = readCatalog();
    const next = current.filter((c) => c.key !== norm);
    return writeCatalog(next);
  },

  async resetCategories(): Promise<MarketingCategoryDefinition[]> {
    return writeCatalog(buildDefaultMarketingCatalog());
  },
};
