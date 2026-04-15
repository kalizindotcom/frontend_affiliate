import { buildAuthHeaders } from "@/features/auth/auth";
import { getAffiliateApiBase } from "@/lib/api";

const API_BASE = getAffiliateApiBase();

export type ApiPlatformId =
  | "mercado-livre"
  | "shopee"
  | "aliexpress"
  | "magalu"
  | "amazon"
  | "mercado_livre";

type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";
type JsonRecord = Record<string, unknown>;

type PlatformApiItem = JsonRecord;
type PlatformSettings = JsonRecord;
type TransformApiResponse = JsonRecord;
type CookiePreviewPayload = { previewMasked?: string[]; rawCookies?: JsonRecord[] };

type CookieMutationApiResponse = {
  ok: true;
  message: string;
  updatedAt: string;
  cookieCount?: number;
  ignoredCount?: number;
};

type CookieTestApiResponse = {
  passed: boolean;
  message: string;
  status: "valid" | "warning" | "expired" | "missing";
  testedAt: string;
};

type ShopeeCredentialsPayload = {
  clientId: string;
  clientSecret: string;
};

function normalizePlatformId(platformId: string): string {
  return String(platformId).replace(/_/g, "-");
}

function asRecord(value: unknown): JsonRecord | null {
  return typeof value === "object" && value !== null ? (value as JsonRecord) : null;
}

async function request<T>(
  path: string,
  method: HttpMethod = "GET",
  payload?: unknown
): Promise<T> {
  const headers: Record<string, string> = buildAuthHeaders();
  const init: RequestInit = { method, headers };

  if (payload !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(payload);
  }

  const response = await fetch(`${API_BASE}${path}`, init);
  const rawText = await response.text();
  let data: unknown = null;

  try {
    data = rawText ? JSON.parse(rawText) : null;
  } catch {
    data = rawText;
  }

  if (!response.ok) {
    const record = asRecord(data);
    const message =
      (record?.error as string | undefined) ||
      (record?.message as string | undefined) ||
      response.statusText ||
      "Erro na requisição";
    throw new Error(message);
  }

  return data as T;
}

export const automationApi = {
  async getPlatforms() {
    return request<{ ok: true; items: PlatformApiItem[] }>("/api/automation/platforms");
  },

  async getPlatform(platformId: ApiPlatformId | string) {
    return request<{ ok: true; item: PlatformApiItem }>(
      `/api/automation/platforms/${normalizePlatformId(platformId)}`
    );
  },

  async getSettings() {
    return request<{ ok: true; settings: PlatformSettings }>("/api/automation/settings");
  },

  async saveSettings(payload: JsonRecord) {
    return request<{
      ok: true;
      message: string;
      updatedAt: string;
      settings: PlatformSettings;
    }>("/api/automation/settings", "PUT", payload);
  },

  async updateSettings(payload: JsonRecord) {
    return automationApi.saveSettings(payload);
  },

  async saveCookies(
    platformId: ApiPlatformId | string,
    rawCookies: string | CookiePreviewPayload
  ) {
    const payload = typeof rawCookies === "string" ? { rawCookies } : rawCookies;

    return request<CookieMutationApiResponse>(
      `/api/automation/platforms/${normalizePlatformId(platformId)}/cookies`,
      "POST",
      payload
    );
  },

  async testCookies(platformId: ApiPlatformId | string) {
    return request<CookieTestApiResponse>(
      `/api/automation/platforms/${normalizePlatformId(platformId)}/cookies/test`,
      "POST"
    );
  },

  async deleteCookies(platformId: ApiPlatformId | string) {
    return request<CookieMutationApiResponse>(
      `/api/automation/platforms/${normalizePlatformId(platformId)}/cookies`,
      "DELETE"
    );
  },

  async saveShopeeCredentials(
    platformId: ApiPlatformId | string,
    payload: ShopeeCredentialsPayload
  ) {
    return request<CookieMutationApiResponse>(
      `/api/automation/platforms/${normalizePlatformId(platformId)}/session/shopee-credentials`,
      "POST",
      payload
    );
  },

  async testShopeeCredentials(platformId: ApiPlatformId | string) {
    return request<CookieTestApiResponse>(
      `/api/automation/platforms/${normalizePlatformId(platformId)}/session/shopee-credentials/test`,
      "POST"
    );
  },

  async deleteShopeeCredentials(platformId: ApiPlatformId | string) {
    return request<CookieMutationApiResponse>(
      `/api/automation/platforms/${normalizePlatformId(platformId)}/session/shopee-credentials`,
      "DELETE"
    );
  },

  async transform(platformId: ApiPlatformId | string, url: string) {
    return request<TransformApiResponse>(
      `/api/automation/platforms/${normalizePlatformId(platformId)}/transform`,
      "POST",
      { url }
    );
  },

  async transformLink(platformId: ApiPlatformId | string, url: string) {
    return automationApi.transform(platformId, url);
  },

  async fetchPlatforms() {
    return automationApi.getPlatforms();
  },

  async fetchPlatform(platformId: ApiPlatformId | string) {
    return automationApi.getPlatform(platformId);
  },

  async fetchSettings() {
    return automationApi.getSettings();
  },
};

export async function getPlatforms() {
  return automationApi.getPlatforms();
}

export async function getPlatform(platformId: ApiPlatformId | string) {
  return automationApi.getPlatform(platformId);
}

export async function getSettings() {
  return automationApi.getSettings();
}

export async function saveSettings(payload: JsonRecord) {
  return automationApi.saveSettings(payload);
}

export async function updateSettings(payload: JsonRecord) {
  return automationApi.updateSettings(payload);
}

export async function saveCookies(
  platformId: ApiPlatformId | string,
  rawCookies: string | CookiePreviewPayload
) {
  return automationApi.saveCookies(platformId, rawCookies);
}

export async function testCookies(platformId: ApiPlatformId | string) {
  return automationApi.testCookies(platformId);
}

export async function deleteCookies(platformId: ApiPlatformId | string) {
  return automationApi.deleteCookies(platformId);
}

export async function saveShopeeCredentials(
  platformId: ApiPlatformId | string,
  payload: ShopeeCredentialsPayload
) {
  return automationApi.saveShopeeCredentials(platformId, payload);
}

export async function testShopeeCredentials(platformId: ApiPlatformId | string) {
  return automationApi.testShopeeCredentials(platformId);
}

export async function deleteShopeeCredentials(platformId: ApiPlatformId | string) {
  return automationApi.deleteShopeeCredentials(platformId);
}

export async function transform(platformId: ApiPlatformId | string, url: string) {
  return automationApi.transform(platformId, url);
}

export async function transformLink(platformId: ApiPlatformId | string, url: string) {
  return automationApi.transformLink(platformId, url);
}

export async function fetchPlatforms() {
  return automationApi.fetchPlatforms();
}

export async function fetchPlatform(platformId: ApiPlatformId | string) {
  return automationApi.fetchPlatform(platformId);
}

export async function fetchSettings() {
  return automationApi.fetchSettings();
}
