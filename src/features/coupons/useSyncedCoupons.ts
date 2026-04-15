import { useState, useCallback, useEffect } from "react";
import { buildAuthHeaders } from "@/features/auth/auth";
import { getControlApiBase } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";

const API_BASE = getControlApiBase();

export interface SyncedCoupon {
  id: string;
  name: string;
  code: string;
  discountType: "percent" | "fixed" | "custom";
  discountValue: string;
  platform: string;
  notes: string;
  enabled: boolean;
  createdAt: number;
  updatedAt: number;
}

export function useSyncedCoupons() {
  const [coupons, setCoupons] = useState<SyncedCoupon[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/promotions/coupons`, {
        headers: buildAuthHeaders(),
      });
      if (!res.ok) {
        throw new Error("Falha ao carregar cupons");
      }
      const data = await res.json();
      setCoupons(Array.isArray(data?.items) ? data.items : []);
    } catch (err: any) {
      const message = err?.message || "Erro desconhecido";
      setError(message);
      toast({
        title: "Erro ao carregar cupons",
        description: message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  return {
    coupons,
    loading,
    error,
    loadCoupons,
  };
}
