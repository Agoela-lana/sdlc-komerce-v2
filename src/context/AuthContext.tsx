import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { UserResponse } from '../types/api';
import { authApi, DEMO_MODE_KEY, DEMO_ROLE_KEY, getToken, isDemoMode, TOKEN_KEY } from '../lib/api';

interface AuthContextValue {
  user: UserResponse | null;
  loading: boolean;
  demoMode: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  enterDemoMode: (role?: string) => Promise<void>;
  switchDemoRole: (role: string) => Promise<void>;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState<boolean>(() => isDemoMode());

  const refreshMe = useCallback(async () => {
    try {
      const me = await authApi.me();
      setUser(me);
    } catch {
      setUser(null);
      localStorage.removeItem(TOKEN_KEY);
    }
  }, []);

  useEffect(() => {
    const boot = async () => {
      // Handle OAuth callback (?token=<jwt>) from Google or ClickUp OAuth
      const params = new URLSearchParams(window.location.search);
      const oauthToken = params.get('token');
      if (oauthToken) {
        localStorage.removeItem(DEMO_MODE_KEY);
        localStorage.setItem(TOKEN_KEY, oauthToken);
        setDemoMode(false);
        params.delete('token');
        const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
        window.history.replaceState({}, '', nextUrl);
      }

      if (isDemoMode() || getToken()) {
        await refreshMe();
      }
      setLoading(false);
    };
    boot();
  }, [refreshMe]);

  const loginWithEmail = async (email: string, password: string) => {
    localStorage.removeItem(DEMO_MODE_KEY);
    setDemoMode(false);
    const res = await authApi.login(email, password);
    localStorage.setItem(TOKEN_KEY, res.token);
    await refreshMe();
  };

  const enterDemoMode = async (role = 'Lead') => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.setItem(DEMO_MODE_KEY, 'true');
    localStorage.setItem(DEMO_ROLE_KEY, role);
    setDemoMode(true);
    await refreshMe();
  };

  const switchDemoRole = async (role: string) => {
    localStorage.setItem(DEMO_ROLE_KEY, role);
    await refreshMe();
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(DEMO_MODE_KEY);
    localStorage.removeItem(DEMO_ROLE_KEY);
    setDemoMode(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, demoMode, loginWithEmail, enterDemoMode, switchDemoRole, logout, refreshMe }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
