const DASHBOARD_SESSION_KEY = 'affiliate_dashboard_session';

export type DashboardSession = {
  token: string;
  user: {
    username: string;
    role: string;
    displayName: string;
    expiresAt: number;
  };
};

export function getStoredSession(): DashboardSession | null {
  try {
    const raw = localStorage.getItem(DASHBOARD_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DashboardSession;
    if (!parsed?.token || !parsed?.user?.expiresAt) return null;
    if (Date.now() >= Number(parsed.user.expiresAt)) {
      clearStoredSession();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function storeSession(session: DashboardSession) {
  localStorage.setItem(DASHBOARD_SESSION_KEY, JSON.stringify(session));
}

export function clearStoredSession() {
  localStorage.removeItem(DASHBOARD_SESSION_KEY);
}

export function getSessionToken(): string {
  const session = getStoredSession();
  return session?.token || '';
}

export function getEnvControlToken(): string {
  return String((import.meta as any).env?.VITE_CONTROL_API_TOKEN || '').trim();
}

export function buildAuthHeaders(extra?: HeadersInit): Record<string, string> {
  const envToken = getEnvControlToken();
  const sessionToken = getSessionToken();
  const bearer = sessionToken || envToken;
  const base: Record<string, string> = {};

  if (extra && typeof extra === 'object' && !Array.isArray(extra)) {
    Object.assign(base, extra as Record<string, string>);
  }

  if (bearer && !base.Authorization) {
    base.Authorization = `Bearer ${bearer}`;
  }

  return base;
}
