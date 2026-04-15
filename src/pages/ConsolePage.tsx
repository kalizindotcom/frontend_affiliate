import { useMemo, useRef, useState } from "react";
import { Code2, Filter, Pause, Play, Search, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { DashboardLayout } from "@/components/DashboardLayout";
import { ConsoleCategory, ConsoleEntry, ConsoleLevel, useConsoleLogs } from "@/features/console/console-store";
import { useDashboardState } from "@/features/dashboard/dashboard-context";

const catLabel: Record<ConsoleCategory, string> = { system:"Sistema", network:"Rede", offers:"Ofertas", automation:"Automação", queue:"Fila", groups:"Grupos", sessions:"Sessões", administrators:"Admins", ui:"Interface", other:"Outros" };
const lvlColor: Record<ConsoleLevel, string> = { debug:"text-slate-400 bg-slate-500/10 border-slate-500/20", info:"text-cyan-400 bg-cyan-500/10 border-cyan-500/20", success:"text-emerald-400 bg-emerald-500/10 border-emerald-500/20", warning:"text-amber-400 bg-amber-500/10 border-amber-500/20", error:"text-red-400 bg-red-500/10 border-red-500/20" };

function match(e: ConsoleEntry, q: string) { if (!q) return true; return [e.title,e.message,e.source,...(e.tags||[])].join(" ").toLowerCase().includes(q); }

export default function ConsolePage() {
  const { logs, settings, clearLogs, setAutoScroll, setMaxLines } = useConsoleLogs();
  const { filters: gf } = useDashboardState();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all"|ConsoleCategory|ConsoleLevel>("all");

  const q = `${query} ${gf.search}`.trim().toLowerCase();
  const filtered = useMemo(() => logs.filter((e) => {
    if (!match(e, q)) return false;
    if (filter !== "all" && e.category !== filter && e.level !== filter) return false;
    if (gf.service !== "all" && !String(e.source||"").toLowerCase().includes(gf.service)) return false;
    return true;
  }), [logs, q, filter, gf.service]);

  const chips = [{key:"all",label:"Tudo"},{key:"error",label:"Erros"},{key:"warning",label:"Warnings"},{key:"automation",label:"Automação"},{key:"queue",label:"Fila"},{key:"sessions",label:"Sessões"}] as const;

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div><h1 className="text-2xl font-semibold">Console</h1><p className="text-sm text-muted-foreground">Logs do runtime da dashboard</p></div>
          <div className="flex gap-2 text-xs">
            <span className="rounded-lg bg-secondary px-3 py-1.5">{filtered.length} entradas</span>
            <span className="rounded-lg bg-secondary px-3 py-1.5">{filtered.filter(e=>e.level==="error").length} erros</span>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar logs..." className="w-full h-10 rounded-xl border border-border bg-secondary/50 pl-10 pr-4 text-sm outline-none focus:border-primary/40" /></div>
            <div className="flex flex-wrap gap-1.5">
              {chips.map(c => <button key={c.key} onClick={()=>setFilter(c.key as any)} className={`px-3 py-1.5 rounded-lg text-xs transition ${filter===c.key?"bg-primary/15 text-primary border border-primary/20":"bg-secondary/50 text-muted-foreground hover:text-foreground border border-transparent"}`}>{c.label}</button>)}
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={()=>setAutoScroll(!settings.autoScroll)} className="inline-flex items-center gap-1.5 rounded-lg bg-secondary/50 px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground">{settings.autoScroll?<Pause className="w-3 h-3"/>:<Play className="w-3 h-3"/>}{settings.autoScroll?"Pausar":"Retomar"}</button>
            <button onClick={clearLogs} className="inline-flex items-center gap-1.5 rounded-lg bg-secondary/50 px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"><Trash2 className="w-3 h-3"/>Limpar</button>
            {[100,200,500].map(n=><button key={n} onClick={()=>setMaxLines(n)} className={`rounded-lg px-2.5 py-1.5 text-xs ${settings.maxLines===n?"bg-primary/15 text-primary":"bg-secondary/50 text-muted-foreground"}`}>{n}</button>)}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-3">
          <div className="h-[60vh] overflow-y-auto space-y-1.5">
            {filtered.map(e => (
              <div key={e.id} className="rounded-xl bg-secondary/30 p-3 hover:bg-secondary/50 transition-colors">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-mono text-muted-foreground">{new Date(e.at).toLocaleString("pt-BR")}</span>
                  <span className={`rounded-md border px-1.5 py-0.5 ${lvlColor[e.level]}`}>{e.level}</span>
                  <span className="rounded-md bg-secondary px-1.5 py-0.5 text-muted-foreground">{catLabel[e.category]}</span>
                  {e.source?<span className="text-muted-foreground">{e.source}</span>:null}
                </div>
                <div className="mt-1.5 text-sm font-medium">{e.title}</div>
                {e.message?<p className="mt-1 text-xs text-muted-foreground leading-relaxed">{e.message}</p>:null}
              </div>
            ))}
            {!filtered.length?<div className="text-center py-12 text-sm text-muted-foreground">Nenhum log encontrado.</div>:null}
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
