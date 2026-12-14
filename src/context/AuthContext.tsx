import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { UserResponse } from '@/types';
import { authApi } from '@/services/api';
import { clearAuthToken, getAuthToken, setAuthToken } from '@/services/authStorage';
import { ApiError, registerUnauthorizedHandler } from '@/services/http';
import { revokeStoredFcmToken } from '@/hooks/useFcmNotification';
import { queryKeys } from '@/lib/queryKeys';

interface AuthContextValue {
  user: UserResponse | null;
  loading: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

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
    return consumedOAuth || Boolean(getAuthToken());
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

  const logout = useCallback(() => {
    void revokeStoredFcmToken();
    clearAuthToken();
    setHasSession(false);
    queryClient.clear();
  }, [queryClient]);

  const user = hasSession ? (meQuery.data ?? null) : null;
  const loading = hasSession && meQuery.isLoading;

  const value = useMemo(
    () => ({ user, loading, loginWithEmail, logout, refreshMe }),
    [user, loading, loginWithEmail, logout, refreshMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
