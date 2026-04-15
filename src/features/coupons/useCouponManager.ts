import { useState, useCallback, useEffect, useMemo } from "react";
import { buildAuthHeaders } from "@/features/auth/auth";
import { getControlApiBase } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";

const API_BASE = getControlApiBase();

export interface CouponType {
  id: string;
  code: string;
  type: "percentage" | "fixed" | "conditional";
  value: number;
  minPurchase?: number;
  maxUses: number;
  usageCount: number;
  expiresAt: number;
  tags: string[];
  analytics: {
    redemptionRate: number;
    revenueGenerated: number;
    topCampaigns: string[];
  };
  createdAt: number;
}

export function useCouponManager() {
  const [coupons, setCoupons] = useState<CouponType[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load coupons
  const loadCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/coupons?limit=200`, {
        headers: buildAuthHeaders(),
      });
      if (!res.ok) throw new Error("Falha ao carregar cupons");
      const data = await res.json();
      setCoupons(Array.isArray(data?.items) ? data.items : []);
    } catch (error: any) {
      toast({
        title: "Erro ao carregar cupons",
        description: String(error?.message),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  // Save coupon
  const saveCoupon = useCallback(
    async (coupon: Partial<CouponType>) => {
      setSaving(true);
      try {
        const res = await fetch(`${API_BASE}/coupons/${coupon.id || "new"}`, {
          method: "POST",
          headers: buildAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify(coupon),
        });

        if (!res.ok) throw new Error("Falha ao salvar cupom");

        const data = await res.json();
        setCoupons((prev) =>
          coupon.id
            ? prev.map((c) => (c.id === coupon.id ? data : c))
            : [data, ...prev]
        );

        toast({ title: "✅ Cupom salvo com sucesso!" });
        return data;
      } catch (error: any) {
        toast({
          title: "Erro ao salvar cupom",
          description: String(error?.message),
          variant: "destructive",
        });
      } finally {
        setSaving(false);
      }
    },
    []
  );

  // Delete coupon
  const deleteCoupon = useCallback(async (couponId: string) => {
    try {
      const res = await fetch(`${API_BASE}/coupons/${couponId}`, {
        method: "DELETE",
        headers: buildAuthHeaders(),
      });

      if (!res.ok) throw new Error("Falha ao deletar cupom");

      setCoupons((prev) => prev.filter((c) => c.id !== couponId));
      toast({ title: "✅ Cupom deletado!" });
    } catch (error: any) {
      toast({
        title: "Erro ao deletar cupom",
        description: String(error?.message),
        variant: "destructive",
      });
    }
  }, []);

  // Duplicate coupon
  const duplicateCoupon = useCallback(
    async (coupon: CouponType) => {
      const newCoupon: Partial<CouponType> = {
        ...coupon,
        id: undefined,
        code: `${coupon.code}-COPY`,
        usageCount: 0,
        createdAt: Date.now(),
      };

      return saveCoupon(newCoupon);
    },
    [saveCoupon]
  );

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  return {
    coupons,
    loading,
    saving,
    loadCoupons,
    saveCoupon,
    deleteCoupon,
    duplicateCoupon,
  };
}
