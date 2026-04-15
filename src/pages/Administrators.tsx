import { DashboardLayout } from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import { Shield, Search, UserCheck, UserX, Trash2, Plus, Copy, KeyRound, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { buildAuthHeaders } from "@/features/auth/auth";
import { getControlApiBase } from "@/lib/api";

type Administrator = { id:string; jid:string|null; phone:string|null; name:string|null; notes:string|null; enabled:boolean; createdAt:number|null; updatedAt:number|null; lastUsedAt:number|null; };
type AdminToken = { id:string; token:string; name:string|null; enabled:boolean; createdAt:number|null; usedAt:number|null; usedByPhone:string|null; };

async function apiFetch(path:string,init?:RequestInit) {
  const h=new Headers(init?.headers||{}); if(init?.body&&!h.has("Content-Type")) h.set("Content-Type","application/json");
  const r=await fetch(`${getControlApiBase()}${path}`,{...init,headers:{...Object.fromEntries(h.entries()),...buildAuthHeaders()}}); const t=await r.text(); let d:any={}; try{d=t?JSON.parse(t):{};}catch{d=t||{};} if(!r.ok) throw new Error(d?.error||d?.message||String(d)); return d;
}
function fmtDate(v?:number|null){if(!v) return "—"; try{return new Date(v).toLocaleString("pt-BR");}catch{return "—";}}
function fmtPhone(p?:string|null){const d=String(p||"").replace(/\D/g,""); if(!d) return "—"; if(d.length===13&&d.startsWith("55")) return `+55 ${d.slice(2,4)} ${d.slice(4,9)}-${d.slice(9)}`; return `+${d}`;}

export default function Administrators() {
  const [admins,setAdmins]=useState<Administrator[]>([]); const [tokens,setTokens]=useState<AdminToken[]>([]); const [loading,setLoading]=useState(true); const [error,setError]=useState(""); const [query,setQuery]=useState(""); const [tokenName,setTokenName]=useState(""); const [creating,setCreating]=useState(false);

  async function loadAll(){setLoading(true);setError("");try{const [a,t]=await Promise.all([apiFetch("/administrators"),apiFetch("/admin-tokens")]); setAdmins(Array.isArray(a?.items)?a.items:[]); setTokens(Array.isArray(t?.items)?t.items:[]);}catch(e:any){setError(e?.message||"Erro");}finally{setLoading(false);}}
  useEffect(()=>{loadAll();},[]);

  const filtered=useMemo(()=>{const q=query.trim().toLowerCase(); return admins.filter(x=>!q||[x.name,x.phone,x.jid,x.notes].some(v=>String(v||"").toLowerCase().includes(q)));},[admins,query]);

  async function toggleAdmin(x:Administrator){try{await apiFetch(`/administrators/${encodeURIComponent(x.id)}`,{method:"PATCH",body:JSON.stringify({enabled:!x.enabled})}); await loadAll();}catch(e:any){alert(e?.message);}}
  async function removeAdmin(x:Administrator){if(!confirm(`Remover ${x.name||x.phone||x.jid}?`)) return; try{await apiFetch(`/administrators/${encodeURIComponent(x.id)}`,{method:"DELETE"}); await loadAll();}catch(e:any){alert(e?.message);}}
  async function createToken(){try{setCreating(true);await apiFetch("/admin-tokens",{method:"POST",body:JSON.stringify({name:tokenName.trim()||null})}); setTokenName(""); await loadAll();}catch(e:any){alert(e?.message);}finally{setCreating(false);}}
  async function removeToken(x:AdminToken){if(!confirm(`Remover token ${x.token}?`)) return; try{await apiFetch(`/admin-tokens/${encodeURIComponent(x.id)}`,{method:"DELETE"}); await loadAll();}catch(e:any){alert(e?.message);}}
  async function copyToken(t:string){try{await navigator.clipboard.writeText(t);}catch{alert("Erro ao copiar");}}

  return (
    <DashboardLayout>
      <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="space-y-6">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div><h1 className="text-2xl font-semibold">Administradores</h1><p className="text-sm text-muted-foreground">Gere tokens de ativação — a pessoa envia <span className="text-primary font-mono">!token TOKEN</span> no PV do bot</p></div>
          <button onClick={loadAll} className="inline-flex items-center gap-2 rounded-xl border border-border bg-secondary/50 px-4 py-2 text-sm hover:bg-secondary transition-colors"><RefreshCw className="w-4 h-4"/>Atualizar</button>
        </div>

        {error?<div className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>:null}

        <div className="grid gap-4 lg:grid-cols-4">
          {[["Total",admins.length],["Ativos",admins.filter(x=>x.enabled).length],["Desativados",admins.filter(x=>!x.enabled).length],["Tokens",tokens.length]].map(([l,v])=>(
            <div key={String(l)} className="rounded-2xl border border-border bg-card p-4"><div className="text-xs uppercase tracking-wide text-muted-foreground">{l}</div><div className="mt-2 text-3xl font-semibold font-mono">{v}</div></div>
          ))}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-semibold mb-3"><KeyRound className="w-4 h-4 text-primary"/>Gerar token de ativação</div>
          <div className="flex gap-3"><input value={tokenName} onChange={e=>setTokenName(e.target.value)} placeholder="Nome opcional" className="flex-1 h-11 rounded-xl border border-border bg-secondary/50 px-4 text-sm outline-none focus:border-primary/40"/><button onClick={createToken} disabled={creating} className="inline-flex items-center gap-2 rounded-xl bg-primary/15 border border-primary/20 px-5 py-2 text-sm text-primary font-medium hover:bg-primary/20 disabled:opacity-50"><Plus className="w-4 h-4"/>Gerar</button></div>
        </div>

        <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar admin..." className="w-full h-11 rounded-xl border border-border bg-card pl-10 pr-4 text-sm outline-none focus:border-primary/40"/></div>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-3">
            {loading?<div className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">Carregando...</div>:filtered.length?filtered.map(x=>(
              <div key={x.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                  <div>
                    <div className="flex items-center gap-2"><span className="text-lg font-semibold">{x.name||"Admin"}</span><span className={`text-[10px] px-2 py-0.5 rounded-md border ${x.enabled?"border-emerald-500/20 bg-emerald-500/10 text-emerald-400":"border-red-500/20 bg-red-500/10 text-red-400"}`}>{x.enabled?"Ativo":"Off"}</span></div>
                    <div className="text-xs text-muted-foreground mt-1">{fmtPhone(x.phone)} · Criado {fmtDate(x.createdAt)}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={()=>toggleAdmin(x)} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/50 px-3 py-1.5 text-xs hover:bg-secondary">{x.enabled?<UserX className="w-3.5 h-3.5"/>:<UserCheck className="w-3.5 h-3.5"/>}{x.enabled?"Desativar":"Ativar"}</button>
                    <button onClick={()=>removeAdmin(x)} className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-1.5 text-xs text-destructive"><Trash2 className="w-3.5 h-3.5"/>Remover</button>
                  </div>
                </div>
              </div>
            )):<div className="rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">Nenhum admin encontrado.</div>}
          </div>

          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="text-sm font-semibold mb-3">Tokens gerados</div>
            <div className="space-y-2">
              {tokens.length?tokens.map(t=>(
                <div key={t.id} className="rounded-xl bg-secondary/50 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div><div className="font-mono text-sm tracking-wider text-primary">{t.token}</div><div className="text-xs text-muted-foreground mt-1">{t.name||"Sem nome"} · {fmtDate(t.createdAt)}</div>{t.usedAt?<div className="text-xs text-emerald-400 mt-1">Usado em {fmtDate(t.usedAt)}</div>:null}</div>
                    <div className="flex gap-1.5"><button onClick={()=>copyToken(t.token)} className="p-1.5 rounded-lg bg-secondary hover:bg-secondary/80"><Copy className="w-3.5 h-3.5"/></button><button onClick={()=>removeToken(t)} className="p-1.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20"><Trash2 className="w-3.5 h-3.5"/></button></div>
                  </div>
                </div>
              )):<div className="text-sm text-muted-foreground text-center py-4">Nenhum token.</div>}
            </div>
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
