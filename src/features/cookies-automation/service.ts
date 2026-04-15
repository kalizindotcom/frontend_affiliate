import { platformVisuals } from "./data";
import type {
  AutomationEngineSettings,
  AutomationLogEntry,
  CookieMutationResult,
  CookieTestResult,
  ManualTransformResult,
  PlatformId,
  PlatformModuleState,
  RecommendedActionTone,
} from "./types";
import { automationApi } from "./api";

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return typeof value === "object" && value !== null
    ? (value as UnknownRecord)
    : null;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function asLogs(value: unknown): AutomationLogEntry[] {
  return Array.isArray(value) ? (value as AutomationLogEntry[]) : [];
}

function fromApiPlatformId(value: string): PlatformId {
  return value.replace(/-/g, "_") as PlatformId;
}

function toApiPlatformId(value: PlatformId): string {
  return value.replace(/_/g, "-");
}

function normalizeSettings(input: unknown): AutomationEngineSettings {
  const record = asRecord(input);
  return {
    baseDelayMs: Number(record?.baseDelayMs ?? 650),
    clickDelayMs: Number(record?.clickDelayMs ?? 420),
    postLoadDelayMs: Number(record?.postLoadDelayMs ?? 1500),
    selectorWaitTimeoutMs: Number(
      record?.selectorTimeoutMs ?? record?.selectorWaitTimeoutMs ?? 12000
    ),
    retryAttempts: Number(record?.retryAttempts ?? 2),
    autoRetry: Boolean(record?.autoRetry ?? true),
    headlessMode: Boolean(record?.headless ?? record?.headlessMode ?? true),
    debugMode: Boolean(record?.debugMode ?? false),
    screenshotOnFailure: Boolean(record?.screenshotOnFailure ?? true),
    copyAffiliateTimeoutMs: Number(
      record?.copyTimeoutMs ?? record?.copyAffiliateTimeoutMs ?? 6000
    ),
    fallbackSelectorStrategy: Boolean(record?.fallbackSelectorStrategy ?? true),
    humanizedClickSimulation: Boolean(
      record?.humanizedClicks ?? record?.humanizedClickSimulation ?? true
    ),
    randomizedDelayVarianceMs: Number(
      record?.randomizedVarianceMs ?? record?.randomizedDelayVarianceMs ?? 180
    ),
    validateSessionBeforeExecution: Boolean(
      record?.validateSessionBeforeRun ??
        record?.validateSessionBeforeExecution ??
        true
    ),
    stopOnFirstCriticalError: Boolean(
      record?.stopOnCriticalError ?? record?.stopOnFirstCriticalError ?? true
    ),
    perPlatformOverrides: Boolean(record?.perPlatformOverrides ?? false),
    queueDelayBetweenItemsSeconds: Number(
      record?.queueDelayBetweenItemsSeconds ?? 3
    ),
    queueMaxAutomaticRetries: Number(record?.queueMaxAutomaticRetries ?? 3),
    mercadoLivreCouponLandingUrl:
      typeof record?.mercadoLivreCouponLandingUrl === "string"
        ? record.mercadoLivreCouponLandingUrl
        : "",
    shopeeOpenBrowserVisible: Boolean(record?.shopeeOpenBrowserVisible ?? false),
  };
}

function toApiSettings(input: AutomationEngineSettings): Record<string, unknown> {
  return {
    baseDelayMs: input.baseDelayMs,
    clickDelayMs: input.clickDelayMs,
    postLoadDelayMs: input.postLoadDelayMs,
    selectorTimeoutMs: input.selectorWaitTimeoutMs,
    retryAttempts: input.retryAttempts,
    autoRetry: input.autoRetry,
    headless: input.headlessMode,
    debugMode: input.debugMode,
    screenshotOnFailure: input.screenshotOnFailure,
    copyTimeoutMs: input.copyAffiliateTimeoutMs,
    fallbackSelectorStrategy: input.fallbackSelectorStrategy,
    humanizedClicks: input.humanizedClickSimulation,
    randomizedVarianceMs: input.randomizedDelayVarianceMs,
    validateSessionBeforeRun: input.validateSessionBeforeExecution,
    stopOnCriticalError: input.stopOnFirstCriticalError,
    perPlatformOverrides: input.perPlatformOverrides,
    queueDelayBetweenItemsSeconds: input.queueDelayBetweenItemsSeconds,
    queueMaxAutomaticRetries: input.queueMaxAutomaticRetries,
    mercadoLivreCouponLandingUrl: input.mercadoLivreCouponLandingUrl,
    shopeeOpenBrowserVisible: input.shopeeOpenBrowserVisible,
  };
}

function normalizeRecommendedActions(value: unknown, sessionStatus: string) {
  const actions = Array.isArray(value) ? value : [];
  return actions.map((item) => {
    const record = asRecord(item);
    const tone: RecommendedActionTone =
      sessionStatus === "expired"
        ? "critical"
        : sessionStatus === "warning"
        ? "warning"
        : "default";
    return {
      title:
        typeof record?.title === "string"
          ? record.title
          : "Ação recomendada",
      description:
        typeof record?.description === "string"
          ? record.description
          : "Sem detalhes.",
      tone,
    };
  });
}

function normalizePlatform(raw: unknown): PlatformModuleState {
  const data = asRecord(raw);
  const platform = asRecord(data?.platform);
  const automation = asRecord(data?.automation);
  const session = asRecord(automation?.session);
  const execution = asRecord(automation?.execution);
  const api = asRecord(automation?.api);
  const diagnostics = asRecord(automation?.diagnostics);
  const platformId = fromApiPlatformId(
    typeof platform?.id === "string" ? platform.id : "amazon"
  );
  const visual = platformVisuals[platformId];
  const sessionStatus =
    typeof session?.status === "string" ? session.status : "missing";
  const authMode =
    typeof session?.authMode === "string"
      ? (session.authMode as "cookies" | "shopee_api")
      : "cookies";
  const shopeeApiMode = platformId === "shopee" && authMode === "shopee_api";
  const executionStatus =
    typeof execution?.status === "string"
      ? execution.status
      : typeof execution?.state === "string"
      ? execution.state
      : "idle";
  const routeStatus =
    typeof api?.routeStatus === "string" ? api.routeStatus : "pending";
  const successRateRaw = Number(diagnostics?.successRate24h ?? 0);
  const successRateNormalized = Number.isFinite(successRateRaw)
    ? successRateRaw > 1
      ? successRateRaw / 100
      : successRateRaw
    : 0;
  const logs = asLogs(automation?.logs);
  const previewMasked = asStringArray(session?.previewMasked);

  return {
    platform: visual,
    health:
      sessionStatus === "valid"
        ? "success"
        : sessionStatus === "warning"
        ? "warning"
        : sessionStatus === "expired"
        ? "error"
        : "neutral",
    subtitle: platform?.trackersReady
      ? "Pronto para receber roteamento automatico dos Trackers assim que o hook final for ativado."
      : "Estrutura pronta para integracao, aguardando o hook final do Trackers.",
    automation: {
      enabled: Boolean(platform?.enabled ?? false),
      connectionLabel:
        shopeeApiMode && sessionStatus === "valid"
          ? "Sessao Shopee API validada"
          : shopeeApiMode && sessionStatus === "warning"
          ? "Sessao Shopee API com alerta"
          : shopeeApiMode && sessionStatus === "missing"
          ? "Sessao Shopee API nao configurada"
          : sessionStatus === "valid"
          ? "Sessao autenticada"
          : sessionStatus === "warning"
          ? "Sessao com alerta"
          : sessionStatus === "expired"
          ? "Sessao expirada"
          : "Sessao nao configurada",
      connectionTone:
        sessionStatus === "valid"
          ? "success"
          : sessionStatus === "warning"
          ? "warning"
          : sessionStatus === "expired"
          ? "error"
          : "warning",
      statusBadgeLabel:
        routeStatus === "ready"
          ? "API pronta"
          : routeStatus === "offline"
          ? "API offline"
          : "Aguardando integracao",
      statusBadgeTone:
        routeStatus === "ready"
          ? "success"
          : routeStatus === "offline"
          ? "error"
          : "info",
      endpointLabel:
        typeof platform?.endpoint === "string"
          ? platform.endpoint
          : `POST /api/automation/platforms/${toApiPlatformId(platformId)}/transform`,
      session: {
        status: sessionStatus as PlatformModuleState["automation"]["session"]["status"],
        lastSavedAt:
          typeof session?.lastSavedAt === "string"
            ? session.lastSavedAt
            : typeof session?.updatedAt === "string"
            ? session.updatedAt
            : null,
        lastTestedAt:
          typeof session?.lastTestAt === "string" ? session.lastTestAt : null,
        lastTestResultLabel:
          sessionStatus === "valid"
            ? "Sessao valida"
            : sessionStatus === "warning"
            ? "Sessao com alerta"
            : sessionStatus === "expired"
            ? "Sessao expirada"
            : "Nenhum teste executado",
        lastTestMessage:
          typeof session?.lastTestMessage === "string"
            ? session.lastTestMessage
            : "Nenhum teste executado ainda.",
        isReauthRecommended: Boolean(session?.reauthRecommended ?? false),
        expiresAt:
          typeof session?.expiresAt === "string" ? session.expiresAt : null,
        previewMasked: previewMasked.length
          ? previewMasked
          : [
              shopeeApiMode
                ? "Nenhuma credencial Shopee API salva ainda"
                : "Nenhum cookie salvo ainda",
            ],
        totalCookieEntries: Number(session?.cookieCount ?? previewMasked.length ?? 0),
        integrityScore: Number(
          session?.integrityScore ??
            (sessionStatus === "valid" ? 92 : sessionStatus === "warning" ? 64 : 0)
        ),
        authMode,
        shopeeApiConfigured: Boolean(session?.shopeeApiConfigured ?? false),
        shopeeApiClientIdMasked:
          typeof session?.shopeeApiClientIdMasked === "string"
            ? session.shopeeApiClientIdMasked
            : null,
        shopeeApiUpdatedAt:
          typeof session?.shopeeApiUpdatedAt === "string"
            ? session.shopeeApiUpdatedAt
            : null,
        shopeeApiLastTestAt:
          typeof session?.shopeeApiLastTestAt === "string"
            ? session.shopeeApiLastTestAt
            : null,
        shopeeApiLastTestMessage:
          typeof session?.shopeeApiLastTestMessage === "string"
            ? session.shopeeApiLastTestMessage
            : null,
      },
      execution: {
        state: executionStatus as PlatformModuleState["automation"]["execution"]["state"],
        lastExecutionAt:
          typeof execution?.lastRunAt === "string" ? execution.lastRunAt : null,
        currentStepName: logs.length
          ? logs[logs.length - 1]?.step ?? "standby"
          : "Aguardando execucao manual",
        totalExecutionTimeMs: Number(execution?.lastDurationMs ?? 0),
        retryAttempts: Number(execution?.retryAttempts ?? 0),
        lastResultMessage:
          typeof execution?.lastResultMessage === "string"
            ? execution.lastResultMessage
            : "Nenhuma transformacao manual executada ate agora.",
      },
      api: {
        endpointName: `${visual.apiNamespace}-transform`,
        route:
          typeof platform?.endpoint === "string"
            ? platform.endpoint
            : `/api/automation/platforms/${toApiPlatformId(platformId)}/transform`,
        method: "POST",
        routeStatus:
          routeStatus === "ready"
            ? "online"
            : routeStatus === "offline"
            ? "offline"
            : "pending",
        lastRequestAt:
          typeof api?.lastRequestAt === "string" ? api.lastRequestAt : null,
        lastResponseStatus:
          typeof api?.lastResponseStatus === "string"
            ? api.lastResponseStatus
            : "Sem requisicoes",
        triggerPlaceholder:
          typeof api?.webhookPlaceholder === "string"
            ? api.webhookPlaceholder
            : "Hook Trackers pendente",
        trackersIntegrationState: platform?.trackersReady
          ? "prepared"
          : "pending_final_hook",
        trackersIntegrationLabel: platform?.trackersReady
          ? "Roteamento automatico dos Trackers: preparado"
          : "Roteamento automatico dos Trackers: pendente do hook final",
      },
      diagnostics: {
        sessionValidityLabel:
          typeof diagnostics?.sessionValidity === "string"
            ? diagnostics.sessionValidity
            : "Sem sessao",
        cookieIntegrityLabel:
          typeof diagnostics?.cookieIntegrity === "string"
            ? diagnostics.cookieIntegrity
            : "Sem dados",
        lastSuccessfulTransformation:
          typeof diagnostics?.lastSuccessfulTransformation === "string"
            ? diagnostics.lastSuccessfulTransformation
            : "",
        averageExecutionTimeMs: Number(diagnostics?.averageExecutionMs ?? 0),
        errorCount24h: Number(diagnostics?.errorCount24h ?? 0),
        successRate24h: Math.max(0, Math.min(1, successRateNormalized)),
        recommendedActions: normalizeRecommendedActions(
          diagnostics?.recommendedActions,
          sessionStatus
        ),
      },
      logs,
    },
  };
}

export async function fetchCookiesAutomationPlatforms(): Promise<PlatformModuleState[]> {
  const response = await automationApi.getPlatforms();
  return (response.items ?? []).map(normalizePlatform);
}

export async function fetchPlatformModule(
  platformId: PlatformId
): Promise<PlatformModuleState> {
  const response = await automationApi.getPlatform(platformId);
  return normalizePlatform(response.item);
}

export async function fetchAutomationSettings(): Promise<AutomationEngineSettings> {
  const response = await automationApi.getSettings();
  return normalizeSettings(response.settings);
}

export async function saveAutomationSettings(
  payload: AutomationEngineSettings
): Promise<CookieMutationResult> {
  const response = await automationApi.saveSettings(toApiSettings(payload));
  return { ok: true, message: response.message, updatedAt: response.updatedAt };
}

export async function restoreAutomationDefaults(): Promise<AutomationEngineSettings> {
  const defaults: AutomationEngineSettings = {
    baseDelayMs: 650,
    clickDelayMs: 420,
    postLoadDelayMs: 1500,
    selectorWaitTimeoutMs: 12000,
    retryAttempts: 2,
    autoRetry: true,
    headlessMode: true,
    debugMode: false,
    screenshotOnFailure: true,
    copyAffiliateTimeoutMs: 6000,
    fallbackSelectorStrategy: true,
    humanizedClickSimulation: true,
    randomizedDelayVarianceMs: 180,
    validateSessionBeforeExecution: true,
    stopOnFirstCriticalError: true,
    perPlatformOverrides: false,
    queueDelayBetweenItemsSeconds: 3,
    queueMaxAutomaticRetries: 3,
    mercadoLivreCouponLandingUrl: "",
    shopeeOpenBrowserVisible: false,
  };
  await saveAutomationSettings(defaults);
  return defaults;
}

export async function savePlatformCookies(
  platformId: PlatformId,
  rawCookies: string
): Promise<CookieMutationResult> {
  return automationApi.saveCookies(platformId, rawCookies);
}

export async function deletePlatformCookies(
  platformId: PlatformId
): Promise<CookieMutationResult> {
  return automationApi.deleteCookies(platformId);
}

export async function testPlatformCookies(
  platformId: PlatformId
): Promise<CookieTestResult> {
  return automationApi.testCookies(platformId) as Promise<CookieTestResult>;
}

export async function savePlatformShopeeCredentials(
  platformId: PlatformId,
  clientId: string,
  clientSecret: string
): Promise<CookieMutationResult> {
  return automationApi.saveShopeeCredentials(platformId, { clientId, clientSecret });
}

export async function testPlatformShopeeCredentials(
  platformId: PlatformId
): Promise<CookieTestResult> {
  return automationApi.testShopeeCredentials(platformId) as Promise<CookieTestResult>;
}

export async function deletePlatformShopeeCredentials(
  platformId: PlatformId
): Promise<CookieMutationResult> {
  return automationApi.deleteShopeeCredentials(platformId);
}

export async function runManualTransformation(
  platformId: PlatformId,
  originalUrl: string,
  options?: { onLog?: (entry: AutomationLogEntry) => void }
): Promise<ManualTransformResult> {
  const response = await automationApi.transform(platformId, originalUrl);
  const logs = asLogs(response.logs);
  logs.forEach((entry) => options?.onLog?.(entry));

  return {
    status:
      typeof response.status === "string"
        ? (response.status as ManualTransformResult["status"])
        : "failed",
    inputUrl:
      typeof response.originalUrl === "string"
        ? response.originalUrl
        : originalUrl,
    outputUrl: typeof response.affiliateUrl === "string" ? response.affiliateUrl : "",
    executionTimeMs: Number(response.durationMs ?? 0),
    retryAttempts: Number(response.retryAttempts ?? 0),
    logs,
    message:
      response.status === "success"
        ? "Transformacao manual concluida com sucesso."
        : typeof response.errorSummary === "string"
        ? response.errorSummary
        : "A transformacao manual falhou.",
  };
}
