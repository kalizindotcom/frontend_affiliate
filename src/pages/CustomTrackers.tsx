import { DashboardLayout } from "@/components/DashboardLayout";
import { motion, AnimatePresence } from "framer-motion";
import { Search, RefreshCw, Plus, Trash2, Pencil, X, Save, ShieldCheck, Sparkles, Copy, MessageSquare, ChevronDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { buildAuthHeaders } from "@/features/auth/auth";
import { getControlApiBase } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";

type Tracker={id:string;name:string;platform:string;kind:"native"|"custom";builtIn?:boolean;enabled:boolean;priority:number;rootLink?:string|null;domains:string[];keywords:string[];aliases:string[];regexPattern?:string|null;notes?:string|null;iconUrl?:string|null;capturesCount?:number;updatedAt?:number|null;};
type Form={id?:string;name:string;platform:string;enabled:boolean;priority:number;rootLink:string;domainsText:string;keywordsText:string;aliasesText:string;regexPattern:string;notes:string;};

const API=getControlApiBase();
function ah(){return buildAuthHeaders({"Content-Type":"application/json"});}
function csv(v:string){return v.split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean);}
function emptyForm():Form{return{name:"",platform:"custom",enabled:true,priority:100,rootLink:"",domainsText:"",keywordsText:"",aliasesText:"",regexPattern:"",notes:""};}
function toForm(t:Tracker):Form{return{id:t.id,name:t.name,platform:t.platform,enabled:t.enabled,priority:t.priority,rootLink:t.rootLink||"",domainsText:t.domains.join("\n"),keywordsText:t.keywords.join("\n"),aliasesText:t.aliases.join("\n"),regexPattern:t.regexPattern||"",notes:t.notes||""};}
function suggest(link:string){const h=(link||"").replace(/^https?:\/\//i,"").replace(/^www\./i,"").split("/")[0].toLowerCase();const b=h.split(".")[0]||h;return{name:b.replace(/[-_]/g," "),domains:[h],aliases:[b],keywords:[b]};}

const WA_CMDS=[["!tracker list","Lista todos os trackers"],["!tracker add <link>","Cria tracker a partir de URL"],["!tracker edit <nº>,<link>","Troca link raiz"],["!tracker remove <nº>","Remove tracker"],["!tracker on/off <nº>","Ativa/desativa"],["!tracker rename <nº>,<nome>","Renomeia"],["!tracker stats","Resumo de capturas"]];

export default function CustomTrackers(){
  const [items,setItems]=useState<Tracker[]>([]);const [loading,setLoading]=useState(true);const [saving,setSaving]=useState(false);const [query,setQuery]=useState("");const [statusFilter,setStatusFilter]=useState("all");const [editId,setEditId]=useState<string|null>(null);const [form,setForm]=useState<Form>(emptyForm());const [studioOpen,setStudioOpen]=useState(true);const [cmdsOpen,setCmdsOpen]=useState(false);

  async function load(){try{setLoading(true);const r=await fetch(`${API}/trackers`,{headers:{...ah()}});if(!r.ok)throw new Error(`${r.status}`);const d=await r.json();setItems(Array.isArray(d?.items)?d.items:[]);}catch(e:any){toast({title:"Erro",description:e.message,variant:"destructive"});}finally{setLoading(false);}}
  useEffect(()=>{load();},[]);

  const filtered=useMemo(()=>{const q=query.trim().toLowerCase();return items.filter(x=>{const mq=!q||x.name.toLowerCase().includes(q)||x.platform.toLowerCase().includes(q)||(x.rootLink||"").toLowerCase().includes(q)||x.domains.join(" ").includes(q);const ms=statusFilter==="all"||(statusFilter==="active"?x.enabled:!x.enabled);return mq&&ms;}).sort((a,b)=>{if(a.builtIn!==b.builtIn)return(b.builtIn?1:0)-(a.builtIn?1:0);return(b.priority||0)-(a.priority||0);});},[items,query,statusFilter]);

  function startNew(){setEditId(null);setForm(emptyForm());setStudioOpen(true);}
  function edit(t:Tracker){setEditId(t.id);setForm(toForm(t));setStudioOpen(true);}
  function autoFill(){const s=suggest(form.rootLink||form.domainsText||form.name);setForm(f=>({...f,name:f.name||s.name,domainsText:f.domainsText||s.domains.join("\n"),aliasesText:f.aliasesText||s.aliases.join("\n"),keywordsText:f.keywordsText||s.keywords.join("\n")}));}

  async function save(){
    try{setSaving(true);const payload={id:editId||undefined,name:form.name.trim(),platform:form.platform.trim()||"custom",enabled:form.enabled,priority:form.priority,rootLink:form.rootLink.trim(),domains:csv(form.domainsText),keywords:csv(form.keywordsText),aliases:csv(form.aliasesText),regexPattern:form.regexPattern.trim(),notes:form.notes.trim()};
      const r=await fetch(`${API}/trackers`,{method:"POST",headers:{...ah()},body:JSON.stringify(payload)});if(!r.ok)throw new Error(await r.text());toast({title:"Salvo"});await load();startNew();
    }catch(e:any){toast({title:"Erro",description:e.message,variant:"destructive"});}finally{setSaving(false);}
  }

  async function toggle(t:Tracker){try{await fetch(`${API}/trackers`,{method:"POST",headers:{...ah()},body:JSON.stringify({...t,enabled:!t.enabled})});await load();if(editId===t.id)setForm(f=>({...f,enabled:!t.enabled}));}catch(e:any){toast({title:"Erro",description:e.message,variant:"destructive"});}}
  async function del(t:Tracker){if(!confirm(`${t.builtIn?"Restaurar":"Remover"} "${t.name}"?`))return;try{await fetch(`${API}/trackers/${encodeURIComponent(t.id)}`,{method:"DELETE",headers:{...ah()}});await load();if(editId===t.id)startNew();}catch(e:any){toast({title:"Erro",description:e.message,variant:"destructive"});}}

  const totals=useMemo(()=>({total:items.length,active:items.filter(x=>x.enabled).length,native:items.filter(x=>x.builtIn).length,captures:items.reduce((s,x)=>s+(x.capturesCount||0),0)}),[items]);

  return(
    <DashboardLayout>
      <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="space-y-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div><h1 className="text-2xl font-semibold">Trackers</h1><p className="text-sm text-muted-foreground">Nativos + customizados com captura por domínio, aliases e regex</p></div>
          <div className="flex gap-2">
            <button onClick={()=>setCmdsOpen(true)} className="rounded-xl border border-border bg-secondary/50 px-4 py-2 text-sm hover:border-primary/30"><MessageSquare className="w-4 h-4 inline mr-1.5"/>Comandos WA</button>
            <button onClick={load} className="rounded-xl border border-border bg-secondary/50 px-4 py-2 text-sm hover:border-primary/30"><RefreshCw className="w-4 h-4 inline mr-1.5"/>Atualizar</button>
            <button onClick={startNew} className="rounded-xl border border-primary/20 bg-primary/10 px-4 py-2 text-sm text-primary hover:bg-primary/20"><Plus className="w-4 h-4 inline mr-1.5"/>Novo tracker</button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[["Total",totals.total],["Ativos",totals.active],["Nativos",totals.native],["Capturas",totals.captures]].map(([l,v])=>(
            <div key={String(l)} className="rounded-xl border border-border bg-card p-4"><div className="text-[10px] uppercase text-muted-foreground">{l}</div><div className="mt-1 text-2xl font-semibold font-mono">{v}</div></div>
          ))}
        </div>

        <div className="flex gap-3">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar..." className="w-full h-10 rounded-xl border border-border bg-card pl-10 pr-4 text-sm outline-none focus:border-primary/40"/></div>
          <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} className="h-10 rounded-xl border border-border bg-card px-3 text-sm"><option value="all">Todos</option><option value="active">Ativos</option><option value="disabled">Desativados</option></select>
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.1fr_1fr]">
          {/* Lista */}
          <div className="space-y-2">
            {loading?<div className="text-center py-12 text-muted-foreground">Carregando...</div>:!filtered.length?<div className="text-center py-12 text-muted-foreground">Nenhum tracker.</div>:filtered.map(t=>(
              <div key={t.id} className={`rounded-xl border p-4 transition-all ${editId===t.id?"border-primary/30 bg-primary/5":"border-border bg-card hover:border-primary/15"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm truncate">{t.name}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-md border ${t.enabled?"border-emerald-500/20 bg-emerald-500/10 text-emerald-400":"border-red-500/20 bg-red-500/10 text-red-400"}`}>{t.enabled?"Ativo":"Off"}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-secondary text-muted-foreground">{t.platform}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-secondary text-muted-foreground">{t.builtIn?"Nativo":"Custom"}</span>
                    </div>
                    <div className="mt-1 text-xs text-primary truncate">{t.rootLink||t.domains[0]||"—"}</div>
                    <div className="mt-2 flex gap-4 text-[11px] text-muted-foreground"><span>Prioridade: {t.priority}</span><span>Capturas: {t.capturesCount||0}</span><span>Domínios: {t.domains.length}</span></div>
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0">
                    <button onClick={()=>edit(t)} className="w-8 h-8 rounded-lg border border-border bg-secondary/50 flex items-center justify-center hover:border-primary/30"><Pencil className="w-3.5 h-3.5"/></button>
                    <button onClick={()=>toggle(t)} className="w-8 h-8 rounded-lg border border-border bg-secondary/50 flex items-center justify-center hover:border-primary/30"><ShieldCheck className="w-3.5 h-3.5"/></button>
                    <button onClick={()=>del(t)} className="w-8 h-8 rounded-lg border border-red-500/20 bg-red-500/5 flex items-center justify-center text-red-400 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5"/></button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Estúdio */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div><div className="text-sm font-semibold">Estúdio</div><div className="text-xs text-muted-foreground">{editId?"Editando":"Novo tracker"}</div></div>
              <button onClick={()=>setStudioOpen(!studioOpen)} className="rounded-lg border border-border bg-secondary/50 px-3 py-1.5 text-xs"><ChevronDown className={`w-4 h-4 inline transition-transform ${studioOpen?"rotate-180":""}`}/></button>
            </div>
            {studioOpen?<>
              <div className="grid grid-cols-2 gap-3">
                <input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Nome" className="h-10 rounded-xl border border-border bg-secondary/50 px-4 text-sm outline-none focus:border-primary/40"/>
                <input value={form.platform} onChange={e=>setForm(f=>({...f,platform:e.target.value}))} placeholder="Plataforma" className="h-10 rounded-xl border border-border bg-secondary/50 px-4 text-sm outline-none focus:border-primary/40"/>
              </div>
              <div className="grid grid-cols-[1fr_100px_100px] gap-3">
                <input value={form.rootLink} onChange={e=>setForm(f=>({...f,rootLink:e.target.value}))} placeholder="Link raiz" className="h-10 rounded-xl border border-border bg-secondary/50 px-4 text-sm outline-none focus:border-primary/40"/>
                <input type="number" value={form.priority} onChange={e=>setForm(f=>({...f,priority:Number(e.target.value)||100}))} className="h-10 rounded-xl border border-border bg-secondary/50 px-4 text-sm outline-none"/>
                <select value={form.enabled?"true":"false"} onChange={e=>setForm(f=>({...f,enabled:e.target.value==="true"}))} className="h-10 rounded-xl border border-border bg-secondary/50 px-3 text-sm"><option value="true">Ativo</option><option value="false">Off</option></select>
              </div>
              <button onClick={autoFill} className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-400 hover:bg-amber-500/15"><Sparkles className="w-3.5 h-3.5 inline mr-1.5"/>Auto gerar aliases e keywords</button>
              <div className="grid grid-cols-2 gap-3">
                <textarea value={form.domainsText} onChange={e=>setForm(f=>({...f,domainsText:e.target.value}))} placeholder="Domínios (um por linha)" className="min-h-[100px] rounded-xl border border-border bg-secondary/50 p-3 text-sm font-mono outline-none resize-y"/>
                <textarea value={form.keywordsText} onChange={e=>setForm(f=>({...f,keywordsText:e.target.value}))} placeholder="Keywords" className="min-h-[100px] rounded-xl border border-border bg-secondary/50 p-3 text-sm font-mono outline-none resize-y"/>
              </div>
              <textarea value={form.aliasesText} onChange={e=>setForm(f=>({...f,aliasesText:e.target.value}))} placeholder="Aliases" className="min-h-[80px] rounded-xl border border-border bg-secondary/50 p-3 text-sm font-mono outline-none resize-y w-full"/>
              <input value={form.regexPattern} onChange={e=>setForm(f=>({...f,regexPattern:e.target.value}))} placeholder="Regex opcional" className="h-10 rounded-xl border border-border bg-secondary/50 px-4 text-sm font-mono outline-none w-full"/>
              <textarea value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} placeholder="Notas" className="min-h-[60px] rounded-xl border border-border bg-secondary/50 p-3 text-sm outline-none resize-y w-full"/>
              <div className="flex gap-2">
                <button onClick={save} disabled={saving} className="rounded-xl border border-primary/20 bg-primary/10 px-5 py-2.5 text-sm text-primary font-medium hover:bg-primary/20 disabled:opacity-50"><Save className="w-4 h-4 inline mr-1.5"/>{saving?"Salvando...":editId?"Salvar":"Criar"}</button>
                <button onClick={startNew} className="rounded-xl border border-border bg-secondary/50 px-5 py-2.5 text-sm hover:bg-secondary"><RefreshCw className="w-4 h-4 inline mr-1.5"/>Limpar</button>
              </div>
            </>:null}
          </div>
        </div>

        {/* WA Commands modal */}
        <AnimatePresence>{cmdsOpen?<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={()=>setCmdsOpen(false)}>
          <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="w-full max-w-2xl max-h-[80vh] overflow-auto rounded-2xl border border-border bg-card p-6" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4"><div className="text-lg font-semibold">Comandos WhatsApp</div><button onClick={()=>setCmdsOpen(false)} className="w-8 h-8 rounded-lg border border-border flex items-center justify-center hover:text-red-400"><X className="w-4 h-4"/></button></div>
            <div className="space-y-2">{WA_CMDS.map(([cmd,help])=>(
              <div key={cmd} className="rounded-lg bg-secondary/40 p-3"><div className="font-mono text-sm text-primary">{cmd}</div><div className="text-xs text-muted-foreground mt-0.5">{help}</div></div>
            ))}</div>
          </motion.div>
        </motion.div>:null}</AnimatePresence>
      </motion.div>
    </DashboardLayout>
  );
}
