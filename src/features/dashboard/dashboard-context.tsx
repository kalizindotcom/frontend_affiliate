import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { buildAuthHeaders } from "@/features/auth/auth";
import { getControlApiBase } from "@/lib/api";

const API_BASE = getControlApiBase();

type PeriodKey = "24h" | "7d" | "30d";
type ServiceKey = "all" | "dashboard" | "bot-gateway" | "worker" | "affiliate-api";
type Severity = "critical" | "warning" | "info";

export type OfferLike = {
  id: string;
  title?: string | null;
  originalUrl?: string | null;
  affiliateFinalLink?: string | null;
  affiliateUrl?: string | null;
  affiliateNewLinkValue?: string | null;
  platform?: string | null;
  status?: string | null;
  sourceGroupName?: string | null;
  destinationGroupName?: string | null;
  createdAt?: any;
  updatedAt?: any;
  retryAttempts?: number;
  retryCount?: number;
  automationStage?: string | null;
  automationError?: string | null;
  queueState?: string | null;
  [key: string]: any;
};

type OverviewPayload = {
  ok?: boolean;
  session?: any;
  runtime?: any;
  health?: any;
  stats?: any;
  logs?: any[];
};

export type DashboardAlert = {
  id: string;
  severity: Severity;
  service: ServiceKey;
  title: string;
  description: string;
  route?: string;
  createdAt: number;
  count?: number;
};

type GlobalFilters = {
  search: string;
  service: ServiceKey;
  platform: string;
  status: string;
  period: PeriodKey;
};

type DashboardContextValue = {
  overview: OverviewPayload | null;
  captured: OfferLike[];
  pending: OfferLike[];
  loading: boolean;
  lastUpdatedAt: number | null;
  filters: GlobalFilters;
  setSearch: (value: string) => void;
  setService: (value: ServiceKey) => void;
  setPlatform: (value: string) => void;
  setStatus: (value: string) => void;
  setPeriod: (value: PeriodKey) => void;
  clearFilters: () => void;
  refresh: () => Promise<void>;
  syncNow: () => Promise<void>;
  syncingNow: boolean;
  alerts: DashboardAlert[];
  unreadCount: number;
  readAlertIds: string[];
  markAllAlertsRead: () => void;
  clearReadAlerts: () => void;
  activeFilterChips: string[];
  platformOptions: string[];
  statusOptions: string[];
  filteredCaptured: OfferLike[];
  filteredPending: OfferLike[];
};

const DEFAULT_FILTERS: GlobalFilters = {
  search: "",
  service: "all",
  platform: "all",
  status: "all",
  period: "7d",
};

const FILTERS_KEY = "affiliate_hunter_dashboard_filters_v2";
const ALERTS_KEY = "affiliate_hunter_read_alerts_v1";

const DashboardContext = createContext<DashboardContextValue | null>(null);

function safeParse<T>(raw: string | null, fallback: T): T {
  try {
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function ts(input: any): number {
  if (!input) return 0;
  if (typeof input === "number") return input;
  if (typeof input === "string") {
    const parsed = Date.parse(input);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof input === "object") {
    if (typeof input.seconds === "number") return input.seconds * 1000;
    if (typeof input._seconds === "number") return input._seconds * 1000;
  }
  return 0;
}

function inferPlatform(input?: string | null, fallback?: string | null) {
  const raw = `${fallback || ""} ${input || ""}`.toLowerCase();
  if (raw.includes("mercado") || raw.includes("meli.la") || raw.includes("mercadolivre")) return "Mercado Livre";
  if (raw.includes("amazon")) return "Amazon";
  if (raw.includes("shopee")) return "Shopee";
  if (raw.includes("magalu")) return "Magalu";
  if (raw.includes("aliexpress") || raw.includes("ali express")) return "AliExpress";
  return fallback || "Outros";
}

function normalizeStatus(value?: string | null) {
  const raw = String(value || "").trim().toLowerCase();
  if (!raw) return "captured";
  if (raw === "waiting_affiliate") return "captured";
  return raw;
}

function withinPeriod(item: OfferLike, period: PeriodKey) {
  const stamp = ts(item.updatedAt) || ts(item.createdAt);
  if (!stamp) return true;
  const now = Date.now();
  const delta = now - stamp;
  if (period === "24h") return delta <= 24 * 60 * 60 * 1000;
  if (period === "7d") return delta <= 7 * 24 * 60 * 60 * 1000;
  return delta <= 30 * 24 * 60 * 60 * 1000;
}

function matchesOffer(item: OfferLike, filters: GlobalFilters) {
  const search = filters.search.trim().toLowerCase();
  const platform = inferPlatform(item.originalUrl, item.platform);
  const status = normalizeStatus(item.status || item.queueState);
  const blob = [
    item.id,
    item.title,
    item.originalUrl,
    item.affiliateFinalLink,
    item.affiliateUrl,
    item.affiliateNewLinkValue,
    item.sourceGroupName,
    item.destinationGroupName,
    item.automationStage,
    item.automationError,
    platform,
    status,
  ].join(" ").toLowerCase();

  if (search && !blob.includes(search)) return false;
  if (filters.platform !== "all" && platform !== filters.platform) return false;
  if (filters.status !== "all" && status !== filters.status) return false;
  return withinPeriod(item, filters.period);
}

async function fetchJson(path: string, init?: RequestInit) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...buildAuthHeaders(),
      ...(init?.headers || {}),
    },
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};
  if (!response.ok) throw new Error(data?.error || data?.message || `Erro ${response.status}`);
  return data;
}

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [captured, setCaptured] = useState<OfferLike[]>([]);
  const [pending, setPending] = useState<OfferLike[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
  const [filters, setFilters] = useState<GlobalFilters>(() => (typeof window === "undefined" ? DEFAULT_FILTERS : { ...DEFAULT_FILTERS, ...safeParse(window.localStorage.getItem(FILTERS_KEY), DEFAULT_FILTERS) }));
  const [readAlertIds, setReadAlertIds] = useState<string[]>(() => (typeof window === "undefined" ? [] : safeParse(window.localStorage.getItem(ALERTS_KEY), [] as string[])));
  const [syncingNow, setSyncingNow] = useState(false);

  const refreshOverview = useCallback(async () => {
    try {
      const overviewData = await fetchJson("/sessions/overview");
      setOverview(overviewData || null);
      setLastUpdatedAt(Date.now());
    } catch (error) {
      console.error(error);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading((prev) => (prev ? prev : false));
    try {
      const [overviewData, capturedData, pendingData] = await Promise.all([
        fetchJson("/sessions/overview"),
        fetchJson("/offers/captured?limit=80"),
        fetchJson("/offers/pending?limit=40"),
      ]);
      setOverview(overviewData || null);
      setCaptured(Array.isArray(capturedData?.items) ? capturedData.items : Array.isArray(capturedData?.offers) ? capturedData.offers : Array.isArray(capturedData) ? capturedData : []);
      setPending(Array.isArray(pendingData?.items) ? pendingData.items : Array.isArray(pendingData) ? pendingData : []);
      setLastUpdatedAt(Date.now());
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = window.setInterval(() => refreshOverview(), 60000);
    return () => window.clearInterval(id);
  }, [refresh, refreshOverview]);

  useEffect(() => {
    window.localStorage.setItem(FILTERS_KEY, JSON.stringify(filters));
  }, [filters]);

  useEffect(() => {
    window.localStorage.setItem(ALERTS_KEY, JSON.stringify(readAlertIds));
  }, [readAlertIds]);

  const syncNow = useCallback(async () => {
    setSyncingNow(true);
    try {
      const payload = await fetchJson("/system/sync-now", { method: "POST" });
      if (payload?.overview) setOverview(payload.overview || null);
      await refresh();
    } catch (error) {
      console.error(error);
    } finally {
      setSyncingNow(false);
    }
  }, [refresh]);

  const filteredCaptured = useMemo(() => captured.filter((item) => matchesOffer(item, filters)), [captured, filters]);
  const filteredPending = useMemo(() => pending.filter((item) => matchesOffer(item, filters)), [pending, filters]);

  const platformOptions = useMemo(() => ["all", ...Array.from(new Set([...captured, ...pending].map((item) => inferPlatform(item.originalUrl, item.platform)).filter(Boolean))).sort((a, b) => a.localeCompare(b))], [captured, pending]);
  const statusOptions = useMemo(() => ["all", ...Array.from(new Set([...captured, ...pending].map((item) => normalizeStatus(item.status || item.queueState)).filter(Boolean))).sort((a, b) => a.localeCompare(b))], [captured, pending]);

  const alerts = useMemo<DashboardAlert[]>(() => {
    const out: DashboardAlert[] = [];
    const runtime = overview?.runtime || {};
    const health = overview?.health || {};
    const stats = overview?.stats || {};
    const now = Date.now();

    if (runtime?.connectionStatus !== "connected") {
      out.push({ id: "session_disconnected", severity: "critical", service: "bot-gateway", title: "Sessão WhatsApp desconectada", description: "O bot não está conectado. Verifique QR, sessão atual e heartbeat.", route: "/sessions", createdAt: now });
    }
    if (runtime?.qrText) {
      out.push({ id: "session_qr_pending", severity: "warning", service: "bot-gateway", title: "QR pendente para reconectar", description: "Existe QR aberto aguardando leitura. Isso costuma bloquear recebimento e envio.", route: "/sessions", createdAt: now - 1000 });
    }
    if (health && health.canSendMessages === false) {
      out.push({ id: "send_blocked", severity: "critical", service: "bot-gateway", title: "Envio bloqueado na sessão", description: "A sessão atual não está apta a enviar mensagens. Confira autenticação e estado do socket.", route: "/sessions", createdAt: now - 2000 });
    }
    if (Number(stats?.offersErrorCount || 0) > 0) {
      out.push({ id: "offers_error", severity: "warning", service: "worker", title: "Ofertas com falha no pipeline", description: `${stats.offersErrorCount} oferta(s) caíram em erro e merecem revisão.`, route: "/pending", createdAt: now - 3000, count: Number(stats.offersErrorCount || 0) });
    }
    if (Number(stats?.offersQueuedCount || 0) >= 10) {
      out.push({ id: "queue_high", severity: "warning", service: "worker", title: "Fila automática carregada", description: `${stats.offersQueuedCount} itens aguardando processamento/envio.`, route: "/pending", createdAt: now - 4000, count: Number(stats.offersQueuedCount || 0) });
    }
    const retryHeavy = pending.filter((item) => Number(item.retryAttempts ?? item.retryCount ?? 0) >= 2).length;
    if (retryHeavy > 0) {
      out.push({ id: "retry_heavy", severity: retryHeavy >= 5 ? "critical" : "warning", service: "affiliate-api", title: "Retries altos na automação", description: `${retryHeavy} item(ns) já passaram por pelo menos duas tentativas automáticas.`, route: "/pending", createdAt: now - 5000, count: retryHeavy });
    }
    const automationErrors = pending.filter((item) => item.automationError).length;
    if (automationErrors > 0) {
      out.push({ id: "automation_errors", severity: "warning", service: "affiliate-api", title: "Falhas recentes na afiliação", description: `${automationErrors} item(ns) têm erro de automação salvo na fila.`, route: "/pending", createdAt: now - 6000, count: automationErrors });
    }
    if (Number(runtime?.reconnectCount || 0) >= 3) {
      out.push({ id: "reconnects_high", severity: "info", service: "bot-gateway", title: "Sessão reconectou várias vezes", description: `Foram detectadas ${runtime.reconnectCount} reconexões nesta sessão.`, route: "/sessions", createdAt: now - 7000, count: Number(runtime.reconnectCount || 0) });
    }
    if ((overview?.logs || []).length) {
      const warningLogs = (overview?.logs || []).filter((entry: any) => {
        const text = JSON.stringify(entry).toLowerCase();
        return text.includes("error") || text.includes("fail") || text.includes("retry");
      }).length;
      if (warningLogs > 0) {
        out.push({ id: "session_events_warning", severity: "info", service: "dashboard", title: "Eventos operacionais recentes", description: `${warningLogs} eventos chamaram atenção nos logs recentes da sessão.`, route: "/console", createdAt: now - 8000, count: warningLogs });
      }
    }
    return out.sort((a, b) => b.createdAt - a.createdAt);
  }, [overview, pending]);

  const unreadCount = useMemo(() => alerts.filter((item) => !readAlertIds.includes(item.id)).length, [alerts, readAlertIds]);

  const activeFilterChips = useMemo(() => {
    const chips: string[] = [];
    if (filters.search) chips.push(`Busca: ${filters.search}`);
    if (filters.service !== "all") chips.push(`Serviço: ${filters.service}`);
    if (filters.platform !== "all") chips.push(`Plataforma: ${filters.platform}`);
    if (filters.status !== "all") chips.push(`Status: ${filters.status}`);
    if (filters.period !== "7d") chips.push(`Janela: ${filters.period}`);
    return chips;
  }, [filters]);

  const value = useMemo<DashboardContextValue>(() => ({
    overview,
    captured,
    pending,
    loading,
    lastUpdatedAt,
    filters,
    setSearch: (value) => setFilters((prev) => ({ ...prev, search: value })),
    setService: (value) => setFilters((prev) => ({ ...prev, service: value })),
    setPlatform: (value) => setFilters((prev) => ({ ...prev, platform: value })),
    setStatus: (value) => setFilters((prev) => ({ ...prev, status: value })),
    setPeriod: (value) => setFilters((prev) => ({ ...prev, period: value })),
    clearFilters: () => setFilters(DEFAULT_FILTERS),
    refresh,
    syncNow,
    syncingNow,
    alerts,
    unreadCount,
    readAlertIds,
    markAllAlertsRead: () => setReadAlertIds(alerts.map((item) => item.id)),
    clearReadAlerts: () => setReadAlertIds([]),
    activeFilterChips,
    platformOptions,
    statusOptions,
    filteredCaptured,
    filteredPending,
  }), [overview, captured, pending, loading, lastUpdatedAt, filters, refresh, syncNow, syncingNow, alerts, unreadCount, readAlertIds, activeFilterChips, platformOptions, statusOptions, filteredCaptured, filteredPending]);

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboardState() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboardState must be used inside DashboardProvider");
  return ctx;
}

export function getPlatformLabel(value: string) {
  return value === "all" ? "Todas as plataformas" : value;
}

export function getStatusLabel(value: string) {
  return value === "all" ? "Todos os status" : value;
}
