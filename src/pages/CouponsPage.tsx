import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Plus, Ticket, Trash2, Pencil, Copy, Sparkles, X, Loader2,
  RefreshCw, Search, Globe2, Users, CheckCircle2, Send,
  Upload, ImageIcon, Film, Music, AlertTriangle, Zap,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { buildAuthHeaders } from "@/features/auth/auth";
import { getControlApiBase } from "@/lib/api";
import { DashboardLayout } from "@/components/DashboardLayout";
import { cn } from "@/lib/utils";

/* ─── Types ─── */
type DiscountType = "percent" | "fixed" | "custom";
type DispatchScope = "all" | "selected" | "single";

interface Coupon {
  id: string; name: string; code: string;
  discountType: DiscountType; discountValue: string;
  platform: string; notes: string; enabled: boolean;
  createdAt: number; updatedAt: number;
}
interface CouponDraft {
  id?: string; name: string; code: string;
  discountType: DiscountType; discountValue: string;
  platform: string; notes: string; enabled: boolean;
}
interface Template { id: string; name: string; kind: string; body: string; updatedAt: number; }
interface Group { id: string; groupId?: string; name?: string; destinationEnabled?: boolean; sendingEnabled?: boolean; }

/* ─── API helpers ─── */
const CACHE_KEY = "control_api_base_resolved_v2";
let resolvedBase = "";
const API_ENV = getControlApiBase();

function normalize(b: string) { return String(b || "").trim().replace(/\/+$/, ""); }
function getKey(g: Group) { return String(g.groupId || g.id || "").trim(); }
function getLabel(g: Group) { return String(g.name || "").trim() || getKey(g) || "Grupo"; }
function discountLabel(c: Coupon) {
  if (c.discountType === "fixed") return `R$ ${c.discountValue} OFF`;
  if (c.discountType === "custom") return c.discountValue;
  return `${c.discountValue}%`;
}
function platformLabel(p: string) {
  const m: Record<string, string> = {
    mercadolivre: "Mercado Livre", amazon: "Amazon", shopee: "Shopee",
    magalu: "Magazine Luiza", aliexpress: "AliExpress", geral: "Geral",
  };
  return m[p?.toLowerCase()] || p || "—";
}

function candidates(base: string) {
  const stored = normalize(resolvedBase || (() => { try { return localStorage.getItem(CACHE_KEY) || ""; } catch { return ""; } })());
  const b = normalize(base || "/api/control");
  const parsed = (() => { try { return new URL(b, window.location.origin); } catch { return null; } })();
  const envPath = parsed ? parsed.pathname.replace(/\/+$/, "") : b;
  const shortPath = envPath.endsWith("/api/control") ? envPath.slice(0, -"/api/control".length) + "/control" : "/control";
  const apiPath = envPath.endsWith("/api/control") ? envPath.slice(0, -"/control".length) : "/api";
  return Array.from(new Set([stored, b, normalize(envPath), normalize(shortPath), normalize(apiPath)].filter(Boolean)));
}

async function controlFetch(path: string, init?: RequestInit) {
  const p = path.startsWith("/") ? path : `/${path}`;
  const hasBody = init?.body != null;
  const baseHeaders: Record<string, string> = hasBody ? { "Content-Type": "application/json" } : {};
  const headers = { ...baseHeaders, ...buildAuthHeaders(init?.headers as HeadersInit) };
  let last: unknown;
  for (const base of candidates(API_ENV)) {
    try {
      const res = await fetch(`${base}${p}`, { ...init, headers });
      const text = await res.text();
      let data: any; try { data = JSON.parse(text); } catch { data = null; }
      if (/<html/i.test(text.slice(0, 200))) { last = new Error(`HTML from ${base}`); continue; }
      resolvedBase = base; try { localStorage.setItem(CACHE_KEY, base); } catch { /**/ }
      return { res, data };
    } catch (e) { last = e; }
  }
  throw last instanceof Error ? last : new Error("Falha ao conectar com API");
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const { res, data } = await controlFetch(path, init);
  if (!res.ok) throw new Error(String(data?.error || data?.message || `Erro ${res.status}`));
  return (data ?? {}) as T;
}

/* ─── Coupon Editor Modal ─── */
const BLANK: CouponDraft = { name: "", code: "", discountType: "percent", discountValue: "", platform: "geral", notes: "", enabled: true };

function CouponEditorModal({ draft, onClose, onSave }: { draft: CouponDraft; onClose: () => void; onSave: (d: CouponDraft) => Promise<void>; }) {
  const [local, setLocal] = useState<CouponDraft>(draft);
  const [saving, setSaving] = useState(false);
  useEffect(() => setLocal(draft), [draft]);

  async function submit() {
    if (!local.code.trim()) { toast({ title: "Código obrigatório", variant: "destructive" }); return; }
    if (!local.discountValue.trim()) { toast({ title: "Valor do desconto obrigatório", variant: "destructive" }); return; }
    try { setSaving(true); await onSave(local); onClose(); } catch (e: any) {
      toast({ title: "Erro ao salvar", description: String(e?.message || e), variant: "destructive" });
    } finally { setSaving(false); }
  }

  const upd = (k: keyof CouponDraft, v: any) => setLocal((p) => ({ ...p, [k]: v }));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.97 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
        className="modal-content max-w-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center animate-neon-breathe">
              <Ticket className="w-5 h-5 neon-text" />
            </div>
            <div>
              <div className="text-lg font-bold">{local.id ? "Editar cupom" : "Novo cupom"}</div>
              <div className="text-xs text-muted-foreground">Preencha os dados do cupom promocional</div>
            </div>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-xl border border-border bg-secondary/30 flex items-center justify-center hover:bg-secondary/50 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-muted-foreground mb-1.5 font-medium">Nome interno *</label>
            <input value={local.name} onChange={(e) => upd("name", e.target.value)} placeholder="Ex: Cupom ML Janeiro" className="input-neon" />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1.5 font-medium">Código do cupom *</label>
            <input value={local.code} onChange={(e) => upd("code", e.target.value.toUpperCase())} placeholder="Ex: PROMO20" className="input-neon font-mono tracking-wider" disabled={!!local.id} />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1.5 font-medium">Tipo de desconto</label>
            <select value={local.discountType} onChange={(e) => upd("discountType", e.target.value)} className="input-neon">
              <option value="percent">Porcentagem (%)</option>
              <option value="fixed">Valor fixo (R$)</option>
              <option value="custom">Texto livre</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1.5 font-medium">
              Valor do desconto *
            </label>
            <input
              value={local.discountValue}
              onChange={(e) => upd("discountValue", e.target.value)}
              placeholder={local.discountType === "percent" ? "Ex: 20" : local.discountType === "fixed" ? "Ex: 50,00" : "Ex: Desconto especial"}
              className="input-neon"
            />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1.5 font-medium">Plataforma</label>
            <select value={local.platform} onChange={(e) => upd("platform", e.target.value)} className="input-neon">
              <option value="geral">Geral</option>
              <option value="mercadolivre">Mercado Livre</option>
              <option value="amazon">Amazon</option>
              <option value="shopee">Shopee</option>
              <option value="magalu">Magazine Luiza</option>
              <option value="aliexpress">AliExpress</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1.5 font-medium">Status</label>
            <div className="flex items-center gap-3 h-10">
              <button
                onClick={() => upd("enabled", !local.enabled)}
                className={cn(
                  "relative w-12 h-6 rounded-full transition-colors",
                  local.enabled ? "bg-emerald-500" : "bg-secondary/60"
                )}
              >
                <span className={cn(
                  "absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all",
                  local.enabled ? "left-7" : "left-1"
                )} />
              </button>
              <span className="text-sm">{local.enabled ? "Ativo" : "Inativo"}</span>
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-muted-foreground mb-1.5 font-medium">Descrição / observações</label>
            <textarea value={local.notes} onChange={(e) => upd("notes", e.target.value)} placeholder="Texto descritivo do cupom — usado no template {coupon_description}" className="input-neon min-h-[80px] py-3" />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button onClick={onClose} className="rounded-xl border border-border px-5 py-2.5 text-sm hover:bg-secondary/30 transition-colors">Cancelar</button>
          <button onClick={submit} disabled={saving} className="btn-neon disabled:opacity-50 px-5 py-2.5">
            {saving ? <Loader2 className="w-4 h-4 animate-spin inline mr-1.5" /> : <Sparkles className="w-4 h-4 inline mr-1.5" />}
            {local.id ? "Atualizar cupom" : "Criar cupom"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Media item type ─── */
interface MediaItem { id: string; file: File; url: string; type: "image" | "video" | "audio"; }

/* ─── Dispatch Modal ─── */
function DispatchModal({ coupon, templates, groups, announceFooter, onClose, onConfirm }: {
  coupon: Coupon; templates: Template[]; groups: Group[]; announceFooter: string;
  onClose: () => void; onConfirm: (p: { couponId: string; templateId: string | null; link: string; targetGroups: string[] | null }) => Promise<void>;
}) {
  const [scope, setScope] = useState<DispatchScope>("selected");
  const [templateId, setTemplateId] = useState("");
  const [link, setLink] = useState("https://linktr.ee/hypeofertas");
  const [groupSearch, setGroupSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [singleId, setSingleId] = useState("");
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [step, setStep] = useState<"config" | "confirm">("config");
  const [sending, setSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const couponTemplates = useMemo(() => {
    const ct = templates.filter((t) => t.kind === "coupon");
    return ct.length ? ct : [{
      id: "coupon_default", name: "Padrão do sistema", kind: "coupon",
      body: "🎟️ *{coupon}* — {discount}\n\n💬 {coupon_description}\n\n🔗 {link}\n\n{announce_footer}",
      updatedAt: Date.now(),
    }];
  }, [templates]);

  useEffect(() => {
    setSelected(groups.map(getKey));
    setTemplateId(couponTemplates[0]?.id || "");
  }, [groups.length, couponTemplates.length]);

  const filteredGroups = useMemo(() => {
    const q = groupSearch.trim().toLowerCase();
    return groups.filter((g) => !q || getLabel(g).toLowerCase().includes(q) || getKey(g).toLowerCase().includes(q));
  }, [groups, groupSearch]);

  const targets = useMemo(() => {
    if (scope === "all") return groups.map(getKey).filter(Boolean);
    if (scope === "single") return [singleId].filter(Boolean);
    return selected.filter(Boolean);
  }, [scope, groups, singleId, selected]);

  const selTemplate = couponTemplates.find((t) => t.id === templateId) || couponTemplates[0];

  const preview = useMemo(() => {
    if (!coupon || !selTemplate) return "";
    const vars: Record<string, string> = {
      title: coupon.name || `Cupom ${coupon.code}`,
      coupon: coupon.code,
      discount: discountLabel(coupon),
      coupon_description: coupon.notes || "Cupom promocional",
      link: link || "https://...",
      announce_footer: announceFooter || "",
    };
    let out = selTemplate.body || "";
    Object.entries(vars).forEach(([k, v]) => { out = out.replace(new RegExp(`\\{${k}\\}`, "g"), v); });
    return out.replace(/\n{3,}/g, "\n\n").trim();
  }, [coupon, selTemplate, link, announceFooter]);

  const canProceed = Boolean(selTemplate && link.trim() && targets.length > 0);

  /* ─ Media handlers ─ */
  const addFiles = useCallback((files: FileList | null) => {
    if (!files) return;
    const newItems: MediaItem[] = [];
    Array.from(files).forEach((file) => {
      const type = file.type.startsWith("video/") ? "video"
        : file.type.startsWith("audio/") ? "audio" : "image";
      newItems.push({ id: `${Date.now()}-${Math.random()}`, file, url: URL.createObjectURL(file), type });
    });
    setMediaItems((p) => [...p, ...newItems]);
  }, []);

  const removeMedia = (id: string) => setMediaItems((p) => { const item = p.find((i) => i.id === id); if (item) URL.revokeObjectURL(item.url); return p.filter((i) => i.id !== id); });

  const onDrop = (e: React.DragEvent) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); };

  /* ─ Send ─ */
  async function handleSend() {
    if (!canProceed) return;
    try {
      setSending(true);
      await onConfirm({ couponId: coupon.id, templateId: selTemplate?.id || null, link, targetGroups: scope === "all" ? null : targets });
      onClose();
    } finally { setSending(false); }
  }

  const mediaIcon = (type: MediaItem["type"]) => {
    if (type === "video") return <Film className="w-5 h-5 text-blue-400" />;
    if (type === "audio") return <Music className="w-5 h-5 text-purple-400" />;
    return <ImageIcon className="w-5 h-5 text-emerald-400" />;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 32, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 32, scale: 0.96 }}
        transition={{ type: "spring", stiffness: 380, damping: 28 }}
        className="modal-content w-full max-w-6xl max-h-[95vh] overflow-hidden flex flex-col"
        style={{ boxShadow: "0 0 0 1px hsl(var(--neon-purple)/.25), 0 0 60px hsl(var(--neon-purple)/.12), 0 32px 80px rgba(0,0,0,.5)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glow bar on top */}
        <div className="h-px w-full flex-shrink-0" style={{ background: "linear-gradient(90deg, transparent, hsl(var(--neon-purple)/.8) 30%, hsl(var(--neon-green)/.6) 70%, transparent)" }} />

        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-border/60 flex-shrink-0">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-primary/15 flex items-center justify-center">
                <Zap className="w-6 h-6 neon-text" />
              </div>
              <motion.div
                className="absolute inset-0 rounded-2xl"
                animate={{ boxShadow: ["0 0 10px hsl(var(--neon-purple)/.3)", "0 0 25px hsl(var(--neon-purple)/.6)", "0 0 10px hsl(var(--neon-purple)/.3)"] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            </div>
            <div>
              <h2 className="text-xl font-bold">Disparo de Cupom</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                Configure template, mídia e grupos · <span className="neon-text font-mono font-bold">{coupon.code}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Step indicator */}
            <div className="hidden sm:flex items-center gap-2 text-xs">
              <div className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all", step === "config" ? "border-primary/50 bg-primary/15 text-primary font-medium" : "border-border/40 text-muted-foreground")}>
                <span className="w-4 h-4 rounded-full bg-current/20 flex items-center justify-center text-[10px] font-bold">1</span>
                Configurar
              </div>
              <div className="w-6 h-px bg-border/60" />
              <div className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all", step === "confirm" ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-400 font-medium" : "border-border/40 text-muted-foreground")}>
                <span className="w-4 h-4 rounded-full bg-current/20 flex items-center justify-center text-[10px] font-bold">2</span>
                Confirmar
              </div>
            </div>
            <button onClick={onClose} className="w-9 h-9 rounded-xl border border-border bg-secondary/30 flex items-center justify-center hover:bg-secondary/60 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            {step === "config" ? (
              <motion.div
                key="config"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 xl:grid-cols-[1fr_420px] divide-y xl:divide-y-0 xl:divide-x divide-border/40"
              >
                {/* ── LEFT: Config ── */}
                <div className="p-6 space-y-5 overflow-y-auto">

                  {/* Coupon badge */}
                  <div className="flex items-center gap-3 p-3 rounded-2xl border border-primary/20 bg-primary/5">
                    <Ticket className="w-5 h-5 neon-text flex-shrink-0" />
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-base">{coupon.code}</div>
                      <div className="text-xs text-muted-foreground">{coupon.name} · {discountLabel(coupon)} · {platformLabel(coupon.platform)}</div>
                    </div>
                    <span className="ml-auto badge-info text-[10px] whitespace-nowrap">{discountLabel(coupon)}</span>
                  </div>

                  {/* Template */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Template</label>
                    <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} className="input-neon">
                      {couponTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                    {selTemplate && (
                      <div className="rounded-xl border border-border/40 bg-secondary/10 p-3 text-xs font-mono text-muted-foreground leading-relaxed">
                        {selTemplate.body}
                      </div>
                    )}
                  </div>

                  {/* Link */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Link de destino</label>
                    <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://..." className="input-neon" />
                  </div>

                  {/* Media upload */}
                  <div className="space-y-3">
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Mídia (opcional)</label>

                    <input ref={fileInputRef} type="file" multiple accept="image/*,video/*,audio/*" className="hidden"
                      onChange={(e) => addFiles(e.target.files)} />

                    <div
                      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={onDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={cn(
                        "relative rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-300 p-6 text-center",
                        dragOver
                          ? "border-primary bg-primary/10 scale-[1.01]"
                          : "border-border/50 hover:border-primary/40 hover:bg-secondary/20"
                      )}
                    >
                      {dragOver && (
                        <motion.div
                          className="absolute inset-0 rounded-2xl pointer-events-none"
                          animate={{ boxShadow: ["0 0 20px hsl(var(--neon-purple)/.3)", "0 0 40px hsl(var(--neon-purple)/.5)", "0 0 20px hsl(var(--neon-purple)/.3)"] }}
                          transition={{ duration: 0.8, repeat: Infinity }}
                        />
                      )}
                      <Upload className="w-7 h-7 mx-auto mb-2 text-muted-foreground" />
                      <div className="text-sm font-medium">Arraste arquivos aqui</div>
                      <div className="text-xs text-muted-foreground mt-1">ou clique para selecionar · imagens, vídeos, áudios</div>
                    </div>

                    {mediaItems.length > 0 && (
                      <div className="grid grid-cols-2 gap-2">
                        {mediaItems.map((item) => (
                          <motion.div
                            key={item.id}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="relative group rounded-xl border border-border/50 bg-secondary/10 overflow-hidden"
                          >
                            {item.type === "image" ? (
                              <img src={item.url} alt={item.file.name} className="w-full h-20 object-cover" />
                            ) : (
                              <div className="w-full h-20 flex items-center justify-center gap-2">
                                {mediaIcon(item.type)}
                                <span className="text-xs text-muted-foreground truncate max-w-[100px]">{item.file.name}</span>
                              </div>
                            )}
                            <button
                              onClick={() => removeMedia(item.id)}
                              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="w-3 h-3 text-white" />
                            </button>
                            <div className="absolute bottom-1 left-1">
                              <span className="text-[9px] bg-black/60 text-white rounded px-1.5 py-0.5 capitalize">{item.type}</span>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Groups */}
                  <div className="space-y-3">
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Grupos de destino</label>

                    <div className="grid grid-cols-3 gap-2">
                      {([
                        { key: "all" as DispatchScope, icon: <Globe2 className="w-3.5 h-3.5" />, label: "Todos", desc: `${groups.length}g` },
                        { key: "selected" as DispatchScope, icon: <Users className="w-3.5 h-3.5" />, label: "Selecionar", desc: `${selected.length}g` },
                        { key: "single" as DispatchScope, icon: <CheckCircle2 className="w-3.5 h-3.5" />, label: "Um", desc: "específico" },
                      ]).map((opt) => (
                        <button key={opt.key} onClick={() => setScope(opt.key)}
                          className={cn("rounded-xl border p-2.5 text-left text-xs transition-all", scope === opt.key ? "border-primary/50 bg-primary/15 neon-border" : "border-border/50 bg-secondary/10 hover:border-primary/25 hover:bg-secondary/20")}>
                          <div className="flex items-center gap-1.5 font-semibold mb-0.5">{opt.icon} {opt.label}</div>
                          <div className="opacity-60 text-[10px]">{opt.desc}</div>
                        </button>
                      ))}
                    </div>

                    {scope === "single" && (
                      <select value={singleId} onChange={(e) => setSingleId(e.target.value)} className="input-neon">
                        <option value="">Selecione um grupo...</option>
                        {groups.map((g) => <option key={getKey(g)} value={getKey(g)}>{getLabel(g)}</option>)}
                      </select>
                    )}

                    {scope === "selected" && (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                            <input value={groupSearch} onChange={(e) => setGroupSearch(e.target.value)} placeholder="Buscar grupo..." className="input-neon pl-9 py-2 text-sm" />
                          </div>
                          <button onClick={() => setSelected(filteredGroups.map(getKey))} className="rounded-xl border border-border/50 bg-secondary/20 px-3 text-xs hover:bg-secondary/40 transition-colors">Todos</button>
                          <button onClick={() => setSelected([])} className="rounded-xl border border-border/50 bg-secondary/20 px-3 text-xs hover:bg-secondary/40 transition-colors">Limpar</button>
                        </div>

                        <div className="max-h-[200px] overflow-y-auto rounded-xl border border-border/40 bg-secondary/5 p-1.5 space-y-0.5">
                          {filteredGroups.length === 0 ? (
                            <div className="text-xs text-muted-foreground text-center py-4">Nenhum grupo encontrado</div>
                          ) : filteredGroups.map((g) => {
                            const id = getKey(g);
                            const checked = selected.includes(id);
                            return (
                              <label key={id} className={cn("flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-colors text-sm", checked ? "bg-primary/10 text-primary" : "hover:bg-secondary/30")}>
                                <div className={cn("w-4 h-4 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all", checked ? "bg-primary border-primary" : "border-muted-foreground/40")}>
                                  {checked && <span className="text-white text-[9px] font-bold">✓</span>}
                                </div>
                                <input type="checkbox" checked={checked} onChange={() => setSelected((p) => checked ? p.filter((x) => x !== id) : [...p, id])} className="sr-only" />
                                <span className="truncate">{getLabel(g)}</span>
                              </label>
                            );
                          })}
                        </div>
                        <div className="text-xs text-muted-foreground pl-1">{targets.length} grupo(s) selecionado(s)</div>
                      </div>
                    )}

                    {scope === "all" && (
                      <div className="text-xs text-muted-foreground px-1">Será enviado para todos os <strong>{groups.length}</strong> grupos ativos.</div>
                    )}
                  </div>
                </div>

                {/* ── RIGHT: Live Preview ── */}
                <div className="p-6 space-y-4 bg-secondary/5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Prévia em tempo real</div>

                  {/* WhatsApp phone mockup */}
                  <div className="rounded-2xl overflow-hidden border border-border/50" style={{ background: "#0B141A" }}>
                    {/* WA header */}
                    <div className="flex items-center gap-3 px-4 py-3 border-b border-white/5" style={{ background: "#202C33" }}>
                      <div className="w-8 h-8 rounded-full bg-primary/30 flex items-center justify-center text-xs font-bold neon-text">B</div>
                      <div>
                        <div className="text-[13px] font-medium text-white">Bot Afiliado</div>
                        <div className="text-[10px] text-gray-400">online</div>
                      </div>
                    </div>

                    {/* Message area */}
                    <div className="p-4 min-h-[260px] space-y-3">
                      {/* Media preview inside chat */}
                      {mediaItems.length > 0 && (
                        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                          className="rounded-2xl rounded-tl-sm overflow-hidden max-w-[85%]" style={{ background: "#202C33" }}>
                          {mediaItems[0].type === "image" ? (
                            <img src={mediaItems[0].url} alt="" className="w-full max-h-[140px] object-cover" />
                          ) : (
                            <div className="flex items-center gap-2 p-3">
                              {mediaIcon(mediaItems[0].type)}
                              <span className="text-xs text-gray-300">{mediaItems[0].file.name}</span>
                            </div>
                          )}
                          {mediaItems.length > 1 && (
                            <div className="px-3 py-1.5 text-[10px] text-gray-400">+{mediaItems.length - 1} arquivo(s)</div>
                          )}
                        </motion.div>
                      )}

                      {/* Text message bubble */}
                      <motion.div
                        key={preview.slice(0, 30)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="rounded-2xl rounded-tl-sm p-3.5 max-w-[85%] shadow-md"
                        style={{ background: "#202C33" }}
                      >
                        <pre className="text-[13px] text-gray-100 whitespace-pre-wrap font-sans leading-[1.6]">
                          {preview || "Selecione um template para ver a prévia..."}
                        </pre>
                        <div className="text-[10px] text-gray-500 text-right mt-2 flex items-center justify-end gap-1">
                          {new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                          <span style={{ color: "#4FC3F7" }}>✓✓</span>
                        </div>
                      </motion.div>
                    </div>
                  </div>

                  {/* Stats row */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      { label: "Chars", value: preview.length },
                      { label: "Grupos", value: targets.length },
                      { label: "Mídias", value: mediaItems.length },
                    ].map((s) => (
                      <div key={s.label} className="rounded-xl border border-border/40 bg-secondary/10 py-2">
                        <div className="text-base font-bold neon-text">{s.value}</div>
                        <div className="text-[10px] text-muted-foreground">{s.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Proceed button */}
                  <button
                    onClick={() => canProceed && setStep("confirm")}
                    disabled={!canProceed}
                    className="btn-neon-green w-full py-3 text-sm font-semibold disabled:opacity-40 transition-all"
                  >
                    <Sparkles className="w-4 h-4 inline mr-2" />
                    Revisar e confirmar disparo
                  </button>

                  {!canProceed && (
                    <p className="text-[11px] text-muted-foreground text-center">
                      {!link.trim() ? "Adicione um link de destino" : targets.length === 0 ? "Selecione ao menos um grupo" : ""}
                    </p>
                  )}
                </div>
              </motion.div>
            ) : (
              /* ── STEP 2: Confirm ── */
              <motion.div
                key="confirm"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col items-center justify-center p-10 gap-6 min-h-[500px]"
              >
                {/* Animated glow orb */}
                <div className="relative">
                  <motion.div
                    className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center"
                    animate={{
                      boxShadow: [
                        "0 0 20px hsl(var(--neon-purple)/.4), 0 0 60px hsl(var(--neon-purple)/.15)",
                        "0 0 40px hsl(var(--neon-purple)/.7), 0 0 100px hsl(var(--neon-purple)/.3)",
                        "0 0 20px hsl(var(--neon-purple)/.4), 0 0 60px hsl(var(--neon-purple)/.15)",
                      ],
                    }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <Zap className="w-10 h-10 neon-text" />
                  </motion.div>

                  {/* Rotating ring */}
                  <motion.div
                    className="absolute inset-[-8px] rounded-full border-2 border-dashed border-primary/30"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                  />
                </div>

                <div className="text-center space-y-2">
                  <h3 className="text-2xl font-bold">Confirmar Disparo</h3>
                  <p className="text-muted-foreground text-sm max-w-sm">
                    Revise os detalhes antes de enviar. Esta ação enfileirará o cupom para todos os grupos selecionados.
                  </p>
                </div>

                {/* Summary cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-lg">
                  {[
                    { label: "Cupom", value: coupon.code, icon: "🎟️" },
                    { label: "Template", value: selTemplate?.name || "—", icon: "📋" },
                    { label: "Grupos", value: `${targets.length}`, icon: "👥" },
                    { label: "Mídias", value: `${mediaItems.length}`, icon: "📎" },
                  ].map((s) => (
                    <motion.div
                      key={s.label}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-2xl border border-primary/20 bg-primary/5 p-3 text-center"
                    >
                      <div className="text-xl mb-1">{s.icon}</div>
                      <div className="text-xs font-bold truncate">{s.value}</div>
                      <div className="text-[10px] text-muted-foreground">{s.label}</div>
                    </motion.div>
                  ))}
                </div>

                <div className="flex gap-3 w-full max-w-sm">
                  <button
                    onClick={() => setStep("config")}
                    disabled={sending}
                    className="flex-1 rounded-xl border border-border px-5 py-3 text-sm font-medium hover:bg-secondary/30 transition-colors disabled:opacity-50"
                  >
                    ← Voltar
                  </button>

                  <motion.button
                    onClick={handleSend}
                    disabled={sending}
                    whileTap={{ scale: 0.97 }}
                    className="flex-1 relative rounded-xl py-3 text-sm font-bold overflow-hidden disabled:opacity-60"
                    style={{ background: "linear-gradient(135deg, hsl(var(--neon-green)/.3), hsl(var(--neon-green)/.5))", border: "1px solid hsl(var(--neon-green)/.5)", color: "hsl(var(--neon-green))" }}
                  >
                    {/* Running glow animation */}
                    {!sending && (
                      <motion.div
                        className="absolute inset-0 pointer-events-none"
                        animate={{ x: ["-100%", "200%"] }}
                        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                        style={{ background: "linear-gradient(90deg, transparent, hsl(var(--neon-green)/.3), transparent)", width: "50%" }}
                      />
                    )}
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      {sending ? "Disparando..." : "Disparar agora"}
                    </span>
                  </motion.button>
                </div>

                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  O envio será processado em fila — pode levar alguns segundos por grupo.
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Main Page ─── */
const LIMIT = 25;

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [announceFooter, setAnnounceFooter] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterPlatform, setFilterPlatform] = useState("all");

  const [editorDraft, setEditorDraft] = useState<CouponDraft | null>(null);
  const [dispatchCoupon, setDispatchCoupon] = useState<Coupon | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  async function loadData() {
    try {
      setLoading(true);
      const [tplData, couponsData, groupsData, footerData] = await Promise.allSettled([
        apiJson<{ ok: true; items: Template[] }>("/promotions/templates"),
        apiJson<{ ok: true; items: Coupon[] }>("/promotions/coupons"),
        apiJson<{ ok: true; items: Group[] }>("/groups?role=destination&limit=500"),
        apiJson<{ ok: true; footer: string }>("/promotions/footer"),
      ]);
      if (tplData.status === "fulfilled") setTemplates(Array.isArray(tplData.value?.items) ? tplData.value.items : []);
      if (couponsData.status === "fulfilled") setCoupons(Array.isArray(couponsData.value?.items) ? couponsData.value.items : []);
      if (groupsData.status === "fulfilled") setGroups(Array.isArray(groupsData.value?.items) ? groupsData.value.items.filter((g) => g.destinationEnabled || g.sendingEnabled) : []);
      if (footerData.status === "fulfilled") setAnnounceFooter(footerData.value?.footer || "");
    } catch (e: any) {
      toast({ title: "Erro ao carregar dados", description: String(e?.message || e), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  async function saveCoupon(draft: CouponDraft) {
    await apiJson("/promotions/coupons", { method: "POST", body: JSON.stringify(draft) });
    toast({ title: draft.id ? "✅ Cupom atualizado" : "✅ Cupom criado" });
    await loadData();
  }

  async function deleteCoupon(id: string) {
    try {
      setActionLoading(id);
      setConfirmDelete(null);
      await apiJson(`/promotions/coupons/${encodeURIComponent(id)}`, { method: "DELETE" });
      setCoupons((p) => p.filter((c) => c.id !== id));
      toast({ title: "✅ Cupom removido" });
    } catch (e: any) {
      toast({ title: "Erro ao remover", description: String(e?.message || e), variant: "destructive" });
    } finally { setActionLoading(null); }
  }

  async function duplicateCoupon(c: Coupon) {
    const draft: CouponDraft = {
      name: `${c.name} (cópia)`, code: `${c.code}2`,
      discountType: c.discountType, discountValue: c.discountValue,
      platform: c.platform, notes: c.notes, enabled: c.enabled,
    };
    await saveCoupon(draft);
  }

  async function dispatchConfirm(payload: { couponId: string; templateId: string | null; link: string; targetGroups: string[] | null }) {
    const res = await apiJson<{ ok: true; targets: number }>(
      `/promotions/coupons/${encodeURIComponent(payload.couponId)}/send-global`,
      { method: "POST", body: JSON.stringify({ templateId: payload.templateId, link: payload.link, targetGroups: payload.targetGroups }) }
    );
    toast({ title: "✅ Cupom enfileirado", description: `${res.targets} grupo(s) notificado(s)` });
  }

  const platforms = useMemo(() => Array.from(new Set(coupons.map((c) => c.platform).filter(Boolean))), [coupons]);

  const filtered = useMemo(() => coupons.filter((c) => {
    const q = search.trim().toLowerCase();
    const matchSearch = !q || c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q);
    const matchPlatform = filterPlatform === "all" || c.platform === filterPlatform;
    return matchSearch && matchPlatform;
  }), [coupons, search, filterPlatform]);

  const isOverLimit = coupons.length >= LIMIT;

  return (
    <DashboardLayout title="Cupons">
      <div className="space-y-6 mesh-bg">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Cupons</h1>
            <p className="text-muted-foreground text-sm mt-1">Gerencie seus cupons de desconto para cada plataforma</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">Limite: {coupons.length}/{LIMIT}</span>
            <button
              onClick={() => setEditorDraft(BLANK)}
              disabled={isOverLimit}
              className="btn-neon-green flex items-center gap-2 px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              Novo Cupom
            </button>
            <button onClick={loadData} className="w-9 h-9 rounded-xl border border-border bg-secondary/20 flex items-center justify-center hover:bg-secondary/40 transition-colors">
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por código ou nome..."
              className="input-neon pl-9 py-2 text-sm w-full"
            />
          </div>
          <select value={filterPlatform} onChange={(e) => setFilterPlatform(e.target.value)} className="input-neon py-2 text-sm w-auto">
            <option value="all">Todas as plataformas</option>
            {platforms.map((p) => <option key={p} value={p}>{platformLabel(p)}</option>)}
          </select>
          {(search || filterPlatform !== "all") && (
            <button onClick={() => { setSearch(""); setFilterPlatform("all"); }} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              Limpar filtros
            </button>
          )}
        </div>

        {/* Table */}
        {loading ? (
          <div className="neon-card p-12 text-center">
            <Loader2 className="w-6 h-6 animate-spin inline mr-2 neon-text" />
            <span className="text-muted-foreground">Carregando cupons...</span>
          </div>
        ) : (
          <div className="neon-card overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/70 bg-secondary/10">
                  {["CUPOM", "NOME INTERNO", "DESCONTO", "PLATAFORMA", "STATUS", "AÇÕES"].map((h) => (
                    <th key={h} className="px-5 py-3.5 text-left text-[11px] font-semibold text-muted-foreground tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-16 text-muted-foreground text-sm">
                        {coupons.length === 0 ? (
                          <div className="space-y-3">
                            <Ticket className="w-10 h-10 mx-auto opacity-30" />
                            <p>Nenhum cupom cadastrado ainda</p>
                            <button onClick={() => setEditorDraft(BLANK)} className="btn-neon text-sm px-4 py-2">
                              <Plus className="w-4 h-4 inline mr-1" /> Criar primeiro cupom
                            </button>
                          </div>
                        ) : (
                          <p>Nenhum resultado para "{search}"</p>
                        )}
                      </td>
                    </tr>
                  ) : (
                    filtered.map((coupon, i) => (
                      <motion.tr
                        key={coupon.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className="border-b border-border/30 hover:bg-secondary/10 transition-colors group"
                      >
                        {/* Código */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <Ticket className="w-4 h-4 neon-text flex-shrink-0" />
                            <span className="font-mono font-bold text-sm tracking-wider">{coupon.code}</span>
                          </div>
                        </td>

                        {/* Nome interno */}
                        <td className="px-5 py-4">
                          <div className="text-sm font-medium">{coupon.name || "—"}</div>
                          {coupon.notes && (
                            <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{coupon.notes}</div>
                          )}
                        </td>

                        {/* Desconto */}
                        <td className="px-5 py-4">
                          <span className={cn(
                            "text-sm font-bold",
                            coupon.discountType === "percent" ? "neon-text-green" : "neon-text"
                          )}>
                            {discountLabel(coupon)}
                          </span>
                        </td>

                        {/* Plataforma */}
                        <td className="px-5 py-4">
                          <span className="rounded-full border border-border/50 bg-secondary/20 px-2.5 py-1 text-xs">
                            {platformLabel(coupon.platform)}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="px-5 py-4">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium",
                            coupon.enabled
                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20"
                              : "bg-secondary/30 text-muted-foreground border border-border/50"
                          )}>
                            <span className={cn("w-1.5 h-1.5 rounded-full", coupon.enabled ? "bg-emerald-400" : "bg-muted-foreground")} />
                            {coupon.enabled ? "Ativo" : "Inativo"}
                          </span>
                        </td>

                        {/* Ações */}
                        <td className="px-5 py-4">
                          {confirmDelete === coupon.id ? (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">Confirmar?</span>
                              <button
                                onClick={() => deleteCoupon(coupon.id)}
                                disabled={actionLoading === coupon.id}
                                className="rounded-lg bg-red-500/20 border border-red-500/40 text-red-400 text-xs px-3 py-1.5 hover:bg-red-500/30 transition-all flex items-center gap-1"
                              >
                                {actionLoading === coupon.id
                                  ? <Loader2 className="w-3 h-3 animate-spin" />
                                  : <Trash2 className="w-3 h-3" />}
                                Deletar
                              </button>
                              <button
                                onClick={() => setConfirmDelete(null)}
                                className="rounded-lg border border-border/50 bg-secondary/20 text-xs px-3 py-1.5 hover:bg-secondary/40 transition-all"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
                              {/* Copiar código */}
                              <button
                                onClick={() => { navigator.clipboard.writeText(coupon.code); toast({ title: `📋 ${coupon.code} copiado!` }); }}
                                title="Copiar código"
                                className="w-8 h-8 rounded-lg border border-border/50 bg-secondary/20 flex items-center justify-center hover:bg-secondary/50 hover:border-primary/30 transition-all"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>

                              {/* Editar */}
                              <button
                                onClick={() => setEditorDraft({ id: coupon.id, name: coupon.name, code: coupon.code, discountType: coupon.discountType, discountValue: coupon.discountValue, platform: coupon.platform, notes: coupon.notes, enabled: coupon.enabled })}
                                title="Editar"
                                className="w-8 h-8 rounded-lg border border-border/50 bg-secondary/20 flex items-center justify-center hover:bg-secondary/50 hover:border-primary/30 transition-all"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>

                              {/* Disparo global */}
                              <button
                                onClick={() => setDispatchCoupon(coupon)}
                                title="Disparo global"
                                className="w-8 h-8 rounded-lg border border-primary/30 bg-primary/10 flex items-center justify-center hover:bg-primary/20 transition-all"
                              >
                                <Sparkles className="w-3.5 h-3.5 neon-text" />
                              </button>

                              {/* Duplicar */}
                              <button
                                onClick={() => duplicateCoupon(coupon)}
                                title="Duplicar"
                                className="w-8 h-8 rounded-lg border border-border/50 bg-secondary/20 flex items-center justify-center hover:bg-secondary/50 transition-all"
                              >
                                <Copy className="w-3.5 h-3.5 opacity-60" />
                              </button>

                              {/* Excluir */}
                              <button
                                onClick={() => setConfirmDelete(coupon.id)}
                                title="Excluir"
                                className="w-8 h-8 rounded-lg border border-red-500/20 bg-red-500/10 flex items-center justify-center hover:bg-red-500/30 transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-red-400" />
                              </button>
                            </div>
                          )}
                        </td>
                      </motion.tr>
                    ))
                  )}
                </AnimatePresence>
              </tbody>
            </table>

            {filtered.length > 0 && (
              <div className="px-5 py-3 border-t border-border/30 bg-secondary/5 flex items-center justify-between text-xs text-muted-foreground">
                <span>{filtered.length} cupom(ns) · {coupons.length}/{LIMIT} utilizados</span>
                <span>Última atualização: {new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      <AnimatePresence>
        {editorDraft && (
          <CouponEditorModal
            draft={editorDraft}
            onClose={() => setEditorDraft(null)}
            onSave={saveCoupon}
          />
        )}
        {dispatchCoupon && (
          <DispatchModal
            coupon={dispatchCoupon}
            templates={templates}
            groups={groups}
            announceFooter={announceFooter}
            onClose={() => setDispatchCoupon(null)}
            onConfirm={dispatchConfirm}
          />
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}
