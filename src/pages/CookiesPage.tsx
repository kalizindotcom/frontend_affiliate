import { DashboardLayout } from "@/components/DashboardLayout";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Cookie,
  KeyRound,
  Loader2,
  RefreshCw,
  Save,
  Settings2,
  TestTube,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import {
  fetchCookiesAutomationPlatforms,
  fetchAutomationSettings,
  saveAutomationSettings,
  savePlatformCookies,
  deletePlatformCookies,
  testPlatformCookies,
  runManualTransformation,
  savePlatformShopeeCredentials,
  testPlatformShopeeCredentials,
  deletePlatformShopeeCredentials,
} from "@/features/cookies-automation/service";
import type {
  AutomationEngineSettings,
  PlatformId,
  PlatformModuleState,
} from "@/features/cookies-automation/types";
import { defaultAutomationSettings } from "@/features/cookies-automation/data";

const order: PlatformId[] = ["mercado_livre", "amazon", "shopee", "magalu", "aliexpress"];
const pct = (v: number) => (Number.isFinite(v) && v > 0 ? `${Math.round(v * 100)}%` : "—");
const sec = (ms: number) => (Number.isFinite(ms) && ms > 0 ? `${(ms / 1000).toFixed(1)}s` : "—");
const dt = (v?: string | null) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString("pt-BR", { hour12: false });
};
const badge = (t?: string) =>
  t === "success"
    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
    : t === "warning"
    ? "border-amber-500/20 bg-amber-500/10 text-amber-400"
    : t === "error"
    ? "border-red-500/20 bg-red-500/10 text-red-400"
    : "border-border bg-secondary/50 text-muted-foreground";

export default function CookiesPage() {
  const [platforms, setPlatforms] = useState<PlatformModuleState[]>([]);
  const [settings, setSettings] = useState<AutomationEngineSettings>(defaultAutomationSettings);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [selected, setSelected] = useState<PlatformModuleState | null>(null);
  const [edit, setEdit] = useState<PlatformModuleState | null>(null);
  const [cookieText, setCookieText] = useState("");
  const [shopeeId, setShopeeId] = useState("");
  const [shopeeSecret, setShopeeSecret] = useState("");
  const [transformUrl, setTransformUrl] = useState("");
  const [transformMsg, setTransformMsg] = useState("");

  async function loadAll() {
    try {
      setLoading(true);
      const [p, s] = await Promise.all([fetchCookiesAutomationPlatforms(), fetchAutomationSettings()]);
      setPlatforms(p || []);
      setSettings(s || defaultAutomationSettings);
    } catch (e: any) {
      toast({ title: "Erro ao carregar", description: String(e?.message || e), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const ordered = useMemo(() => {
    const map = new Map(platforms.map((p) => [p.platform.id, p]));
    return order.map((id) => map.get(id)).filter(Boolean) as PlatformModuleState[];
  }, [platforms]);

  useEffect(() => {
    if (!selected) return;
    const next = ordered.find((p) => p.platform.id === selected.platform.id);
    if (next) setSelected(next);
  }, [ordered, selected]);

  async function testSession(pid: PlatformId) {
    try {
      setBusy(`test-${pid}`);
      const r = pid === "shopee" ? await testPlatformShopeeCredentials(pid) : await testPlatformCookies(pid);
      toast({ title: r.passed ? "Sessão válida" : "Sessão com alerta", description: r.message, variant: r.passed ? "default" : "destructive" });
    } catch (e: any) {
      toast({ title: "Erro", description: String(e?.message || e), variant: "destructive" });
    } finally {
      setBusy(null);
      await loadAll();
    }
  }

  async function saveSession(pid: PlatformId) {
    try {
      setBusy(`save-${pid}`);
      if (pid === "shopee") {
        if (!shopeeId.trim() || !shopeeSecret.trim()) return;
        await savePlatformShopeeCredentials(pid, shopeeId.trim(), shopeeSecret.trim());
        toast({ title: "Sessão Shopee API salva" });
      } else {
        if (!cookieText.trim()) return;
        await savePlatformCookies(pid, cookieText);
        toast({ title: "Cookies salvos" });
      }
      setEdit(null);
      setCookieText("");
      setShopeeId("");
      setShopeeSecret("");
      await loadAll();
    } catch (e: any) {
      toast({ title: "Erro", description: String(e?.message || e), variant: "destructive" });
    } finally {
      setBusy(null);
    }
  }

  async function deleteSession(pid: PlatformId) {
    if (!confirm(pid === "shopee" ? "Remover sessão Shopee API?" : "Deletar cookies desta plataforma?")) return;
    try {
      setBusy(`del-${pid}`);
      if (pid === "shopee") await deletePlatformShopeeCredentials(pid);
      else await deletePlatformCookies(pid);
      toast({ title: "Sessão removida" });
      await loadAll();
    } catch (e: any) {
      toast({ title: "Erro", description: String(e?.message || e), variant: "destructive" });
    } finally {
      setBusy(null);
    }
  }

  async function saveSettings() {
    try {
      setBusy("settings");
      await saveAutomationSettings(settings);
      toast({ title: "Configurações salvas" });
      await loadAll();
    } catch (e: any) {
      toast({ title: "Erro", description: String(e?.message || e), variant: "destructive" });
    } finally {
      setBusy(null);
    }
  }

  async function transform(pid: PlatformId) {
    if (!transformUrl.trim()) return;
    try {
      setBusy(`transform-${pid}`);
      const r = await runManualTransformation(pid, transformUrl.trim());
      const msg = r.outputUrl || r.message || "Transformação concluída.";
      setTransformMsg(msg);
      toast({ title: r.status === "success" ? "Transformação concluída" : "Transformação com alerta", description: msg, variant: r.status === "success" ? "default" : "destructive" });
      if (r.status === "success") setTransformUrl("");
    } catch (e: any) {
      const msg = String(e?.message || e);
      setTransformMsg(msg);
      toast({ title: "Erro", description: msg, variant: "destructive" });
    } finally {
      setBusy(null);
      await loadAll();
    }
  }

  const sum = useMemo(() => {
    const ok = ordered.filter((p) => p.automation.session.status === "valid").length;
    const warn = ordered.filter((p) => p.automation.session.status === "warning").length;
    const err = ordered.reduce((a, p) => a + Number(p.automation.diagnostics.errorCount24h || 0), 0);
    return { ok, warn, err };
  }, [ordered]);

  return (
    <DashboardLayout title="Cookies & Automação">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold">Plataformas</h2>
            <p className="text-sm text-muted-foreground">Uma única tela: clique na plataforma para abrir detalhes, logs e configuração.</p>
          </div>
          <button onClick={() => loadAll()} disabled={loading} className="rounded-xl border border-border bg-secondary/50 px-4 py-2 text-sm hover:border-primary/30 disabled:opacity-50">
            <RefreshCw className={`mr-1.5 inline h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-border bg-card p-4"><div className="text-[10px] uppercase text-muted-foreground">Sessões válidas</div><div className="mt-1 text-2xl font-semibold font-mono">{sum.ok}</div></div>
          <div className="rounded-xl border border-border bg-card p-4"><div className="text-[10px] uppercase text-muted-foreground">Sessões com alerta</div><div className="mt-1 text-2xl font-semibold font-mono text-amber-400">{sum.warn}</div></div>
          <div className="rounded-xl border border-border bg-card p-4"><div className="text-[10px] uppercase text-muted-foreground">Erros 24h</div><div className="mt-1 text-2xl font-semibold font-mono text-red-400">{sum.err}</div></div>
        </div>

        {loading ? <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="mr-2 h-5 w-5 animate-spin" />Carregando...</div> : (
          <div className="space-y-3">
            {ordered.map((p) => (
              <div key={p.platform.id} className="rounded-2xl border border-border bg-card p-5 hover:border-primary/20 transition-all">
                <div role="button" tabIndex={0} onClick={() => { setSelected(p); setTransformMsg(""); }} className="cursor-pointer">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl border border-border bg-secondary/50 flex items-center justify-center"><Settings2 className="h-4 w-4 text-primary" /></div>
                      <div>
                        <div className="flex items-center gap-2"><span className="font-semibold">{p.platform.name}</span><span className={`rounded-md border px-2 py-0.5 text-[10px] ${badge(p.automation.statusBadgeTone)}`}>{p.automation.statusBadgeLabel}</span></div>
                        <div className="text-xs text-muted-foreground">{p.automation.connectionLabel}</div>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground">abrir detalhes</div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-lg bg-secondary/40 p-3"><div className="text-[10px] uppercase text-muted-foreground">Taxa 24h</div><div className="mt-1 font-mono text-lg">{pct(p.automation.diagnostics.successRate24h)}</div></div>
                    <div className="rounded-lg bg-secondary/40 p-3"><div className="text-[10px] uppercase text-muted-foreground">Erros 24h</div><div className="mt-1 font-mono text-lg">{Number(p.automation.diagnostics.errorCount24h || 0)}</div></div>
                    <div className="rounded-lg bg-secondary/40 p-3"><div className="text-[10px] uppercase text-muted-foreground">Duração média</div><div className="mt-1 font-mono text-lg">{sec(p.automation.diagnostics.averageExecutionTimeMs)}</div></div>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => testSession(p.platform.id)} disabled={!!busy} className="rounded-lg border border-border bg-secondary/50 px-3 py-1.5 text-xs hover:border-primary/30 disabled:opacity-50">{busy===`test-${p.platform.id}`?<Loader2 className="mr-1 inline h-3 w-3 animate-spin"/>:<TestTube className="mr-1 inline h-3 w-3"/>}Testar</button>
                  <button onClick={() => { setEdit(p); setCookieText(""); setShopeeId(""); setShopeeSecret(""); }} className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs text-primary hover:bg-primary/20">{p.platform.id==="shopee"?<KeyRound className="mr-1 inline h-3 w-3"/>:<Cookie className="mr-1 inline h-3 w-3"/>}Reconfigurar</button>
                </div>
              </div>
            ))}
          </div>
        )}

        <AnimatePresence>{selected ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setSelected(null)}>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between"><div><div className="text-lg font-semibold">{selected.platform.name}</div><div className="text-xs text-muted-foreground">Último teste: {dt(selected.automation.session.lastTestedAt)}</div></div><button onClick={() => setSelected(null)} className="h-8 w-8 rounded-lg border border-border bg-secondary/50 flex items-center justify-center"><X className="h-4 w-4"/></button></div>
              <div className="rounded-xl border border-border bg-secondary/20 p-4 text-sm">{selected.automation.session.lastTestMessage}</div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => testSession(selected.platform.id)} disabled={!!busy} className="rounded-lg border border-border bg-secondary/50 px-3 py-1.5 text-xs hover:border-primary/30">{busy===`test-${selected.platform.id}`?<Loader2 className="mr-1 inline h-3 w-3 animate-spin"/>:<TestTube className="mr-1 inline h-3 w-3"/>}Testar sessão</button>
                <button onClick={() => { setEdit(selected); setCookieText(""); setShopeeId(""); setShopeeSecret(""); }} className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs text-primary hover:bg-primary/20">Reconfigurar sessão</button>
                <button onClick={() => deleteSession(selected.platform.id)} disabled={!!busy} className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10"><Trash2 className="mr-1 inline h-3 w-3"/>Limpar sessão</button>
              </div>
              <div className="rounded-xl border border-border bg-secondary/20 p-4">
                <div className="mb-2 text-sm font-semibold"><Wand2 className="mr-1 inline h-4 w-4 text-primary"/>Transformação manual</div>
                <div className="flex gap-2"><input value={transformUrl} onChange={(e)=>setTransformUrl(e.target.value)} placeholder="Cole uma URL para testar..." className="h-10 flex-1 rounded-xl border border-border bg-secondary/50 px-4 text-sm outline-none focus:border-primary/40"/><button onClick={() => transform(selected.platform.id)} disabled={!!busy||!transformUrl.trim()} className="h-10 rounded-xl border border-primary/20 bg-primary/10 px-4 text-sm text-primary hover:bg-primary/20 disabled:opacity-50">{busy===`transform-${selected.platform.id}`?<Loader2 className="mr-1 inline h-4 w-4 animate-spin"/>:<Wand2 className="mr-1 inline h-4 w-4"/>}Executar</button></div>
                {transformMsg ? <div className="mt-2 rounded-lg border border-border bg-secondary/40 px-3 py-2 text-xs">{transformMsg}</div> : null}
              </div>
              <div className="rounded-xl border border-border bg-secondary/20 p-4">
                <div className="mb-2 text-sm font-semibold">Configurações globais</div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {[["Delay base","baseDelayMs"],["Click delay","clickDelayMs"],["Post-load","postLoadDelayMs"],["Timeout seletor","selectorWaitTimeoutMs"],["Retries","retryAttempts"],["Delay fila (s)","queueDelayBetweenItemsSeconds"],["Retries fila","queueMaxAutomaticRetries"],["Copy timeout","copyAffiliateTimeoutMs"]].map(([l,k]) => (
                    <label key={String(k)} className="rounded-lg bg-secondary/40 p-2"><span className="text-[10px] text-muted-foreground">{l}</span><input type="number" value={(settings as any)[k]} onChange={(e)=>setSettings((s)=>({...s,[k]:Number(e.target.value)||0}))} className="mt-1 h-8 w-full rounded-lg border border-border bg-secondary/50 px-2 text-xs outline-none focus:border-primary/40"/></label>
                  ))}
                </div>
                <button onClick={saveSettings} disabled={busy==="settings"} className="mt-3 rounded-xl border border-primary/20 bg-primary/10 px-4 py-2 text-sm text-primary hover:bg-primary/20 disabled:opacity-50">{busy==="settings"?<Loader2 className="mr-1 inline h-4 w-4 animate-spin"/>:<Save className="mr-1 inline h-4 w-4"/>}Salvar configurações</button>
              </div>
              <div className="rounded-xl border border-border bg-secondary/20 p-4">
                <div className="mb-2 text-sm font-semibold">Logs</div>
                <div className="max-h-48 overflow-y-auto space-y-1.5">
                  {selected.automation.logs.length ? selected.automation.logs.slice(0, 20).map((log, i) => (
                    <div key={`${log.id}-${i}`} className="rounded-lg bg-secondary/50 px-3 py-2 text-xs"><div className="text-muted-foreground font-mono">{dt(log.timestamp)}</div><div>{log.message || "—"}</div></div>
                  )) : <div className="text-xs text-muted-foreground">Nenhum log disponível.</div>}
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}</AnimatePresence>

        <AnimatePresence>{edit ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setEdit(null)}>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between"><div className="text-lg font-semibold">{edit.platform.name} — {edit.platform.id==="shopee"?"Sessão API":"Cookies"}</div><button onClick={()=>setEdit(null)} className="h-8 w-8 rounded-lg border border-border bg-secondary/50 flex items-center justify-center"><X className="h-4 w-4"/></button></div>
              {edit.platform.id==="shopee" ? (
                <div className="space-y-2">
                  <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-300">Shopee usa ID + senha da API.</div>
                  <input value={shopeeId} onChange={(e)=>setShopeeId(e.target.value)} placeholder="ID da API Shopee" className="h-11 w-full rounded-xl border border-border bg-secondary/30 px-4 text-sm outline-none focus:border-primary/40"/>
                  <input type="password" value={shopeeSecret} onChange={(e)=>setShopeeSecret(e.target.value)} placeholder="Senha/secret da API Shopee" className="h-11 w-full rounded-xl border border-border bg-secondary/30 px-4 text-sm outline-none focus:border-primary/40"/>
                </div>
              ) : (
                <textarea value={cookieText} onChange={(e)=>setCookieText(e.target.value)} placeholder="Cole os cookies aqui..." className="min-h-[180px] w-full rounded-xl border border-border bg-secondary/30 p-4 text-sm font-mono outline-none focus:border-primary/40"/>
              )}
              <div className="flex gap-2">
                <button onClick={() => saveSession(edit.platform.id)} disabled={!!busy || (edit.platform.id==="shopee" ? !shopeeId.trim() || !shopeeSecret.trim() : !cookieText.trim())} className="flex-1 rounded-xl border border-primary/20 bg-primary/10 py-2.5 text-sm text-primary hover:bg-primary/20 disabled:opacity-50">{busy?.startsWith("save-")?<Loader2 className="mr-1 inline h-4 w-4 animate-spin"/>:<Save className="mr-1 inline h-4 w-4"/>}Salvar</button>
                <button onClick={() => setEdit(null)} className="rounded-xl border border-border bg-secondary/50 px-5 py-2.5 text-sm">Cancelar</button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}</AnimatePresence>

        {sum.err > 0 ? <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-sm text-amber-300"><AlertTriangle className="mr-2 inline h-4 w-4" />Há {sum.err} erro(s) nas últimas 24h.</div> : null}
      </motion.div>
    </DashboardLayout>
  );
}
