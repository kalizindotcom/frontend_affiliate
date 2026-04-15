import { Globe2, PackageCheck, ShoppingBag, ShoppingCart, Store } from "lucide-react";
import type {
  AutomationEngineSettings,
  GlobalHealthSummary,
  PlatformId,
  PlatformModuleState,
  PlatformVisualMeta,
  SettingsFieldDescriptor,
} from "./types";

export const platformVisuals: Record<PlatformId, PlatformVisualMeta> = {
  mercado_livre: {
    id: "mercado_livre",
    name: "Mercado Livre",
    shortName: "Meli",
    domain: "mercadolivre.com.br",
    apiNamespace: "meli",
    icon: Store,
  },
  shopee: {
    id: "shopee",
    name: "Shopee",
    shortName: "Shopee",
    domain: "shopee.com.br",
    apiNamespace: "shopee",
    icon: ShoppingBag,
  },
  aliexpress: {
    id: "aliexpress",
    name: "AliExpress",
    shortName: "Ali",
    domain: "aliexpress.com",
    apiNamespace: "aliexpress",
    icon: Globe2,
  },
  magalu: {
    id: "magalu",
    name: "Magalu",
    shortName: "Magalu",
    domain: "magazineluiza.com.br",
    apiNamespace: "magalu",
    icon: ShoppingCart,
  },
  amazon: {
    id: "amazon",
    name: "Amazon",
    shortName: "Amazon",
    domain: "amazon.com.br",
    apiNamespace: "amazon",
    icon: PackageCheck,
  },
};

export const cookiesAutomationSummary: GlobalHealthSummary = {
  totalActiveSessions: 0,
  totalAutomationsAvailable: 5,
  lastExecutionResult: "Sem execuções registradas",
  lastSyncTime: "",
  successRate24h: 0,
  queueReadiness: "pending_final_hook",
  metrics: [
    {
      label: "Sessões ativas",
      value: "0 / 5",
      hint: "Nenhuma sessão real salva ainda.",
      tone: "warning",
    },
    {
      label: "Saúde da automação",
      value: "Aguardando integração",
      hint: "Os endpoints reais ainda não foram conectados.",
      tone: "info",
    },
    {
      label: "Roteamento dos Trackers",
      value: "Pendente",
      hint: "Gancho final ainda não ligado ao backend.",
      tone: "warning",
    },
    {
      label: "Pressão de erros",
      value: "Sem dados",
      hint: "Ainda não há execuções reais nas últimas 24h.",
      tone: "neutral",
    },
  ],
};

export const defaultAutomationSettings: AutomationEngineSettings = {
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

export const settingsFieldDescriptors: SettingsFieldDescriptor[] = [
  { key: "baseDelayMs", label: "Delay base antes de iniciar (ms)", description: "Atraso mínimo antes da navegação começar. Ex.: 1000 = 1 segundo.", unit: "ms", kind: "number", min: 0, max: 20000, step: 50 },
  { key: "clickDelayMs", label: "Delay entre cliques (ms)", description: "Intervalo entre ações de clique da automação. Ex.: 350 = 0,35s.", unit: "ms", kind: "number", min: 0, max: 10000, step: 25 },
  { key: "postLoadDelayMs", label: "Delay após carregamento (ms)", description: "Pausa extra depois que a página terminar de carregar. Ex.: 1800 = 1,8s.", unit: "ms", kind: "number", min: 0, max: 15000, step: 50 },
  { key: "selectorWaitTimeoutMs", label: "Tempo máximo para seletores (ms)", description: "Tempo limite ao esperar elementos importantes da interface. Ex.: 15000 = 15s.", unit: "ms", kind: "number", min: 1000, max: 30000, step: 100 },
  { key: "retryAttempts", label: "Tentativas de retry", description: "Quantas vezes a engine tenta novamente em falhas recuperáveis.", kind: "number", min: 0, max: 10, step: 1 },
  { key: "autoRetry", label: "Retry automático", description: "Executa novamente quando houver chance de recuperação.", kind: "boolean" },
  { key: "headlessMode", label: "Modo headless", description: "Roda o navegador sem exibir a janela do browser.", kind: "boolean" },
  { key: "debugMode", label: "Modo debug", description: "Ativa diagnósticos detalhados para troubleshooting.", kind: "boolean" },
  { key: "screenshotOnFailure", label: "Captura de tela em falha", description: "Salva screenshot de diagnóstico quando a execução falhar.", kind: "boolean" },
  { key: "copyAffiliateTimeoutMs", label: "Timeout para copiar link afiliado (ms)", description: "Tempo máximo para capturar a URL afiliada final. Ex.: 8000 = 8s.", unit: "ms", kind: "number", min: 1000, max: 20000, step: 100 },
  { key: "fallbackSelectorStrategy", label: "Estratégia de seletores alternativos", description: "Usa seletores alternativos se o alvo principal não for encontrado.", kind: "boolean" },
  { key: "humanizedClickSimulation", label: "Simulação de clique humanizado", description: "Aplica pequenas variações para simular uso manual.", kind: "boolean" },
  { key: "randomizedDelayVarianceMs", label: "Variação aleatória de delay (ms)", description: "Variação extra aplicada sobre delays determinísticos. Ex.: 250 = 0,25s.", unit: "ms", kind: "number", min: 0, max: 5000, step: 10 },
  { key: "validateSessionBeforeExecution", label: "Validar sessão antes da execução", description: "Testa a sessão antes de abrir a URL original do produto.", kind: "boolean" },
  { key: "stopOnFirstCriticalError", label: "Parar no primeiro erro crítico", description: "Interrompe imediatamente quando ocorrer erro não recuperável.", kind: "boolean" },
  { key: "perPlatformOverrides", label: "Sobrescritas por plataforma", description: "Permite que cada marketplace tenha ajustes próprios além do global.", kind: "boolean" },
  { key: "queueDelayBetweenItemsSeconds", label: "Delay entre itens da fila automática (segundos)", description: "Tempo entre uma oferta e outra na fila sequencial automática.", unit: "s", kind: "number", min: 0, max: 3600, step: 1 },
  { key: "queueMaxAutomaticRetries", label: "Máximo de retries automáticos da fila", description: "Limite global de tentativas antes de mandar a oferta para revisão manual.", kind: "number", min: 0, max: 20, step: 1 },
];

function createPlatformModule(platformId: PlatformId): PlatformModuleState {
  const platform = platformVisuals[platformId];

  return {
    platform,
    health: "neutral",
    subtitle: "Estrutura pronta para integração, mas ainda sem dados reais persistidos.",
    automation: {
      enabled: false,
      connectionLabel: "Sessão não configurada",
      connectionTone: "warning",
      statusBadgeLabel: "Aguardando integração",
      statusBadgeTone: "info",
      endpointLabel: `POST /automation/${platform.apiNamespace}/transform`,
      session: {
        status: "missing",
        lastSavedAt: null,
        lastTestedAt: null,
        lastTestResultLabel: "Nenhum teste executado",
        lastTestMessage: "Salve uma sessão autenticada para começar a validar cookies e liberar a automação desta plataforma.",
        isReauthRecommended: false,
        expiresAt: null,
        previewMasked: ["Nenhum cookie salvo ainda"],
        totalCookieEntries: 0,
        integrityScore: 0,
      },
      execution: {
        state: "idle",
        lastExecutionAt: null,
        currentStepName: "Aguardando execução manual",
        totalExecutionTimeMs: 0,
        retryAttempts: 0,
        lastResultMessage: "Nenhuma transformação manual executada até agora.",
      },
      api: {
        endpointName: `${platform.apiNamespace}-transform`,
        route: `/api/automation/${platform.apiNamespace}/transform`,
        method: "POST",
        routeStatus: "pending",
        lastRequestAt: null,
        lastResponseStatus: "Sem requisições",
        triggerPlaceholder: "Gancho do Trackers reservado",
        trackersIntegrationState: "pending_final_hook",
        trackersIntegrationLabel: "Roteamento automático dos Trackers: pendente do hook final",
      },
      diagnostics: {
        sessionValidityLabel: "Sem sessão",
        cookieIntegrityLabel: "Sem dados",
        lastSuccessfulTransformation: "",
        averageExecutionTimeMs: 0,
        errorCount24h: 0,
        successRate24h: 0,
        recommendedActions: [
          {
            title: "Salvar cookies autenticados",
            description: `Cadastre a sessão da ${platform.name} antes de ativar qualquer automação real.`,
            tone: "warning",
          },
          {
            title: "Conectar endpoint real",
            description: "A interface já está pronta, mas o backend ainda precisa assumir a persistência e a execução.",
            tone: "default",
          },
        ],
      },
      logs: [
        {
          id: `${platformId}-placeholder-log`,
          timestamp: new Date().toISOString(),
          level: "info",
          step: "standby",
          message: "Console aguardando integração com a execução real.",
        },
      ],
    },
  };
}

export const platformModuleMocks: PlatformModuleState[] = [
  createPlatformModule("mercado_livre"),
  createPlatformModule("shopee"),
  createPlatformModule("aliexpress"),
  createPlatformModule("magalu"),
  createPlatformModule("amazon"),
];
