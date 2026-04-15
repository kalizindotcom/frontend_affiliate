import type { LucideIcon } from "lucide-react";

export type PlatformId =
  | "mercado_livre"
  | "shopee"
  | "aliexpress"
  | "magalu"
  | "amazon";

export type PlatformKey = "Mercado Livre" | "Shopee" | "AliExpress" | "Magalu" | "Amazon";

export type HealthTone = "neutral" | "success" | "warning" | "error" | "info";

export type SessionValidity = "valid" | "expired" | "missing" | "warning" | "testing";

export type CookieAction = "save" | "view" | "test" | "delete";

export type AutomationExecutionState = "idle" | "running" | "success" | "failed";

export type ApiRouteStatus = "online" | "degraded" | "offline" | "pending";

export type TrackersIntegrationState = "prepared" | "pending_final_hook" | "disabled";

export type LogLevel = "info" | "success" | "warning" | "error" | "debug";

export type RecommendedActionTone = "default" | "success" | "warning" | "critical";

export interface PlatformVisualMeta {
  id: PlatformId;
  name: PlatformKey;
  shortName: string;
  domain: string;
  apiNamespace: string;
  icon?: LucideIcon;
}

export interface SummaryMetric {
  label: string;
  value: string;
  hint?: string;
  tone?: HealthTone;
}

export interface GlobalHealthSummary {
  totalActiveSessions: number;
  totalAutomationsAvailable: number;
  lastExecutionResult: string;
  lastSyncTime: string;
  successRate24h: number;
  queueReadiness: TrackersIntegrationState;
  metrics: SummaryMetric[];
}

export interface CookieSessionSnapshot {
  status: SessionValidity;
  lastSavedAt: string | null;
  lastTestedAt: string | null;
  lastTestResultLabel: string;
  lastTestMessage: string;
  isReauthRecommended: boolean;
  expiresAt?: string | null;
  previewMasked: string[];
  totalCookieEntries: number;
  integrityScore: number;
  authMode?: "cookies" | "shopee_api";
  shopeeApiConfigured?: boolean;
  shopeeApiClientIdMasked?: string | null;
  shopeeApiUpdatedAt?: string | null;
  shopeeApiLastTestAt?: string | null;
  shopeeApiLastTestMessage?: string | null;
}

export interface ExecutionSnapshot {
  state: AutomationExecutionState;
  lastExecutionAt: string | null;
  currentStepName: string;
  totalExecutionTimeMs: number;
  retryAttempts: number;
  lastResultMessage: string;
  inputUrl?: string;
  outputUrl?: string;
}

export interface AutomationLogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  step: string;
  message: string;
  meta?: string;
}

export interface ApiPanelSnapshot {
  endpointName: string;
  route: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  routeStatus: ApiRouteStatus;
  lastRequestAt: string | null;
  lastResponseStatus: string;
  triggerPlaceholder: string;
  trackersIntegrationState: TrackersIntegrationState;
  trackersIntegrationLabel: string;
}

export interface DiagnosticsSnapshot {
  sessionValidityLabel: string;
  cookieIntegrityLabel: string;
  lastSuccessfulTransformation: string;
  averageExecutionTimeMs: number;
  errorCount24h: number;
  successRate24h: number;
  recommendedActions: Array<{
    title: string;
    description: string;
    tone: RecommendedActionTone;
  }>;
}

export interface PlatformAutomationState {
  enabled: boolean;
  connectionLabel: string;
  connectionTone: HealthTone;
  statusBadgeLabel: string;
  statusBadgeTone: HealthTone;
  endpointLabel: string;
  session: CookieSessionSnapshot;
  execution: ExecutionSnapshot;
  api: ApiPanelSnapshot;
  diagnostics: DiagnosticsSnapshot;
  logs: AutomationLogEntry[];
}

export interface PlatformModuleState {
  platform: PlatformVisualMeta;
  health: HealthTone;
  subtitle: string;
  automation: PlatformAutomationState;
}

export interface AutomationEngineSettings {
  baseDelayMs: number;
  clickDelayMs: number;
  postLoadDelayMs: number;
  selectorWaitTimeoutMs: number;
  retryAttempts: number;
  autoRetry: boolean;
  headlessMode: boolean;
  debugMode: boolean;
  screenshotOnFailure: boolean;
  copyAffiliateTimeoutMs: number;
  fallbackSelectorStrategy: boolean;
  humanizedClickSimulation: boolean;
  randomizedDelayVarianceMs: number;
  validateSessionBeforeExecution: boolean;
  stopOnFirstCriticalError: boolean;
  perPlatformOverrides: boolean;
  queueDelayBetweenItemsSeconds: number;
  queueMaxAutomaticRetries: number;
  mercadoLivreCouponLandingUrl: string;
  shopeeOpenBrowserVisible: boolean;
}

export interface SettingsFieldDescriptor {
  key: keyof AutomationEngineSettings;
  label: string;
  description: string;
  unit?: string;
  kind: "number" | "boolean";
  min?: number;
  max?: number;
  step?: number;
}

export interface ManualTransformResult {
  status: AutomationExecutionState;
  inputUrl: string;
  outputUrl: string;
  executionTimeMs: number;
  retryAttempts: number;
  logs: AutomationLogEntry[];
  message: string;
}

export interface CookieTestResult {
  passed: boolean;
  message: string;
  status: SessionValidity;
  testedAt: string;
}

export interface CookieMutationResult {
  ok: boolean;
  message: string;
  updatedAt: string;
}
