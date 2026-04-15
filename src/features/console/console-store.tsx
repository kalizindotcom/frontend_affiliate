import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing, ChevronDown, ChevronUp, ExternalLink, EyeOff, Minimize2, MonitorCog, Pause, Play, Search, Trash2 } from "lucide-react";

export type ConsoleLevel = "debug" | "info" | "success" | "warning" | "error";
export type ConsoleCategory = "system" | "network" | "offers" | "automation" | "queue" | "groups" | "sessions" | "administrators" | "ui" | "other";

export type ConsoleEntry = {
  id: string;
  at: number;
  level: ConsoleLevel;
  category: ConsoleCategory;
  title: string;
  message?: string;
  source?: string;
  tags?: string[];
  meta?: Record<string, unknown>;
};

type ConsoleSettings = {
  floatingEnabled: boolean;
  floatingOpen: boolean;
  autoScroll: boolean;
  maxLines: number;
};

type ConsoleContextValue = {
  logs: ConsoleEntry[];
  settings: ConsoleSettings;
  addLog: (entry: Omit<ConsoleEntry, "id" | "at"> & { at?: number; id?: string }) => void;
  clearLogs: () => void;
  setFloatingEnabled: (enabled: boolean) => void;
  setFloatingOpen: (open: boolean) => void;
  setAutoScroll: (enabled: boolean) => void;
  setMaxLines: (value: number) => void;
};

const ConsoleContext = createContext<ConsoleContextValue | null>(null);

const STORAGE_KEY = "affiliate_hunter_console_state_v1";
const DEFAULT_SETTINGS: ConsoleSettings = {
  floatingEnabled: false,
  floatingOpen: false,
  autoScroll: true,
  maxLines: 200,
};

function entryId() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function safeJsonParse<T>(raw: string | null, fallback: T): T {
  try {
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function classifyCategory(url: string): ConsoleCategory {
  const value = url.toLowerCase();
  if (value.includes("affiliate") || value.includes("cookie") || value.includes("automation")) return "automation";
  if (value.includes("offer") || value.includes("captured") || value.includes("pending")) return "offers";
  if (value.includes("group")) return "groups";
  if (value.includes("session") || value.includes("qr")) return "sessions";
  if (value.includes("admin")) return "administrators";
  if (value.includes("queue") || value.includes("retry")) return "queue";
  return "network";
}

function buildFriendlyFetchTitle(method: string, url: string, status?: number) {
  const pathname = (() => {
    try {
      return new URL(url, window.location.origin).pathname;
    } catch {
      return url;
    }
  })();

  if (pathname.includes("offers") && method === "GET") return status && status >= 400 ? "Falha ao carregar ofertas" : "Ofertas carregadas";
  if (pathname.includes("groups") && method === "GET") return status && status >= 400 ? "Falha ao carregar grupos" : "Grupos sincronizados";
  if (pathname.includes("automation") || pathname.includes("affiliate")) return status && status >= 400 ? "Automação retornou erro" : "Automação respondeu";
  if (pathname.includes("session")) return status && status >= 400 ? "Sessão retornou falha" : "Sessão consultada";
  if (method !== "GET") return status && status >= 400 ? `${method} com falha` : `${method} concluído`;
  return status && status >= 400 ? "Requisição com falha" : "Requisição concluída";
}

function formatUrl(url: string) {
  try {
    const parsed = new URL(url, window.location.origin);
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return url;
  }
}

export function useConsoleLogs() {
  const ctx = useContext(ConsoleContext);
  if (!ctx) throw new Error("useConsoleLogs must be used inside ConsoleProvider");
  return ctx;
}

export function ConsoleProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const persisted = typeof window !== "undefined" ? safeJsonParse<{ logs: ConsoleEntry[]; settings: ConsoleSettings }>(window.localStorage.getItem(STORAGE_KEY), { logs: [], settings: DEFAULT_SETTINGS }) : { logs: [], settings: DEFAULT_SETTINGS };
  const [logs, setLogs] = useState<ConsoleEntry[]>(persisted.logs || []);
  const [settings, setSettings] = useState<ConsoleSettings>({ ...DEFAULT_SETTINGS, ...(persisted.settings || {}) });
  const logsRef = useRef<ConsoleEntry[]>(persisted.logs || []);
  const originalFetchRef = useRef<typeof window.fetch | null>(null);
  const lastRouteRef = useRef<string>("");

  const addLog = useCallback((entry: Omit<ConsoleEntry, "id" | "at"> & { at?: number; id?: string }) => {
    const finalEntry: ConsoleEntry = {
      id: entry.id || entryId(),
      at: entry.at || Date.now(),
      level: entry.level,
      category: entry.category,
      title: entry.title,
      message: entry.message,
      source: entry.source,
      tags: entry.tags,
      meta: entry.meta,
    };

    setLogs((current) => {
      const next = [...current, finalEntry];
      const trimmed = next.slice(-Math.max(50, settings.maxLines));
      logsRef.current = trimmed;
      return trimmed;
    });
  }, [settings.maxLines]);

  const clearLogs = useCallback(() => {
    logsRef.current = [];
    setLogs([]);
  }, []);

  const setFloatingEnabled = useCallback((enabled: boolean) => {
    setSettings((current) => ({ ...current, floatingEnabled: enabled, floatingOpen: enabled ? current.floatingOpen : false }));
  }, []);

  const setFloatingOpen = useCallback((open: boolean) => {
    setSettings((current) => ({ ...current, floatingOpen: current.floatingEnabled ? open : false }));
  }, []);

  const setAutoScroll = useCallback((enabled: boolean) => {
    setSettings((current) => ({ ...current, autoScroll: enabled }));
  }, []);

  const setMaxLines = useCallback((value: number) => {
    setSettings((current) => ({ ...current, maxLines: Math.min(500, Math.max(50, Math.round(value || 200))) }));
  }, []);

  useEffect(() => {
    logsRef.current = logs;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ logs, settings }));
  }, [logs, settings]);


  useEffect(() => {
    const onOnline = () => addLog({ level: "success", category: "system", title: "Conexão restaurada", message: "A dashboard voltou a ficar online.", source: "window" });
    const onOffline = () => addLog({ level: "warning", category: "system", title: "Conexão perdida", message: "A dashboard detectou que o navegador ficou offline.", source: "window" });
    const onError = (event: ErrorEvent) => addLog({ level: "error", category: "system", title: "Erro de runtime no navegador", message: event.message || "Erro inesperado na interface.", source: event.filename || "window", meta: { line: event.lineno, column: event.colno } });
    const onUnhandled = (event: PromiseRejectionEvent) => addLog({ level: "error", category: "system", title: "Promise rejeitada sem tratamento", message: String(event.reason || "Falha assíncrona não tratada."), source: "window.promise" });
    const onVisibility = () => addLog({ level: "debug", category: "ui", title: document.hidden ? "Dashboard em segundo plano" : "Dashboard em foco", message: document.hidden ? "A aba foi minimizada ou perdeu foco." : "A aba voltou ao foco.", source: "document" });

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onUnhandled);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandled);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [addLog]);

  useEffect(() => {
    if (originalFetchRef.current) return;
    originalFetchRef.current = window.fetch.bind(window);

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const method = (init?.method || "GET").toUpperCase();
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      const startedAt = performance.now();
      addLog({
        level: "debug",
        category: classifyCategory(url),
        title: `${method} iniciado`,
        message: formatUrl(url),
        source: "fetch",
        tags: [method],
      });

      try {
        const response = await originalFetchRef.current!(input, init);
        const duration = Math.round(performance.now() - startedAt);
        addLog({
          level: response.ok ? "success" : response.status >= 500 ? "error" : "warning",
          category: classifyCategory(url),
          title: buildFriendlyFetchTitle(method, url, response.status),
          message: `${formatUrl(url)} · ${response.status} · ${duration}ms`,
          source: "fetch",
          tags: [method, String(response.status)],
          meta: { status: response.status, ok: response.ok, durationMs: duration },
        });
        return response;
      } catch (error: unknown) {
        const duration = Math.round(performance.now() - startedAt);
        addLog({
          level: "error",
          category: classifyCategory(url),
          title: "Falha de rede na dashboard",
          message: `${formatUrl(url)} · ${error instanceof Error ? error.message : "Erro desconhecido"} · ${duration}ms`,
          source: "fetch",
          tags: [method, "network-error"],
        });
        throw error;
      }
    };

    return () => {
      if (originalFetchRef.current) {
        window.fetch = originalFetchRef.current;
        originalFetchRef.current = null;
      }
    };
  }, [addLog]);

  const value = useMemo<ConsoleContextValue>(() => ({
    logs,
    settings,
    addLog,
    clearLogs,
    setFloatingEnabled,
    setFloatingOpen,
    setAutoScroll,
    setMaxLines,
  }), [addLog, clearLogs, logs, setAutoScroll, setFloatingEnabled, setFloatingOpen, setMaxLines, settings]);

  return (
    <ConsoleContext.Provider value={value}>
      {children}
    </ConsoleContext.Provider>
  );
}

const levelClasses: Record<ConsoleLevel, string> = {
  debug: "text-slate-300 border-slate-500/20 bg-slate-500/8",
  info: "text-sky-300 border-sky-500/20 bg-sky-500/8",
  success: "text-emerald-300 border-emerald-500/20 bg-emerald-500/8",
  warning: "text-amber-300 border-amber-500/20 bg-amber-500/8",
  error: "text-rose-300 border-rose-500/20 bg-rose-500/8",
};

