import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { DashboardLayout } from "@/components/DashboardLayout";
import { apiGet, apiPost, apiBase } from "@/lib/api";
import { getEnvControlToken, getSessionToken } from "@/features/auth/auth";
import { useDashboardState } from "@/features/dashboard/dashboard-context";
import { AlertTriangle, CheckCircle2, Clock3, Copy, ExternalLink, ImageIcon, Info, Loader2, RefreshCw, RotateCcw, Search, Trash2, X, Grip } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

type OfferItem = {
  id: string; status?: string|null; title?: string|null; titleRaw?: string|null;
  oldPrice?: string|null; newPrice?: string|null; price?: string|null; coupon?: string|null;
  originalUrl?: string|null; affiliateUrl?: string|null; affiliateFinalLink?: string|null;
  sourceGroupId?: string|null; sourceGroupName?: any; destinationGroupName?: string|null;
  platform?: string|null; error?: string|null;
  createdAt?: any; updatedAt?: any;
  imageUrl?: string|null; productImage?: string|null;
  renderedMessage?: string|null; originalText?: string|null; templateName?: string|null;
  sendSummary?: any; affiliateAutomation?: any;
};
type Resp = { ok?: boolean; items?: OfferItem[] };

function imgSrc(id: string) { const t = getSessionToken()||getEnvControlToken(); return `${apiBase()}/offers/${encodeURIComponent(id)}/image${t?`?token=${encodeURIComponent(t)}`:""}`; }
function ts(v: any): number { if(!v) return 0; if(typeof v==="number") return v; if(typeof v==="string") return Date.parse(v)||0; if(typeof v==="object"&&typeof v.seconds==="number") return v.seconds*1000; return 0; }
function fmtDate(v: any) { const t=ts(v); return t?new Date(t).toLocaleString("pt-BR",{hour12:false}):"—"; }
function displayText(v: unknown, fb="—"): string { if(typeof v==="string") return v.trim()||fb; if(typeof v==="object"&&v!==null) { const r=v as any; return String(r.name||r.subject||r.title||r.label||r.id||fb).trim(); } return fb; }
function platform(item: OfferItem) { const r=`${item.platform||""} ${item.originalUrl||""}`.toLowerCase(); if(r.includes("mercado")||r.includes("meli")) return "Mercado Livre"; if(r.includes("amazon")) return "Amazon"; if(r.includes("shopee")) return "Shopee"; if(r.includes("magalu")) return "Magalu"; if(r.includes("ali")) return "AliExpress"; return item.platform||"Outros"; }
function nStatus(v?: string|null) { const s=String(v||"").toLowerCase().trim(); return s||"captured"; }
function statusLabel(v?: string|null) { const s=nStatus(v); const m: Record<string,string>={manual_review:"Erro manual",queued_send:"Na fila",waiting_affiliate:"Capturada",sent:"Sent",error:"Erro",processing:"Processando",sending:"Enviando"}; return m[s]||(s.charAt(0).toUpperCase()+s.slice(1).replace(/_/g," ")); }
function statusColor(v?: string|null) { const s=nStatus(v); if(s==="sent") return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"; if(s==="manual_review"||s==="error") return "bg-red-500/10 text-red-400 border-red-500/20"; if(s==="queued_send"||s==="sending") return "bg-primary/10 text-primary border-primary/20"; if(s==="processing") return "bg-amber-500/10 text-amber-400 border-amber-500/20"; return "bg-cyan-500/10 text-cyan-400 border-cyan-500/20"; }
function errMsg(e: unknown, fb: string) { if(e instanceof Error) return e.message; if(typeof e==="string") return e; return fb; }

function OfferRow({ item, onClick }: { item: OfferItem; onClick: ()=>void }) {
  const img = (item.imageUrl||item.productImage) ? imgSrc(item.id) : "";
  const grp = displayText(item.sourceGroupName, item.sourceGroupId||"—");
  return (
    <motion.div initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} className="flex items-center gap-3 md:gap-4 rounded-xl bg-card border border-border p-3 hover:border-primary/20 transition-all cursor-pointer group" onClick={onClick}>
      <div className="w-14 h-14 rounded-xl border border-border bg-secondary/50 flex-shrink-0 overflow-hidden">
        {img ? <img src={img} alt="" className="w-full h-full object-cover" loading="lazy"/> : <div className="w-full h-full flex items-center justify-center text-muted-foreground"><ImageIcon className="w-5 h-5"/></div>}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-[10px] px-2 py-0.5 rounded-md border font-medium ${statusColor(item.status)}`}>{statusLabel(item.status)}</span>
          <span className="text-[10px] px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">{platform(item)}</span>
          {item.coupon?<span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">Cupom {item.coupon}</span>:null}
        </div>
        <div className="mt-1.5 text-sm font-medium truncate">{item.title||item.titleRaw||"Oferta"}</div>
        <div className="mt-0.5 flex flex-col sm:flex-row sm:gap-3 text-[11px] text-muted-foreground"><span className="truncate">Grupo: {grp}</span><span>{fmtDate(item.createdAt)}</span></div>
      </div>
      <div className="text-right flex-shrink-0 hidden sm:block">
        <div className="text-xs text-muted-foreground">Preço</div>
        <div className="text-sm font-semibold font-mono">{item.price||item.newPrice||"—"}</div>
        {item.oldPrice?<div className="text-xs text-muted-foreground line-through">{item.oldPrice}</div>:null}
      </div>
      <button className="px-3 py-2 rounded-xl border border-border bg-secondary/50 text-sm hover:border-primary/30 hover:text-primary transition-all opacity-100 md:opacity-0 md:group-hover:opacity-100 flex-shrink-0"><Info className="w-4 h-4"/></button>
    </motion.div>
  );
}

function OfferModal({ item, close, manualMode, refresh }: { item: OfferItem; close: ()=>void; manualMode: boolean; refresh: ()=>Promise<void> }) {
  const [loading, setLoading] = useState<"retry"|"delete"|null>(null);
  const img = (item.imageUrl||item.productImage) ? imgSrc(item.id) : "";
  const grp = displayText(item.sourceGroupName, item.sourceGroupId||"—");
  const affLink = item.affiliateFinalLink||item.affiliateUrl||item.affiliateAutomation?.lastAffiliateUrl||"";

  async function copyText(v?: string|null, l="Copiado") { if(!v) return; await navigator.clipboard.writeText(v); toast({title:"Copiado",description:l}); }
  async function action(type: "retry"|"delete") {
    try { setLoading(type);
      if(type==="retry") { await apiPost(manualMode?`/offers/${item.id}/manual-retry`:`/offers/${item.id}/requeue`,{}); toast({title:"OK",description:"Item reenfileirado."}); }
      else { await apiPost(manualMode?`/offers/${item.id}/manual-delete`:`/offers/${item.id}/delete`,{}); toast({title:"Removido"}); }
      await refresh(); close();
    } catch(e) { toast({title:"Erro",description:errMsg(e,"Falha"),variant:"destructive"}); } finally { setLoading(null); }
  }

  // Render preview WA
  const waText = item.renderedMessage || `🔥 ${item.title||"Oferta"}\n\n💰 De: ${item.oldPrice||""}\n✅ Por: ${item.newPrice||item.price||""}\n🏷️ Cupom: ${item.coupon||""}\n\n🔗 ${affLink}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4" onClick={close}>
      <motion.div initial={{opacity:0,scale:0.97,y:10}} animate={{opacity:1,scale:1,y:0}} className="relative w-full h-[100dvh] sm:h-auto sm:max-w-6xl sm:max-h-[90vh] overflow-hidden rounded-none sm:rounded-2xl border-0 sm:border border-border bg-card shadow-2xl flex flex-col" onClick={e=>e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-border">
          <div><div className="text-base sm:text-lg font-semibold">Offer Details</div><div className="text-xs text-muted-foreground mt-0.5">Detalhes da captura, automação e payload final</div></div>
          <button onClick={close} className="w-9 h-9 rounded-xl border border-border bg-secondary/50 flex items-center justify-center hover:border-red-500/30 hover:text-red-400 transition-colors"><X className="w-4 h-4"/></button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6">
          <div className="grid grid-cols-1 xl:grid-cols-[340px_1fr] gap-4 sm:gap-6">
            {/* Left: Image + Info */}
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-secondary/30 overflow-hidden">
                {img?<img src={img} alt="" className="w-full h-[220px] sm:h-[240px] object-cover"/>:<div className="w-full h-[220px] sm:h-[240px] flex items-center justify-center text-muted-foreground"><ImageIcon className="w-10 h-10"/></div>}
              </div>
              <div className="flex flex-wrap gap-2">
                <span className={`text-[10px] px-2 py-0.5 rounded-md border font-medium ${statusColor(item.status)}`}>{statusLabel(item.status)}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">{platform(item)}</span>
                {item.coupon?<span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">{item.coupon}</span>:null}
              </div>
              <div className="text-lg sm:text-xl font-semibold leading-tight">{item.title||item.titleRaw||"Oferta"}</div>
              <div className="text-sm text-muted-foreground">Grupo: {grp}</div>
              <div className="grid gap-2">
                {[["Preço atual",item.price||item.newPrice||"—"],["Preço de",item.oldPrice||"—"],["Cupom",item.coupon||"—"]].map(([l,v])=>(
                  <div key={l} className="rounded-lg bg-secondary/50 p-3"><div className="text-[10px] uppercase tracking-wide text-muted-foreground">{l}</div><div className="mt-1 text-sm font-medium">{v}</div></div>
                ))}
              </div>
              <div className="flex gap-2">
                {item.originalUrl?<button onClick={()=>window.open(item.originalUrl!,"_blank")} className="flex-1 py-2 rounded-xl border border-border bg-secondary/50 text-sm text-center hover:border-primary/30"><ExternalLink className="w-3.5 h-3.5 inline mr-1.5"/>Original</button>:null}
                {affLink?<button onClick={()=>window.open(affLink,"_blank")} className="flex-1 py-2 rounded-xl border border-border bg-secondary/50 text-sm text-center hover:border-primary/30"><ExternalLink className="w-3.5 h-3.5 inline mr-1.5"/>Afiliado</button>:null}
              </div>
            </div>

            {/* Right: Details */}
            <div className="space-y-4">
              {/* Meta */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                {[["Status",statusLabel(item.status)],["Criado em",fmtDate(item.createdAt)],["Atualizado",fmtDate(item.updatedAt)],["Grupo origem",grp],["Template",item.templateName||"—"],["ID",item.id]].map(([l,v])=>(
                  <div key={l} className="rounded-lg bg-secondary/50 p-3"><div className="text-[10px] uppercase tracking-wide text-muted-foreground">{l}</div><div className="mt-1 text-sm break-words">{v}</div></div>
                ))}
              </div>

              {/* Links */}
              <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-3">
                <div className="text-xs font-semibold text-muted-foreground">Roteamento e links</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div className="rounded-lg bg-secondary/50 p-3"><div className="text-[10px] uppercase text-muted-foreground">URL original</div><div className="mt-1 text-xs font-mono break-all">{item.originalUrl||"—"}</div></div>
                  <div className="rounded-lg bg-secondary/50 p-3"><div className="text-[10px] uppercase text-muted-foreground">URL final / afiliada</div><div className="mt-1 text-xs font-mono break-all">{affLink||"—"}</div></div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {item.originalUrl?<button onClick={()=>copyText(item.originalUrl,"URL original")} className="rounded-lg border border-border bg-secondary/50 px-3 py-1.5 text-xs hover:border-primary/30"><Copy className="w-3 h-3 inline mr-1"/>Copiar original</button>:null}
                  {affLink?<button onClick={()=>copyText(affLink,"Link afiliado")} className="rounded-lg border border-border bg-secondary/50 px-3 py-1.5 text-xs hover:border-primary/30"><Copy className="w-3 h-3 inline mr-1"/>Copiar afiliado</button>:null}
                </div>
              </div>

              {/* Texts + WA Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="rounded-xl border border-border bg-secondary/30 p-4">
                  <div className="text-xs font-semibold text-muted-foreground mb-2">Texto capturado</div>
                  <pre className="max-h-[200px] overflow-auto whitespace-pre-wrap break-words text-xs text-foreground/80 bg-secondary/50 rounded-lg p-3">{item.originalText||"—"}</pre>
                </div>
                <div className="rounded-xl border border-border bg-secondary/30 p-4">
                  <div className="text-xs font-semibold text-muted-foreground mb-2">Mensagem final</div>
                  <pre className="max-h-[200px] overflow-auto whitespace-pre-wrap break-words text-xs text-foreground/80 bg-secondary/50 rounded-lg p-3">{item.renderedMessage||"—"}</pre>
                </div>
                {/* WhatsApp Preview */}
                <div className="rounded-xl border border-border overflow-hidden">
                  <div className="bg-[#1f2c34] px-3 py-2 flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-semibold text-primary">SSD</div>
                    <div><div className="text-xs font-semibold text-white/90">Afiliados SSD</div><div className="text-[9px] text-white/50">Bot</div></div>
                  </div>
                  <div className="bg-[#0b141a] p-3 min-h-[180px]">
                    {img?<div className="rounded-lg overflow-hidden mb-2 max-w-[200px]"><img src={img} alt="" className="w-full h-auto"/></div>:null}
                    <div className="bg-[#005c4b] text-white/95 rounded-lg rounded-tr-none p-2.5 text-xs leading-relaxed max-w-[240px] ml-auto whitespace-pre-wrap break-words">{waText.split("\n").filter(l=>l.trim()).slice(0,8).join("\n")}<div className="text-[9px] text-white/40 text-right mt-1">{new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}</div></div>
                  </div>
                </div>
              </div>

              {/* Automation */}
              {item.affiliateAutomation?<div className="rounded-xl border border-border bg-secondary/30 p-4">
                <div className="text-xs font-semibold text-muted-foreground mb-3">Automação afiliada</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
                  {[["Status",item.affiliateAutomation.status||"—"],["Etapa",item.affiliateAutomation.currentStep||"—"],["Tentativas",String(item.affiliateAutomation.attemptCount||item.affiliateAutomation.retryAttempts||0)],["Retorno",item.affiliateAutomation.lastResultMessage||"—"]].map(([l,v])=>(
                    <div key={l} className="rounded-lg bg-secondary/50 p-3"><div className="text-[10px] uppercase text-muted-foreground">{l}</div><div className="mt-1 text-xs">{v}</div></div>
                  ))}
                </div>
                {Array.isArray(item.affiliateAutomation.logs)&&item.affiliateAutomation.logs.length?<div className="mt-3 space-y-1.5 max-h-[160px] overflow-y-auto">{item.affiliateAutomation.logs.slice(-5).reverse().map((log: any,i: number)=>(
                  <div key={i} className="rounded-lg bg-secondary/50 px-3 py-2 text-[11px]"><span className="text-muted-foreground">{log.timestamp?new Date(log.timestamp).toLocaleString("pt-BR"):"—"}</span> <span className="text-primary">{log.level||"info"}</span> <span className="text-muted-foreground">{log.step||""}</span><div className="mt-0.5 text-foreground/80">{log.message||"—"}</div></div>
                ))}</div>:null}
              </div>:null}

              {/* Error */}
              {(item.error||item.affiliateAutomation?.lastError)?<div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4"><div className="text-xs font-semibold text-red-400 mb-1">Motivo do erro</div><div className="text-sm text-red-300">{item.affiliateAutomation?.lastError||item.error}</div></div>:null}

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button onClick={()=>action("retry")} disabled={!!loading} className="flex-1 py-2.5 rounded-xl border border-primary/20 bg-primary/10 text-sm text-primary font-medium hover:bg-primary/20 disabled:opacity-50 transition-all">{loading==="retry"?<Loader2 className="w-4 h-4 animate-spin inline mr-1"/>:<RotateCcw className="w-4 h-4 inline mr-1"/>}Retry</button>
                <button onClick={()=>action("delete")} disabled={!!loading} className="flex-1 py-2.5 rounded-xl border border-red-500/20 bg-red-500/10 text-sm text-red-400 font-medium hover:bg-red-500/20 disabled:opacity-50 transition-all">{loading==="delete"?<Loader2 className="w-4 h-4 animate-spin inline mr-1"/>:<Trash2 className="w-4 h-4 inline mr-1"/>}Deletar</button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function CapturedLinks() {
  const [items, setItems] = useState<OfferItem[]>([]);
  const [manualItems, setManualItems] = useState<OfferItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"captured"|"manual">("captured");
  const [groupFilter, setGroupFilter] = useState("all");
  const [selected, setSelected] = useState<OfferItem|null>(null);
  const { filters: gf } = useDashboardState();

  async function loadAll(soft=false) {
    try { soft?setRefreshing(true):setLoading(true);
      const [c,m] = await Promise.all([apiGet<Resp>("/offers/captured?limit=200"),apiGet<Resp>("/offers/manual-review?limit=200")]);
      setItems(Array.isArray(c.items)?c.items:[]); setManualItems(Array.isArray(m.items)?m.items:[]);
    } catch(e) { toast({title:"Erro",description:errMsg(e,"Falha ao carregar"),variant:"destructive"}); setItems([]); setManualItems([]);
    } finally { setLoading(false); setRefreshing(false); }
  }
  useEffect(()=>{void loadAll();},[]);

  const current = tab==="captured"?items:manualItems;
  const groups = useMemo(()=>["all",...Array.from(new Set(current.map(x=>displayText(x.sourceGroupName,x.sourceGroupId||"")).filter(Boolean))).sort()]as string[],[current]);

  const filtered = useMemo(()=>{
    const s=`${query} ${gf.search}`.trim().toLowerCase();
    return current.filter(x=>{
      const p=platform(x), st=nStatus(x.status), g=displayText(x.sourceGroupName,x.sourceGroupId||"");
      const blob=[x.id,x.title,x.titleRaw,x.originalUrl,x.affiliateFinalLink,x.coupon,x.error,x.affiliateAutomation?.lastError,g,p,st].join(" ").toLowerCase();
      const searchOk=!s||blob.includes(s);
      const groupOk=groupFilter==="all"||g===groupFilter;
      const platformOk=gf.platform==="all"||p===gf.platform;
      const statusOk=gf.status==="all"||st===gf.status;
      return searchOk&&groupOk&&platformOk&&statusOk;
    });
  },[current,query,groupFilter,gf]);

  const stats = useMemo(()=>({
    total:filtered.length,
    withImage:filtered.filter(x=>!!x.imageUrl||!!x.productImage).length,
    sent:filtered.filter(x=>nStatus(x.status)==="sent").length,
    attention:filtered.filter(x=>nStatus(x.status)==="manual_review"||!!x.error||!!x.affiliateAutomation?.lastError).length,
  }),[filtered]);

  async function bulkAction(type:"retry"|"delete") {
    try { if(type==="delete"&&!confirm("Deletar todos os itens da fila manual?")) return;
      await apiPost(type==="retry"?"/offers/manual-review/retry-all":"/offers/manual-review/delete-all",{});
      toast({title:"OK",description:type==="retry"?"Reenfileirado.":"Limpo."}); await loadAll(true);
    } catch(e) { toast({title:"Erro",description:errMsg(e,"Falha"),variant:"destructive"}); }
  }

  return (
    <DashboardLayout>
      <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="space-y-4 md:space-y-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div><h1 className="text-xl md:text-2xl font-semibold">Captured Links</h1><p className="text-sm text-muted-foreground">Histórico operacional e fila manual de erros</p></div>
          <div className="flex flex-wrap gap-2">
            <button onClick={()=>loadAll(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-border bg-secondary/50 px-4 py-2 text-sm hover:border-primary/30 disabled:opacity-50">{refreshing?<Loader2 className="w-4 h-4 animate-spin"/>:<RefreshCw className="w-4 h-4"/>}Atualizar</button>
            {tab==="manual"?<><button onClick={()=>bulkAction("retry")} className="rounded-xl border border-primary/20 bg-primary/10 px-4 py-2 text-sm text-primary"><RotateCcw className="w-4 h-4 inline mr-1"/>Retry tudo</button><button onClick={()=>bulkAction("delete")} className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm text-red-400"><Trash2 className="w-4 h-4 inline mr-1"/>Deletar tudo</button></>:null}
          </div>
        </div>

        {/* Tab switcher */}
        <div className="rounded-xl border border-border bg-card p-1 inline-flex gap-1 overflow-x-auto max-w-full">
          <button onClick={()=>setTab("captured")} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab==="captured"?"bg-primary text-primary-foreground":"text-muted-foreground hover:text-foreground"}`}><Grip className="w-4 h-4 inline mr-1.5"/>Histórico capturado</button>
          <button onClick={()=>setTab("manual")} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab==="manual"?"bg-primary text-primary-foreground":"text-muted-foreground hover:text-foreground"}`}><AlertTriangle className="w-4 h-4 inline mr-1.5"/>Fila manual de erros</button>
        </div>

        {/* Search + Filter */}
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar por título, link, cupom, grupo..." className="w-full h-11 rounded-xl border border-border bg-card pl-10 pr-4 text-sm outline-none focus:border-primary/40"/></div>
          <select value={groupFilter} onChange={e=>setGroupFilter(e.target.value)} className="h-11 rounded-xl border border-border bg-card px-4 text-sm outline-none min-w-0 xl:min-w-[220px] w-full xl:w-auto">
            <option value="all">Todos os grupos</option>
            {groups.filter(g=>g!=="all").map(g=><option key={g} value={g}>{g}</option>)}
          </select>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[["Total filtrado",stats.total,"text-foreground",Info],["Com imagem",stats.withImage,"text-foreground",ImageIcon],["Enviadas",stats.sent,"text-emerald-400",CheckCircle2],["Atenção",stats.attention,"text-red-400",AlertTriangle]].map(([l,v,c,I]:any)=>(
            <div key={l} className="rounded-xl border border-border bg-card p-4 flex items-start justify-between"><div><div className="text-[10px] uppercase tracking-wide text-muted-foreground">{l}</div><div className={`text-2xl font-semibold font-mono mt-1 ${c}`}>{v}</div></div><I className="w-5 h-5 text-muted-foreground"/></div>
          ))}
        </div>

        {/* List */}
        <div className="space-y-2">
          {!loading&&filtered.map(item=><OfferRow key={item.id} item={item} onClick={()=>setSelected(item)}/>)}
          {loading?<div className="flex items-center justify-center gap-3 py-16 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin"/>Carregando...</div>:null}
          {!loading&&!filtered.length?<div className="flex flex-col items-center justify-center gap-3 py-16 text-center text-muted-foreground"><Clock3 className="w-8 h-8"/><div><div className="font-medium text-foreground">Nada encontrado</div><div className="text-sm">Ajuste os filtros ou aguarde novas capturas.</div></div></div>:null}
        </div>

        <AnimatePresence>{selected?<OfferModal item={selected} close={()=>setSelected(null)} manualMode={tab==="manual"} refresh={()=>loadAll(true)}/>:null}</AnimatePresence>
      </motion.div>
    </DashboardLayout>
  );
}
