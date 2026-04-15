import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock3, Filter, Loader2, RefreshCw, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { buildAuthHeaders } from "@/features/auth/auth";
import { getAffiliateApiBase, getControlApiBase } from "@/lib/api";

type ManualReviewItem = {
  id: string;
  title?: string | null;
  status?: string | null;
  trackerName?: string | null;
  originalUrl?: string | null;
  error?: string | null;
  automation_last_error?: string | null;
  automation_status?: string | null;
  automation_current_step?: string | null;
  updatedAt?: number;
  createdAt?: number;
};

type PlatformItem = {
  platform: { id: string; name: string };
  automation: {
    session: {
      status: "valid" | "warning" | "expired" | "missing";
      lastTestAt?: string | null;
      lastTestMessage?: string;
      reauthRecommended?: boolean;
    };
    logs: Array<{ id: string; timestamp: string; level: string; step: string; message: string }>;
  };
};

async function apiJson<T>(base: string, path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...buildAuthHeaders(init?.headers as HeadersInit),
    },
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};
  if (!response.ok) throw new Error(data?.error || data?.message || `Erro ${response.status}`);
  return data as T;
}

function fmtDate(value?: string | number | null) {
  if (!value) return "—";
  const date = typeof value === "number" ? new Date(value) : new Date(String(value));
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("pt-BR");
}

function toneForStatus(status?: string) {
  if (status === "valid") return "text-emerald-400 border-emerald-500/20 bg-emerald-500/10";
  if (status === "expired") return "text-red-400 border-red-500/20 bg-red-500/10";
  if (status === "warning") return "text-amber-400 border-amber-500/20 bg-amber-500/10";
  return "text-muted-foreground border-border bg-secondary/40";
}

export default function ErrorsPage() {
  const [items, setItems] = useState<ManualReviewItem[]>([]);
  const [platforms, setPlatforms] = useState<PlatformItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"all" | "mercado-livre" | "amazon" | "shopee" | "unknown">("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ManualReviewItem | null>(null);
  const affiliateBase = getAffiliateApiBase();
  const controlBase = getControlApiBase();

  async function loadAll() {
    setLoading(true);
    try {
      const [manual, platformData] = await Promise.all([
        apiJson<{ ok: true; items: ManualReviewItem[] }>(controlBase, "/offers/manual-review?limit=200"),
        apiJson<{ ok: true; items: PlatformItem[] }>(affiliateBase, "/api/automation/platforms"),
      ]);
      setItems(Array.isArray(manual.items) ? manual.items : []);
      setPlatforms(Array.isArray(platformData.items) ? platformData.items : []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
    const timer = window.setInterval(() => void loadAll(), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const mercadoLivre = platforms.find((item) => item.platform.id === "mercado-livre");

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const hay = `${item.title || ""} ${item.originalUrl || ""} ${item.error || ""} ${item.automation_last_error || ""} ${item.trackerName || ""}`.toLowerCase();
      const matchesQuery = !query.trim() || hay.includes(query.trim().toLowerCase());
      const url = String(item.originalUrl || "").toLowerCase();
      const err = String(item.error || item.automation_last_error || "").toLowerCase();
      const platform = url.includes("mercadolivre") || err.includes("mercado livre") ? "mercado-livre"
        : url.includes("amazon") ? "amazon"
        : url.includes("shopee") ? "shopee"
        : "unknown";
      const matchesFilter = filter === "all" || platform === filter;
      return matchesQuery && matchesFilter;
    });
  }, [items, query, filter]);

  async function runMlChecker() {
    setBusy(true);
    try {
      await apiJson(affiliateBase, "/api/automation/platforms/mercado-livre/session/check", { method: "POST" });
      await loadAll();
    } finally {
      setBusy(false);
    }
  }

  const errorCountByPlatform = {
    mercadoLivre: items.filter((x) => String(x.originalUrl || "").includes("mercadolivre")).length,
    amazon: items.filter((x) => String(x.originalUrl || "").includes("amazon")).length,
    shopee: items.filter((x) => String(x.originalUrl || "").includes("shopee")).length,
  };

  return (
    <DashboardLayout title="Erros & Automação">
      <div className="space-y-6">
        <div className="grid gap-4 xl:grid-cols-[1.15fr_2fr]">
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-sm font-semibold">Checker Mercado Livre</div>
                <div className="text-xs text-muted-foreground mt-1">Validação contínua da sessão para detectar logout antes da automação quebrar.</div>
              </div>
              {mercadoLivre?.automation.session.status === "valid" ? <ShieldCheck className="w-5 h-5 text-emerald-400" /> : <ShieldAlert className="w-5 h-5 text-amber-400" />}
            </div>

            <div className="mt-4 flex items-center gap-2 flex-wrap">
              <span className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${toneForStatus(mercadoLivre?.automation.session.status)}`}>
                {mercadoLivre?.automation.session.status || "missing"}
              </span>
              <span className="text-xs text-muted-foreground">Último teste: {fmtDate(mercadoLivre?.automation.session.lastTestAt)}</span>
            </div>

            <div className="mt-4 rounded-xl border border-border bg-secondary/30 p-3 text-sm text-muted-foreground min-h-[88px]">
              {mercadoLivre?.automation.session.lastTestMessage || "Nenhum teste executado ainda."}
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => void runMlChecker()}
                disabled={busy}
                className="rounded-xl border border-primary/20 bg-primary/10 px-4 py-2 text-sm text-primary hover:bg-primary/20 disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-4 h-4 inline mr-1.5 animate-spin" /> : <ShieldCheck className="w-4 h-4 inline mr-1.5" />}Rodar checker agora
              </button>
              <button
                onClick={() => void loadAll()}
                disabled={loading}
                className="rounded-xl border border-border bg-secondary/50 px-4 py-2 text-sm hover:border-primary/30 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 inline mr-1.5 ${loading ? "animate-spin" : ""}`} />Atualizar
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Fila de erro", items.length, AlertTriangle, "text-red-400"],
              ["Mercado Livre", errorCountByPlatform.mercadoLivre, ShieldAlert, "text-amber-400"],
              ["Amazon", errorCountByPlatform.amazon, Clock3, "text-cyan-400"],
              ["Shopee", errorCountByPlatform.shopee, CheckCircle2, "text-fuchsia-400"],
            ].map(([label, value, Icon, color]) => (
              <div key={String(label)} className="rounded-2xl border border-border bg-card p-5">
                <Icon className={`w-5 h-5 ${color}`} />
                <div className={`mt-3 text-3xl font-semibold font-mono ${color}`}>{String(value)}</div>
                <div className="mt-1 text-sm text-muted-foreground">{String(label)}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="text-sm font-semibold">Fila de erros das automações</div>
              <div className="text-xs text-muted-foreground mt-1">Com filtros por plataforma e modal de detalhes para cada item.</div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar título, erro, URL..." className="h-10 w-full sm:w-[280px] rounded-xl border border-border bg-secondary/40 pl-9 pr-3 text-sm outline-none focus:border-primary/40" />
              </div>
              <div className="relative">
                <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <select value={filter} onChange={(e) => setFilter(e.target.value as any)} className="h-10 rounded-xl border border-border bg-secondary/40 pl-9 pr-8 text-sm outline-none focus:border-primary/40">
                  <option value="all">Todas as automações</option>
                  <option value="mercado-livre">Mercado Livre</option>
                  <option value="amazon">Amazon</option>
                  <option value="shopee">Shopee</option>
                  <option value="unknown">Outros</option>
                </select>
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {loading ? <div className="py-16 text-center text-muted-foreground"><Loader2 className="w-5 h-5 inline mr-2 animate-spin" />Carregando erros...</div> : null}
            {!loading && !filtered.length ? <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Nenhum erro encontrado com os filtros atuais.</div> : null}
            {!loading && filtered.map((item) => {
              const message = item.automation_last_error || item.error || "Erro não informado";
              return (
                <button key={item.id} onClick={() => setSelected(item)} className="w-full rounded-2xl border border-border bg-secondary/20 p-4 text-left hover:border-primary/25 hover:bg-secondary/30 transition-all">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{item.title || "Oferta sem título"}</div>
                      <div className="mt-1 text-xs text-muted-foreground truncate">{item.trackerName || "tracker não informado"} · {item.automation_current_step || item.automation_status || item.status || "manual_review"}</div>
                    </div>
                    <span className="rounded-lg border border-red-500/20 bg-red-500/10 px-2 py-1 text-[11px] text-red-400">erro</span>
                  </div>
                  <div className="mt-3 text-sm text-red-300 line-clamp-2">{message}</div>
                  <div className="mt-3 text-[11px] text-muted-foreground truncate">{item.originalUrl || "sem URL"}</div>
                </button>
              );
            })}
          </div>
        </div>

        {selected ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setSelected(null)}>
            <div className="w-full max-w-3xl rounded-2xl border border-border bg-card p-6" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-lg font-semibold">{selected.title || "Oferta sem título"}</div>
                  <div className="mt-1 text-xs text-muted-foreground">Atualizado em {fmtDate(selected.updatedAt || selected.createdAt)}</div>
                </div>
                <button onClick={() => setSelected(null)} className="rounded-xl border border-border bg-secondary/50 px-3 py-2 text-sm">Fechar</button>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-border bg-secondary/20 p-4">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Erro</div>
                  <pre className="mt-2 whitespace-pre-wrap break-words text-sm text-red-300">{selected.automation_last_error || selected.error || "Erro não informado"}</pre>
                </div>
                <div className="rounded-xl border border-border bg-secondary/20 p-4">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">Contexto</div>
                  <div className="mt-2 space-y-2 text-sm">
                    <div><span className="text-muted-foreground">Tracker:</span> {selected.trackerName || "—"}</div>
                    <div><span className="text-muted-foreground">Status:</span> {selected.status || "—"}</div>
                    <div><span className="text-muted-foreground">Etapa:</span> {selected.automation_current_step || "—"}</div>
                    <div><span className="text-muted-foreground">Automação:</span> {selected.automation_status || "—"}</div>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-border bg-secondary/20 p-4">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">URL original</div>
                <div className="mt-2 break-all text-sm">{selected.originalUrl || "—"}</div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
