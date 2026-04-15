import { Activity, CalendarClock, Clock3, Link2, Power, Server } from "lucide-react";

import { Switch } from "@/components/ui/switch";
import type { PlatformModuleState } from "../types";
import { formatRelativeTimestamp } from "../utils";
import { AutomationSurface, InlineKeyValue, SectionHeader, StatusPill } from "./shared";

export function PlatformHeader({ module, enabled, onEnabledChange, disabled }: { module: PlatformModuleState; enabled?: boolean; onEnabledChange?: (value: boolean) => void; disabled?: boolean }) {
  const Icon = module.platform.icon ?? Activity;
  const isEnabled = enabled ?? module.automation.enabled;

  return (
    <AutomationSurface className="overflow-hidden p-5">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.12),transparent_24%)]" />
      <div className="relative space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl border border-primary/20 bg-primary/10 p-3 text-primary shadow-[0_0_30px_rgba(139,92,246,0.12)]"><Icon className="h-5 w-5" /></div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">{module.platform.name}</h2>
                <StatusPill tone={module.automation.connectionTone} label={module.automation.connectionLabel} />
                <StatusPill tone={module.automation.statusBadgeTone} label={module.automation.statusBadgeLabel} />
              </div>
              <p className="max-w-2xl text-sm text-muted-foreground">{module.subtitle}</p>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1">{module.platform.domain}</span>
                <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1">{module.automation.endpointLabel}</span>
              </div>
            </div>
          </div>

          <div className="min-w-[250px] rounded-2xl border border-white/8 bg-black/20 p-4 backdrop-blur-xl">
            <SectionHeader
              title="Ativação da automação"
              description="Este toggle controla apenas a disponibilidade da rota desta plataforma."
              compact
              action={<div className="flex items-center gap-3"><StatusPill tone={isEnabled ? "success" : "neutral"} label={isEnabled ? "Ativada" : "Desativada"} /><Switch checked={isEnabled} disabled={disabled} onCheckedChange={onEnabledChange} /></div>}
            />
            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3">
                <div className="mb-1 flex items-center gap-2 text-muted-foreground"><Power className="h-3.5 w-3.5" />Status da rota</div>
                <div className="text-sm text-foreground">{module.automation.api.trackersIntegrationLabel}</div>
              </div>
              <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3">
                <div className="mb-1 flex items-center gap-2 text-muted-foreground"><Server className="h-3.5 w-3.5" />Endpoint da API</div>
                <div className="text-sm text-foreground">{module.automation.api.endpointName}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          <AutomationSurface className="bg-white/[0.02] p-4">
            <SectionHeader title="Tempo da sessão" compact />
            <div className="space-y-0.5">
              <InlineKeyValue label="Último salvamento" value={formatRelativeTimestamp(module.automation.session.lastSavedAt)} />
              <InlineKeyValue label="Último teste" value={formatRelativeTimestamp(module.automation.session.lastTestedAt)} />
              <InlineKeyValue label="Expiração" value={formatRelativeTimestamp(module.automation.session.expiresAt)} />
            </div>
          </AutomationSurface>

          <AutomationSurface className="bg-white/[0.02] p-4">
            <SectionHeader title="Snapshot da execução" compact />
            <div className="space-y-0.5">
              <InlineKeyValue label="Última execução" value={formatRelativeTimestamp(module.automation.execution.lastExecutionAt)} />
              <InlineKeyValue label="Etapa atual" value={module.automation.execution.currentStepName} />
              <InlineKeyValue label="Resultado" value={module.automation.execution.lastResultMessage} />
            </div>
          </AutomationSurface>

          <AutomationSurface className="bg-white/[0.02] p-4">
            <SectionHeader title="Rota e callback" compact />
            <div className="space-y-0.5">
              <InlineKeyValue label="Rota da API" value={module.automation.api.route} mono valueClassName="max-w-[210px] truncate" />
              <InlineKeyValue label="Última resposta" value={module.automation.api.lastResponseStatus} />
              <InlineKeyValue label="Gancho dos Trackers" value={module.automation.api.triggerPlaceholder} />
            </div>
          </AutomationSurface>

          <AutomationSurface className="bg-white/[0.02] p-4">
            <SectionHeader title="Estado rápido" compact />
            <div className="grid gap-2 text-xs">
              <div className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5 text-foreground"><CalendarClock className="h-3.5 w-3.5 text-primary" />Salvo {formatRelativeTimestamp(module.automation.session.lastSavedAt)}</div>
              <div className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5 text-foreground"><Clock3 className="h-3.5 w-3.5 text-primary" />Executado {formatRelativeTimestamp(module.automation.execution.lastExecutionAt)}</div>
              <div className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5 text-foreground"><Link2 className="h-3.5 w-3.5 text-primary" />{module.automation.endpointLabel}</div>
            </div>
          </AutomationSurface>
        </div>
      </div>
    </AutomationSurface>
  );
}
