import { formatDistanceToNowStrict } from "date-fns";
import type {
  AutomationLogEntry,
  HealthTone,
  LogLevel,
  ManualTransformResult,
  PlatformId,
  SessionValidity,
} from "./types";
import { platformVisuals } from "./data";

export function maskCookieValue(value: string, visibleStart = 4, visibleEnd = 3) {
  if (!value) return "***";
  if (value.length <= visibleStart + visibleEnd) return "*".repeat(Math.max(3, value.length));
  return `${value.slice(0, visibleStart)}***${value.slice(-visibleEnd)}`;
}

export function maskCookiePreview(rawCookies: string[]) {
  return rawCookies.map((entry) => {
    const [key, value] = entry.split("=");
    if (!value) return entry;
    return `${key}=${maskCookieValue(value)}`;
  });
}

export function formatRuntime(ms: number) {
  if (!ms) return "Sem dados";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(ms >= 10000 ? 1 : 2)}s`;
}

export function formatRelativeTimestamp(input?: string | null) {
  if (!input) return "Sem dados";
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return "Sem dados";
  return `${formatDistanceToNowStrict(date, { addSuffix: true })}`;
}

export function sessionTone(status: SessionValidity): HealthTone {
  switch (status) {
    case "valid":
      return "success";
    case "warning":
    case "testing":
      return "warning";
    case "expired":
    case "missing":
      return "error";
    default:
      return "neutral";
  }
}

export function levelTone(level: LogLevel): HealthTone {
  switch (level) {
    case "success":
      return "success";
    case "warning":
      return "warning";
    case "error":
      return "error";
    case "debug":
      return "info";
    default:
      return "neutral";
  }
}

export function executionStateLabel(state: string) {
  switch (state) {
    case "idle":
      return "Parado";
    case "running":
      return "Em execução";
    case "success":
      return "Concluído";
    case "failed":
      return "Falhou";
    default:
      return state;
  }
}

export function sessionStatusLabel(status: SessionValidity) {
  switch (status) {
    case "valid":
      return "Válida";
    case "expired":
      return "Expirada";
    case "missing":
      return "Ausente";
    case "warning":
      return "Atenção";
    case "testing":
      return "Testando";
    default:
      return status;
  }
}

export function generateAffiliateMockUrl(platformId: PlatformId, originalUrl: string) {
  const platform = platformVisuals[platformId];
  const encoded = btoa(unescape(encodeURIComponent(originalUrl))).replace(/=/g, "").slice(0, 18);
  return `https://${platform.domain}/affiliate/${platform.apiNamespace}/${encoded}`;
}

export function buildLogEntry(partial: Omit<AutomationLogEntry, "id" | "timestamp">): AutomationLogEntry {
  return {
    id: `${partial.step}-${Math.random().toString(36).slice(2, 10)}`,
    timestamp: new Date().toISOString(),
    ...partial,
  };
}

export function buildManualExecutionLogs(platformId: PlatformId, originalUrl: string, resultUrl: string) {
  const platform = platformVisuals[platformId];

  return [
    buildLogEntry({ level: "info", step: "fila", message: `Transformação manual colocada na fila para ${platform.name}.`, meta: originalUrl }),
    buildLogEntry({ level: "info", step: "navegacao", message: "Abrindo URL original do produto." }),
    buildLogEntry({ level: "info", step: "sessao", message: "Injetando cookies autenticados salvos no contexto do navegador." }),
    buildLogEntry({ level: "info", step: "seletor", message: "Aguardando controles de afiliado e alvos de clique." }),
    buildLogEntry({ level: "success", step: "copia", message: "URL afiliada copiada da sessão ativa.", meta: resultUrl }),
    buildLogEntry({ level: "success", step: "callback", message: "Link afiliado final devolvido para a resposta da API." }),
  ];
}

export async function safeCopyText(value: string) {
  if (!value) return false;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function platformPlaceholderUrl(platformId: PlatformId) {
  switch (platformId) {
    case "mercado_livre":
      return "https://www.mercadolivre.com.br/exemplo-produto";
    case "shopee":
      return "https://shopee.com.br/product/example";
    case "aliexpress":
      return "https://pt.aliexpress.com/item/example";
    case "magalu":
      return "https://www.magazineluiza.com.br/produto-exemplo";
    case "amazon":
      return "https://www.amazon.com.br/dp/EXAMPLE";
    default:
      return "https://example.com/produto";
  }
}

export function buildManualTransformResult(platformId: PlatformId, originalUrl: string): ManualTransformResult {
  const outputUrl = generateAffiliateMockUrl(platformId, originalUrl);
  const executionTimeMs = 3400 + Math.floor(Math.random() * 2600);

  return {
    status: "success",
    inputUrl: originalUrl,
    outputUrl,
    executionTimeMs,
    retryAttempts: 0,
    logs: buildManualExecutionLogs(platformId, originalUrl, outputUrl),
    message: "Transformação manual concluída com sucesso.",
  };
}
