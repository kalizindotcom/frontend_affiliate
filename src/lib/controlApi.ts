// src/lib/controlApi.ts
import { buildAuthHeaders } from "@/features/auth/auth";
import { getControlApiBase } from "@/lib/api";
export type OfferStatus =
  | "captured"
  | "processing"
  | "waiting_affiliate"
  | "queued_send"
  | "sent"
  | "error";

export type PendingOfferItem = {
  id: string;
  status: OfferStatus;
  createdAt?: number;
  sourceGroupId?: string;
  title?: string | null;
  originalUrl?: string | null;
  newPrice?: string | null;
  oldPrice?: string | null;
  coupon?: string | null;
  hasImage?: boolean;
  affiliateFinalLink?: string | null;
};

function getBaseUrl() {
  return getControlApiBase();
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const base = getBaseUrl();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...buildAuthHeaders(init?.headers as any),
  };

  const res = await fetch(`${base}${path}`, { ...init, headers });

  if (!res.ok) {
    let detail = "";
    try {
      const j = await res.json();
      detail = j?.error ? `: ${j.error}` : "";
    } catch {
      // ignore
    }
    throw new Error(`API ${res.status} ${res.statusText}${detail}`);
  }

  return (await res.json()) as T;
}

export async function health() {
  return apiFetch<{ ok: boolean }>("/health");
}

export async function getPendingOffers(limit = 50) {
  return apiFetch<{ ok: true; count: number; items: PendingOfferItem[] }>(
    `/offers/pending?limit=${encodeURIComponent(String(limit))}`
  );
}

export async function setAffiliateLink(offerId: string, affiliateUrl: string) {
  return apiFetch<{ ok: true; id: string; affiliateUrl: string }>(
    `/offers/${encodeURIComponent(offerId)}/affiliate`,
    {
      method: "POST",
      body: JSON.stringify({ affiliateUrl }),
    }
  );
}

export async function forceSendOffer(offerId: string) {
  return apiFetch<{ ok: true; id: string }>(
    `/offers/${encodeURIComponent(offerId)}/send`,
    { method: "POST" }
  );
}