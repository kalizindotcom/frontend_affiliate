import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Globe2,
  Hash,
  ImageIcon,
  Link2,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Send,
  ShoppingCart,
  Sparkles,
  Tag,
  Ticket,
  Trash2,
  Users,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { SubTabs } from "@/components/SubTabs";
import { buildAuthHeaders } from "@/features/auth/auth";
import { getControlApiBase } from "@/lib/api";

/* ═══════ TYPES ═══════ */
type PromotionStep = { key: string; label: string; status: "success" | "warning" | "error" | "info"; detail: string };
type PromotionTemplate = { id: string; name: string; kind: "offer" | "coupon"; body: string; updatedAt: number };
type PromotionCoupon = { id: string; name: string; code: string; discountType: "percent" | "fixed" | "custom"; discountValue: string; platform: string; notes: string; enabled: boolean; createdAt: number; updatedAt: number };
type PromotionGeneration = { id: string; status: "ready" | "error"; createdAt: number; updatedAt: number; sourceUrl: string; originalUrl: string; affiliateUrl: string | null; platform: string; trackerId: string | null; trackerName: string | null; title: string; subtitle: string; oldPrice: string | null; newPrice: string | null; imageUrl: string | null; templateId: string | null; templateName: string | null; couponId: string | null; couponCode: string | null; renderedMessage: string; steps: PromotionStep[]; error: string | null };
type DestinationGroup = { id: string; groupId?: string; name?: string; description?: string | null; destinationEnabled?: boolean; sendingEnabled?: boolean };
type CouponDraft = { id?: string; name: string; code: string; discountType: "percent" | "fixed" | "custom"; discountValue: string; platform: string; notes: string; enabled: boolean };
type PromotionTabKey = "generate" | "history" | "coupons";
type PromotionsCenterProps = { initialTab?: PromotionTabKey; allowedTabs?: PromotionTabKey[]; hideSummaryCards?: boolean };
type CouponDispatchScope = "all" | "selected" | "single";

const API = getControlApiBase();
const CONTROL_API_CACHE_KEY = "control_api_base_resolved_v2";
let controlApiResolvedBase = "";

function fmtDate(value?: number | null) {
  if (!value) return "—";
  try { return new Date(value).toLocaleString("pt-BR", { hour12: false }); } catch { return "—"; }
}
function clean(v: unknown) { return String(v ?? "").trim(); }
function detectStoreByUrl(url: string) {
  const low = clean(url).toLowerCase();
  if (!low) return "";
  if (low.includes("mercadolivre.com") || low.includes("meli.la")) return "mercadolivre";
  if (low.includes("shopee.")) return "shopee";
  if (low.includes("amazon.")) return "amazon";
  if (low.includes("magalu") || low.includes("magazineluiza")) return "magalu";
  if (low.includes("aliexpress")) return "aliexpress";
  return "";
}
function groupKey(g: DestinationGroup) { return clean(g.groupId || g.id); }
function groupLabel(g: DestinationGroup) { return clean(g.name) || groupKey(g) || "Grupo"; }
function couponDiscountLabel(c: PromotionCoupon) {
  if (c.discountType === "fixed") return `R$ ${clean(c.discountValue)} OFF`;
  if (c.discountType === "custom") return clean(c.discountValue);
  return `${clean(c.discountValue)}% OFF`;
}
function parsePtBrPrice(v: string | null | undefined) {
  const raw = clean(v);
  if (!raw) return null;
  const n = Number(raw.replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}
function formatPtBrPrice(v: number | null | undefined) {
  if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) return "—";
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function calculatePriceWithCoupon(price: string | null | undefined, coupon: PromotionCoupon | null) {
  const base = parsePtBrPrice(price);
  if (!base || !coupon) return null;
  if (coupon.discountType === "percent") {
    const pct = Number(clean(coupon.discountValue).replace(",", "."));
    if (!Number.isFinite(pct) || pct <= 0) return null;
    return Math.max(0.01, base * (1 - pct / 100));
  }
  if (coupon.discountType === "fixed") {
    const fixed = parsePtBrPrice(coupon.discountValue);
    if (!fixed) return null;
    return Math.max(0.01, base - fixed);
  }
  return null;
}
function renderTextTemplate(template: string, variables: Record<string, string>) {
  let out = String(template || "");
  Object.entries(variables).forEach(([key, value]) => { out = out.replace(new RegExp(`\\{${key}\\}`, "g"), value || ""); });
  return out.replace(/\n{3,}/g, "\n\n").trim();
}

function parseJsonSafe(text: string) {
  const raw = String(text || "").trim();
  if (!raw) return null;
  try {
    return JSON.parse(raw) as any;
  } catch {
    return null;
  }
}

function summarizeServerBody(text: string) {
  const raw = String(text || "").replace(/\s+/g, " ").trim();
  if (!raw) return "";
  if (/<html/i.test(raw)) return "Servidor respondeu HTML em vez de JSON.";
  return raw.slice(0, 180);
}

function normalizeApiBase(base: string) {
  return String(base || "").trim().replace(/\/+$/, "");
}

function buildControlApiCandidates(initialBase: string) {
  const envBase = normalizeApiBase(initialBase || "/api/control");
  const parsed = (() => {
    try {
      return new URL(envBase, window.location.origin);
    } catch {
      return null;
    }
  })();
  const envPath = parsed ? parsed.pathname.replace(/\/+$/, "") : envBase;
  const shortPath = envPath.endsWith("/api/control") ? envPath.slice(0, -"/api/control".length) + "/control" : "/control";
  const apiPath = envPath.endsWith("/api/control") ? envPath.slice(0, -"/control".length) : "/api";

  const stored = normalizeApiBase(
    controlApiResolvedBase || (() => {
      try { return localStorage.getItem(CONTROL_API_CACHE_KEY) || ""; } catch { return ""; }
    })()
  );

  const candidates = [
    stored,
    envBase,
    normalizeApiBase(envPath || ""),
    normalizeApiBase(shortPath),
    normalizeApiBase(apiPath),
  ].filter(Boolean);

  return Array.from(new Set(candidates));
}

function cacheControlApiBase(base: string) {
  const normalized = normalizeApiBase(base);
  if (!normalized) return;
  controlApiResolvedBase = normalized;
  try { localStorage.setItem(CONTROL_API_CACHE_KEY, normalized); } catch { /* ignore */ }
}

function looksLikeHtml(text: string, contentType: string | null) {
  const sample = String(text || "").slice(0, 280).toLowerCase();
  const ct = String(contentType || "").toLowerCase();
  if (ct.includes("text/html")) return true;
  return sample.includes("<!doctype html") || sample.includes("<html");
}

async function controlApiFetch(path: string, init?: RequestInit) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const headers = { "Content-Type": "application/json", ...buildAuthHeaders(init?.headers as HeadersInit) };
  let lastErr: unknown = null;

  for (const base of buildControlApiCandidates(API)) {
    try {
      const response = await fetch(`${base}${normalizedPath}`, { ...init, headers });
      const text = await response.text();
      const data = parseJsonSafe(text);
      if (looksLikeHtml(text, response.headers.get("content-type"))) {
        lastErr = new Error(`Base ${base} respondeu HTML`);
        continue;
      }
      cacheControlApiBase(base);
      return { response, text, data, base };
    } catch (error) {
      lastErr = error;
    }
  }

  throw (lastErr instanceof Error ? lastErr : new Error("Falha ao conectar com API de controle."));
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const { response, text, data } = await controlApiFetch(path, init);
  if (!response.ok) {
    const fallback = summarizeServerBody(text);
    throw new Error(String(data?.error || data?.message || fallback || `Erro ${response.status}`));
  }
  return ((data ?? {}) as T);
}

const ALL_CENTER_TABS: Array<{ key: PromotionTabKey; label: string }> = [
  { key: "generate", label: "Gerar Promoção" },
  { key: "history", label: "Histórico de Gerações" },
  { key: "coupons", label: "Cupons" },
];

/* ═══════ STEP ANIMATION ═══════ */
function stepTone(status: PromotionStep["status"]) {
  if (status === "success") return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
  if (status === "warning") return "border-amber-500/30 bg-amber-500/10 text-amber-300";
  if (status === "error") return "border-red-500/30 bg-red-500/10 text-red-300";
  return "border-primary/30 bg-primary/10 text-primary";
}

function stepIcon(status: PromotionStep["status"]) {
  if (status === "success") return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
  if (status === "warning") return <Zap className="w-4 h-4 text-amber-400" />;
  if (status === "error") return <X className="w-4 h-4 text-red-400" />;
  return <Loader2 className="w-4 h-4 animate-spin text-primary" />;
}

function NeonSteps({ steps, running }: { steps: PromotionStep[]; running: boolean }) {
  return (
    <div className="neon-card glow-line-top p-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 neon-text" />
          <span className="text-sm font-semibold">Pipeline de geração</span>
        </div>
        <span className={`badge-${running ? "info" : "success"} text-[10px]`}>
          {running ? "processando..." : "concluído"}
        </span>
      </div>
      <div className="space-y-2">
        {steps.map((step, i) => (
          <motion.div
            key={step.key}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08, duration: 0.3 }}
            className={`rounded-xl border p-3 text-xs transition-all ${stepTone(step.status)}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {stepIcon(step.status)}
                <span className="font-semibold">{step.label}</span>
              </div>
            </div>
            <div className="mt-1 ml-6 opacity-80">{step.detail || "Processando..."}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ═══════ COUPON EDITOR MODAL ═══════ */
function CouponEditorModal({ open, draft, onClose, onSave }: { open: boolean; draft: CouponDraft; onClose: () => void; onSave: (next: CouponDraft) => Promise<void> }) {
  const [local, setLocal] = useState<CouponDraft>(draft);
  const [saving, setSaving] = useState(false);
  useEffect(() => setLocal(draft), [draft]);
  if (!open) return null;

  async function handleSave() {
    try { setSaving(true); await onSave(local); onClose(); } finally { setSaving(false); }
  }

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="modal-overlay" onClick={onClose}>
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.97 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          className="modal-content max-w-2xl p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
                <Ticket className="w-5 h-5 neon-text" />
              </div>
              <div>
                <div className="text-lg font-semibold">{local.id ? "Editar cupom" : "Novo cupom"}</div>
                <div className="text-xs text-muted-foreground">Preencha os dados do cupom promocional</div>
              </div>
            </div>
            <button onClick={onClose} className="w-9 h-9 rounded-xl border border-border bg-secondary/30 flex items-center justify-center hover:bg-secondary/50 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-muted-foreground mb-1.5">Nome interno</label>
              <input value={local.name} onChange={(e) => setLocal((p) => ({ ...p, name: e.target.value }))} placeholder="Ex: Cupom ML Janeiro" className="input-neon" />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1.5">Código do cupom</label>
              <input value={local.code} onChange={(e) => setLocal((p) => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="Ex: PROMO20" className="input-neon font-mono" />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1.5">Tipo de desconto</label>
              <select value={local.discountType} onChange={(e) => setLocal((p) => ({ ...p, discountType: e.target.value as any }))} className="input-neon">
                <option value="percent">Porcentagem (%)</option>
                <option value="fixed">Valor fixo (R$)</option>
                <option value="custom">Texto livre</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1.5">Valor do desconto</label>
              <input value={local.discountValue} onChange={(e) => setLocal((p) => ({ ...p, discountValue: e.target.value }))} placeholder={local.discountType === "percent" ? "Ex: 20" : "Ex: 30,00"} className="input-neon" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs text-muted-foreground mb-1.5">Plataforma</label>
              <input value={local.platform} onChange={(e) => setLocal((p) => ({ ...p, platform: e.target.value }))} placeholder="Ex: mercado livre" className="input-neon" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs text-muted-foreground mb-1.5">Descrição / observações</label>
              <textarea value={local.notes} onChange={(e) => setLocal((p) => ({ ...p, notes: e.target.value }))} placeholder="Descrição para usar no template de cupom" className="input-neon min-h-[90px] py-3" />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2">
            <button onClick={onClose} className="rounded-xl border border-border px-4 py-2.5 text-sm hover:bg-secondary/30 transition-colors">Cancelar</button>
            <button onClick={() => void handleSave()} disabled={saving} className="btn-neon disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin inline mr-1.5" /> : <Sparkles className="w-4 h-4 inline mr-1.5" />}
              Salvar cupom
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

/* ═══════ COUPON DISPATCH MODAL ═══════ */
function CouponDispatchModal({ open, coupon, templates, destinationGroups, announceFooter, sending, onClose, onConfirm }: {
  open: boolean; coupon: PromotionCoupon | null; templates: PromotionTemplate[]; destinationGroups: DestinationGroup[]; announceFooter: string; sending: boolean; onClose: () => void;
  onConfirm: (payload: { couponId: string; templateId: string | null; link: string; targetGroups: string[] | null }) => Promise<void>;
}) {
  const [scope, setScope] = useState<CouponDispatchScope>("all");
  const [templateId, setTemplateId] = useState("");
  const [link, setLink] = useState("https://linktr.ee/hypeofertas");
  const [search, setSearch] = useState("");
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [singleGroupId, setSingleGroupId] = useState("");

  const availableTemplates = useMemo(() => {
    const ct = templates.filter((i) => i.kind === "coupon");
    return ct.length ? ct : [{ id: "coupon_default", name: "Cupom padrao do sistema", kind: "coupon" as const, body: "🚨 {title}\n\n🎯 Desconto: {discount}\n💰 {coupon_description}\n🎟️ Cupom: {coupon}\n\n👉 {link}\n\n{announce_footer}", updatedAt: Date.now() }];
  }, [templates]);

  useEffect(() => {
    if (!open) return;
    setScope("all"); setSearch(""); setSingleGroupId("");
    setSelectedGroupIds(destinationGroups.map(groupKey));
    setTemplateId((c) => c && availableTemplates.some((i) => i.id === c) ? c : availableTemplates[0]?.id || "");
    setLink("https://linktr.ee/hypeofertas");
  }, [open, availableTemplates, destinationGroups]);

  const selectedTemplate = useMemo(() => availableTemplates.find((i) => i.id === templateId) || availableTemplates[0] || null, [availableTemplates, templateId]);
  const filteredGroups = useMemo(() => { const q = clean(search).toLowerCase(); return destinationGroups.filter((g) => !q || groupLabel(g).toLowerCase().includes(q) || groupKey(g).toLowerCase().includes(q)); }, [destinationGroups, search]);
  const targetGroupIds = useMemo(() => { if (scope === "all") return destinationGroups.map(groupKey).filter(Boolean); if (scope === "single") return [singleGroupId].filter(Boolean); return selectedGroupIds.filter(Boolean); }, [destinationGroups, scope, singleGroupId, selectedGroupIds]);
  const targetLabel = useMemo(() => { if (scope === "all") return `Todos os grupos ativos (${destinationGroups.length})`; if (scope === "single") { const m = destinationGroups.find((i) => groupKey(i) === singleGroupId); return m ? `Específico: ${groupLabel(m)}` : "Grupo específico"; } return `Seleção manual (${targetGroupIds.length})`; }, [scope, destinationGroups, singleGroupId, targetGroupIds.length]);
  const previewText = useMemo(() => { if (!coupon || !selectedTemplate) return ""; return renderTextTemplate(selectedTemplate.body, { title: clean(coupon.name) || `Cupom ${clean(coupon.code)}`, subtitle: "", oldPrice: "", newPrice: "", coupon: clean(coupon.code), discount: couponDiscountLabel(coupon), coupon_description: clean(coupon.notes) || "Cupom promocional", link: clean(link) || "https://linktr.ee/hypeofertas", announce_footer: announceFooter || "" }); }, [coupon, selectedTemplate, link, announceFooter]);
  const canConfirm = Boolean(coupon && selectedTemplate && clean(link) && (scope === "all" ? targetGroupIds.length > 0 : scope === "single" ? clean(singleGroupId) : targetGroupIds.length > 0));

  if (!open || !coupon) return null;

  const scopeOptions: { key: CouponDispatchScope; icon: React.ReactNode; title: string; desc: string }[] = [
    { key: "all", icon: <Globe2 className="w-4 h-4" />, title: "Todos", desc: "Todos os grupos ativos" },
    { key: "selected", icon: <Users className="w-4 h-4" />, title: "Selecionar", desc: "Escolher grupos" },
    { key: "single", icon: <CheckCircle2 className="w-4 h-4" />, title: "Específico", desc: "Um único grupo" },
  ];

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="modal-overlay" onClick={onClose}>
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.97 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          className="modal-content max-w-5xl max-h-[92vh] overflow-y-auto p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center animate-neon-breathe">
                <Sparkles className="w-6 h-6 neon-text" />
              </div>
              <div>
                <div className="text-xl font-semibold">Disparo global de cupom</div>
                <div className="text-sm text-muted-foreground mt-0.5">Defina grupos, template e valide a preview antes de disparar.</div>
              </div>
            </div>
            <button onClick={onClose} className="w-9 h-9 rounded-xl border border-border bg-secondary/30 flex items-center justify-center hover:bg-secondary/50 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-5">
            <div className="space-y-4">
              {/* Cupom selecionado */}
              <div className="neon-card p-4">
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">Cupom selecionado</div>
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Ticket className="w-4 h-4 neon-text" />
                  {clean(coupon.code)} · {clean(coupon.name) || "Cupom"}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">{couponDiscountLabel(coupon)} · {clean(coupon.platform) || "geral"}</div>
              </div>

              {/* Escopo */}
              <div className="neon-card p-4 space-y-3">
                <div className="text-sm font-semibold">Escopo dos grupos</div>
                <div className="grid grid-cols-3 gap-2">
                  {scopeOptions.map((opt) => (
                    <button key={opt.key} onClick={() => setScope(opt.key)}
                      className={`rounded-xl border p-3 text-left text-xs transition-all duration-300 ${scope === opt.key ? "border-primary/40 bg-primary/10 neon-border" : "border-border bg-secondary/20 hover:border-primary/20"}`}>
                      <div className="font-semibold flex items-center gap-1.5">{opt.icon}{opt.title}</div>
                      <div className="mt-1 opacity-70">{opt.desc}</div>
                    </button>
                  ))}
                </div>
                {scope === "single" && (
                  <select value={singleGroupId} onChange={(e) => setSingleGroupId(e.target.value)} className="input-neon">
                    <option value="">Selecione um grupo</option>
                    {destinationGroups.map((g) => <option key={groupKey(g)} value={groupKey(g)}>{groupLabel(g)}</option>)}
                  </select>
                )}
                {scope === "selected" && (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar grupo..." className="input-neon flex-1" />
                      <button onClick={() => setSelectedGroupIds(filteredGroups.map(groupKey))} className="rounded-lg border border-border bg-secondary/30 px-3 py-2 text-xs hover:bg-secondary/50 transition-colors">Todos</button>
                      <button onClick={() => setSelectedGroupIds([])} className="rounded-lg border border-border bg-secondary/30 px-3 py-2 text-xs hover:bg-secondary/50 transition-colors">Limpar</button>
                    </div>
                    <div className="max-h-[200px] overflow-y-auto rounded-xl border border-border bg-secondary/10 p-2 space-y-1">
                      {!filteredGroups.length ? <div className="text-xs text-muted-foreground p-2">Nenhum grupo.</div> : null}
                      {filteredGroups.map((g) => {
                        const id = groupKey(g);
                        const checked = selectedGroupIds.includes(id);
                        return (
                          <button key={id} onClick={() => setSelectedGroupIds((c) => c.includes(id) ? c.filter((x) => x !== id) : [...c, id])}
                            className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-all ${checked ? "border-primary/40 bg-primary/10" : "border-border bg-secondary/10 hover:border-primary/20"}`}>
                            <div className="flex items-center justify-between">
                              <span className="truncate">{groupLabel(g)}</span>
                              {checked && <Check className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Template + link */}
              <div className="neon-card p-4 space-y-3">
                <div className="text-sm font-semibold">Template e link</div>
                <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className="input-neon">
                  {availableTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Link principal do cupom" className="input-neon" />
              </div>
            </div>

            <div className="space-y-4">
              {/* Resumo */}
              <div className="neon-card p-4">
                <div className="text-sm font-semibold mb-3">Resumo do disparo</div>
                <div className="space-y-2 text-xs text-muted-foreground">
                  <div className="flex justify-between"><span>Escopo</span><span className="text-foreground font-medium">{targetLabel}</span></div>
                  <div className="flex justify-between"><span>Template</span><span className="text-foreground font-medium">{selectedTemplate?.name || "Padrão"}</span></div>
                  <div className="flex justify-between"><span>Total de grupos</span><span className="text-foreground font-medium">{targetGroupIds.length}</span></div>
                </div>
              </div>

              {/* Preview */}
              <div className="wa-preview-container">
                <div className="wa-preview-header">
                  <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-bold">G</div>
                  <div>
                    <div className="text-white text-sm font-medium">Grupo de Ofertas</div>
                    <div className="text-white/50 text-[10px]">{targetGroupIds.length} grupos</div>
                  </div>
                </div>
                <div className="p-4 min-h-[260px]">
                  <div className="wa-preview-bubble">{previewText || "Sem preview"}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3">
            <button onClick={onClose} className="rounded-xl border border-border px-5 py-2.5 text-sm hover:bg-secondary/30 transition-colors">Cancelar</button>
            <button
              onClick={() => void onConfirm({ couponId: coupon.id, templateId: selectedTemplate?.id || null, link: clean(link), targetGroups: scope === "all" ? null : targetGroupIds })}
              disabled={sending || !canConfirm}
              className="btn-neon-green rounded-xl disabled:opacity-50"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin inline mr-1.5" /> : <Send className="w-4 h-4 inline mr-1.5" />}
              Confirmar disparo
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

/* ═══════ PRODUCT DATA CARD (DivulgaNinja-style) ═══════ */
function ProductDataCard({
  gen,
  coupons,
  selectedCouponId,
  setSelectedCouponId,
  onSend,
  sendingId,
}: {
  gen: PromotionGeneration;
  coupons: PromotionCoupon[];
  selectedCouponId: string;
  setSelectedCouponId: (id: string) => void;
  onSend: (item: PromotionGeneration) => void;
  sendingId: string | null;
}) {
  const [copiedField, setCopiedField] = useState("");
  const selectedCoupon = useMemo(() => coupons.find((i) => i.id === selectedCouponId && i.enabled !== false) || null, [coupons, selectedCouponId]);
  const generatedCoupon = useMemo(() => coupons.find((i) => i.id === (gen.couponId || "") && i.enabled !== false) || null, [coupons, gen.couponId]);
  const activeCoupon = selectedCoupon || generatedCoupon;
  const effectivePrice = useMemo(() => calculatePriceWithCoupon(gen.newPrice, activeCoupon), [gen, activeCoupon]);

  const effectiveMessage = useMemo(() => {
    let out = String(gen.renderedMessage || "");
    if (activeCoupon?.code) out = out.replace(/\{coupon\}/g, activeCoupon.code);
    if (effectivePrice) out = out.replace(/\{newPrice\}/g, formatPtBrPrice(effectivePrice)).replace(/(Por:\s*)([R$ ]?[0-9\.,]+)/i, `$1${formatPtBrPrice(effectivePrice)}`);
    return out;
  }, [gen, activeCoupon, effectivePrice]);

  function copyField(value: string, name: string) {
    navigator.clipboard.writeText(value);
    setCopiedField(name);
    setTimeout(() => setCopiedField(""), 1500);
    toast({ title: `${name} copiado` });
  }

  const fields = [
    { label: "SKU", value: gen.title?.match(/\b(MLB\d+)\b/)?.[1] || "—", icon: <Hash className="w-3.5 h-3.5" /> },
    { label: "Título do produto", value: gen.title || "—", icon: <Package className="w-3.5 h-3.5" /> },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      {/* LEFT: Product data */}
      <div className="neon-card glow-line-top overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-border bg-gradient-to-r from-primary/5 to-transparent">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-muted-foreground">#1</span>
            <span className="text-sm font-semibold truncate">{gen.title || "Oferta"}</span>
            {gen.status === "ready" && <span className="badge-success text-[10px]">Pronta</span>}
            {gen.status === "error" && <span className="badge-error text-[10px]">Erro</span>}
          </div>
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        </div>

        <div className="p-5 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(360px,1fr)] gap-5">
          {/* Personalizar dados */}
          <div className="space-y-3 min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Tag className="w-3.5 h-3.5 neon-text" /> Personalizar dados
            </div>

            {fields.map((f) => (
              <div key={f.label}>
                <label className="block text-[11px] text-muted-foreground mb-1">{f.label}</label>
                <div className="flex items-center gap-2">
                  <div className="input-neon flex items-center gap-2 px-3 text-xs bg-secondary/20 cursor-default">
                    {f.icon}
                    <span className="truncate flex-1">{f.value}</span>
                  </div>
                  <button onClick={() => copyField(f.value, f.label)}
                    className="w-9 h-9 rounded-lg border border-border bg-secondary/20 flex items-center justify-center hover:bg-secondary/40 transition-all shrink-0">
                    {copiedField === f.label ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            ))}

            {/* Preços */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-muted-foreground mb-1">Preço original</label>
                <div className="input-neon flex items-center text-xs px-3 bg-secondary/20 cursor-default line-through opacity-60">
                  {gen.oldPrice || "—"}
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-muted-foreground mb-1">Preço</label>
                <div className="input-neon flex items-center text-xs px-3 font-semibold neon-text-green cursor-default">
                  {effectivePrice ? `R$ ${formatPtBrPrice(effectivePrice)}` : (gen.newPrice ? `R$ ${gen.newPrice}` : "—")}
                </div>
              </div>
            </div>

            {/* Image URL */}
            {gen.imageUrl && (
              <div>
                <label className="block text-[11px] text-muted-foreground mb-1">URL da imagem</label>
                <div className="input-neon flex items-center gap-2 px-3 text-[10px] font-mono bg-secondary/20 cursor-default">
                  <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{gen.imageUrl}</span>
                </div>
              </div>
            )}

            {/* Cupom select */}
            <div>
              <label className="block text-[11px] text-muted-foreground mb-1">Cupom de desconto</label>
              <select value={selectedCouponId} onChange={(e) => setSelectedCouponId(e.target.value)} className="input-neon text-xs">
                <option value="">Selecione um cupom (opcional)</option>
                {coupons.filter((i) => i.enabled !== false).map((i) => <option key={i.id} value={i.id}>{i.code} · {i.name}</option>)}
              </select>
            </div>

            {/* Link de afiliado */}
            <div>
              <label className="block text-[11px] text-muted-foreground mb-1">Link para divulgação</label>
              <div className="space-y-2">
                <label className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2.5 cursor-pointer">
                  <input type="radio" name="link-type" defaultChecked className="accent-[hsl(var(--neon-purple))]" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-medium">Link original</div>
                    <div className="text-[10px] font-mono text-muted-foreground truncate">{gen.originalUrl || "—"}</div>
                  </div>
                </label>
                {gen.affiliateUrl && (
                  <label className="flex items-center gap-2 rounded-xl border border-border bg-secondary/10 px-3 py-2.5 cursor-pointer hover:border-primary/20 transition-colors">
                    <input type="radio" name="link-type" className="accent-[hsl(var(--neon-purple))]" />
                    <div className="min-w-0">
                      <div className="text-[10px] font-medium flex items-center gap-1">
                        <Zap className="w-3 h-3 neon-text-green" /> Seu link de afiliado convertido
                      </div>
                      <div className="text-[10px] font-mono text-muted-foreground truncate">{gen.affiliateUrl}</div>
                    </div>
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* WhatsApp Preview */}
          <div className="space-y-3 min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 neon-text" /> Preview WhatsApp
            </div>

            <div className="wa-preview-container">
              <div className="wa-preview-header">
                <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-bold">G</div>
                <div>
                  <div className="text-white text-sm font-medium">Grupo de Ofertas</div>
                  <div className="text-white/50 text-[10px]">256 membros</div>
                </div>
              </div>
              <div className="p-3 min-h-[240px]">
                {gen.imageUrl && (
                  <div className="rounded-lg overflow-hidden mb-2 max-w-[260px] ml-auto">
                    <img src={gen.imageUrl} alt="" className="w-full h-auto" />
                  </div>
                )}
                <div className="wa-preview-bubble">{effectiveMessage || "Sem preview"}</div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => { navigator.clipboard.writeText(effectiveMessage || ""); toast({ title: "Texto copiado" }); }}
                className="btn-neon rounded-xl text-xs py-2.5 flex items-center justify-center gap-1.5">
                <Copy className="w-3.5 h-3.5" /> Copiar texto
              </button>
              <button onClick={() => onSend(gen)} disabled={sendingId === gen.id}
                className="btn-neon-green rounded-xl text-xs py-2.5 flex items-center justify-center gap-1.5 disabled:opacity-50">
                {sendingId === gen.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Enviar para grupos
              </button>
            </div>
            {gen.affiliateUrl && (
              <button onClick={() => window.open(gen.affiliateUrl!, "_blank")}
                className="w-full rounded-xl border border-border bg-secondary/20 px-3 py-2.5 text-xs flex items-center justify-center gap-1.5 hover:bg-secondary/30 transition-colors">
                <ExternalLink className="w-3.5 h-3.5" /> Abrir link
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ═══════ MAIN COMPONENT ═══════ */
export default function PromotionsCenter({ initialTab = "generate", allowedTabs = ["generate", "history", "coupons"], hideSummaryCards = false }: PromotionsCenterProps) {
  const visibleTabs = useMemo(() => ALL_CENTER_TABS.filter((i) => allowedTabs.includes(i.key)), [allowedTabs]);
  const [tab, setTab] = useState<PromotionTabKey>(allowedTabs.includes(initialTab) ? initialTab : allowedTabs[0] || "generate");
  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState<PromotionTemplate[]>([]);
  const [coupons, setCoupons] = useState<PromotionCoupon[]>([]);
  const [history, setHistory] = useState<PromotionGeneration[]>([]);
  const [announceFooter, setAnnounceFooter] = useState("");
  const [linkInputs, setLinkInputs] = useState<string[]>([""]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [selectedCouponId, setSelectedCouponId] = useState("");
  const [selectedStore, setSelectedStore] = useState("");
  const [generating, setGenerating] = useState(false);
  const [liveSteps, setLiveSteps] = useState<PromotionStep[]>([]);
  const [lastGenerated, setLastGenerated] = useState<PromotionGeneration | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [destinationGroups, setDestinationGroups] = useState<DestinationGroup[]>([]);
  const [couponDispatchModalOpen, setCouponDispatchModalOpen] = useState(false);
  const [couponToDispatch, setCouponToDispatch] = useState<PromotionCoupon | null>(null);
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [couponDraft, setCouponDraft] = useState<CouponDraft>({ name: "", code: "", discountType: "percent", discountValue: "", platform: "geral", notes: "", enabled: true });
  const [autoSend, setAutoSend] = useState(false);

  const offerTemplates = useMemo(() => templates.filter((i) => i.kind === "offer"), [templates]);
  const normalizedLinks = useMemo(() => linkInputs.map(clean).filter((i) => /^https?:\/\//i.test(i)), [linkInputs]);
  const canAddMoreLinks = linkInputs.length < 30;

  async function loadAll(opts?: { silent?: boolean }) {
    try {
      if (!opts?.silent) setLoading(true);
      const [tplRes, couponsRes, historyRes, groupsRes] = await Promise.all([
        apiJson<{ ok: true; items: PromotionTemplate[]; announceFooter?: string }>("/promotions/templates"),
        apiJson<{ ok: true; items: PromotionCoupon[] }>("/promotions/coupons"),
        apiJson<{ ok: true; items: PromotionGeneration[] }>("/promotions/generations?limit=120"),
        apiJson<any>("/groups?limit=500"),
      ]);
      setTemplates(Array.isArray(tplRes.items) ? tplRes.items : []);
      setCoupons(Array.isArray(couponsRes.items) ? couponsRes.items : []);
      setHistory(Array.isArray(historyRes.items) ? historyRes.items : []);
      const raw = Array.isArray(groupsRes) ? groupsRes : Array.isArray(groupsRes?.items) ? groupsRes.items : [];
      setDestinationGroups(raw.filter((g: DestinationGroup) => g && (g.destinationEnabled || g.sendingEnabled)).map((g: DestinationGroup) => ({ id: clean(g.id), groupId: clean(g.groupId), name: clean(g.name), description: clean(g.description) || null, destinationEnabled: Boolean(g.destinationEnabled), sendingEnabled: Boolean(g.sendingEnabled) })).filter((g: DestinationGroup) => Boolean(groupKey(g))));
      setAnnounceFooter(clean(tplRes.announceFooter));
      setSelectedTemplateId((c) => c || (tplRes.items.find((i) => i.kind === "offer")?.id || ""));
    } catch (e: any) {
      toast({ title: "Erro ao carregar", description: String(e?.message || e), variant: "destructive" });
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  }

  useEffect(() => { void loadAll(); }, []);
  useEffect(() => { if (!allowedTabs.includes(tab)) setTab(allowedTabs[0] || "generate"); }, [allowedTabs, tab]);
  useEffect(() => {
    if (clean(selectedStore)) return;
    const detected = detectStoreByUrl(linkInputs[0] || "");
    if (detected) setSelectedStore(detected);
  }, [linkInputs, selectedStore]);
  useEffect(() => {
    if (!history.length) return;
    setLastGenerated((current) => {
      if (!current) return history[0];
      const fresh = history.find((item) => item.id === current.id);
      return fresh || current;
    });
  }, [history]);

  async function generatePromotion() {
    if (!normalizedLinks.length) { toast({ title: "Link inválido", description: "Cole pelo menos um link.", variant: "destructive" }); return; }
    const fakeSteps: PromotionStep[] = [
      { key: "detect", label: "Detectando tracker", status: "info", detail: "Analisando domínio e regras de rastreio..." },
      { key: "inspect", label: "Lendo dados da página", status: "info", detail: "Capturando título, preço e imagem..." },
      { key: "affiliate", label: "Gerando link afiliado", status: "info", detail: "Conectando com motor de afiliação..." },
      { key: "template", label: "Montando preview", status: "info", detail: "Aplicando template e cupom selecionado..." },
    ];
    setLiveSteps(fakeSteps); setGenerating(true);
    let cursor = 0;
    const interval = window.setInterval(() => {
      setLiveSteps((p) => p.map((s, i) => { if (i < cursor) return { ...s, status: "success" as const }; if (i === cursor) return { ...s, status: "info" as const }; return s; }));
      cursor = Math.min(cursor + 1, fakeSteps.length - 1);
    }, 700);
    try {
      const items: PromotionGeneration[] = []; const failed: string[] = [];
      for (const url of normalizedLinks) {
        try {
          const { response, text, data } = await controlApiFetch("/promotions/generate", {
            method: "POST",
            body: JSON.stringify({
              url,
              store: clean(selectedStore) || detectStoreByUrl(url) || null,
              templateId: selectedTemplateId || null,
              couponId: selectedCouponId || null,
            }),
          });
          if (data?.item && typeof data.item === "object") {
            items.push(data.item as PromotionGeneration);
          }
          if (!response.ok) {
            const fallback = summarizeServerBody(text);
            failed.push(`${url}: ${String(data?.error || data?.message || fallback || `Erro ${response.status}`)}`);
          }
        } catch (e: any) {
          failed.push(`${url}: ${String(e?.message || e)}`);
        }
      }
      if (!items.length) throw new Error(failed[0] || "Nenhuma promoção foi gerada.");
      const newest = items[0];
      setLastGenerated(newest);
      setLiveSteps(Array.isArray(newest.steps) && newest.steps.length ? newest.steps : fakeSteps.map((s) => ({ ...s, status: "success" })));
      setHistory((p) => [...items, ...p.filter((x) => !items.some((g) => g.id === x.id))]);
      if (allowedTabs.includes("generate")) setTab("generate");
      toast({ title: `${items.length} promoção(ões) gerada(s)`, description: failed.length ? `${failed.length} com falha` : undefined });
    } catch (e: any) {
      const detail = String(e?.message || e || "Falha ao gerar promoção.");
      toast({ title: "Falha ao gerar", description: detail, variant: "destructive" });
      setLiveSteps((p) => p.map((s) => ({ ...s, status: "error", detail: detail.slice(0, 220) })));
    } finally {
      window.clearInterval(interval); setGenerating(false); void loadAll({ silent: true });
    }
  }

  async function sendGeneration(item: PromotionGeneration) {
    try { setSendingId(item.id); const res = await apiJson<{ ok: true; offerId: string; targets: number }>(`/promotions/generations/${encodeURIComponent(item.id)}/send`, { method: "POST", body: JSON.stringify({}) }); toast({ title: "Disparo enfileirado", description: `${res.targets} grupos` }); await loadAll(); } catch (e: any) { toast({ title: "Falha ao enviar", description: String(e?.message || e), variant: "destructive" }); } finally { setSendingId(null); }
  }

  async function deleteGeneration(id: string) {
    try { await apiJson(`/promotions/generations/${encodeURIComponent(id)}`, { method: "DELETE" }); setHistory((p) => p.filter((i) => i.id !== id)); if (lastGenerated?.id === id) setLastGenerated(null); toast({ title: "Removido" }); } catch (e: any) { toast({ title: "Erro", description: String(e?.message || e), variant: "destructive" }); }
  }

  async function saveCoupon(next: CouponDraft) { await apiJson("/promotions/coupons", { method: "POST", body: JSON.stringify(next) }); toast({ title: next.id ? "Cupom atualizado" : "Cupom criado" }); await loadAll(); }
  async function deleteCoupon(id: string) { try { await apiJson(`/promotions/coupons/${encodeURIComponent(id)}`, { method: "DELETE" }); setCoupons((p) => p.filter((i) => i.id !== id)); toast({ title: "Cupom removido" }); } catch (e: any) { toast({ title: "Erro", description: String(e?.message || e), variant: "destructive" }); } }
  async function sendCouponGlobal(payload: { couponId: string; templateId: string | null; link: string; targetGroups: string[] | null }) {
    try { setSendingId(payload.couponId); const res = await apiJson<{ ok: true; targets: number }>(`/promotions/coupons/${encodeURIComponent(payload.couponId)}/send-global`, { method: "POST", body: JSON.stringify({ templateId: payload.templateId, link: payload.link, targetGroups: payload.targetGroups }) }); toast({ title: "Cupom enfileirado", description: `${res.targets} grupo(s)` }); setCouponDispatchModalOpen(false); setCouponToDispatch(null); } catch (e: any) { toast({ title: "Falha", description: String(e?.message || e), variant: "destructive" }); } finally { setSendingId(null); }
  }

  if (loading) {
    return (
      <div className="neon-card p-12 text-center">
        <Loader2 className="w-6 h-6 animate-spin inline mr-2 neon-text" />
        <span className="text-muted-foreground">Carregando central de promoções...</span>
        <div className="progress-neon progress-neon-indeterminate mt-4 max-w-xs mx-auto"><div className="progress-neon-bar" /></div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5 mesh-bg">
      {/* Summary cards */}
      {!hideSummaryCards && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { label: "Templates de oferta", value: offerTemplates.length, color: "neon-text" },
            { label: "Cupons cadastrados", value: coupons.length, color: "neon-text-green" },
            { label: "Gerações recentes", value: history.length, color: "neon-text-cyan" },
          ].map((card, i) => (
            <motion.div key={card.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="stat-card">
              <div className="text-xs text-muted-foreground">{card.label}</div>
              <div className={`mt-2 text-3xl font-bold font-mono ${card.color}`}>{card.value}</div>
            </motion.div>
          ))}
        </div>
      )}

      {visibleTabs.length > 1 && <SubTabs tabs={visibleTabs} active={tab} onChange={(k) => setTab(k as PromotionTabKey)} />}

      {/* ═══════ GENERATE TAB ═══════ */}
      {tab === "generate" && allowedTabs.includes("generate") && (
        <div className="space-y-5">
          {/* Link input area */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="neon-card glow-line-top p-5 md:p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold">Gerar Promoção</h2>
                <p className="text-sm text-muted-foreground mt-1">Transforme links de produtos em mensagens promocionais prontas para compartilhar</p>
              </div>
              <div className="hidden md:flex items-center gap-2 badge-info text-[10px]">
                <Zap className="w-3 h-3" /> Auto-detect
              </div>
            </div>

            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              💡 <span>Vincule seu Telegram ao site para enviar links direto no bot e eles aparecerem aqui.</span>
              <span className="neon-text-green cursor-pointer hover:underline">Vincular agora</span>
            </div>

            <div className="neon-card p-4 space-y-4 bg-secondary/10">
              <div className="text-xs text-muted-foreground">💡 Cole até 30 links de uma vez para criar os itens automaticamente.</div>

              <div className="grid grid-cols-1 xl:grid-cols-[1.9fr_200px_200px] gap-3">
                <div>
                  <label className="block text-xs font-medium mb-2">Link do produto *</label>
                  <input value={linkInputs[0] || ""} onChange={(e) => setLinkInputs((c) => [e.target.value, ...c.slice(1)])} placeholder="Cole aqui o link do produto (ex: https://www.amazon.com.br/dp/...)" className="input-neon" />
                  {linkInputs.slice(1).map((v, i) => (
                    <div key={`extra-${i + 1}`} className="mt-2 flex items-center gap-2">
                      <input value={v} onChange={(e) => setLinkInputs((c) => c.map((it, j) => j === i + 1 ? e.target.value : it))} placeholder={`Link #${i + 2}`} className="input-neon" />
                      <button onClick={() => setLinkInputs((c) => c.filter((_, j) => j !== i + 1))} className="w-10 h-10 rounded-xl border border-border bg-secondary/20 flex items-center justify-center hover:bg-red-500/10 hover:border-red-500/20 transition-colors"><X className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
                <div>
                  <label className="block text-xs font-medium mb-2">Loja *</label>
                  <select value={selectedStore} onChange={(e) => setSelectedStore(e.target.value)} className="input-neon">
                    <option value="">Selecione a loja...</option>
                    <option value="mercadolivre">Mercado Livre</option>
                    <option value="amazon">Amazon</option>
                    <option value="shopee">Shopee</option>
                    <option value="magalu">Magazine Luiza</option>
                    <option value="aliexpress">AliExpress</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-2">Template *</label>
                  <select value={selectedTemplateId} onChange={(e) => setSelectedTemplateId(e.target.value)} className="input-neon">
                    {offerTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button onClick={() => { if (canAddMoreLinks) setLinkInputs((c) => [...c, ""]); }} disabled={!canAddMoreLinks} className="btn-neon text-xs py-2 disabled:opacity-50">
                  <Plus className="w-3.5 h-3.5 inline mr-1" /> Adicionar link
                </button>
                <span className="text-xs text-muted-foreground font-mono">{linkInputs.length}/30</span>
                <button onClick={() => setLinkInputs([""])} className="rounded-lg border border-border bg-secondary/20 px-3 py-2 text-xs hover:bg-secondary/30 transition-colors">Limpar tudo</button>

                <div className="ml-auto flex items-center gap-3">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <input type="checkbox" checked={autoSend} onChange={(e) => setAutoSend(e.target.checked)} className="rounded border-border accent-[hsl(var(--neon-purple))]" />
                    Envio automático
                  </label>
                  <button onClick={() => void generatePromotion()} disabled={generating} className="btn-neon-green rounded-xl text-xs py-2.5 px-5 disabled:opacity-50 whitespace-nowrap">
                    {generating ? <Loader2 className="w-4 h-4 animate-spin inline mr-1.5" /> : <Wand2 className="w-4 h-4 inline mr-1.5" />}
                    Gerar {Math.max(1, normalizedLinks.length)} promoção(ões)
                  </button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Generated product card */}
          <AnimatePresence mode="wait">
            {lastGenerated && (
              <ProductDataCard
                key={lastGenerated.id}
                gen={lastGenerated}
                coupons={coupons}
                selectedCouponId={selectedCouponId}
                setSelectedCouponId={setSelectedCouponId}
                onSend={sendGeneration}
                sendingId={sendingId}
              />
            )}
          </AnimatePresence>

          {/* Pipeline steps */}
          <details className="group">
            <summary className="cursor-pointer text-xs text-muted-foreground select-none flex items-center gap-2 hover:text-foreground transition-colors">
              <ChevronDown className="w-3.5 h-3.5 transition-transform group-open:rotate-180" />
              Detalhes técnicos da geração
            </summary>
            <div className="mt-3">
              <NeonSteps steps={liveSteps.length ? liveSteps : [{ key: "idle", label: "Aguardando geração", status: "info", detail: "Cole um link e clique em gerar promoção." }]} running={generating} />
            </div>
          </details>
        </div>
      )}

      {/* ═══════ HISTORY TAB ═══════ */}
      {tab === "history" && allowedTabs.includes("history") && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="neon-card p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <div className="text-sm font-semibold">Histórico de gerações</div>
              <div className="text-xs text-muted-foreground">Itens gerados recentemente com ações rápidas.</div>
            </div>
            <button onClick={() => void loadAll()} className="btn-neon text-xs py-2">
              <RefreshCw className="w-3.5 h-3.5 inline mr-1" /> Atualizar
            </button>
          </div>
          <div className="space-y-2">
            {!history.length && <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Nenhuma geração ainda.</div>}
            {history.map((item, i) => (
              <motion.div key={item.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className="rounded-xl border border-border bg-secondary/10 p-4 hover:border-primary/20 transition-all group">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate group-hover:neon-text transition-all">{item.title || "Oferta"}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{fmtDate(item.createdAt)} · {item.platform} · {item.templateName || "template"}</div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <button onClick={() => { setLastGenerated(item); setTab("generate"); setLiveSteps(item.steps || []); }} className="rounded-lg border border-border bg-secondary/20 px-3 py-1.5 text-xs hover:bg-secondary/30 transition-colors">Ver</button>
                    <button onClick={() => void sendGeneration(item)} disabled={sendingId === item.id} className="btn-neon text-xs py-1.5 px-3 disabled:opacity-50">
                      {sendingId === item.id ? <Loader2 className="w-3 h-3 animate-spin inline mr-1" /> : <Send className="w-3 h-3 inline mr-1" />}Enviar
                    </button>
                    <button onClick={() => void deleteGeneration(item.id)} className="btn-neon-pink text-xs py-1.5 px-3">
                      <Trash2 className="w-3 h-3 inline mr-1" />Excluir
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* ═══════ COUPONS TAB ═══════ */}
      {tab === "coupons" && allowedTabs.includes("coupons") && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="neon-card p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <div className="text-sm font-semibold">Cupons manuais</div>
              <div className="text-xs text-muted-foreground">Cadastro, gestão e disparo global usando template de cupom.</div>
            </div>
            <button onClick={() => { setCouponDraft({ name: "", code: "", discountType: "percent", discountValue: "", platform: "geral", notes: "", enabled: true }); setCouponModalOpen(true); }} className="btn-neon text-xs py-2">
              <Plus className="w-3.5 h-3.5 inline mr-1" /> Novo cupom
            </button>
          </div>
          <div className="space-y-2">
            {!coupons.length && <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Nenhum cupom cadastrado.</div>}
            {coupons.map((coupon, i) => (
              <motion.div key={coupon.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="rounded-xl border border-border bg-secondary/10 p-4 hover:border-primary/20 transition-all group">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate flex items-center gap-2">
                      <Ticket className="w-4 h-4 neon-text" />
                      <span className="font-mono">{coupon.code}</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{coupon.name} · {couponDiscountLabel(coupon)} · {coupon.platform}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => { setCouponDraft({ id: coupon.id, name: coupon.name, code: coupon.code, discountType: coupon.discountType, discountValue: coupon.discountValue, platform: coupon.platform, notes: coupon.notes, enabled: coupon.enabled }); setCouponModalOpen(true); }}
                      className="rounded-lg border border-border bg-secondary/20 px-3 py-1.5 text-xs hover:bg-secondary/30 transition-colors">Editar</button>
                    <button onClick={() => { setCouponToDispatch(coupon); setCouponDispatchModalOpen(true); }} disabled={sendingId === coupon.id}
                      className="btn-neon text-xs py-1.5 px-3 disabled:opacity-50">
                      {sendingId === coupon.id ? <Loader2 className="w-3 h-3 animate-spin inline mr-1" /> : <Sparkles className="w-3 h-3 inline mr-1" />}Disparo global
                    </button>
                    <button onClick={() => void deleteCoupon(coupon.id)} className="btn-neon-pink text-xs py-1.5 px-3">
                      <Trash2 className="w-3 h-3 inline mr-1" />Excluir
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      <CouponEditorModal open={couponModalOpen} draft={couponDraft} onClose={() => setCouponModalOpen(false)} onSave={saveCoupon} />
      <CouponDispatchModal open={couponDispatchModalOpen} coupon={couponToDispatch} templates={templates} destinationGroups={destinationGroups} announceFooter={announceFooter} sending={sendingId === couponToDispatch?.id} onClose={() => { if (sendingId === couponToDispatch?.id) return; setCouponDispatchModalOpen(false); setCouponToDispatch(null); }} onConfirm={sendCouponGlobal} />
    </motion.div>
  );
}
