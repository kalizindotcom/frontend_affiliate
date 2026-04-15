import { AlertTriangle, RotateCcw, Save } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { settingsFieldDescriptors } from "../data";
import type { AutomationEngineSettings } from "../types";
import { AutomationSurface, CompactActionBar, SecondaryGhostButton, SectionHeader, StatusPill } from "./shared";

export function GlobalSettingsTab({
  settings,
  dirty,
  savePending,
  restorePending,
  onChange,
  onSave,
  onRestore,
}: {
  settings: AutomationEngineSettings;
  dirty: boolean;
  savePending?: boolean;
  restorePending?: boolean;
  onChange: <K extends keyof AutomationEngineSettings>(key: K, value: AutomationEngineSettings[K]) => void;
  onSave: () => void | Promise<void>;
  onRestore: () => void | Promise<void>;
}) {
  const numericFields = settingsFieldDescriptors.filter((item) => item.kind === "number");
  const booleanFields = settingsFieldDescriptors.filter((item) => item.kind === "boolean");

  return (
    <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
      <AutomationSurface className="p-4 lg:p-5">
        <SectionHeader
          title="Configurações globais da automação"
          description="Defina delays, comportamento de execução, tolerância a falhas e sinais de diagnóstico para todas as plataformas."
          action={<StatusPill tone={dirty ? "warning" : "success"} label={dirty ? "Alterações não salvas" : "Tudo salvo"} />}
        />

        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            {numericFields.map((field) => (
              <div key={field.key} className="rounded-2xl border border-white/8 bg-white/[0.03] p-3.5">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="text-sm font-medium text-foreground">{field.label}</div>
                  {field.unit ? <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{field.unit}</span> : null}
                </div>
                <p className="mb-3 text-xs leading-6 text-muted-foreground">{field.description}</p>
                <Input
                  type="number"
                  value={String(settings[field.key] ?? "")}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  onChange={(event) => onChange(field.key, Number(event.target.value) as AutomationEngineSettings[typeof field.key])}
                  className="h-10 rounded-2xl border-white/10 bg-black/20"
                />
              </div>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {booleanFields.map((field) => (
              <div key={field.key} className="rounded-2xl border border-white/8 bg-white/[0.03] p-3.5">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-foreground">{field.label}</div>
                    <p className="mt-1 text-xs leading-6 text-muted-foreground">{field.description}</p>
                  </div>
                  <Switch checked={Boolean(settings[field.key])} onCheckedChange={(checked) => onChange(field.key, checked as AutomationEngineSettings[typeof field.key])} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </AutomationSurface>

      <div className="grid gap-4">
        <AutomationSurface className="p-4">
          <SectionHeader title="Ações" compact />
          <CompactActionBar className="grid grid-cols-1 gap-2">
            <SecondaryGhostButton className="justify-start bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground" disabled={savePending} onClick={onSave}>
              <Save className="h-4 w-4" />{savePending ? "Salvando..." : "Salvar configurações"}
            </SecondaryGhostButton>
            <SecondaryGhostButton className="justify-start" disabled={restorePending} onClick={onRestore}>
              <RotateCcw className="h-4 w-4" />{restorePending ? "Restaurando..." : "Restaurar padrões"}
            </SecondaryGhostButton>
          </CompactActionBar>
        </AutomationSurface>

        <AutomationSurface className="p-4">
          <SectionHeader title="Leitura rápida" compact />
          <div className="space-y-2 text-xs leading-6 text-muted-foreground">
            <p>• Essas configurações serão aplicadas no modo manual e na futura integração automática com a aba Trackers.</p>
            <p>• O campo de sobrescritas por plataforma já fica pronto para uma próxima fase sem quebrar o modelo global.</p>
            <p>• O modo debug e captura em falha ajudam bastante quando a automação real começar a clicar e capturar links nas páginas.</p>
          </div>
        </AutomationSurface>

        <AutomationSurface className="p-4">
          <SectionHeader title="Validação" compact />
          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-3.5 text-xs leading-6 text-amber-100/90">
            <div className="mb-1 flex items-center gap-2 font-medium text-amber-200"><AlertTriangle className="h-4 w-4" />Boas práticas</div>
            Mantenha delays e tempos máximos conservadores até a engine real por plataforma estar totalmente estável. Isso reduz falhas e bloqueios durante a automação futura.
          </div>
        </AutomationSurface>
      </div>
    </div>
  );
}
