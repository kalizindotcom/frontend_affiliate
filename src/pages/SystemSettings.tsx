import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/use-toast";
import { buildAuthHeaders } from "@/features/auth/auth";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { Copy, KeyRound, Lock, Power, QrCode, RefreshCw, Save, Shield, Smartphone, Workflow } from "lucide-react";
import { getControlApiBase } from "@/lib/api";

const API=getControlApiBase();
async function fj(p:string,i?:RequestInit){const r=await fetch(`${API}${p}`,{...i,headers:{...buildAuthHeaders(),...(i?.headers||{})}}); const t=await r.text(); const d=t?JSON.parse(t):{}; if(!r.ok) throw new Error(d?.error||d?.message||`Erro ${r.status}`); return d;}

type SI={name:string;label:string;status:string;pid:number|null;startedAt:number|null;command:string|null;lastError:string|null;logs:string[]};
const defs:any={autoReconnect:true,allowAdminCommands:true,autoSyncGroupsOnConnect:true,reconnectDelayMs:2500,autoQueueDelaySeconds:180,automaticRetryMax:3,automaticRetryBackoffSeconds:45,queueSweepIntervalSeconds:20,serviceProviderMode:'local-dev',serviceCommandBot:'npm run dev:bot',serviceCommandApi:'npm run dev:api',serviceCommandWorker:'npm run dev:worker',serviceCommandDashboard:'npm run dev:dashboard',loginSessionHours:12,enforceStrongLogin:true,auditAdminActions:true,twoFactorEnabled:false,maxFailedLoginAttempts:5,loginLockMinutes:10,rememberTrustedDeviceDays:14};

function Toggle({value,onChange}:{value:boolean;onChange:()=>void}){return <button type="button" onClick={onChange} className={`relative h-6 w-11 rounded-full transition ${value?'bg-primary':'bg-muted'}`}><div className={`absolute top-0.5 h-5 w-5 rounded-full bg-foreground transition-transform ${value?'translate-x-[22px]':'translate-x-0.5'}`}/></button>;}
function Field({label,hint,children}:{label:string;hint?:string;children:React.ReactNode}){return <div className="space-y-1.5"><label className="text-sm font-medium">{label}</label>{children}{hint?<p className="text-[11px] text-muted-foreground">{hint}</p>:null}</div>;}

export default function SystemSettings() {
  const [form,setForm]=useState<any>(defs); const [services,setServices]=useState<SI[]>([]); const [secSetup,setSecSetup]=useState<any>(null); const [otp,setOtp]=useState(''); const [loading,setLoading]=useState(true); const [saving,setSaving]=useState(false); const [qrUrl,setQrUrl]=useState('');

  async function loadAll(){const [sr,svr]=await Promise.all([fj('/system-settings'),fj('/services')]); setForm({...defs,...(sr?.settings||{})}); setServices(Array.isArray(svr?.services)?svr.services:[]); setSecSetup(sr?.securitySetup||null);}
  useEffect(()=>{loadAll().catch(e=>toast({title:'Erro',description:String(e?.message||e),variant:'destructive'})).finally(()=>setLoading(false));},[]);
  useEffect(()=>{const u=secSetup?.otpauthUrl||''; if(!u){setQrUrl('');return;} QRCode.toDataURL(u,{margin:1,width:220}).then(setQrUrl).catch(()=>setQrUrl(''));},[secSetup]);

  async function save(){try{setSaving(true);await fj('/system-settings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)}); toast({title:'Salvo'}); await loadAll();}catch(e:any){toast({title:'Erro',description:String(e?.message),variant:'destructive'});}finally{setSaving(false);}}
  async function svcAction(name:string,action:string){try{await fj(`/services/${name}/${action}`,{method:'POST'}); await loadAll(); toast({title:'OK',description:`${name} ${action}`});}catch(e:any){toast({title:'Erro',description:String(e?.message),variant:'destructive'});}}
  async function setup2fa(){try{const d=await fj('/auth/2fa/setup',{method:'POST'}); setSecSetup({secret:d.secret,backupCodes:d.backupCodes||[],otpauthUrl:d.otpauthUrl}); toast({title:'2FA preparado'});}catch(e:any){toast({title:'Erro',description:String(e?.message),variant:'destructive'});}}
  async function confirm2fa(){try{await fj('/auth/2fa/confirm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({otp})}); setOtp(''); setSecSetup(null); await loadAll(); toast({title:'2FA ativado'});}catch(e:any){toast({title:'Erro',description:String(e?.message),variant:'destructive'});}}
  async function disable2fa(){try{await fj('/auth/2fa/disable',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({otp})}); setOtp(''); setSecSetup(null); await loadAll(); toast({title:'2FA desativado'});}catch(e:any){toast({title:'Erro',description:String(e?.message),variant:'destructive'});}}
  function cp(v:string,l:string){navigator.clipboard.writeText(v).then(()=>toast({title:'Copiado',description:l}));}

  return <DashboardLayout><div className="space-y-6">
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div><h1 className="text-2xl font-semibold">Configurações</h1><p className="text-sm text-muted-foreground mt-1">Operação, fila, serviços e segurança</p></div>
      <Button className="rounded-xl" onClick={save} disabled={saving||loading}><Save className="mr-2 w-4 h-4"/>{saving?'Salvando...':'Salvar tudo'}</Button>
    </div>

    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {[["Sessão admin",`${form.loginSessionHours}h`],["2FA",form.twoFactorEnabled?"Ativo":"Inativo"],["Varredura fila",`${form.queueSweepIntervalSeconds}s`],["Serviços",`${services.length}`]].map(([l,v])=>(
        <div key={l} className="rounded-2xl border border-border bg-card p-4"><div className="text-xs uppercase tracking-wide text-muted-foreground">{l}</div><div className="mt-2 text-2xl font-semibold">{v}</div></div>
      ))}
    </div>

    {services.length?<div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold"><Power className="w-4 h-4 text-primary"/>Serviços</div>
      <div className="grid gap-3 lg:grid-cols-2">{services.map(s=>(
        <div key={s.name} className="rounded-xl bg-secondary/50 p-4 space-y-2">
          <div className="flex items-center justify-between"><span className="text-sm font-medium">{s.label}</span><span className={`text-[10px] px-2 py-0.5 rounded-md ${s.status==='running'?'bg-emerald-500/10 text-emerald-400':'bg-red-500/10 text-red-400'}`}>{s.status}</span></div>
          {s.lastError?<div className="text-xs text-destructive">{s.lastError}</div>:null}
          <div className="flex gap-2"><button onClick={()=>svcAction(s.name,s.status==='running'?'restart':'start')} className="rounded-lg bg-primary/10 text-primary px-3 py-1 text-xs">{s.status==='running'?'Reiniciar':'Iniciar'}</button><button onClick={()=>svcAction(s.name,'stop')} className="rounded-lg bg-secondary px-3 py-1 text-xs">Parar</button></div>
        </div>))}</div>
    </div>:null}

    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold"><Workflow className="w-4 h-4 text-primary"/>Fila e automação</div>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Delay (s)"><Input type="number" value={form.autoQueueDelaySeconds} onChange={e=>setForm({...form,autoQueueDelaySeconds:Number(e.target.value||0)})}/></Field>
          <Field label="Retries max"><Input type="number" value={form.automaticRetryMax} onChange={e=>setForm({...form,automaticRetryMax:Number(e.target.value||0)})}/></Field>
          <Field label="Backoff (s)"><Input type="number" value={form.automaticRetryBackoffSeconds} onChange={e=>setForm({...form,automaticRetryBackoffSeconds:Number(e.target.value||0)})}/></Field>
          <Field label="Varredura (s)"><Input type="number" value={form.queueSweepIntervalSeconds} onChange={e=>setForm({...form,queueSweepIntervalSeconds:Number(e.target.value||0)})}/></Field>
        </div>
        <div className="flex items-center justify-between"><div><div className="text-sm">Auto reconnect</div></div><Toggle value={form.autoReconnect} onChange={()=>setForm({...form,autoReconnect:!form.autoReconnect})}/></div>
        <div className="flex items-center justify-between"><div><div className="text-sm">Sync grupos ao conectar</div></div><Toggle value={form.autoSyncGroupsOnConnect} onChange={()=>setForm({...form,autoSyncGroupsOnConnect:!form.autoSyncGroupsOnConnect})}/></div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold"><Shield className="w-4 h-4 text-primary"/>Segurança e 2FA</div>
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Max tentativas"><Input type="number" value={form.maxFailedLoginAttempts} onChange={e=>setForm({...form,maxFailedLoginAttempts:Number(e.target.value||0)})}/></Field>
          <Field label="Bloqueio (min)"><Input type="number" value={form.loginLockMinutes} onChange={e=>setForm({...form,loginLockMinutes:Number(e.target.value||0)})}/></Field>
          <Field label="Sessão (h)"><Input type="number" value={form.loginSessionHours} onChange={e=>setForm({...form,loginSessionHours:Number(e.target.value||0)})}/></Field>
        </div>
        <div className="flex items-center justify-between"><div className="text-sm">Senha forte</div><Toggle value={form.enforceStrongLogin} onChange={()=>setForm({...form,enforceStrongLogin:!form.enforceStrongLogin})}/></div>

        {secSetup?<div className="rounded-xl bg-secondary/50 p-4 space-y-3">
          {qrUrl?<img src={qrUrl} alt="QR 2FA" className="mx-auto w-48 h-48 rounded-xl bg-white p-2"/>:null}
          <div className="text-xs font-mono break-all text-primary">{secSetup.secret}</div>
          <button onClick={()=>cp(secSetup.secret,'Chave copiada')} className="text-xs text-primary"><Copy className="inline w-3 h-3 mr-1"/>Copiar chave</button>
          <div className="text-xs text-muted-foreground">Backup codes: {(secSetup.backupCodes||[]).join(' · ')}</div>
        </div>:null}

        <div><label className="text-sm">Código OTP</label><Input value={otp} onChange={e=>setOtp(e.target.value)} placeholder="6 dígitos" inputMode="numeric"/></div>
        <div className="flex flex-wrap gap-2">
          {!form.twoFactorEnabled?<><button onClick={setup2fa} className="rounded-xl bg-primary/10 text-primary px-4 py-2 text-sm"><Smartphone className="inline w-4 h-4 mr-1"/>Preparar 2FA</button><button onClick={confirm2fa} disabled={!otp.trim()} className="rounded-xl bg-primary/10 text-primary px-4 py-2 text-sm disabled:opacity-50"><Lock className="inline w-4 h-4 mr-1"/>Confirmar</button></>
          :<button onClick={disable2fa} disabled={!otp.trim()} className="rounded-xl bg-destructive/10 text-destructive px-4 py-2 text-sm disabled:opacity-50"><Lock className="inline w-4 h-4 mr-1"/>Desativar 2FA</button>}
          <button onClick={()=>loadAll().catch(()=>undefined)} className="rounded-xl bg-secondary px-4 py-2 text-sm"><RefreshCw className="inline w-4 h-4 mr-1"/>Atualizar</button>
        </div>
      </div>
    </div>
  </div></DashboardLayout>;
}
