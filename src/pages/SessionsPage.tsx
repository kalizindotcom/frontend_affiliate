import { DashboardLayout } from "@/components/DashboardLayout";
import { toast } from "@/components/ui/use-toast";
import { motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, HeartPulse, PauseCircle, Power, QrCode, RefreshCw, Smartphone, Trash2, Wifi, WifiOff } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { buildAuthHeaders } from "@/features/auth/auth";
import { getControlApiBase } from "@/lib/api";

const API=getControlApiBase();
async function fj(p:string,i?:RequestInit){const r=await fetch(`${API}${p}`,{...i,headers:{...buildAuthHeaders(),...(i?.headers||{})}}); const t=await r.text(); let d:any=null; try{d=t?JSON.parse(t):{};}catch{throw new Error(t?.slice(0,180));} if(!r.ok) throw new Error(d?.error||d?.message||`Erro ${r.status}`); return d;}
function fmtDate(v?:number|null){if(!v) return "—"; return new Date(v).toLocaleString("pt-BR");}
function fmtRel(v?:number|null){if(!v) return "—"; const d=Math.floor((Date.now()-v)/60000); if(d<1) return "agora"; if(d<60) return `${d}m`; const h=Math.floor(d/60); return h<24?`${h}h`:`${Math.floor(h/24)}d`;}
function fmtDur(ms?:number|null){if(!ms||ms<=0) return "—"; const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor((s%3600)/60); return `${h}h ${m}m`;}
function stMeta(s?:string){switch(s){case "connected":return{l:"Conectado",c:"bg-emerald-500/10 text-emerald-400 border-emerald-500/20",I:Wifi};case "qr_pending":return{l:"QR ativo",c:"bg-amber-500/10 text-amber-400 border-amber-500/20",I:QrCode};default:return{l:"Offline",c:"bg-red-500/10 text-red-400 border-red-500/20",I:WifiOff};}}

export default function SessionsPage() {
  const [data,setData]=useState<any>(null); const [loading,setLoading]=useState(true); const [busy,setBusy]=useState<string|null>(null); const [error,setError]=useState<string|null>(null); const [qr,setQr]=useState<string|null>(null);

  const load=useCallback(async(silent=false)=>{try{if(!silent) setLoading(true); setError(null); setData(await fj("/sessions/overview"));}catch(e:any){setError(e.message);}finally{setLoading(false);}},[]);
  useEffect(()=>{load();},[load]);
  useEffect(()=>{const s=data?.runtime?.connectionStatus; if(s&&s!=="connected"){const t=setInterval(()=>load(true),8000); return()=>clearInterval(t);}},[data?.runtime?.connectionStatus,load]);
  useEffect(()=>{const qt=data?.runtime?.qrText; if(!qt){setQr(null);return;} QRCode.toDataURL(qt,{width:280,margin:1}).then(setQr).catch(()=>setQr(null));},[data?.runtime?.qrText]);

  const run=useCallback(async(action:string)=>{
    const map:Record<string,{p:string;m:string;msg:string}>={refresh:{p:"/sessions/refresh",m:"POST",msg:"Atualizado"},end:{p:"/sessions/end-current",m:"POST",msg:"Sessão encerrada"},delete:{p:"/sessions/current",m:"DELETE",msg:"Sessão deletada"},restart:{p:"/sessions/restart-current",m:"POST",msg:"Reconectando..."}};
    try{setBusy(action);setError(null);await fj(map[action].p,{method:map[action].m}); toast({title:"OK",description:map[action].msg}); await load(true);}catch(e:any){setError(e.message); toast({title:"Erro",description:e.message,variant:"destructive"});}finally{setBusy(null);}
  },[load]);

  const st=stMeta(data?.runtime?.connectionStatus); const SI=st.I;
  const health=data?.health||{};

  return (
    <DashboardLayout>
      <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="space-y-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center"><Smartphone className="w-5 h-5 text-primary"/></div>
            <div><div className="flex items-center gap-2"><h1 className="text-2xl font-semibold">Sessão WhatsApp</h1><span className={`text-[10px] px-2 py-0.5 rounded-md border ${st.c}`}>{st.l}</span></div><p className="text-sm text-muted-foreground">Conexão, QR, saúde e logs</p></div>
          </div>
          <div className="flex flex-wrap gap-2">
            {[["refresh","Atualizar",RefreshCw,"primary"],["restart","Reconectar",Power,"info"],["end","Encerrar",PauseCircle,"warning"],["delete","Deletar",Trash2,"destructive"]].map(([a,l,I,c]:any)=>(
              <button key={a} onClick={()=>run(a)} disabled={!!busy} className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm transition-colors disabled:opacity-50 ${c==="destructive"?"border-destructive/20 bg-destructive/10 text-destructive hover:bg-destructive/20":"border-border bg-secondary/50 hover:bg-secondary"}`}><I className={`w-4 h-4 ${busy===a?"animate-spin":""}`}/>{l}</button>
            ))}
          </div>
        </div>

        {error?<div className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>:null}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[["Sessão",data?.session?.sessionPhone||data?.session?.sessionLabel||"—"],["Recebidas hoje",data?.stats?.messagesReceivedToday??0],["Enviadas hoje",data?.stats?.messagesSentToday??0],["Comandos admin",data?.stats?.adminCommandsToday??0]].map(([l,v])=>(
            <div key={String(l)} className="rounded-2xl border border-border bg-card p-4"><div className="text-xs uppercase tracking-wide text-muted-foreground">{l}</div><div className="mt-2 text-2xl font-semibold font-mono">{loading?"...":String(v)}</div></div>
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <div className="space-y-5">
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 mb-4"><HeartPulse className="w-4 h-4 text-primary"/><span className="text-sm font-semibold">Saúde</span></div>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {[["Socket",health.socketReady],["Auth",health.authLoaded],["Store",health.storeSynced],["Pode enviar",health.canSendMessages],["Comandos",health.canReceiveCommands],["QR pendente",health.qrPending]].map(([l,ok])=>{const I=ok?CheckCircle2:AlertTriangle; return(
                  <div key={String(l)} className="rounded-xl bg-secondary/50 p-3"><div className="flex items-center justify-between"><span className="text-sm">{l}</span><I className={`w-4 h-4 ${ok?"text-emerald-400":"text-red-400"}`}/></div><div className={`mt-2 text-sm font-medium ${ok?"text-emerald-400":"text-red-400"}`}>{ok?"OK":"Falha"}</div></div>
                );})}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="text-sm font-semibold mb-4">Sessões registradas</div>
              <div className="space-y-2">
                {(data?.sessions||[]).map((s:any)=>(
                  <div key={s.sessionKey||"c"} className="rounded-xl bg-secondary/50 p-4">
                    <div className="flex items-center gap-2"><span className="font-medium">{s.sessionPhone||s.sessionLabel||s.sessionKey||"—"}</span>{s.isCurrent?<span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/15 text-primary">Atual</span>:null}</div>
                    <div className="text-xs text-muted-foreground mt-1 break-all">{s.sessionJid||"Sem JID"}</div>
                    <div className="flex gap-4 mt-2 text-xs text-muted-foreground"><span>Grupos: {s.groupsTotal}</span><span>Destino: {s.destinationGroups}</span><span>Admins: {s.adminsCount}</span></div>
                  </div>
                ))}
                {!loading&&!(data?.sessions||[]).length?<div className="text-sm text-muted-foreground text-center py-6">Nenhuma sessão.</div>:null}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="text-sm font-semibold mb-4">Painel da sessão</div>
            <div className="rounded-xl bg-secondary/50 p-5">
              {qr&&data?.runtime?.connectionStatus!=="connected"?
                <div className="text-center space-y-3"><img src={qr} alt="QR" className="mx-auto w-56 h-56 rounded-xl bg-white p-2"/><div className="text-sm font-medium">Escaneie o QR Code</div><p className="text-xs text-muted-foreground">Atualiza automaticamente</p></div>
              :
                <div className="flex flex-col items-center justify-center min-h-[280px] text-center"><SI className="w-10 h-10 text-primary mb-3"/><div className="text-xl font-semibold">{st.l}</div><p className="text-sm text-muted-foreground mt-2 max-w-xs">{data?.runtime?.connectionStatus==="connected"?"Sessão pronta para receber comandos e disparar.":"Aguardando QR ou reconexão."}</p></div>
              }
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {[["Session key",data?.session?.sessionKey],["Telefone",data?.session?.sessionPhone],["Conectado em",fmtDate(data?.runtime?.connectedAt)],["Heartbeat",fmtRel(data?.runtime?.lastHeartbeatAt)],["Uptime",fmtDur(data?.stats?.uptimeMs)],["Reconexões",data?.stats?.reconnectCount??0]].map(([l,v])=>(
                <div key={String(l)} className="rounded-xl bg-secondary/50 p-3"><div className="text-[10px] uppercase tracking-wide text-muted-foreground">{l}</div><div className="mt-1 text-sm break-all">{String(v||"—")}</div></div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="text-sm font-semibold mb-4">Logs recentes</div>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {(data?.logs||[]).map((l:any)=>(
              <div key={l.id} className="rounded-xl bg-secondary/30 p-3">
                <div className="flex items-center gap-2 text-[11px]"><span className="rounded bg-secondary px-1.5 py-0.5 text-muted-foreground">{l.type}</span><span className="font-medium text-sm">{l.title}</span><span className="ml-auto text-muted-foreground">{fmtDate(l.at)}</span></div>
                {l.message?<p className="mt-1 text-xs text-muted-foreground">{l.message}</p>:null}
              </div>
            ))}
            {!loading&&!(data?.logs||[]).length?<div className="text-sm text-muted-foreground text-center py-6">Nenhum log.</div>:null}
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
