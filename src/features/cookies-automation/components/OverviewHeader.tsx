import { Activity, Bot, Clock3, Layers3, ShieldCheck, Workflow } from "lucide-react";

import type { GlobalHealthSummary, PlatformModuleState } from "../types";
import { formatRelativeTimestamp } from "../utils";
import { AutomationSurface, MetricStat, SectionHeader, StatusPill } from "./shared";

export function OverviewHeader({ summary, platforms }: { summary: GlobalHealthSummary; platforms: PlatformModuleState[] }) {
  return (
    <div className="space-y-4">
      <AutomationSurface className="overflow-hidden p-5 lg:p-6">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.18),transparent_28%),radial-gradient(circle_at_bottom_left,rgba(168,85,247,0.08),transparent_32%)]" />
        <div className="relative flex flex-col gap-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl space-y-3">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
                <Bot className="h-3.5 w-3.5" />
                Cookies &amp; Automação
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground lg:text-[30px]">Centro de controle de cookies e automação</h1>
                <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
                  Gerencie sessões autenticadas por marketplace, valide a integridade dos cookies, execute testes manuais de transformação de links afiliados e mantenha a integração com Trackers preparada sem liberar ainda o fluxo automático completo.
                </p>
              </div>
            </div>

            <div className="grid min-w-[250px] gap-3 sm:grid-cols-2 lg:w-[340px] lg:grid-cols-1">
              <div className="rounded-2xl border border-white/8 bg-black/20 p-4 backdrop-blur-xl">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Última execução</span>
                  <StatusPill tone={summary.lastExecutionResult === "Sem execuções registradas" ? "neutral" : "success"} label={summary.lastExecutionResult} className="max-w-[180px] truncate" />
                </div>
                <div className="text-sm text-foreground">O pipeline dos Trackers segue preparado, mas o retorno automático ainda depende da integração final com a API.</div>
              </div>
              <div className="rounded-2xl border border-white/8 bg-black/20 p-4 backdrop-blur-xl">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Última sincronização</span>
                  <StatusPill tone={summary.lastSyncTime ? "info" : "neutral"} label={formatRelativeTimestamp(summary.lastSyncTime)} />
                </div>
                <div className="text-sm text-foreground">{summary.totalAutomationsAvailable} rotas de automação preparadas para ativação futura.</div>
              </div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <MetricStat label="Sessões ativas" value={`${summary.totalActiveSessions}`} hint="Sessões autenticadas disponíveis no momento" tone={summary.totalActiveSessions > 0 ? "success" : "warning"} icon={ShieldCheck} />
            <MetricStat label="Automações disponíveis" value={`${summary.totalAutomationsAvailable}`} hint="Rotas isoladas já preparadas por plataforma" tone="info" icon={Workflow} />
            <MetricStat label="Taxa de sucesso 24h" value={`${summary.successRate24h}%`} hint="Sem dados reais enquanto a automação não estiver integrada" tone={summary.successRate24h > 0 ? "success" : "neutral"} icon={Activity} />
            <MetricStat label="Última sincronização" value={formatRelativeTimestamp(summary.lastSyncTime)} hint="Propagação do estado para o dashboard" tone="neutral" icon={Clock3} />
          </div>
        </div>
      </AutomationSurface>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_0.95fr]">
        <AutomationSurface className="p-4">
          <SectionHeader title="Visão rápida das plataformas" description="Leitura rápida de saúde, sessão e prontidão de automação por marketplace." />

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {platforms.map((item) => {
              const Icon = item.platform.icon ?? Layers3;
              return (
                <div key={item.platform.id} className="rounded-2xl border border-white/8 bg-white/[0.02] p-3 transition-all duration-200 hover:border-primary/20 hover:bg-primary/[0.04]">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-primary">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-foreground">{item.platform.name}</div>
                        <div className="text-[11px] text-muted-foreground">{item.platform.domain}</div>
                      </div>
                    </div>
                    <StatusPill tone={item.health} label={item.automation.statusBadgeLabel} />
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">Sessão</span>
                      <span className="text-foreground">{item.automation.session.lastTestResultLabel}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">Última execução</span>
                      <span className="text-foreground">{formatRelativeTimestamp(item.automation.execution.lastExecutionAt)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">Rota</span>
                      <span className="truncate text-foreground">{item.automation.api.lastResponseStatus}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </AutomationSurface>

        <AutomationSurface className="p-4">
          <SectionHeader title="Resumo de saúde" description="Snapshot operacional compacto para leitura rápida." />
          <div className="space-y-3">
            {summary.metrics.map((metric) => (
              <div key={metric.label} className="rounded-2xl border border-white/8 bg-white/[0.02] px-3 py-3 transition-all duration-200 hover:border-primary/20 hover:bg-primary/[0.03]">
                <div className="mb-1 flex items-center justify-between gap-4">
                  <div className="text-xs text-muted-foreground">{metric.label}</div>
                  <StatusPill tone={metric.tone ?? "neutral"} label={metric.value} />
                </div>
                {metric.hint ? <p className="text-xs text-foreground/85">{metric.hint}</p> : null}
              </div>
            ))}
          </div>
        </AutomationSurface>
      </div>
    </div>
  );
}
