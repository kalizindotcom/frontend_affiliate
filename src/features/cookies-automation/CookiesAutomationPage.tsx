import { useEffect, useMemo, useState } from "react";
import { Link2, LoaderCircle, Save, Ticket } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { defaultAutomationSettings } from "./data";
import {
  deletePlatformCookies,
  fetchAutomationSettings,
  fetchCookiesAutomationPlatforms,
  restoreAutomationDefaults,
  runManualTransformation,
  saveAutomationSettings,
  savePlatformCookies,
  testPlatformCookies,
} from "./service";
import type {
  AutomationEngineSettings,
  AutomationLogEntry,
  GlobalHealthSummary,
  PlatformId,
  PlatformModuleState,
} from "./types";
import { formatRelativeTimestamp, formatRuntime } from "./utils";
import { CookieSessionPanel } from "./components/CookieSessionPanel";
import { LiveAutomationLogPanel } from "./components/LiveAutomationLogPanel";
import { ManualTransformPanel } from "./components/ManualTransformPanel";
import { OverviewHeader } from "./components/OverviewHeader";
import { PlatformHeader } from "./components/PlatformHeader";
import {
  AutomationSurface,
  InlineKeyValue,
  SectionHeader,
  StatusPill,
} from "./components/shared";

const platformOrder: PlatformId[] = [
  "mercado_livre",
  "shopee",
  "aliexpress",
  "magalu",
  "amazon",
];

const numberSettingKeys: Array<keyof AutomationEngineSettings> = [
  "baseDelayMs",
  "clickDelayMs",
  "postLoadDelayMs",
  "selectorWaitTimeoutMs",
  "retryAttempts",
  "copyAffiliateTimeoutMs",
  "randomizedDelayVarianceMs",
  "queueDelayBetweenItemsSeconds",
  "queueMaxAutomaticRetries",
];

const booleanSettingKeys: Array<keyof AutomationEngineSettings> = [
  "autoRetry",
  "headlessMode",
  "debugMode",
  "screenshotOnFailure",
  "fallbackSelectorStrategy",
  "humanizedClickSimulation",
  "validateSessionBeforeExecution",
  "stopOnFirstCriticalError",
  "perPlatformOverrides",
];

const settingLabels: Record<keyof AutomationEngineSettings, string> = {
  baseDelayMs: "Delay base antes de iniciar (ms)",
  clickDelayMs: "Delay entre cliques (ms)",
  postLoadDelayMs: "Delay após carregar página (ms)",
  selectorWaitTimeoutMs: "Tempo máximo para seletores (ms)",
  retryAttempts: "Tentativas de retry",
  autoRetry: "Retry automático",
  headlessMode: "Modo headless",
  debugMode: "Modo debug",
  screenshotOnFailure: "Screenshot em falha",
  copyAffiliateTimeoutMs: "Timeout para copiar link (ms)",
  fallbackSelectorStrategy: "Estratégia de seletor fallback",
  humanizedClickSimulation: "Clique humanizado",
  randomizedDelayVarianceMs: "Variação aleatória de delay (ms)",
  validateSessionBeforeExecution: "Validar sessão antes da execução",
  stopOnFirstCriticalError: "Parar no primeiro erro crítico",
  perPlatformOverrides: "Overrides por plataforma",
  queueDelayBetweenItemsSeconds: "Delay entre itens da fila automática (segundos)",
  queueMaxAutomaticRetries: "Máximo de retries automáticos da fila",
  shopeeOpenBrowserVisible: "Abrir navegador visível na Shopee",
};

export default function CookiesAutomationPage() {
  const [platforms, setPlatforms] = useState<PlatformModuleState[]>([]);
  const [settings, setSettings] = useState<AutomationEngineSettings>(
    defaultAutomationSettings
  );
  const [settingsDraft, setSettingsDraft] =
    useState<AutomationEngineSettings>(defaultAutomationSettings);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<string>(platformOrder[0]);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  async function loadAll() {
    try {
      setLoading(true);
      const [platformItems, currentSettings] = await Promise.all([
        fetchCookiesAutomationPlatforms(),
        fetchAutomationSettings().catch(() => defaultAutomationSettings),
      ]);

      setPlatforms(platformItems);
      setSettings(currentSettings);
      setSettingsDraft(currentSettings);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Falha ao carregar o módulo.";
      toast({
        title: "Erro ao carregar",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const summary: GlobalHealthSummary = useMemo(() => {
    const activeSessions = platforms.filter(
      (item) => item.automation.session.status === "valid"
    ).length;

    const lastExecution =
      platforms
        .map((item) => item.automation.execution.lastExecutionAt)
        .filter(Boolean)
        .sort()
        .slice(-1)[0] ?? null;

    const successRate =
      platforms.length > 0
        ? Math.round(
            platforms.reduce(
              (acc, item) => acc + item.automation.diagnostics.successRate24h,
              0
            ) / platforms.length
          )
        : 0;

    return {
      totalActiveSessions: activeSessions,
      totalAutomationsAvailable: platforms.length || 5,
      lastSyncTime: lastExecution ?? "Sem dados",
      successRate24h: successRate,
      lastExecutionResult: lastExecution
        ? `Última execução ${formatRelativeTimestamp(lastExecution)}`
        : "Sem execuções registradas",
      queueReadiness: "pending_final_hook",
      metrics: [
        {
          label: "Sessões ativas",
          value: `${activeSessions} / ${platforms.length || 5}`,
          hint: activeSessions
            ? "Já existem sessões autenticadas disponíveis."
            : "Nenhuma sessão real salva ainda.",
          tone: activeSessions ? ("success" as const) : ("warning" as const),
        },
        {
          label: "Saúde da automação",
          value: platforms.some(
            (item) => item.automation.api.routeStatus === "online"
          )
            ? "API ativa"
            : "Aguardando integração",
          hint: "A aba já pode consultar a API real do módulo.",
          tone: platforms.some(
            (item) => item.automation.api.routeStatus === "online"
          )
            ? ("success" as const)
            : ("info" as const),
        },
        {
          label: "Roteamento dos Trackers",
          value: "Pendente",
          hint: "O gancho final para capturas automáticas ainda não foi ligado.",
          tone: "warning" as const,
        },
        {
          label: "Pressão de erros",
          value: `${platforms.reduce(
            (acc, item) => acc + item.automation.diagnostics.errorCount24h,
            0
          )}`,
          hint: "Somatório atual de erros nas últimas 24h.",
          tone: "neutral" as const,
        },
      ],
    };
  }, [platforms]);

  const settingsDirty =
    JSON.stringify(settings) !== JSON.stringify(settingsDraft);

  const selectedPlatform =
    platforms.find((item) => item.platform.id === tab) ?? platforms[0];

  function updatePlatform(
    platformId: PlatformId,
    updater: (current: PlatformModuleState) => PlatformModuleState
  ) {
    setPlatforms((current) =>
      current.map((item) =>
        item.platform.id === platformId ? updater(item) : item
      )
    );
  }

  async function refreshPlatform(platformId: PlatformId) {
    const fresh = (await fetchCookiesAutomationPlatforms()).find(
      (item) => item.platform.id === platformId
    );

    if (fresh) {
      updatePlatform(platformId, () => fresh);
    }
  }

  async function handleSaveCookies(platformId: PlatformId, rawCookies: string) {
    try {
      setBusyKey(`save:${platformId}`);
      const result = await savePlatformCookies(platformId, rawCookies);
      await refreshPlatform(platformId);
      toast({ title: "Cookies salvos", description: result.message });
    } catch (error) {
      toast({
        title: "Falha ao salvar cookies",
        description:
          error instanceof Error ? error.message : "Erro desconhecido.",
        variant: "destructive",
      });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleTestCookies(platformId: PlatformId) {
    try {
      setBusyKey(`test:${platformId}`);
      const result = await testPlatformCookies(platformId);
      await refreshPlatform(platformId);
      toast({
        title: result.passed ? "Sessão validada" : "Falha na validação",
        description: result.message,
        variant: result.passed ? "default" : "destructive",
      });
    } catch (error) {
      toast({
        title: "Falha ao testar cookies",
        description:
          error instanceof Error ? error.message : "Erro desconhecido.",
        variant: "destructive",
      });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteCookies(platformId: PlatformId) {
    try {
      setBusyKey(`delete:${platformId}`);
      const result = await deletePlatformCookies(platformId);
      await refreshPlatform(platformId);
      toast({ title: "Sessão removida", description: result.message });
    } catch (error) {
      toast({
        title: "Falha ao deletar cookies",
        description:
          error instanceof Error ? error.message : "Erro desconhecido.",
        variant: "destructive",
      });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleTransform(platformId: PlatformId, url: string) {
    setBusyKey(`transform:${platformId}`);

    updatePlatform(platformId, (current) => ({
      ...current,
      automation: {
        ...current.automation,
        execution: {
          ...current.automation.execution,
          state: "running",
          currentStepName: "enviando para a API",
        },
      },
    }));

    try {
      const result = await runManualTransformation(platformId, url, {
        onLog: (entry: AutomationLogEntry) => {
          updatePlatform(platformId, (current) => ({
            ...current,
            automation: {
              ...current.automation,
              logs: [...current.automation.logs, entry],
              execution: {
                ...current.automation.execution,
                state: "running",
                currentStepName: entry.step,
              },
            },
          }));
        },
      });

      await refreshPlatform(platformId);
      return result;
    } catch (error) {
      updatePlatform(platformId, (current) => ({
        ...current,
        automation: {
          ...current.automation,
          execution: {
            ...current.automation.execution,
            state: "failed",
            currentStepName: "erro",
            lastResultMessage:
              error instanceof Error
                ? error.message
                : "Falha na transformação manual.",
          },
        },
      }));
      throw error;
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSaveSettings() {
    try {
      setBusyKey("settings:save");
      const result = await saveAutomationSettings(settingsDraft);
      setSettings(settingsDraft);
      toast({ title: "Configurações salvas", description: result.message });
    } catch (error) {
      toast({
        title: "Falha ao salvar configurações",
        description:
          error instanceof Error ? error.message : "Erro desconhecido.",
        variant: "destructive",
      });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRestoreSettings() {
    try {
      setBusyKey("settings:restore");
      const restored = await restoreAutomationDefaults();
      setSettings(restored);
      setSettingsDraft(restored);
      toast({
        title: "Padrões restaurados",
        description:
          "As configurações globais voltaram aos valores padrão.",
      });
    } catch (error) {
      toast({
        title: "Falha ao restaurar padrões",
        description:
          error instanceof Error ? error.message : "Erro desconhecido.",
        variant: "destructive",
      });
    } finally {
      setBusyKey(null);
    }
  }

  function clearLogs(platformId: PlatformId) {
    updatePlatform(platformId, (current) => ({
      ...current,
      automation: {
        ...current.automation,
        logs: [],
      },
    }));
  }

  function updateNumberSetting(
    key: keyof AutomationEngineSettings,
    value: number
  ) {
    setSettingsDraft((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function updateBooleanSetting(
    key: keyof AutomationEngineSettings,
    value: boolean
  ) {
    setSettingsDraft((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function updateTextSetting(
    key: keyof AutomationEngineSettings,
    value: string
  ) {
    setSettingsDraft((current) => ({
      ...current,
      [key]: value,
    }));
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-card/50 px-4 py-3 text-sm text-muted-foreground backdrop-blur-xl">
          <LoaderCircle className="h-4 w-4 animate-spin text-primary" />
          Carregando módulo Cookies & Automação...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 lg:space-y-5">
      <OverviewHeader summary={summary} platforms={platforms} />

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList className="h-auto flex-wrap rounded-2xl border border-white/10 bg-card/60 p-1.5 backdrop-blur-xl">
          {platformOrder.map((platformId) => {
            const item = platforms.find((platform) => platform.platform.id === platformId);
            return (
              <TabsTrigger
                key={platformId}
                value={platformId}
                className="rounded-xl px-4 py-2 text-sm"
              >
                {item?.platform.name ??
                  platformId.replace("_", " ")}
              </TabsTrigger>
            );
          })}
          <TabsTrigger
            value="settings"
            className="rounded-xl px-4 py-2 text-sm"
          >
            Configurações globais
          </TabsTrigger>
        </TabsList>

        {platformOrder.map((platformId) => {
          const module =
            platforms.find((item) => item.platform.id === platformId) ?? null;

          if (!module) return null;

          return (
            <TabsContent
              key={platformId}
              value={platformId}
              className="space-y-4"
            >
              <PlatformHeader
                module={module}
                enabled={module.automation.enabled}
                onEnabledChange={(value) => {
                  updatePlatform(platformId, (current) => ({
                    ...current,
                    automation: {
                      ...current.automation,
                      enabled: value,
                    },
                  }));
                }}
              />

              <div className="grid gap-4 xl:grid-cols-[1.12fr_0.88fr]">
                <CookieSessionPanel
                  platform={module.platform}
                  session={module.automation.session}
                  savePending={busyKey === `save:${platformId}`}
                  testPending={busyKey === `test:${platformId}`}
                  deletePending={busyKey === `delete:${platformId}`}
                  onSave={(rawCookies) =>
                    handleSaveCookies(platformId, rawCookies)
                  }
                  onTest={() => handleTestCookies(platformId)}
                  onDelete={() => handleDeleteCookies(platformId)}
                />

                <div className="space-y-4">
                  <AutomationSurface className="p-4">
                    <SectionHeader
                      title="Painel da API"
                      description="Resumo operacional da rota desta plataforma."
                      compact
                    />
                    <div className="space-y-0.5">
                      <InlineKeyValue
                        label="Endpoint"
                        value={module.automation.api.endpointName}
                      />
                      <InlineKeyValue
                        label="Rota"
                        value={module.automation.api.route}
                      />
                      <InlineKeyValue
                        label="Última resposta"
                        value={module.automation.api.lastResponseStatus}
                      />
                      <InlineKeyValue
                        label="Última requisição"
                        value={formatRelativeTimestamp(
                          module.automation.api.lastRequestAt
                        )}
                      />
                      <InlineKeyValue
                        label="Trackers"
                        value={module.automation.api.trackersIntegrationLabel}
                      />
                    </div>
                  </AutomationSurface>

                  {platformId === "mercado_livre" ? (
                    <AutomationSurface className="p-4">
                      <SectionHeader
                        title="Cupom Mercado Livre"
                        description="Configure o link fixo da sua página de cupons. Quando o sistema identificar uma captura de campanha/cupom do Mercado Livre, ele troca automaticamente para esse link, usa a mídia padrão do template de cupom e dispara com o template padrão salvo na aba Templates / Cupom."
                        compact
                      />

                      <div className="space-y-3">
                        <label className="block space-y-2">
                          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                            <Link2 className="h-3.5 w-3.5" />
                            Link pessoal de cupons
                          </div>
                          <input
                            type="url"
                            value={settingsDraft.mercadoLivreCouponLandingUrl || ""}
                            onChange={(event) =>
                              updateTextSetting(
                                "mercadoLivreCouponLandingUrl",
                                event.target.value
                              )
                            }
                            placeholder="https://www.mercadolivre.com.br/social/seu-link-de-cupons"
                            className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-3 text-sm text-foreground outline-none transition focus:border-primary/40 focus:bg-white/[0.06]"
                          />
                        </label>

                        <div className="grid gap-3 lg:grid-cols-2">
                          <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3.5">
                            <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                              <Ticket className="h-3.5 w-3.5" />
                              Comportamento automático
                            </div>
                            <p className="text-xs leading-6 text-muted-foreground">
                              Se a captura for reconhecida como campanha de cupom, o worker não força mais uma página de produto. Ele usa esse link fixo, reaproveita a descrição do cupom coletado e envia com o template padrão de cupom.
                            </p>
                          </div>

                          <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3.5">
                            <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                              <Save className="h-3.5 w-3.5" />
                              Estado atual
                            </div>
                            <p className="text-xs leading-6 text-muted-foreground">
                              {settingsDraft.mercadoLivreCouponLandingUrl
                                ? "Link de cupons configurado e pronto para o fluxo automático."
                                : "Nenhum link de cupons configurado ainda. Sem isso, campanhas de cupom vão cair para o link original capturado."}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Button
                            onClick={handleSaveSettings}
                            disabled={busyKey === "settings:save"}
                            className="rounded-xl"
                          >
                            {busyKey === "settings:save"
                              ? "Salvando link..."
                              : "Salvar link de cupons"}
                          </Button>
                          {settingsDraft.mercadoLivreCouponLandingUrl ? (
                            <Button
                              variant="outline"
                              onClick={() =>
                                updateTextSetting("mercadoLivreCouponLandingUrl", "")
                              }
                              className="rounded-xl"
                            >
                              Limpar campo
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </AutomationSurface>
                  ) : null}

                  {platformId === "shopee" ? (
                    <AutomationSurface className="p-4">
                      <SectionHeader
                        title="Visualização da automação Shopee"
                        description="Controle se a janela do navegador deve abrir durante os cliques da automação da Shopee. Isso ajuda a acompanhar captcha, login e navegação em tempo real."
                        compact
                      />

                      <div className="space-y-3">
                        <label className="flex items-center justify-between gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-3.5">
                          <div>
                            <div className="text-sm font-medium text-foreground">
                              Abrir a janela do navegador para visualizar os cliques
                            </div>
                            <p className="mt-1 text-xs leading-6 text-muted-foreground">
                              Quando ativado, a Shopee roda com browser visível nesta plataforma. Quando desativado, usa modo oculto/headless.
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={Boolean(settingsDraft.shopeeOpenBrowserVisible)}
                            onChange={(event) =>
                              updateBooleanSetting(
                                "shopeeOpenBrowserVisible",
                                event.target.checked
                              )
                            }
                            className="h-4 w-4 accent-violet-500"
                          />
                        </label>

                        <div className="flex flex-wrap gap-2">
                          <Button
                            onClick={handleSaveSettings}
                            disabled={busyKey === "settings:save"}
                            className="rounded-xl"
                          >
                            {busyKey === "settings:save"
                              ? "Salvando..."
                              : "Salvar preferência da Shopee"}
                          </Button>
                        </div>
                      </div>
                    </AutomationSurface>
                  ) : null}

                  <AutomationSurface className="p-4">
                    <SectionHeader
                      title="Saúde e diagnóstico"
                      description="Leitura rápida para operação."
                      compact
                    />
                    <div className="space-y-0.5">
                      <InlineKeyValue
                        label="Validade da sessão"
                        value={module.automation.diagnostics.sessionValidityLabel}
                      />
                      <InlineKeyValue
                        label="Integridade dos cookies"
                        value={module.automation.diagnostics.cookieIntegrityLabel}
                      />
                      <InlineKeyValue
                        label="Última transformação válida"
                        value={
                          module.automation.diagnostics
                            .lastSuccessfulTransformation || "Sem dados"
                        }
                      />
                      <InlineKeyValue
                        label="Tempo médio"
                        value={formatRuntime(
                          module.automation.diagnostics.averageExecutionTimeMs
                        )}
                      />
                      <InlineKeyValue
                        label="Erros em 24h"
                        value={`${module.automation.diagnostics.errorCount24h}`}
                      />
                      <InlineKeyValue
                        label="Sucesso em 24h"
                        value={`${module.automation.diagnostics.successRate24h}%`}
                      />
                    </div>

                    <div className="mt-4 space-y-2">
                      {module.automation.diagnostics.recommendedActions.map(
                        (action, index) => (
                          <div
                            key={`${action.title}-${index}`}
                            className="rounded-2xl border border-white/8 bg-white/[0.03] p-3"
                          >
                            <div className="mb-1 flex items-center justify-between gap-3">
                              <div className="text-sm font-medium text-foreground">
                                {action.title}
                              </div>
                              <StatusPill
                                tone={
                                  action.tone === "critical"
                                    ? "error"
                                    : action.tone === "warning"
                                    ? "warning"
                                    : action.tone === "success"
                                    ? "success"
                                    : "neutral"
                                }
                                label={action.tone}
                                className="capitalize"
                              />
                            </div>
                            <p className="text-xs leading-6 text-muted-foreground">
                              {action.description}
                            </p>
                          </div>
                        )
                      )}
                    </div>
                  </AutomationSurface>
                </div>
              </div>

              <ManualTransformPanel
                platform={module.platform}
                execution={module.automation.execution}
                helperText="Este modo manual é isolado do fluxo automático futuro da aba Trackers."
                onTransform={(url) => handleTransform(platformId, url)}
                onReset={() => {
                  updatePlatform(platformId, (current) => ({
                    ...current,
                    automation: {
                      ...current.automation,
                      execution: {
                        ...current.automation.execution,
                        inputUrl: undefined,
                        outputUrl: undefined,
                        currentStepName: "Aguardando execução manual",
                        lastResultMessage:
                          "Nenhuma transformação manual executada até agora.",
                        totalExecutionTimeMs: 0,
                        retryAttempts: 0,
                        state: "idle",
                      },
                    },
                  }));
                }}
              />

              <LiveAutomationLogPanel
                logs={module.automation.logs}
                execution={module.automation.execution}
                onClear={() => clearLogs(platformId)}
              />
            </TabsContent>
          );
        })}

        <TabsContent value="settings" className="space-y-4">
          <AutomationSurface className="p-5">
            <SectionHeader
              title="Configurações globais"
              description="Ajuste os delays, tolerâncias e comportamentos do motor de automação."
              action={
                <div className="flex items-center gap-2">
                  <StatusPill
                    tone={settingsDirty ? "warning" : "success"}
                    label={settingsDirty ? "Alterações pendentes" : "Sincronizado"}
                  />
                </div>
              }
            />

            <div className="grid gap-5 xl:grid-cols-2">
              <div className="space-y-4">
                <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                  <div className="mb-3 text-sm font-medium text-foreground">
                    Campos numéricos
                  </div>
                  <div className="space-y-3">
                    {numberSettingKeys.map((key) => (
                      <label
                        key={String(key)}
                        className="block rounded-xl border border-white/8 bg-black/20 p-3"
                      >
                        <div className="mb-2 text-xs text-muted-foreground">
                          {settingLabels[key]}
                        </div>
                        <input
                          type="number"
                          value={Number(settingsDraft[key] ?? 0)}
                          onChange={(event) =>
                            updateNumberSetting(
                              key,
                              Number(event.target.value || 0)
                            )
                          }
                          className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-foreground outline-none"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                  <div className="mb-3 text-sm font-medium text-foreground">
                    Toggles de comportamento
                  </div>
                  <div className="space-y-3">
                    {booleanSettingKeys.map((key) => (
                      <label
                        key={String(key)}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-black/20 p-3"
                      >
                        <div className="text-sm text-foreground">
                          {settingLabels[key]}
                        </div>
                        <input
                          type="checkbox"
                          checked={Boolean(settingsDraft[key])}
                          onChange={(event) =>
                            updateBooleanSetting(key, event.target.checked)
                          }
                          className="h-4 w-4 accent-violet-500"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                  <div className="mb-3 text-sm font-medium text-foreground">
                    Ações
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={handleSaveSettings}
                      disabled={busyKey === "settings:save"}
                    >
                      {busyKey === "settings:save"
                        ? "Salvando..."
                        : "Salvar configurações"}
                    </Button>

                    <Button
                      variant="outline"
                      onClick={handleRestoreSettings}
                      disabled={busyKey === "settings:restore"}
                    >
                      {busyKey === "settings:restore"
                        ? "Restaurando..."
                        : "Restaurar padrões"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </AutomationSurface>
        </TabsContent>
      </Tabs>
    </div>
  );
}