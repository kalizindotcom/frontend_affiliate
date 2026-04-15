import { useCallback, useEffect, useMemo, useState } from "react";
import { buildAuthHeaders } from "@/features/auth/auth";
import { getControlApiBase } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";

const API_BASE = getControlApiBase();

export interface CapturedOfferRecord {
  id: string;
  platform: string;
  title_raw?: string | null;
  title_final?: string | null;
  subtitle?: string | null;
  old_price?: string | null;
  new_price?: string | null;
  coupon?: string | null;
  status: "captured" | "processing" | "waiting_affiliate" | "queued_send" | "sent" | "failed" | "manual_review";
  source_group_name?: string | null;
  image_path?: string | null;
  image_mime?: string | null;
  rendered_message?: string | null;
  error?: string | null;
  created_at?: number;
  updated_at?: number;
}

export function useEnvioData() {
  const [offers, setOffers] = useState<CapturedOfferRecord[]>([]);
  const [offersLoading, setOffersLoading] = useState(false);
  const [groups, setGroups] = useState<{ id: string; name?: string; groupId?: string }[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(false);

  // Load captured offers
  const loadOffers = useCallback(async () => {
    try {
      setOffersLoading(true);
      const res = await fetch(`${API_BASE}/offers/captured?limit=200`, {
        headers: buildAuthHeaders({ "Content-Type": "application/json" }),
      });
      if (!res.ok) throw new Error(`Falha ao carregar ofertas (${res.status})`);
      const data = await res.json();
      setOffers(Array.isArray(data?.items) ? data.items : []);
    } catch (error: any) {
      console.error(error);
      toast({
        title: "Erro ao carregar ofertas",
        description: String(error?.message || error),
        variant: "destructive",
      });
      setOffers([]);
    } finally {
      setOffersLoading(false);
    }
  }, []);

  // Load groups
  const loadGroups = useCallback(async () => {
    try {
      setGroupsLoading(true);
      const res = await fetch(`${API_BASE}/groups?role=destination&limit=500`, {
        headers: buildAuthHeaders({ "Content-Type": "application/json" }),
      });
      if (!res.ok) throw new Error(`Falha ao carregar grupos (${res.status})`);
      const data = await res.json();
      const list = Array.isArray(data?.items) ? data.items : [];
      setGroups(list);
    } catch (error: any) {
      console.error(error);
      setGroups([]);
    } finally {
      setGroupsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOffers();
    loadGroups();
  }, [loadOffers, loadGroups]);

  // Render offer with template
  const renderOfferWithTemplate = useCallback(
    async (offerId: string, templateBody: string, announceFooter: string) => {
      const offer = offers.find((o) => o.id === offerId);
      if (!offer) return "";

      const variables = {
        title: offer.title_final || offer.title_raw || "",
        subtitle: offer.subtitle || "",
        descricao: offer.subtitle || "",
        oldPrice: offer.old_price || "",
        newPrice: offer.new_price || "",
        coupon: offer.coupon || "",
        discount: "",
        coupon_description: "",
        link: "",
        announce_footer: announceFooter,
      };

      // Render using backend endpoint or local function
      try {
        const res = await fetch(`${API_BASE}/offers/${offerId}/render`, {
          method: "POST",
          headers: buildAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ templateBody, variables }),
        });
        if (res.ok) {
          const data = await res.json();
          return data.rendered || "";
        }
      } catch {}

      return templateBody; // Fallback
    },
    [offers]
  );

  return {
    offers,
    offersLoading,
    groups,
    groupsLoading,
    loadOffers,
    loadGroups,
    renderOfferWithTemplate,
  };
}
