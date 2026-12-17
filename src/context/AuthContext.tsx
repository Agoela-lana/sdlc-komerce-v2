import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { UserResponse } from '@/types';
import { authApi } from '@/services/api';
import { clearAuthToken, getAuthToken, setAuthToken } from '@/services/authStorage';
import { ApiError, registerUnauthorizedHandler } from '@/services/http';
import { revokeStoredFcmToken } from '@/hooks/useFcmNotification';
import { queryKeys } from '@/lib/queryKeys';
import {
  isMarketingPreviewMode,
  setMarketingPreviewRole,
  type MarketingPreviewRole,
} from '@/services/api/marketingPreviewStore';
import { POV_STORAGE_KEY } from '@/components/layout/shell/navConfig';

interface AuthContextValue {
  user: UserResponse | null;
  loading: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  enterMarketingPreview: (role: MarketingPreviewRole) => Promise<void>;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEV_ROLE_OVERRIDE = import.meta.env.DEV
  ? ((import.meta.env.VITE_DEV_ROLE_OVERRIDE as string | undefined) || '').trim()
  : '';

function consumeOAuthTokenFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const oauthToken = params.get('token');
  if (!oauthToken) return false;

  setAuthToken(oauthToken);
  params.delete('token');
  const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
  window.history.replaceState({}, '', nextUrl);
  return true;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [hasSession, setHasSession] = useState<boolean>(() => {
    const consumedOAuth = consumeOAuthTokenFromUrl();
    return consumedOAuth || Boolean(getAuthToken()) || isMarketingPreviewMode();
  });

  const meQuery = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: () => authApi.me(),
    enabled: hasSession,
    retry: false,
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    return registerUnauthorizedHandler(() => {
      void revokeStoredFcmToken();
      setHasSession(false);
    });
  }, []);

  useEffect(() => {
    if (meQuery.isError && hasSession) {
      const errStatus = meQuery.error instanceof ApiError ? meQuery.error.status : 0;
      if (errStatus === 401 || errStatus === 403) {
        clearAuthToken();
        setHasSession(false);
      }
    }
  }, [meQuery.isError, meQuery.error, hasSession]);

  const refreshMe = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
    await meQuery.refetch();
  }, [meQuery, queryClient]);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login(email, password);
      setAuthToken(res.token);
      queryClient.clear();
      try {
        await queryClient.fetchQuery({
          queryKey: queryKeys.auth.me,
          queryFn: () => authApi.me(),
          staleTime: 5 * 60_000,
        });
        setHasSession(true);
      } catch (err) {
        clearAuthToken();
        setHasSession(false);
        throw err;
      }
    },
    [queryClient]
  );

  const enterMarketingPreview = useCallback(
    async (role: MarketingPreviewRole) => {
      clearAuthToken();
      setMarketingPreviewRole(role);
      try {
        window.localStorage.setItem(
          POV_STORAGE_KEY,
          role === 'Marketing Lead' ? 'lead_marketing' : 'staff_marketing'
        );
      } catch {
        // ignore storage errors
      }
      queryClient.clear();
      await queryClient.fetchQuery({
        queryKey: queryKeys.auth.me,
        queryFn: () => authApi.me(),
        staleTime: 5 * 60_000,
      });
      setHasSession(true);
    },
    [queryClient]
  );

  const logout = useCallback(() => {
    void revokeStoredFcmToken();
    clearAuthToken();
    setMarketingPreviewRole(null);
    setHasSession(false);
    queryClient.clear();
  }, [queryClient]);

  const rawUser = hasSession ? (meQuery.data ?? null) : null;
  const user = useMemo(() => {
    if (!rawUser) return null;
    if (DEV_ROLE_OVERRIDE) return { ...rawUser, role_name: DEV_ROLE_OVERRIDE };
    const normName = (rawUser.name || '').trim().toLowerCase();
    if (normName === 'aji pamungkas' || normName === 'aji prasetyo') {
      return { ...rawUser, role_name: 'Marketing Lead' };
    }
    return rawUser;
  }, [rawUser]);
  const loading = hasSession && meQuery.isLoading;

  const value = useMemo(
    () => ({ user, loading, loginWithEmail, enterMarketingPreview, logout, refreshMe }),
    [user, loading, loginWithEmail, enterMarketingPreview, logout, refreshMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
