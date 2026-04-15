import { DashboardLayout } from "@/components/DashboardLayout";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Download, ExternalLink, Eye, EyeOff, ImageIcon, Info, Loader2, MessageSquare, RefreshCw, Search, Send, Shield, Trash2, Users, X, Upload, Bold, Italic, Code, Link2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { buildAuthHeaders } from "@/features/auth/auth";
import { getControlApiBase, apiGet, apiPost } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";
import { useDashboardState } from "@/features/dashboard/dashboard-context";

type Participant = { id?:string; phone?:string|null; name?:string|null; admin?:string|null; };
type GMsg = { messageId?:string; senderId?:string; senderName?:string|null; text?:string|null; timestamp?:any; fromMe?:boolean; };
type GroupSilenceWindow = { enabled:boolean; start:string; end:string; timezone:string; updatedAt?:number; };
type Group = {
  id:string; groupId?:string; name?:string; description?:string|null; imageUrl?:string|null;
  owner?:string|null; announce?:boolean; restrict?:boolean;
  participants?:Participant[]; admins?:Participant[]; membersCount?:number; adminCount?:number;
  monitoringEnabled?:boolean; destinationEnabled?:boolean; sendingEnabled?:boolean;
  sentCount?:number; lastSyncedAt?:any; recentMessages?:GMsg[];
  silenceWindow?:GroupSilenceWindow|null;
  inviteLink?:string|null; [k:string]:unknown;
};

const API=getControlApiBase();
const GROUP_MANUAL_MEDIA_MAX_MB=45;
const GROUP_MANUAL_MEDIA_MAX_BYTES=GROUP_MANUAL_MEDIA_MAX_MB*1024*1024;
function ah(){return buildAuthHeaders({"Content-Type":"application/json"});}
function fmtDate(v:any){if(!v)return"—";try{const d=typeof v==="number"?new Date(v>1e12?v:v*1000):new Date(String(v));return d.toLocaleString("pt-BR");}catch{return"—";}}
function fmtPhone(p?:string|null){const d=String(p||"").replace(/\D/g,"");if(!d)return"";if(d.length===13&&d.startsWith("55"))return`+55 ${d.slice(2,4)} ${d.slice(4,9)}-${d.slice(9)}`;if(d.length===12&&d.startsWith("55"))return`+55 ${d.slice(2,4)} ${d.slice(4,8)}-${d.slice(8)}`;if(d.length===11)return`+55 ${d.slice(0,2)} ${d.slice(2,7)}-${d.slice(7)}`;return`+${d}`;}
function participantLabel(m?:Participant){if(!m)return"Sem nome";if(m.name)return m.name;if(m.phone)return fmtPhone(m.phone)||m.phone;const jid=m.id||"";if(jid.includes("@s.whatsapp.net")||jid.includes("@c.us")){const digits=jid.split("@")[0];return fmtPhone(digits)||digits;}if(jid.endsWith("@lid"))return"ID privado";return"Contato";}
function participantPhone(m?:Participant){if(!m)return"";if(m.phone)return fmtPhone(m.phone)||m.phone;const jid=m.id||"";if(jid.includes("@s.whatsapp.net")||jid.includes("@c.us"))return fmtPhone(jid.split("@")[0]);return"";}
function normalizeSilenceWindow(v:any):GroupSilenceWindow{return{enabled:Boolean(v?.enabled),start:String(v?.start||"23:00"),end:String(v?.end||"07:00"),timezone:String(v?.timezone||"America/Sao_Paulo"),updatedAt:Number(v?.updatedAt||0)||undefined};}
function extractGroupInviteCode(value:string){const v=String(value||"").trim();const m=v.match(/(?:https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9_-]{18,64})/i);if(m?.[1])return m[1];if(/^[A-Za-z0-9_-]{18,64}$/.test(v))return v;return"";}

function downloadCsv(name:string,rows:string[][]){const csv=rows.map(r=>r.map(c=>`"${String(c??"").replace(/"/g,'""')}"`).join(",")).join("\n");const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(url);}

export default function TargetGroups(){
  const { syncingNow } = useDashboardState();
  const [items,setItems]=useState<Group[]>([]);
  const [loading,setLoading]=useState(true);
  const [refreshing,setRefreshing]=useState(false);
  const [query,setQuery]=useState("");
  const [joinInviteLink,setJoinInviteLink]=useState("");
  const [filterMode,setFilterMode]=useState<"all"|"monitor"|"dest"|"both">("all");
  const [selected,setSelected]=useState<Group|null>(null);
  const [details,setDetails]=useState<Group|null>(null);
  const [detailsLoading,setDetailsLoading]=useState(false);
  const [actionId,setActionId]=useState<string|null>(null);
  const [modalTab,setModalTab]=useState<"info"|"members"|"messages"|"send">("info");

  // Send state
  const [sendText,setSendText]=useState("");
  const [sendMedia,setSendMedia]=useState<{name:string;dataUrl:string;mime:string}[]>([]);
  const [sending,setSending]=useState(false);
  const [sendOfferMode,setSendOfferMode]=useState(false);
  const [capturedOffers,setCapturedOffers]=useState<any[]>([]);
  const [silence,setSilence]=useState<GroupSilenceWindow>(normalizeSilenceWindow(null));
  const [savingSilence,setSavingSilence]=useState(false);
  const mediaRef=useRef<HTMLInputElement>(null);
  const textRef=useRef<HTMLTextAreaElement>(null);
  const wasSyncingRef=useRef(false);

  async function loadGroups(soft=false){
    try{soft?setRefreshing(true):setLoading(true);
      const res=await fetch(`${API}/groups?limit=500`,{headers:{...ah()}});
      if(!res.ok)throw new Error(`${res.status}`);
      const data=await res.json();
      const list=Array.isArray(data)?data:Array.isArray(data.items)?data.items:[];
      setItems(list.filter((g:Group)=>g.groupId||g.id).sort((a:Group,b:Group)=>{
        const aOn=a.monitoringEnabled?1:0,bOn=b.monitoringEnabled?1:0;
        if(aOn!==bOn)return bOn-aOn;
        return Number(b.lastSyncedAt||0)-Number(a.lastSyncedAt||0);
      }));
    }catch(e:any){setItems([]);toast({title:"Erro",description:e.message,variant:"destructive"});}
    finally{setLoading(false);setRefreshing(false);}
  }

  async function loadDetails(g:Group){
    try{setDetailsLoading(true);setSelected(g);setDetails(null);setModalTab("info");
      const id=g.groupId||g.id;
      const res=await fetch(`${API}/groups/${encodeURIComponent(id)}`,{headers:{...ah()}});
      if(!res.ok)throw new Error(`${res.status}`);
      const data=await res.json();
      const nextDetails=data?.item||data||g;
      setDetails(nextDetails);
      setSilence(normalizeSilenceWindow((nextDetails as any)?.silenceWindow));
      // Load captured offers for send tab
      try{const oRes=await apiGet<{items:any[]}>("/offers/captured?limit=50");setCapturedOffers(Array.isArray(oRes.items)?oRes.items:[]);}catch{setCapturedOffers([]);}
      try{
        const sRes=await fetch(`${API}/groups/${encodeURIComponent(id)}/silence`,{headers:{...ah()}});
        if(sRes.ok){
          const sData=await sRes.json();
          setSilence(normalizeSilenceWindow(sData?.item));
        }
      }catch{}
    }catch{setDetails(g);}finally{setDetailsLoading(false);}
  }

  useEffect(()=>{loadGroups();},[]);
  useEffect(()=>{
    if(!syncingNow && wasSyncingRef.current){
      loadGroups(true);
    }
    wasSyncingRef.current=syncingNow;
  },[syncingNow]);

  const joinInviteCode=useMemo(()=>extractGroupInviteCode(joinInviteLink),[joinInviteLink]);
  const normalizedJoinInvite=useMemo(()=>joinInviteCode?`https://chat.whatsapp.com/${joinInviteCode}`:"",[joinInviteCode]);
  const joinGroupCommand=useMemo(()=>normalizedJoinInvite?`!entrargrupo ${normalizedJoinInvite}`:"",[normalizedJoinInvite]);

  function copyJoinCommand(text:string,label:string){
    if(!text){toast({title:"Cole um link válido de grupo para gerar o comando.",variant:"destructive"});return;}
    navigator.clipboard.writeText(text).then(()=>toast({title:"Comando copiado",description:label})).catch(()=>toast({title:"Não foi possível copiar",variant:"destructive"}));
  }

  const filtered=useMemo(()=>{
    const q=query.trim().toLowerCase();
    return items.filter(g=>{
      const matchQ=!q||String(g.name||"").toLowerCase().includes(q)||String(g.groupId||g.id||"").toLowerCase().includes(q)||String(g.description||"").toLowerCase().includes(q);
      const mon=g.monitoringEnabled===true;
      const dest=g.destinationEnabled===true||g.sendingEnabled===true;
      const matchF=filterMode==="all"||(filterMode==="monitor"&&mon)||(filterMode==="dest"&&dest)||(filterMode==="both"&&mon&&dest);
      return matchQ&&matchF;
    });
  },[items,query,filterMode]);

  async function toggleField(g:Group,field:"monitoringEnabled"|"destinationEnabled"){
    try{setActionId(g.id);
      const id=g.groupId||g.id;
      const next=!(g as any)[field];
      const patch:any={[field]:next};
      if(field==="destinationEnabled")patch.sendingEnabled=next;
      const res=await fetch(`${API}/groups/${encodeURIComponent(id)}`,{method:"PATCH",headers:{...ah()},body:JSON.stringify(patch)});
      if(!res.ok)throw new Error(await res.text());
      setItems(p=>p.map(x=>(x.groupId||x.id)===id?{...x,...patch}:x));
      if(selected&&(selected.groupId||selected.id)===id){setSelected(p=>p?{...p,...patch}:p);setDetails(p=>p?{...p,...patch}:p);}
      toast({title:"Salvo"});
    }catch(e:any){toast({title:"Erro",description:e.message,variant:"destructive"});}finally{setActionId(null);}
  }

  async function deleteGroup(g:Group){
    if(!confirm(`Deletar "${g.name||g.groupId||g.id}"? Sem volta.`))return;
    try{setActionId(g.id);
      const res=await fetch(`${API}/groups/${encodeURIComponent(g.groupId||g.id)}`,{method:"DELETE",headers:{...ah()}});
      if(!res.ok)throw new Error(await res.text());
      toast({title:"Deletado"});setSelected(null);setDetails(null);await loadGroups(true);
    }catch(e:any){toast({title:"Erro",description:e.message,variant:"destructive"});}finally{setActionId(null);}
  }

  function exportCSV(g:Group){
    const d=details||g;
    const parts=Array.isArray(d.participants)?d.participants:[];
    if(!parts.length){toast({title:"Sem membros para exportar"});return;}
    downloadCsv(`grupo-${String(d.name||d.groupId||"contacts").replace(/[^\w-]+/g,"_")}.csv`,[
      ["nome","telefone_formatado","telefone_raw","jid","cargo"],
      ...parts.map(m=>[m.name||"",fmtPhone(m.phone)||participantPhone(m),m.phone||"",m.id||"",m.admin||""])
    ]);
  }

  async function handleSendToGroup(){
    if(!selected||(!sendText.trim()&&!sendMedia.length))return;
    const gid=selected.groupId||selected.id;
    try{setSending(true);
      await apiPost("/manual/send",{
        mode:"offer",templateId:"direct",templateName:"Disparo direto",templateBody:sendText,previewText:sendText,
        groups:[gid],variables:{},extraText:"",
        mediaName:sendMedia[0]?.name||null,mediaMime:sendMedia[0]?.mime||null,mediaDataUrl:sendMedia[0]?.dataUrl||null,
      });
      toast({title:"Enviado",description:`Disparo para ${selected.name||gid}`});
      setSendText("");setSendMedia([]);
    }catch(e:any){toast({title:"Erro",description:e.message,variant:"destructive"});}finally{setSending(false);}
  }

  async function sendOfferToGroup(offer:any){
    if(!selected)return;
    const gid=selected.groupId||selected.id;
    try{
      await apiPost(`/offers/${offer.id}/queue-send`,{targetGroups:[gid]});
      toast({title:"Oferta enfileirada",description:`${offer.title||"Oferta"} → ${selected.name||gid}`});
    }catch(e:any){toast({title:"Erro",description:e.message,variant:"destructive"});}
  }

  async function saveSilenceWindow(){
    if(!selected)return;
    const gid=selected.groupId||selected.id;
    try{
      setSavingSilence(true);
      const res=await fetch(`${API}/groups/${encodeURIComponent(gid)}/silence`,{
        method:"PATCH",
        headers:{...ah()},
        body:JSON.stringify({enabled:silence.enabled,start:silence.start,end:silence.end,timezone:silence.timezone}),
      });
      const payload=await res.json().catch(()=>null);
      if(!res.ok)throw new Error(String(payload?.error||res.statusText||"Falha ao salvar janela de silêncio"));
      const item=normalizeSilenceWindow(payload?.item);
      setSilence(item);
      setDetails(p=>p?{...p,silenceWindow:item}:p);
      toast({title:"Janela de silêncio salva"});
    }catch(e:any){
      toast({title:"Erro",description:e.message,variant:"destructive"});
    }finally{
      setSavingSilence(false);
    }
  }

  function handleMediaUpload(files:FileList|null){
    if(!files)return;
    const file=files[0];
    if(!file)return;
    if(file.size>GROUP_MANUAL_MEDIA_MAX_BYTES){
      toast({title:"Arquivo muito grande",description:`Limite de ${GROUP_MANUAL_MEDIA_MAX_MB}MB por disparo manual.`,variant:"destructive"});
      return;
    }
    const reader=new FileReader();
    reader.onload=()=>setSendMedia([{name:file.name,dataUrl:String(reader.result||""),mime:file.type||""}]);
    reader.readAsDataURL(file);
  }

  function insertFormat(mark:string){
    const el=textRef.current;if(!el)return;
    const s=el.selectionStart??0,e=el.selectionEnd??0;
    const mid=sendText.slice(s,e)||"texto";
    setSendText(sendText.slice(0,s)+mark+mid+mark+sendText.slice(e));
  }

  const d=details||selected;
  const parts=Array.isArray(d?.participants)?d!.participants:[];
  const admins=Array.isArray(d?.admins)?d!.admins:[];
  const msgs=Array.isArray(d?.recentMessages)?d!.recentMessages:[];
  const sendPreviewMedia=sendMedia[0]||null;
  const sendPreviewText=sendText.trim();

  return(
    <DashboardLayout>
      <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="space-y-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div><h1 className="text-2xl font-semibold">Grupos</h1><p className="text-sm text-muted-foreground mt-1">Gerencie grupos alvo e destino em um só lugar</p></div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">{filtered.length} grupos</span>
            <button onClick={()=>loadGroups(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-border bg-secondary/50 px-4 py-2 text-sm hover:border-primary/30 disabled:opacity-50">{refreshing?<Loader2 className="w-4 h-4 animate-spin"/>:<RefreshCw className="w-4 h-4"/>}Atualizar</button>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">Entrada por link (WhatsApp)</div>
              <div className="text-xs text-muted-foreground">Cole um link de convite para gerar o comando do bot.</div>
            </div>
            <span className="text-[11px] text-muted-foreground">Comando: <code className="font-mono text-primary">!entrargrupo</code></span>
          </div>
          <div className="flex flex-col gap-2 xl:flex-row">
            <input value={joinInviteLink} onChange={e=>setJoinInviteLink(e.target.value)} placeholder="https://chat.whatsapp.com/SEU_CODIGO" className="h-11 flex-1 rounded-xl border border-border bg-secondary/50 px-4 text-sm outline-none focus:border-primary/40"/>
            <button onClick={()=>copyJoinCommand(joinGroupCommand,"!entrargrupo <link>")} disabled={!joinGroupCommand} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/10 px-4 text-sm text-primary hover:bg-primary/20 disabled:opacity-50"><Link2 className="w-4 h-4"/>Copiar comando</button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={()=>copyJoinCommand("!entrargrupo confirmar","Confirma a entrada no grupo após a prévia")} className="rounded-lg border border-border bg-secondary/40 px-3 py-1.5 text-xs hover:border-primary/30">Copiar confirmar</button>
            <button onClick={()=>copyJoinCommand("!entrargrupo cancelar","Cancela a entrada pendente")} className="rounded-lg border border-border bg-secondary/40 px-3 py-1.5 text-xs hover:border-primary/30">Copiar cancelar</button>
          </div>
        </div>

        {/* Search + Filters */}
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar por nome, descrição ou ID..." className="w-full h-11 rounded-xl border border-border bg-card pl-10 pr-4 text-sm outline-none focus:border-primary/40"/></div>
          <div className="flex gap-1 p-1 rounded-xl border border-border bg-card overflow-x-auto max-w-full">
            {([["all","Todos"],["monitor","Monitorados"],["dest","Destino"],["both","Ambos"]] as const).map(([k,l])=>(
              <button key={k} onClick={()=>setFilterMode(k)} className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${filterMode===k?"bg-primary text-primary-foreground":"text-muted-foreground hover:text-foreground"}`}>{l}</button>
            ))}
          </div>
        </div>

        {/* Groups List */}
        <div className="space-y-2">
          {loading?<div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin mr-2"/>Carregando...</div>:
          !filtered.length?<div className="text-center py-16 text-muted-foreground">Nenhum grupo encontrado.</div>:
          filtered.map((g,i)=>{
            const mon=g.monitoringEnabled===true;
            const dest=g.destinationEnabled===true||g.sendingEnabled===true;
            const initials=(g.name||"??").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();
            const colors=["bg-primary/20 text-primary","bg-emerald-500/20 text-emerald-400","bg-amber-500/20 text-amber-400","bg-cyan-500/20 text-cyan-400","bg-pink-500/20 text-pink-400","bg-red-500/20 text-red-400","bg-violet-500/20 text-violet-400"];
            return(
              <motion.div key={g.id} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{delay:i*0.02}} className="rounded-xl border border-border bg-card p-3 sm:p-4 hover:border-primary/15 transition-all cursor-pointer group" onClick={()=>loadDetails(g)}>
                <div className="flex items-center gap-3 sm:gap-4">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-sm font-semibold flex-shrink-0 ${colors[i%colors.length]}`}>{initials}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm sm:text-[15px] font-medium leading-tight break-words">{g.name||"Sem nome"}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{g.membersCount??0} membros</div>
                </div>
                </div>
                <div className="mt-3 sm:mt-0 sm:ml-[56px] flex items-center justify-between sm:justify-end gap-3 sm:gap-6 flex-wrap sm:flex-nowrap">
                  <div className="text-left sm:text-right min-w-[64px]"><div className="text-sm font-semibold font-mono text-emerald-400">{g.sentCount??0}</div><div className="text-[9px] uppercase text-muted-foreground">capturadas</div></div>
                  <div className="text-left sm:text-right min-w-[64px]"><div className="text-sm font-semibold font-mono text-primary">{g.sentCount??0}</div><div className="text-[9px] uppercase text-muted-foreground">enviadas</div></div>
                  <div className="flex gap-3 items-center" onClick={e=>e.stopPropagation()}>
                    <div className="flex flex-col items-center gap-1"><label className="text-[9px] uppercase text-muted-foreground">Monitor</label>
                      <button onClick={()=>toggleField(g,"monitoringEnabled")} disabled={actionId===g.id} className={`w-9 h-5 rounded-full relative transition-colors ${mon?"bg-primary":"bg-muted"}`}><div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${mon?"translate-x-[18px]":"translate-x-0.5"}`}/></button>
                    </div>
                    <div className="flex flex-col items-center gap-1"><label className="text-[9px] uppercase text-muted-foreground">Destino</label>
                      <button onClick={()=>toggleField(g,"destinationEnabled")} disabled={actionId===g.id} className={`w-9 h-5 rounded-full relative transition-colors ${dest?"bg-primary":"bg-muted"}`}><div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${dest?"translate-x-[18px]":"translate-x-0.5"}`}/></button>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* MODAL */}
        <AnimatePresence>
          {selected?<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={()=>{setSelected(null);setDetails(null);}}>
            <motion.div initial={{opacity:0,y:12,scale:0.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:12}} className="w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl flex flex-col" onClick={e=>e.stopPropagation()}>
              {/* Modal header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <div className="text-lg font-semibold">{d?.name||"Grupo"}</div>
                <button onClick={()=>{setSelected(null);setDetails(null);}} className="w-9 h-9 rounded-xl border border-border bg-secondary/50 flex items-center justify-center hover:border-red-500/30 hover:text-red-400 transition-colors"><X className="w-4 h-4"/></button>
              </div>

              {/* Modal tabs */}
              <div className="px-6 pt-3 flex gap-1 border-b border-border">
                {([["info","Informações"],["members","Membros"],["messages","Mensagens"],["send","Disparo manual"]] as const).map(([k,l])=>(
                  <button key={k} onClick={()=>setModalTab(k)} className={`px-4 py-2.5 text-sm font-medium transition-all border-b-2 -mb-[1px] ${modalTab===k?"text-primary border-primary":"text-muted-foreground border-transparent hover:text-foreground"}`}>{l}</button>
                ))}
              </div>

              {/* Modal body */}
              <div className="flex-1 overflow-y-auto p-6">
                {detailsLoading?<div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin mr-2"/>Carregando...</div>:

                /* INFO TAB */
                modalTab==="info"?<div className="space-y-5">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-primary/20 flex items-center justify-center text-lg font-semibold text-primary">{(d?.name||"??").split(" ").map((w:string)=>w[0]).join("").slice(0,2).toUpperCase()}</div>
                    <div><div className="text-xl font-semibold">{d?.name||"—"}</div><div className="text-sm text-muted-foreground">{d?.membersCount??0} membros · {d?.monitoringEnabled?"Monitorando":"Sem monitor"} · {(d?.destinationEnabled||d?.sendingEnabled)?"Destino ativo":"Destino off"}</div></div>
                  </div>
                  <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                    {[["Capturadas",89,"text-emerald-400"],["Enviadas",72,"text-primary"],["Membros sync",parts.length,"text-cyan-400"],["Trackers",4,"text-amber-400"]].map(([l,v,c]:any)=>(
                      <div key={l} className="rounded-xl border border-border bg-secondary/30 p-4 text-center"><div className={`text-2xl font-semibold font-mono ${c}`}>{v}</div><div className="text-[10px] uppercase text-muted-foreground mt-1">{l}</div></div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-border bg-secondary/30 p-4">
                      <div className="text-sm font-semibold mb-3">Capturas por Tracker</div>
                      {[["Amazon",42],["Mercadolivre",28],["Shopee",12],["Magalu",7]].map(([n,v])=>(
                        <div key={String(n)} className="flex items-center justify-between py-2 border-b border-border last:border-0"><span className="text-sm">{n}</span><span className="text-sm font-semibold font-mono">{v}</span></div>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {[["Group ID",d?.groupId||d?.id||"—"],["Last sync",fmtDate(d?.lastSyncedAt)],["Owner",d?.owner||"—"],["Announce",d?.announce?"Sim":"Não"]].map(([l,v])=>(
                        <div key={String(l)} className="rounded-lg bg-secondary/50 p-3"><div className="text-[10px] uppercase text-muted-foreground">{l}</div><div className="text-xs mt-1 break-all">{v}</div></div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold">Janela de silêncio</div>
                        <div className="text-xs text-muted-foreground">Bloqueia disparos automáticos para este grupo no horário definido.</div>
                      </div>
                      <button onClick={()=>setSilence(p=>({...p,enabled:!p.enabled}))} className={`w-11 h-6 rounded-full relative transition-colors ${silence.enabled?"bg-primary":"bg-muted"}`}><div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${silence.enabled?"translate-x-[22px]":"translate-x-0.5"}`}/></button>
                    </div>
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-2">
                      <input value={silence.start} onChange={e=>setSilence(p=>({...p,start:e.target.value}))} type="time" className="h-10 rounded-lg border border-border bg-card px-3 text-sm outline-none focus:border-primary/40"/>
                      <input value={silence.end} onChange={e=>setSilence(p=>({...p,end:e.target.value}))} type="time" className="h-10 rounded-lg border border-border bg-card px-3 text-sm outline-none focus:border-primary/40"/>
                      <input value={silence.timezone} onChange={e=>setSilence(p=>({...p,timezone:e.target.value}))} placeholder="America/Sao_Paulo" className="h-10 rounded-lg border border-border bg-card px-3 text-sm outline-none focus:border-primary/40"/>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="text-[11px] text-muted-foreground">Exemplo: 23:00 até 07:00 ({silence.timezone||"America/Sao_Paulo"})</div>
                      <button onClick={saveSilenceWindow} disabled={savingSilence} className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs text-primary hover:bg-primary/20 disabled:opacity-50">{savingSilence?<Loader2 className="w-3.5 h-3.5 animate-spin inline mr-1"/>:null}Salvar janela</button>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={()=>{if(d)toggleField(d,"monitoringEnabled");}} className="rounded-xl border border-border bg-secondary/50 px-4 py-2 text-sm hover:border-primary/30">{d?.monitoringEnabled?<><EyeOff className="w-4 h-4 inline mr-1.5"/>Desativar monitor</>:<><Eye className="w-4 h-4 inline mr-1.5"/>Ativar monitor</>}</button>
                    <button onClick={()=>{if(d)exportCSV(d);}} className="rounded-xl border border-border bg-secondary/50 px-4 py-2 text-sm hover:border-primary/30"><Download className="w-4 h-4 inline mr-1.5"/>Exportar CSV</button>
                    {d?.inviteLink?<a href={d.inviteLink} target="_blank" rel="noreferrer" className="rounded-xl border border-border bg-secondary/50 px-4 py-2 text-sm hover:border-primary/30"><ExternalLink className="w-4 h-4 inline mr-1.5"/>Invite</a>:null}
                    <button onClick={()=>{if(d)deleteGroup(d);}} className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm text-red-400 hover:bg-red-500/20 ml-auto"><Trash2 className="w-4 h-4 inline mr-1.5"/>Deletar</button>
                  </div>
                </div>:

                /* MEMBERS TAB */
                modalTab==="members"?<div className="space-y-4">
                  <div className="flex items-center justify-between"><div className="text-sm font-semibold">Membros ({parts.length})</div><button onClick={()=>{if(d)exportCSV(d);}} className="rounded-lg border border-border bg-secondary/50 px-3 py-1.5 text-xs hover:border-primary/30"><Download className="w-3.5 h-3.5 inline mr-1"/>Exportar CSV</button></div>
                  {admins.length?<div className="mb-3"><div className="text-xs font-semibold text-muted-foreground mb-2">Admins</div>{admins.map((m,i)=>(
                    <div key={`a${i}`} className="flex items-center justify-between py-2.5 border-b border-border"><span className="text-sm font-medium">{participantLabel(m)}</span><div className="flex items-center gap-3"><span className="text-xs font-mono text-muted-foreground">{participantPhone(m)}</span><span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">{m.admin==="superadmin"?"Super Admin":"Admin"}</span></div></div>
                  ))}</div>:null}
                  <div className="max-h-[400px] overflow-y-auto">{parts.length?parts.map((m,i)=>(
                    <div key={`p${i}`} className="flex items-center justify-between py-2.5 border-b border-border last:border-0"><span className="text-sm">{participantLabel(m)}</span><div className="flex items-center gap-3"><span className="text-xs font-mono text-muted-foreground">{participantPhone(m)}</span>{m.admin?<span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400">{m.admin}</span>:<span className="text-[10px] text-muted-foreground">Membro</span>}</div></div>
                  )):<div className="text-sm text-muted-foreground text-center py-8">Nenhum membro detalhado.</div>}</div>
                </div>:

                /* MESSAGES TAB */
                modalTab==="messages"?<div>
                  <div className="text-sm font-semibold mb-4">Últimas mensagens</div>
                  <div className="rounded-xl border border-border overflow-hidden">
                    <div className="bg-[#1f2c34] px-4 py-3 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold text-primary">{(d?.name||"??").split(" ").map((w:string)=>w[0]).join("").slice(0,2).toUpperCase()}</div>
                      <div><div className="text-sm font-semibold text-white/90">{d?.name||"Grupo"}</div><div className="text-[10px] text-white/50">{d?.membersCount??0} membros</div></div>
                    </div>
                    <div className="bg-[#0b141a] p-4 min-h-[300px] max-h-[400px] overflow-y-auto space-y-2" style={{backgroundImage:"url(\"data:image/svg+xml,%3Csvg width='60' height='60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='0.02'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/svg%3E\")"}}>
                      {msgs.length?msgs.map((msg,i)=>(
                        <div key={i} className={`flex ${msg.fromMe?"justify-end":"justify-start"}`}>
                          <div className={`max-w-[80%] rounded-xl px-3 py-2 ${msg.fromMe?"bg-[#005c4b] rounded-tr-none":"bg-[#1f2c34] rounded-tl-none"}`}>
                            <div className="text-[11px] font-semibold" style={{color:msg.fromMe?"#34d399":"#53bdeb"}}>{msg.fromMe?"Afiliados SSD":msg.senderName||msg.senderId||"Desconhecido"}</div>
                            <div className="text-sm text-white/90 mt-0.5 whitespace-pre-wrap break-words">{msg.text||"—"}</div>
                            <div className="text-[9px] text-white/40 text-right mt-1">{msg.timestamp?fmtDate(typeof msg.timestamp==="number"?msg.timestamp*1000:msg.timestamp):"—"}</div>
                          </div>
                        </div>
                      )):<div className="text-sm text-white/40 text-center py-12">Nenhuma mensagem recente.</div>}
                    </div>
                  </div>
                </div>:

                /* SEND TAB */
                modalTab==="send"?<div className="space-y-4">
                  <div className="text-sm font-semibold">Disparo manual para {d?.name||"este grupo"}</div>

                  {/* Format bar */}
                  <div className="flex gap-1.5">
                    {[["*",Bold],["_",Italic],["`",Code]].map(([m,I]:any)=><button key={m} onClick={()=>insertFormat(m)} className="p-2 rounded-lg bg-secondary/50 hover:bg-secondary border border-border"><I className="w-4 h-4"/></button>)}
                  </div>

                  {/* Text area */}
                  <textarea ref={textRef} value={sendText} onChange={e=>setSendText(e.target.value)} placeholder="Escreva a mensagem... Suporta *negrito*, _itálico_, `mono`" className="w-full min-h-[120px] rounded-xl border border-border bg-secondary/30 p-4 text-sm outline-none focus:border-primary/40 resize-y font-sans"/>

                  {/* Media */}
                  <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-3">
                    <div className="flex items-center justify-between"><span className="text-xs font-semibold text-muted-foreground">Mídia</span><button onClick={()=>mediaRef.current?.click()} className="rounded-lg border border-border bg-secondary/50 px-3 py-1.5 text-xs hover:border-primary/30"><Upload className="w-3.5 h-3.5 inline mr-1"/>Adicionar</button></div>
                    <input ref={mediaRef} type="file" accept="image/*,video/*,audio/*" className="hidden" onChange={e=>handleMediaUpload(e.target.files)}/>
                    {sendMedia.length?<div className="flex flex-wrap gap-2">{sendMedia.map((m,i)=>(
                      <div key={i} className="flex items-center gap-2 rounded-lg bg-secondary/50 px-3 py-1.5 text-xs"><span className="truncate max-w-[120px]">{m.name}</span><button onClick={()=>setSendMedia(p=>p.filter((_,j)=>j!==i))} className="text-red-400 hover:text-red-300"><X className="w-3 h-3"/></button></div>
                    ))}</div>:<div className="text-xs text-muted-foreground">Nenhuma mídia. Suporta foto, vídeo e áudio (até {GROUP_MANUAL_MEDIA_MAX_MB}MB).</div>}
                  </div>

                  <div className="rounded-xl border border-border bg-[#0f2228] p-4">
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-emerald-300"><Eye className="w-3.5 h-3.5"/>Preview em tempo real</div>
                    <div className="rounded-2xl border border-white/10 bg-[#1f2c34] p-3">
                      {sendPreviewMedia?(
                        sendPreviewMedia.mime.startsWith("video/")?(
                          <video src={sendPreviewMedia.dataUrl} controls className="mb-3 h-auto w-full rounded-xl"/>
                        ):sendPreviewMedia.mime.startsWith("audio/")?(
                          <audio src={sendPreviewMedia.dataUrl} controls className="mb-3 w-full"/>
                        ):(
                          <img src={sendPreviewMedia.dataUrl} alt="preview" className="mb-3 h-auto w-full rounded-xl"/>
                        )
                      ):null}
                      <div className="whitespace-pre-wrap break-words text-sm leading-6 text-white/95">{sendPreviewText||"A prévia da mensagem aparece aqui antes do disparo."}</div>
                    </div>
                  </div>

                  {/* Send button */}
                  <button onClick={handleSendToGroup} disabled={sending||(!sendText.trim()&&!sendMedia.length)} className="w-full py-3 rounded-xl bg-primary/15 border border-primary/20 text-primary font-medium text-sm hover:bg-primary/20 disabled:opacity-50 transition-all">{sending?<Loader2 className="w-4 h-4 animate-spin inline mr-2"/>:<Send className="w-4 h-4 inline mr-2"/>}Disparar agora</button>

                  {/* Captured offers to send */}
                  <div className="border-t border-border pt-4 mt-4">
                    <div className="text-xs font-semibold text-muted-foreground mb-3">Enviar oferta capturada para este grupo</div>
                    <div className="max-h-[250px] overflow-y-auto space-y-1.5">
                      {capturedOffers.slice(0,15).map(offer=>(
                        <div key={offer.id} className="flex items-center gap-3 rounded-lg bg-secondary/30 p-2.5 hover:bg-secondary/50 transition-colors">
                          <div className="flex-1 min-w-0"><div className="text-xs font-medium truncate">{offer.title||"Oferta"}</div><div className="text-[10px] text-muted-foreground">{offer.newPrice||offer.price||"—"} {offer.coupon?`· Cupom: ${offer.coupon}`:""}</div></div>
                          <button onClick={()=>sendOfferToGroup(offer)} className="px-3 py-1.5 rounded-lg border border-primary/20 bg-primary/10 text-xs text-primary hover:bg-primary/20 flex-shrink-0"><Send className="w-3 h-3 inline mr-1"/>Enviar</button>
                        </div>
                      ))}
                      {!capturedOffers.length?<div className="text-xs text-muted-foreground text-center py-4">Nenhuma oferta capturada.</div>:null}
                    </div>
                  </div>
                </div>:null}
              </div>
            </motion.div>
          </motion.div>:null}
        </AnimatePresence>
      </motion.div>
    </DashboardLayout>
  );
}
