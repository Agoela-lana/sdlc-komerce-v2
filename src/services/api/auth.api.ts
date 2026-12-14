import type { LoginResponse, UserResponse } from '@/types';
import { API_BASE_URL, request } from '@/services/http';

export const authApi = {
  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password }),
    }),

  me: async (signal?: AbortSignal): Promise<UserResponse> => {
    const user = await request<UserResponse>('/auth/me', { signal });
    return { ...user, role_name: user.role_name ?? '' };
  },

  googleLoginUrl: `${API_BASE_URL}/auth/google/login`,
};
