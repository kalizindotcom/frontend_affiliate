import { buildAuthHeaders } from "@/features/auth/auth";

const DEFAULT_CONTROL_API_BASE = "/api/control";
const DEFAULT_AFFILIATE_API_BASE = "/api/affiliate";

function normalizeBase(value: string) {
  const trimmed = String(value || "").trim();
  return trimmed.replace(/\/+$/, "");
}

export function getControlApiBase(): string {
  const env = (import.meta as any).env || {};
  return normalizeBase(env.VITE_CONTROL_API_BASE || env.VITE_CONTROL_API_URL || DEFAULT_CONTROL_API_BASE);
}

export function getAffiliateApiBase(): string {
  const env = (import.meta as any).env || {};
  return normalizeBase(env.VITE_AFFILIATE_API_URL || DEFAULT_AFFILIATE_API_BASE);
}

export function apiBase(): string {
  return getControlApiBase();
}

export function apiHeaders(extra?: HeadersInit): HeadersInit {
  return { "Content-Type": "application/json", ...buildAuthHeaders(extra) };
}

export async function apiGet<T>(routePath: string): Promise<T> {
  const res = await fetch(`${apiBase()}${routePath}`, { headers: apiHeaders() });
  if (!res.ok) throw new Error(`API ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}

export async function apiPost<T>(routePath: string, body: any): Promise<T> {
  const res = await fetch(`${apiBase()}${routePath}`, {
    method: "POST",
    headers: apiHeaders(),
    body: JSON.stringify(body ?? {})
  });
  if (!res.ok) throw new Error(`API ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}
