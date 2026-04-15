import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { motion, AnimatePresence } from "framer-motion";
import { apiBase, apiGet, apiPost } from "@/lib/api";
import { getEnvControlToken, getSessionToken } from "@/features/auth/auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useDashboardState } from "@/features/dashboard/dashboard-context";
import { toast } from "@/components/ui/use-toast";
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, Clock3, ExternalLink, ImageIcon, Loader2, PauseCircle, PlayCircle, RefreshCw, RotateCcw, Search, Send, Sparkles, Trash2, Workflow, Zap, Activity } from "lucide-react";

type PendingItem = { id:string; status:string; createdAt:number; updatedAt?:number; title?:string|null; subtitle?:string|null; oldPrice?:string|null; newPrice?:string|null; coupon?:string|null; originalUrl?:string|null; sourceGroupId?:string|null; sourceGroupName?:any; hasImage:boolean; imageUrl?:string|null; affiliateFinalLink?:string|null; trackerId?:string|null; trackerName?:string|null; renderedMessage?:string|null; originalText?:string|null; retryAttempts?:number; retryCount?:number; maxAutoRetries?:number; nextRetryAt?:number|null; automationStage?:string|null; automationError?:string|null; queueState?:string|null; };
type Resp = { ok?:boolean; items:PendingItem[] };
type TplResp = { ok:boolean; defaultTemplate:string|null; announceFooter:string|null; };

function imgSrc(id:string){const t=getSessionToken()||getEnvControlToken(); return `${apiBase()}/offers/${encodeURIComponent(id)}/image${t?`?token=${encodeURIComponent(t)}`:""}`;}
function displayText(v:unknown,fb="—"):string{if(typeof v==="string")return v.trim()||fb;if(typeof v==="object"&&v!==null){const r=v as any;return String(r.name||r.subject||r.title||r.label||r.id||fb).trim();}return fb;}
function fmtTime(ts?:number){if(!ts)return"—";return new Date(ts).toLocaleString("pt-BR",{hour12:false});}
function fmtCountdown(ts?:number|null){if(!ts)return"—";const d=Math.max(0,ts-Date.now()),s=Math.ceil(d/1000),m=Math.floor(s/60);return m>0?`${m}m ${s%60}s`:`${s}s`;}
function errMsg(e:unknown,fb:string){if(e instanceof Error)return e.message;if(typeof e==="string")return e;return fb;}
function platformOf(it:PendingItem){const b=`${it.title||""} ${it.originalUrl||""} ${it.trackerId||""}`.toLowerCase();if(b.includes("mercado")||b.includes("meli"))return"ML";if(b.includes("amazon"))return"Amazon";if(b.includes("shopee"))return"Shopee";if(b.includes("magalu"))return"Magalu";if(b.includes("ali"))return"Ali";return"Outros";}
function statusTone(it:PendingItem){const has=!!String(it.affiliateFinalLink||"").trim(),r=Number(it.retryAttempts??it.retryCount??0);if(String(it.status||"")==="manual_review"||it.automationError)return"bg-red-500/10 text-red-400 border-red-500/20";if(has)return"bg-emerald-500/10 text-emerald-400 border-emerald-500/20";if(r>0)return"bg-amber-500/10 text-amber-400 border-amber-500/20";return"bg-cyan-500/10 text-cyan-400 border-cyan-500/20";}

const DEF_TPL="🔥 {title}\n{subtitle}\n\n💰 De: {oldPrice}\n✅ Por: {newPrice}\n🏷️ Cupom: {coupon}\n\n🔗 {link}\n{announce_footer}";

function renderTpl(tpl:string,it:PendingItem,footer:string){
  let t=tpl||DEF_TPL;
  const vars:Record<string,string>={title:(it.title||"Oferta").trim(),subtitle:(it.subtitle||"").trim(),oldPrice:(it.oldPrice||"").trim(),newPrice:(it.newPrice||"").trim(),coupon:(it.coupon||"").trim(),link:(it.affiliateFinalLink||it.originalUrl||"").trim(),announce_footer:footer.trim()};
  Object.entries(vars).forEach(([k,v])=>{t=t.split(`{${k}}`).join(v);});
  return t.split("\n").filter(l=>{if(l.includes("De:")&&!vars.oldPrice)return false;if(l.includes("Por:")&&!vars.newPrice)return false;if(l.includes("Cupom:")&&!vars.coupon)return false;if(l.trim()===vars.subtitle&&!vars.subtitle)return false;if(l.trim()===vars.announce_footer&&!vars.announce_footer)return false;return true;}).join("\n").replace(/\n{3,}/g,"\n\n").trim();
}

export default function PendingProcessing(){
  const [expanded,setExpanded]=useState<Record<string,boolean>>({});
  const [retrying,setRetrying]=useState<Record<string,boolean>>({});
  const [sending,setSending]=useState<Record<string,boolean>>({});
  const [deleting,setDeleting]=useState<Record<string,boolean>>({});
  const [groupFilter,setGroupFilter]=useState("all");
  const [localQuery,setLocalQuery]=useState("");
  const [view,setView]=useState<"queue"|"errors"|"dead">("queue");
  const qc=useQueryClient();
  const {filters:gf}=useDashboardState();

  const {data,isFetching,refetch}=useQuery({queryKey:["offers-pending"],queryFn:()=>apiGet<Resp>("/offers/pending?limit=120"),refetchOnWindowFocus:false,staleTime:15000});
  const mrq=useQuery({queryKey:["offers-manual-review"],queryFn:()=>apiGet<Resp>("/offers/manual-review?limit=120"),refetchOnWindowFocus:false,staleTime:15000});
  const drq=useQuery({queryKey:["offers-dead-letter"],queryFn:()=>apiGet<Resp>("/offers/dead-letter?limit=120"),refetchOnWindowFocus:false,staleTime:15000});
  const controlQ=useQuery({queryKey:["runtime-send-control"],queryFn:()=>apiGet<{ok?:boolean;control?:{sendPaused?:boolean;reason?:string|null}}>("/runtime/send-control"),refetchOnWindowFocus:false,staleTime:5000});
  const tq=useQuery({queryKey:["config-templates"],queryFn:()=>apiGet<TplResp>("/config/templates"),staleTime:10000,refetchOnWindowFocus:false});

  const tpl=tq.data?.defaultTemplate?.trim()||DEF_TPL;
  const footer=tq.data?.announceFooter?.trim()||"";

  useEffect(()=>{
    const fast = setInterval(()=>{
      refetch();
      controlQ.refetch();
    },15000);

    const slow = setInterval(()=>{
      mrq.refetch();
      drq.refetch();
    },view==="queue"?45000:15000);

    return()=>{
      clearInterval(fast);
      clearInterval(slow);
    };
  },[refetch,mrq,drq,controlQ,view]);

  function applyFilters(raw:PendingItem[]){
    return raw.filter(it=>{
      const p=platformOf(it),st=String(it.status||it.queueState||"").toLowerCase();
      const blob=[it.id,it.title,displayText(it.sourceGroupName,""),it.originalUrl,it.coupon,it.automationError,it.automationStage,p,st,it.trackerName||it.trackerId||""].join(" ").toLowerCase();
      return(!gf.search||blob.includes(gf.search.toLowerCase()))&&(gf.status==="all"||st===gf.status)&&(gf.platform==="all"||p===gf.platform);
    });
  }

  const baseQueue=useMemo(()=>applyFilters((data?.items??[]).slice().sort((a,b)=>(a.createdAt||0)-(b.createdAt||0))),[data?.items,gf]);
  const baseErrors=useMemo(()=>applyFilters((mrq.data?.items??[]).slice().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0))),[mrq.data?.items,gf]);
  const baseDead=useMemo(()=>applyFilters((drq.data?.items??[]).slice().sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0))),[drq.data?.items,gf]);
  const current=view==="queue"?baseQueue:view==="errors"?baseErrors:baseDead;
  const manualCount=baseErrors.length;
  const deadCount=baseDead.length;
  const sendPaused=Boolean(controlQ.data?.control?.sendPaused);
  const sendPauseReason=String(controlQ.data?.control?.reason||"").trim();

  const groups=useMemo(()=>["all",...Array.from(new Set(current.map(x=>displayText(x.sourceGroupName,"—")).filter(Boolean))).sort()]as string[],[current]);
  const items=useMemo(()=>{const q=localQuery.trim().toLowerCase();return current.filter(it=>{const g=displayText(it.sourceGroupName,"—");const blob=[it.id,it.title,g,it.originalUrl,it.affiliateFinalLink,it.coupon,it.automationError,it.renderedMessage,it.originalText].join(" ").toLowerCase();return(!q||blob.includes(q))&&(groupFilter==="all"||g===groupFilter);});},[current,localQuery,groupFilter]);

  const summary=useMemo(()=>({withImage:items.filter(x=>x.hasImage).length,withAffiliate:items.filter(x=>String(x.affiliateFinalLink||"").trim()).length,alert:items.filter(x=>!!x.automationError||Number(x.retryAttempts??x.retryCount??0)>0).length}),[items]);

  function removeFromList(id:string,manual=false){const k=manual?["offers-manual-review"]:["offers-pending"];qc.setQueryData(k,(prev:Resp|undefined)=>{if(!prev?.items)return prev;return{...prev,items:prev.items.filter(x=>x.id!==id)};});}

  async function retryNow(id:string,manual=false){if(retrying[id])return;setRetrying(p=>({...p,[id]:true}));try{await apiPost(manual?`/offers/${id}/manual-retry`:`/offers/${id}/requeue`,{});toast({title:"Reprocessando"});if(manual)removeFromList(id,true);setTimeout(()=>{refetch();mrq.refetch();},700);}catch(e){toast({title:"Erro",description:errMsg(e,"Erro"),variant:"destructive"});}finally{setRetrying(p=>({...p,[id]:false}));}}
  async function queueSend(it:PendingItem){if(sending[it.id])return;if(!String(it.affiliateFinalLink||"").trim()){toast({title:"Sem link final",variant:"destructive"});return;}setSending(p=>({...p,[it.id]:true}));try{await apiPost(`/offers/${it.id}/queue-send`,{});toast({title:"Enfileirado"});removeFromList(it.id);setTimeout(()=>refetch(),700);}catch(e){toast({title:"Erro",description:errMsg(e,"Erro"),variant:"destructive"});}finally{setSending(p=>({...p,[it.id]:false}));}}
  async function deleteOffer(id:string,manual=false){if(deleting[id])return;if(!confirm("Deletar esta oferta?"))return;setDeleting(p=>({...p,[id]:true}));try{await apiPost(manual?`/offers/${id}/manual-delete`:`/offers/${id}/delete`,{});toast({title:"Deletada"});removeFromList(id,manual);setTimeout(()=>{refetch();mrq.refetch();},700);}catch(e){toast({title:"Erro",description:errMsg(e,"Erro"),variant:"destructive"});}finally{setDeleting(p=>({...p,[id]:false}));}}
  async function bulkAction(type:"retry"|"delete"){try{if(type==="delete"&&!confirm("Deletar tudo?"))return;await apiPost(type==="retry"?"/offers/manual-review/retry-all":"/offers/manual-review/delete-all",{});toast({title:"OK"});await mrq.refetch();await refetch();}catch(e){toast({title:"Erro",description:errMsg(e,"Falha"),variant:"destructive"});}}
  async function toggleGlobalPause(next:boolean){try{await apiPost("/runtime/send-control",{sendPaused:next,reason:next?"Pausado manualmente pelo dashboard.":null});await controlQ.refetch();toast({title:next?"Envios pausados":"Envios retomados"});}catch(e){toast({title:"Erro",description:errMsg(e,"Falha ao atualizar pausa global"),variant:"destructive"});}}

  const inQueue=view==="queue";

  return(
    <DashboardLayout>
      <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="space-y-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div><h1 className="text-2xl font-semibold">Pendentes de link afiliado</h1><p className="text-sm text-muted-foreground">Fila operacional + fila de erros · refresh a cada 10s</p></div>
          <div className="flex gap-2">
            <div className="relative flex-1 xl:w-[300px]"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/><input value={localQuery} onChange={e=>setLocalQuery(e.target.value)} placeholder="Buscar..." className="w-full h-10 rounded-xl border border-border bg-card pl-10 pr-4 text-sm outline-none focus:border-primary/40"/></div>
            <select value={groupFilter} onChange={e=>setGroupFilter(e.target.value)} className="h-10 rounded-xl border border-border bg-card px-3 text-sm outline-none min-w-[180px]">{groups.map(g=><option key={g} value={g}>{g==="all"?"Todos os grupos":g}</option>)}</select>
            <button onClick={()=>{refetch();mrq.refetch();drq.refetch();controlQ.refetch();}} disabled={isFetching} className="h-10 rounded-xl border border-border bg-secondary/50 px-4 text-sm hover:border-primary/30 disabled:opacity-50"><RefreshCw className={`w-4 h-4 ${isFetching?"animate-spin":""}`}/></button>
            <button onClick={()=>toggleGlobalPause(!sendPaused)} className={`h-10 rounded-xl border px-4 text-sm ${sendPaused?"border-red-500/30 bg-red-500/10 text-red-300":"border-emerald-500/30 bg-emerald-500/10 text-emerald-300"}`}>{sendPaused?<><PlayCircle className="w-4 h-4 inline mr-1"/>Retomar envios</>:<><PauseCircle className="w-4 h-4 inline mr-1"/>Pausar envios</>}</button>
          </div>
        </div>
        {sendPaused?<div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">Envios estão pausados globalmente. {sendPauseReason||"Use “Retomar envios” quando quiser liberar novamente."}</div>:null}

        {/* Queue Lane — top 5 */}
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between mb-3"><div className="flex items-center gap-2 text-sm text-primary"><Activity className="w-4 h-4"/>Fila em tempo real</div><div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-mono"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"/>LIVE</div></div>
          <div className="grid grid-cols-1 gap-2 xl:grid-cols-5">
            {baseQueue.slice(0,5).map((it,i)=>(
              <motion.div key={it.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:i*0.05}} className={`relative rounded-xl p-3 border ${i===0?"border-emerald-500/30 bg-emerald-500/5":i===1?"border-primary/20 bg-primary/5":"border-border bg-secondary/30"}`}>
                {i===0?<motion.div className="absolute inset-0 rounded-xl bg-emerald-400/5" animate={{opacity:[0.1,0.3,0.1]}} transition={{repeat:Infinity,duration:1.8}}/>:null}
                <div className="relative z-10">
                  <div className={`text-[10px] font-semibold ${i===0?"text-emerald-400":i===1?"text-primary":"text-muted-foreground"}`}>{i===0?"Na vez":i===1?"Próxima":`Fila ${i+1}`}</div>
                  <div className="mt-2 text-sm font-medium truncate">{it.title||"Oferta"}</div>
                  <div className="mt-1 text-[11px] text-muted-foreground truncate">{displayText(it.sourceGroupName)}</div>
                  <div className="mt-2 flex items-center gap-1.5 text-[10px] text-muted-foreground"><Activity className={`w-3 h-3 ${i===0?"text-emerald-400":"text-primary"}`}/>{it.automationStage||it.queueState||"aguardando"}</div>
                </div>
              </motion.div>
            ))}
            {!baseQueue.length?<div className="col-span-full text-sm text-muted-foreground text-center py-4">Fila vazia.</div>:null}
          </div>
        </div>

        {/* Tab switcher */}
        <div className="rounded-xl border border-border bg-card p-1 inline-flex gap-1">
          <button onClick={()=>setView("queue")} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${view==="queue"?"bg-primary text-primary-foreground":"text-muted-foreground"}`}><Workflow className="w-4 h-4 inline mr-1.5"/>Fila atual</button>
          <button onClick={()=>setView("errors")} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${view==="errors"?"bg-primary text-primary-foreground":"text-muted-foreground"}`}><AlertTriangle className="w-4 h-4 inline mr-1.5"/>Fila de erros{manualCount>0?<span className="ml-2 px-1.5 py-0.5 rounded-md bg-red-500/20 text-red-400 text-[10px] font-mono">{manualCount}</span>:null}</button>
          <button onClick={()=>setView("dead")} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${view==="dead"?"bg-primary text-primary-foreground":"text-muted-foreground"}`}><Trash2 className="w-4 h-4 inline mr-1.5"/>Fila morta{deadCount>0?<span className="ml-2 px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-mono">{deadCount}</span>:null}</button>
        </div>

        {view==="errors"?<div className="flex gap-2"><button onClick={()=>bulkAction("retry")} className="rounded-xl border border-primary/20 bg-primary/10 px-4 py-2 text-sm text-primary"><RotateCcw className="w-4 h-4 inline mr-1"/>Retry tudo</button><button onClick={()=>bulkAction("delete")} className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm text-red-400"><Trash2 className="w-4 h-4 inline mr-1"/>Deletar tudo</button></div>:null}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[["Na fila",items.length,Zap],["Com imagem",summary.withImage,ImageIcon],["Prontos",summary.withAffiliate,CheckCircle2],["Atenção",summary.alert,AlertTriangle]].map(([l,v,I]:any)=>(
            <div key={l} className="rounded-xl border border-border bg-card p-4 flex items-start justify-between"><div><div className="text-[10px] uppercase tracking-wide text-muted-foreground">{l}</div><div className="text-2xl font-semibold font-mono mt-1">{v}</div></div><I className="w-5 h-5 text-muted-foreground"/></div>
          ))}
        </div>

        {/* Items */}
        <AnimatePresence mode="wait">
          <motion.div key={view} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} className="space-y-2">
            {items.map((it,index)=>{
              const open=!!expanded[it.id];
              const grp=displayText(it.sourceGroupName);
              const retries=Number(it.retryAttempts??it.retryCount??0);
              const ready=!!String(it.affiliateFinalLink||"").trim();
              const p=platformOf(it);
              const preview=renderTpl(tpl,it,footer);

              return(
                <motion.div key={it.id} layout initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:index*0.02}} className="rounded-xl border border-border bg-card overflow-hidden hover:border-primary/15 transition-all">
                  <div className="flex items-center gap-4 p-4">
                    {/* Image */}
                    <div className="relative w-16 h-16 rounded-xl border border-border bg-secondary/50 flex-shrink-0 overflow-hidden">
                      {it.hasImage?<img src={imgSrc(it.id)} alt="" className="w-full h-full object-cover" loading="lazy"/>:<div className="w-full h-full flex items-center justify-center text-muted-foreground"><ImageIcon className="w-5 h-5"/></div>}
                      {inQueue&&index===0?<motion.div className="absolute inset-0 border-2 border-emerald-400/50 rounded-xl" animate={{opacity:[0.3,0.8,0.3]}} transition={{repeat:Infinity,duration:1.8}}/>:null}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[10px] px-2 py-0.5 rounded-md border font-medium ${statusTone(it)}`}>{it.status||"waiting"}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">{p}</span>
                        {inQueue&&index===0?<span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">na vez</span>:null}
                      </div>
                      <div className="mt-1.5 text-sm font-medium truncate">{it.title||"Oferta"}</div>
                      <div className="mt-0.5 flex gap-3 text-[11px] text-muted-foreground flex-wrap"><span>Grupo: {grp}</span><span>{fmtTime(it.createdAt)}</span>{it.coupon?<span>Cupom: {it.coupon}</span>:null}</div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-1.5 flex-shrink-0">
                      <button onClick={()=>retryNow(it.id,!inQueue)} disabled={retrying[it.id]} className="px-3 py-2 rounded-xl border border-border bg-secondary/50 text-xs hover:border-primary/30 disabled:opacity-50">{retrying[it.id]?<Loader2 className="w-3.5 h-3.5 animate-spin"/>:<RotateCcw className="w-3.5 h-3.5"/>}</button>
                      {inQueue?<button onClick={()=>queueSend(it)} disabled={sending[it.id]||!ready} className="px-3 py-2 rounded-xl border border-border bg-secondary/50 text-xs hover:border-primary/30 disabled:opacity-50"><Send className="w-3.5 h-3.5"/></button>:null}
                      <button onClick={()=>deleteOffer(it.id,!inQueue)} disabled={deleting[it.id]} className="px-3 py-2 rounded-xl border border-red-500/20 bg-red-500/5 text-xs text-red-400 hover:bg-red-500/10 disabled:opacity-50"><Trash2 className="w-3.5 h-3.5"/></button>
                      <button onClick={()=>setExpanded(p=>({...p,[it.id]:!p[it.id]}))} className="px-3 py-2 rounded-xl border border-border bg-secondary/50 text-xs hover:border-primary/30">{open?<ChevronUp className="w-3.5 h-3.5"/>:<ChevronDown className="w-3.5 h-3.5"/>}</button>
                    </div>
                  </div>

                  {/* Expanded details */}
                  {open?<motion.div initial={{height:0,opacity:0}} animate={{height:"auto",opacity:1}} className="border-t border-border bg-secondary/20 p-4">
                    <div className="grid grid-cols-1 xl:grid-cols-[280px_1fr] gap-4">
                      <div className="space-y-3">
                        {it.hasImage?<img src={imgSrc(it.id)} alt="" className="w-full h-[200px] object-cover rounded-xl"/>:null}
                        <div className="grid grid-cols-2 gap-2">
                          {[["Status",it.queueState||it.status||"—"],["Atualizado",fmtTime(it.updatedAt)],["Tracker",it.trackerName||it.trackerId||"—"],["Retries",`${retries}`]].map(([l,v])=>(
                            <div key={l} className="rounded-lg bg-secondary/50 p-2.5"><div className="text-[9px] uppercase text-muted-foreground">{l}</div><div className="text-xs mt-0.5">{v}</div></div>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          {it.originalUrl?<button onClick={()=>window.open(it.originalUrl!,"_blank")} className="flex-1 py-2 rounded-xl border border-border bg-secondary/50 text-xs text-center hover:border-primary/30"><ExternalLink className="w-3 h-3 inline mr-1"/>Original</button>:null}
                          {it.affiliateFinalLink?<button onClick={()=>window.open(it.affiliateFinalLink!,"_blank")} className="flex-1 py-2 rounded-xl border border-border bg-secondary/50 text-xs text-center hover:border-primary/30"><ExternalLink className="w-3 h-3 inline mr-1"/>Afiliado</button>:null}
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                          <div className="rounded-xl border border-border bg-secondary/30 p-3"><div className="text-xs font-semibold text-muted-foreground mb-2"><Sparkles className="w-3.5 h-3.5 inline mr-1"/>Mensagem final</div><pre className="max-h-[180px] overflow-auto whitespace-pre-wrap break-words text-xs bg-secondary/50 rounded-lg p-3">{preview||"—"}</pre></div>
                          <div className="rounded-xl border border-border bg-secondary/30 p-3"><div className="text-xs font-semibold text-muted-foreground mb-2">Texto capturado</div><pre className="max-h-[180px] overflow-auto whitespace-pre-wrap break-words text-xs bg-secondary/50 rounded-lg p-3">{it.originalText?.trim()||"—"}</pre></div>
                        </div>
                        {it.automationError?<div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3"><div className="text-xs font-semibold text-red-400 mb-1">Erro</div><div className="text-xs text-red-300">{it.automationError}</div></div>:null}
                        <div className="rounded-xl border border-border bg-secondary/30 p-3">
                          <div className="text-xs font-semibold text-muted-foreground mb-2">Links</div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            <div className="rounded-lg bg-secondary/50 p-2.5"><div className="text-[9px] uppercase text-muted-foreground">Original</div><div className="text-xs font-mono break-all mt-0.5">{it.originalUrl||"—"}</div></div>
                            <div className="rounded-lg bg-secondary/50 p-2.5"><div className="text-[9px] uppercase text-muted-foreground">Afiliado</div><div className="text-xs font-mono break-all mt-0.5">{it.affiliateFinalLink||"—"}</div></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>:null}
                </motion.div>
              );
            })}
            {!items.length?<div className="rounded-xl border border-border bg-card p-8 text-sm text-muted-foreground text-center">{inQueue?"Nenhuma oferta pendente.":view==="errors"?"Nenhum item na fila de erros.":"Nenhum item na fila morta."}</div>:null}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </DashboardLayout>
  );
}
