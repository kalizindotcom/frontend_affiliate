import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Clock3, Filter, RotateCcw, Search, TerminalSquare } from "lucide-react";

import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import type { AutomationLogEntry, ExecutionSnapshot } from "../types";
import { executionStateLabel, formatRuntime, levelTone } from "../utils";
import { AutomationSurface, CompactActionBar, SecondaryGhostButton, SectionHeader, StatusPill } from "./shared";

export function LiveAutomationLogPanel({ logs, execution, onClear }: { logs: AutomationLogEntry[]; execution: ExecutionSnapshot; onClear?: () => void; }) {
  const [filter, setFilter] = useState("");
  const [autoScroll, setAutoScroll] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const filteredLogs = useMemo(() => {
    if (!filter.trim()) return logs;
    const query = filter.toLowerCase();
    return logs.filter((entry) => [entry.step, entry.message, entry.level, entry.meta].some((value) => value?.toLowerCase().includes(query)));
  }, [filter, logs]);

  useEffect(() => {
    if (!autoScroll || collapsed) return;
    const node = viewportRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [autoScroll, collapsed, filteredLogs]);

  const errorSummary = useMemo(() => logs.filter((item) => item.level === "error").slice(-1)[0], [logs]);

  return (
    <AutomationSurface className="p-4 lg:p-5">
      <SectionHeader title="Log ao vivo da automação" description="Console em tempo real para navegação, injeção de cookies, espera de seletores, cópia e retorno do callback." action={<CompactActionBar><div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-muted-foreground"><span>Rolagem automática</span><Switch checked={autoScroll} onCheckedChange={setAutoScroll} /></div><SecondaryGhostButton className="h-8 px-3" onClick={() => setCollapsed((value) => !value)}>{collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}{collapsed ? "Expandir" : "Recolher"}</SecondaryGhostButton></CompactActionBar>} />

      <div className="grid gap-4 xl:grid-cols-[1.18fr_0.82fr]">
        <div className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Buscar logs, etapas ou mensagens" className="h-10 rounded-2xl border-white/10 bg-black/20 pl-9" /></div>
            <CompactActionBar><SecondaryGhostButton className="h-10" onClick={onClear}><RotateCcw className="h-4 w-4" />Limpar log</SecondaryGhostButton></CompactActionBar>
          </div>

          {!collapsed ? (
            <div className="rounded-2xl border border-white/8 bg-black/40 backdrop-blur-xl">
              <ScrollArea className="h-[360px] rounded-2xl">
                <div ref={viewportRef} className="space-y-2 p-3">
                  {filteredLogs.length === 0 ? (
                    <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 text-center"><TerminalSquare className="h-8 w-8 text-muted-foreground" /><div><div className="text-sm font-medium text-foreground">Nenhuma entrada corresponde ao filtro atual</div><div className="text-xs text-muted-foreground">Limpe a busca ou execute uma nova transformação.</div></div></div>
                  ) : (
                    filteredLogs.map((entry) => (
                      <div key={entry.id} className="rounded-xl border border-white/6 bg-white/[0.025] px-3 py-3 transition-colors hover:border-primary/20 hover:bg-primary/[0.04]">
                        <div className="mb-2 flex flex-wrap items-center gap-2"><StatusPill tone={levelTone(entry.level)} label={entry.level} className="capitalize" /><span className="rounded-full border border-white/8 bg-black/20 px-2 py-1 font-mono text-[11px] text-foreground/80">{entry.step}</span><span className="text-[11px] text-muted-foreground">{new Date(entry.timestamp).toLocaleTimeString()}</span></div>
                        <div className="text-sm text-foreground">{entry.message}</div>
                        {entry.meta ? <div className="mt-2 font-mono text-[11px] text-muted-foreground">{entry.meta}</div> : null}
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-white/10 bg-black/20 px-4 py-6 text-center text-sm text-muted-foreground">Console recolhido. Expanda para inspecionar a execução ao vivo.</div>
          )}
        </div>

        <div className="grid gap-4">
          <AutomationSurface className="bg-white/[0.02] p-4"><SectionHeader title="Telemetria da execução" compact /><div className="grid gap-2 text-xs"><div className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5"><span className="text-muted-foreground">Etapa atual</span><span className="text-right text-foreground">{execution.currentStepName}</span></div><div className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5"><span className="text-muted-foreground">Tempo de execução</span><span className="text-foreground">{formatRuntime(execution.totalExecutionTimeMs)}</span></div><div className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5"><span className="text-muted-foreground">Tentativas</span><span className="text-foreground">{execution.retryAttempts}</span></div><div className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5"><span className="text-muted-foreground">Estado de saída</span><StatusPill tone={execution.state === "success" ? "success" : execution.state === "failed" ? "error" : execution.state === "running" ? "info" : "neutral"} label={executionStateLabel(execution.state)} /></div></div></AutomationSurface>
          <AutomationSurface className="bg-white/[0.02] p-4"><SectionHeader title="Resumo de erro" compact />{errorSummary ? <div className="rounded-2xl border border-destructive/20 bg-destructive/8 p-3.5 text-xs leading-6 text-destructive"><div className="mb-1 font-medium">{errorSummary.step}</div><p>{errorSummary.message}</p></div> : <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/8 p-3.5 text-xs leading-6 text-emerald-300">Nenhum erro crítico detectado no buffer atual de logs.</div>}</AutomationSurface>
          <AutomationSurface className="bg-white/[0.02] p-4"><SectionHeader title="Leitura do console" compact /><div className="space-y-2 text-xs leading-6 text-muted-foreground"><div className="flex items-start gap-2"><Clock3 className="mt-0.5 h-3.5 w-3.5 text-primary" />Os horários ajudam a entender a sequência de navegação, uso da sessão, cliques, esperas e retorno do callback.</div><div className="flex items-start gap-2"><Filter className="mt-0.5 h-3.5 w-3.5 text-primary" />Use o filtro para localizar etapa, nível do log, texto de status ou marcadores personalizados.</div></div></AutomationSurface>
        </div>
      </div>
    </AutomationSurface>
  );
}
