import type {
  ProductResponse,
  ProductStatusResponse,
  RoleResponse,
  UserResponse,
} from '@/types';
import { buildQuery, request } from '@/services/http';
import { asArray } from './normalizers';
import { isMarketingPreviewMode, marketingPreviewStore } from './marketingPreviewStore';

export const productApi = {
  list: async (signal?: AbortSignal): Promise<ProductResponse[]> =>
    isMarketingPreviewMode()
      ? marketingPreviewStore.listProducts()
      : asArray(await request<ProductResponse[] | null>('/products', { signal })),

  listPublic: async (signal?: AbortSignal): Promise<ProductResponse[]> => {
    const res = await request<ProductResponse[] | { items?: ProductResponse[] } | null>(
      '/public/products',
      { skipAuth: true, signal }
    );
    if (Array.isArray(res)) return res;
    return asArray(res?.items);
  },

  create: async (payload: { name: string; logo?: string }) =>
    request<null>('/products', { method: 'POST', body: JSON.stringify(payload) }),

  update: async (id: number, payload: { name: string; logo?: string }) =>
    request<null>(`/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  delete: async (id: number) => request<null>(`/products/${id}`, { method: 'DELETE' }),

  get: async (id: number, signal?: AbortSignal): Promise<ProductResponse> =>
    request<ProductResponse>(`/products/${id}`, { signal }),

  getDefaultWatchers: async (productId: number, signal?: AbortSignal): Promise<number[]> => {
    const res = await request<
      { watcher_ids?: number[] } | (number | { id: number })[] | null
    >(`/products/${productId}/default-watchers`, { signal });
    if (Array.isArray(res)) {
      return res
        .map((item) => (typeof item === 'number' ? item : item?.id))
        .filter((id): id is number => typeof id === 'number' && !Number.isNaN(id));
    }
    return asArray(res?.watcher_ids);
  },

  updateDefaultWatchers: async (productId: number, watcher_ids: number[]) =>
    request<null>(`/products/${productId}/default-watchers`, {
      method: 'PUT',
      body: JSON.stringify({ watcher_ids }),
    }),

  getStatuses: async (
    productId: number,
    signal?: AbortSignal
  ): Promise<ProductStatusResponse[]> =>
    asArray(
      await request<ProductStatusResponse[] | null>(`/products/${productId}/statuses`, { signal })
    ),

  replaceStatuses: async (
    productId: number,
    statuses: { id?: number | null; name: string; color: string; icon: string; is_default: boolean }[]
  ) =>
    request<null>(`/products/${productId}/statuses`, {
      method: 'PUT',
      body: JSON.stringify({ statuses }),
    }),
};

export const userApi = {
  list: async (
    role?: string,
    signal?: AbortSignal,
    limit?: number
  ): Promise<UserResponse[]> =>
    isMarketingPreviewMode()
      ? marketingPreviewStore.listUsers()
      : asArray(
          await request<UserResponse[] | null>(`/users${buildQuery({ role, limit })}`, { signal })
        ).map((u) => ({ ...u, role_name: u.role_name ?? '' })),

  create: async (payload: {
    name: string;
    email: string;
    role_id?: number | null;
    komerce_id?: number;
  }) => request<UserResponse>('/users', { method: 'POST', body: JSON.stringify(payload) }),

  updateRole: async (id: number, role_id: number | null) =>
    request<null>(`/users/${id}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role_id }),
    }),

  updateTargetPoint: async (id: number, target_point: number) =>
    request<null>(`/users/${id}/target-point`, {
      method: 'PUT',
      body: JSON.stringify({ target_point }),
    }),

  generateApiKey: async (id: number): Promise<{ api_key: string }> =>
    request<{ api_key: string }>(`/users/${id}/api-key`, { method: 'PUT' }),

  updateGitlabToken: async (id: number, gitlab_token: string) =>
    request<null>(`/users/${id}/gitlab-token`, {
      method: 'PUT',
      body: JSON.stringify({ gitlab_token }),
    }),

  get: async (id: number, signal?: AbortSignal): Promise<UserResponse> => {
    const u = await request<UserResponse>(`/users/${id}`, { signal });
    return { ...u, role_name: u.role_name ?? '' };
  },

  updateEmail: async (id: number, email: string) =>
    request<null>(`/users/${id}/email`, {
      method: 'PUT',
      body: JSON.stringify({ email }),
    }),

  listKomerceUsers: async (
    search?: string,
    signal?: AbortSignal
  ): Promise<{ id: number; name: string; fullname: string; email: string }[]> => {
    const raw = asArray(
      await request<{ id: number; fullname?: string; name?: string; email: string }[] | null>(
        '/users/komerce-users',
        { signal }
      )
    );
    const mapped = raw.map((u) => ({
      id: u.id,
      name: u.fullname || u.name || u.email,
      fullname: u.fullname || u.name || u.email,
      email: u.email,
    }));
    const q = (search || '').trim().toLowerCase();
    return q
      ? mapped.filter((r) => r.fullname.toLowerCase().includes(q) || r.email.toLowerCase().includes(q))
      : mapped;
  },

  connectKomerce: async (id: number, komerce_id: number) =>
    request<null>(`/users/${id}/connect-komerce`, {
      method: 'PUT',
      body: JSON.stringify({ komerce_id }),
    }),

  delete: async (id: number) => request<null>(`/users/${id}`, { method: 'DELETE' }),
};

export const roleApi = {
  list: async (signal?: AbortSignal): Promise<RoleResponse[]> =>
    asArray(await request<RoleResponse[] | null>('/roles', { signal })),

  create: async (payload: { name: string; description: string }) =>
    request<null>('/roles', { method: 'POST', body: JSON.stringify(payload) }),

  update: async (id: number, payload: { name: string; description: string }) =>
    request<null>(`/roles/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  delete: async (id: number) => request<null>(`/roles/${id}`, { method: 'DELETE' }),
};
