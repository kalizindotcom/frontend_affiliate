import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { clearStoredSession, getStoredSession, storeSession, type DashboardSession } from './auth';
import { apiBase } from '@/lib/api';

type LoginPayload = { username: string; password: string; otp?: string };

type AuthContextValue = {
  session: DashboardSession | null;
  ready: boolean;
  isAuthenticated: boolean;
  twoFactorEnabled: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function requestMe(token: string): Promise<{ session: DashboardSession; twoFactorEnabled: boolean }> {
  const response = await fetch(`${apiBase()}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.ok || !data?.session) throw new Error(data?.error || 'Sessão inválida');
  return { session: data.session as DashboardSession, twoFactorEnabled: Boolean(data?.security?.twoFactorEnabled) };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<DashboardSession | null>(null);
  const [ready, setReady] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  const refresh = useCallback(async () => {
    const stored = getStoredSession();
    if (!stored?.token) { setSession(null); setReady(true); return; }
    try {
      const next = await requestMe(stored.token);
      storeSession(next.session);
      setSession(next.session);
      setTwoFactorEnabled(next.twoFactorEnabled);
    } catch {
      clearStoredSession();
      setSession(null);
      setTwoFactorEnabled(false);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const login = useCallback(async ({ username, password, otp }: LoginPayload) => {
    const response = await fetch(`${apiBase()}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, otp }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.ok || !data?.session) throw new Error(data?.error || 'Falha ao entrar');
    storeSession(data.session as DashboardSession);
    setSession(data.session as DashboardSession);
    setTwoFactorEnabled(Boolean(data?.security?.twoFactorEnabled));
  }, []);

  const logout = useCallback(async () => {
    try {
      const token = getStoredSession()?.token;
      if (token) await fetch(`${apiBase()}/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => undefined);
    } finally {
      clearStoredSession();
      setSession(null);
      setTwoFactorEnabled(false);
    }
  }, []);

  const value = useMemo<AuthContextValue>(() => ({ session, ready, isAuthenticated: Boolean(session?.token), twoFactorEnabled, login, logout, refresh }), [session, ready, twoFactorEnabled, login, logout, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
