import { useEffect, useMemo, useState } from "react";
import { Clipboard, Eraser, Link2, Play, RotateCcw, Sparkles } from "lucide-react";

import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import type { ExecutionSnapshot, ManualTransformResult, PlatformId, PlatformVisualMeta } from "../types";
import { executionStateLabel, formatRelativeTimestamp, formatRuntime, platformPlaceholderUrl, safeCopyText } from "../utils";
import { AutomationSurface, CompactActionBar, InlineKeyValue, SecondaryGhostButton, SectionHeader, StatusPill } from "./shared";

export function ManualTransformPanel({ platform, execution, helperText = "O modo manual é separado do roteamento automático futuro que virá da aba Trackers.", onTransform, onReset }: { platform: PlatformVisualMeta; execution: ExecutionSnapshot; helperText?: string; onTransform?: (url: string) => Promise<ManualTransformResult>; onReset?: () => void; }) {
  const [inputUrl, setInputUrl] = useState(execution.inputUrl ?? platformPlaceholderUrl(platform.id as PlatformId));
  const [resultUrl, setResultUrl] = useState(execution.outputUrl ?? "");
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (execution.inputUrl) setInputUrl(execution.inputUrl);
    if (execution.outputUrl) setResultUrl(execution.outputUrl);
  }, [execution.inputUrl, execution.outputUrl]);

  const currentStatus = useMemo(() => {
    if (running) return { tone: "info" as const, label: "Em execução" };
    switch (execution.state) {
      case "success": return { tone: "success" as const, label: "Concluído" };
      case "failed": return { tone: "error" as const, label: "Falhou" };
      default: return { tone: "neutral" as const, label: "Parado" };
    }
  }, [execution.state, running]);

  async function handleTransform() {
    if (!inputUrl.trim()) {
      toast({ title: "URL obrigatória", description: "Cole a URL original do produto antes de iniciar a transformação manual." });
      return;
    }
    if (!onTransform) {
      toast({ title: "Handler ausente", description: "O callback da transformação manual ainda não foi conectado." });
      return;
    }
    try {
      setRunning(true);
      const result = await onTransform(inputUrl.trim());
      setResultUrl(result.outputUrl);
      toast({ title: "Transformação concluída", description: result.message });
    } catch (error) {
      const message = error instanceof Error ? error.message : "A transformação manual falhou.";
      toast({ title: "Falha na transformação", description: message, variant: "destructive" });
    } finally {
      setRunning(false);
    }
  }

  async function handleCopy() {
    if (!resultUrl) {
      toast({ title: "Nada para copiar", description: "Execute uma transformação antes de copiar o link afiliado." });
      return;
    }
    const copied = await safeCopyText(resultUrl);
    toast({ title: copied ? "Link afiliado copiado" : "Cópia indisponível", description: copied ? "A URL afiliada final foi enviada para a área de transferência." : "O navegador não liberou acesso ao clipboard.", variant: copied ? "default" : "destructive" });
  }

  function handleReset() {
    setInputUrl(platformPlaceholderUrl(platform.id as PlatformId));
    setResultUrl("");
    onReset?.();
    toast({ title: "Modo manual resetado", description: `O painel manual da ${platform.name} foi resetado.` });
  }

  return (
    <AutomationSurface className="p-4 lg:p-5">
      <SectionHeader title="Transformação manual de links" description="Cole uma URL original do produto, dispare a automação isolada da plataforma, acompanhe a execução e receba o link afiliado final para uso manual." action={<StatusPill tone={currentStatus.tone} label={currentStatus.label} />} />
      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <div className="rounded-2xl border border-primary/15 bg-primary/8 px-4 py-3 text-xs leading-6 text-primary/90"><div className="mb-1 flex items-center gap-2 font-medium text-primary"><Sparkles className="h-4 w-4" />Execução manual</div>{helperText}</div>
          <div className="space-y-3"><label className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">URL original do produto</label><Input value={inputUrl} onChange={(event) => setInputUrl(event.target.value)} placeholder={platformPlaceholderUrl(platform.id as PlatformId)} className="h-11 rounded-2xl border-white/10 bg-black/20 text-sm text-foreground placeholder:text-muted-foreground" /></div>
          <CompactActionBar>
            <SecondaryGhostButton className="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground" disabled={running} onClick={handleTransform}><Play className="h-4 w-4" />{running ? "Transformando..." : "Transformar"}</SecondaryGhostButton>
            <SecondaryGhostButton disabled={running} onClick={handleReset}><RotateCcw className="h-4 w-4" />Resetar</SecondaryGhostButton>
            <SecondaryGhostButton onClick={handleCopy}><Clipboard className="h-4 w-4" />Copiar resultado</SecondaryGhostButton>
            <SecondaryGhostButton onClick={() => setInputUrl("")}><Eraser className="h-4 w-4" />Limpar campo</SecondaryGhostButton>
          </CompactActionBar>
          <div className="space-y-3"><label className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">URL afiliada de saída</label><div className="rounded-2xl border border-white/8 bg-black/20 px-4 py-3 font-mono text-xs leading-6 text-foreground min-h-[98px] break-all">{resultUrl || "Nenhum link afiliado gerado ainda. Execute a transformação manual para receber a URL final aqui."}</div></div>
        </div>

        <div className="grid gap-4">
          <AutomationSurface className="bg-white/[0.02] p-4"><SectionHeader title="Estado da execução" compact /><div><InlineKeyValue label="Última execução" value={formatRelativeTimestamp(execution.lastExecutionAt)} /><InlineKeyValue label="Etapa atual" value={running ? "Execução manual em andamento" : execution.currentStepName} /><InlineKeyValue label="Retries" value={`${execution.retryAttempts}`} /><InlineKeyValue label="Tempo total" value={running ? "Em execução..." : formatRuntime(execution.totalExecutionTimeMs)} /></div></AutomationSurface>
          <AutomationSurface className="bg-white/[0.02] p-4"><SectionHeader title="Observações do modo manual" compact /><div className="space-y-2 text-xs leading-6 text-muted-foreground"><p>• Usa a rota isolada da {platform.name}, não o despachante futuro dos Trackers.</p><p>• Respeita apenas a sessão autenticada atualmente salva para esta plataforma.</p><p>• Devolve o link afiliado final direto no dashboard para inspeção e cópia manual.</p></div></AutomationSurface>
          <AutomationSurface className="bg-white/[0.02] p-4"><SectionHeader title="Último resultado" compact /><div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3.5 text-sm text-foreground"><div className="mb-2 flex items-center gap-2 text-primary"><Link2 className="h-4 w-4" />Resumo do resultado</div><p className="text-xs leading-6 text-muted-foreground">{execution.lastResultMessage || executionStateLabel(execution.state)}</p></div></AutomationSurface>
        </div>
      </div>
    </AutomationSurface>
  );
}
