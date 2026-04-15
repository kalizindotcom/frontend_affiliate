import { DashboardLayout } from "@/components/DashboardLayout";
import { OfferCard, type CapturedOfferData } from "@/components/envio/OfferCard";
import { FilterPanel, type EnvioFilters } from "@/components/envio/FilterPanel";
import { PreviewPanel } from "@/components/envio/PreviewPanel";
import { Button } from "@/components/ui/button";
import { useManualCenterData } from "@/features/manual-center/shared";
import { useEnvioData } from "@/features/envio/useEnvioData";
import { toast } from "@/components/ui/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Send,
  RefreshCw,
  CheckSquare,
  Square,
  AlertCircle,
} from "lucide-react";
import { useMemo, useState, useEffect } from "react";
import { buildAuthHeaders } from "@/features/auth/auth";
import { getControlApiBase } from "@/lib/api";
import { cn } from "@/lib/utils";

const API_BASE = getControlApiBase();

export default function EnvioPage() {
  const { templates, announceFooter, groups } = useManualCenterData();
  const { offers: rawOffers, offersLoading, loadOffers, renderOfferWithTemplate } = useEnvioData();

  const [selectedOfferIds, setSelectedOfferIds] = useState<Set<string>>(new Set());
  const [previewOfferId, setPreviewOfferId] = useState<string | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState(templates[0] || null);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [previewRendered, setPreviewRendered] = useState("");
  const [renderingPreview, setRenderingPreview] = useState(false);

  const [filters, setFilters] = useState<EnvioFilters>({
    search: "",
    status: [],
    platform: [],
    hasOldPrice: "all",
    hasCoupon: "all",
    dateRange: "all",
  });

  // Auto-select all groups on first load
  useEffect(() => {
    if (selectedGroups.length === 0 && groups.length > 0) {
      setSelectedGroups(groups.map((g) => g.groupId || g.id));
    }
  }, [groups, selectedGroups.length]);

  // Sync template when templates load
  useEffect(() => {
    if (!previewTemplate && templates.length > 0) {
      setPreviewTemplate(templates[0]);
    }
  }, [templates, previewTemplate]);

  // Convert raw offers to display format
  const displayOffers: CapturedOfferData[] = useMemo(() => {
    return rawOffers.map((o) => ({
      id: o.id,
      title: o.title_final || o.title_raw || "",
      subtitle: o.subtitle,
      oldPrice: o.old_price,
      newPrice: o.new_price,
      coupon: o.coupon,
      platform: o.platform || "unknown",
      sourceGroup: o.source_group_name,
      status: o.status,
      imageRef: o.image_path ? { path: o.image_path, mimeType: o.image_mime || undefined } : null,
      error: o.error,
    }));
  }, [rawOffers]);

  // Apply filters
  const filteredOffers = useMemo(() => {
    return displayOffers.filter((offer) => {
      if (filters.search) {
        const query = filters.search.toLowerCase();
        if (
          !offer.title.toLowerCase().includes(query) &&
          !(offer.subtitle || "").toLowerCase().includes(query)
        ) return false;
      }
      if (filters.status.length > 0 && !filters.status.includes(offer.status)) return false;
      if (filters.platform.length > 0 && !filters.platform.includes(offer.platform.toLowerCase())) return false;
      if (filters.hasOldPrice === "with" && !offer.oldPrice) return false;
      if (filters.hasOldPrice === "without" && offer.oldPrice) return false;
      if (filters.hasCoupon === "with" && !offer.coupon) return false;
      if (filters.hasCoupon === "without" && offer.coupon) return false;
      return true;
    });
  }, [displayOffers, filters]);

  // Render preview when selection or template changes
  useEffect(() => {
    if (!previewOfferId || !previewTemplate) {
      setPreviewRendered("");
      return;
    }
    setRenderingPreview(true);
    renderOfferWithTemplate(previewOfferId, previewTemplate.body, announceFooter || "")
      .then((rendered) => setPreviewRendered(rendered))
      .catch(() => setPreviewRendered("Erro ao renderizar mensagem"))
      .finally(() => setRenderingPreview(false));
  }, [previewOfferId, previewTemplate, announceFooter, renderOfferWithTemplate]);

  const previewOffer = displayOffers.find((o) => o.id === previewOfferId);

  // Stats
  const stats = useMemo(() => ({
    total: displayOffers.length,
    filtered: filteredOffers.length,
    selected: selectedOfferIds.size,
    readyToSend: displayOffers.filter(
      (o) => ["captured", "waiting_affiliate", "queued_send"].includes(o.status)
    ).length,
  }), [displayOffers, filteredOffers, selectedOfferIds.size]);

  // Handle send — accepts optional overrideMessage for free edit mode
  const handleSend = async (overrideMessage?: string) => {
    const idsToSend = selectedOfferIds.size > 0
      ? Array.from(selectedOfferIds)
      : previewOfferId
        ? [previewOfferId]
        : [];

    if (idsToSend.length === 0) {
      toast({ title: "Selecione pelo menos uma oferta", variant: "destructive" });
      return;
    }
    if (selectedGroups.length === 0) {
      toast({ title: "Selecione ao menos um grupo de destino", variant: "destructive" });
      return;
    }
    if (!overrideMessage && !previewTemplate) {
      toast({ title: "Selecione um template", variant: "destructive" });
      return;
    }

    try {
      setSending(true);
      let successCount = 0;
      let failCount = 0;

      for (const offerId of idsToSend) {
        try {
          const response = await fetch(`${API_BASE}/offers/${offerId}/queue-send`, {
            method: "POST",
            headers: buildAuthHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({
              targetGroups: selectedGroups,
              ...(overrideMessage ? { overrideMessage } : {}),
            }),
          });
          if (response.ok) successCount++;
          else failCount++;
        } catch {
          failCount++;
        }
      }

      if (successCount > 0) {
        toast({
          title: `✅ Envio enfileirado`,
          description: `${successCount} oferta${successCount > 1 ? "s" : ""} → ${selectedGroups.length} grupo${selectedGroups.length > 1 ? "s" : ""}${failCount > 0 ? ` (${failCount} falha${failCount > 1 ? "s" : ""})` : ""}`,
        });
        setSelectedOfferIds(new Set());
        loadOffers();
      } else {
        toast({ title: "Erro ao enviar", description: "Todas as ofertas falharam", variant: "destructive" });
      }
    } catch (error: any) {
      toast({ title: "Erro ao enviar", description: String(error?.message || error), variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  return (
    <DashboardLayout title="Envio de Ofertas">
      <div className="space-y-6 mesh-bg">
        {/* Header */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[30px] border border-border/70 bg-card/75 p-6 shadow-[0_35px_120px_rgba(0,0,0,.24)]"
        >
          <div
            className="absolute inset-0 opacity-75"
            style={{
              background:
                "radial-gradient(circle at 16% 20%, rgba(168,85,247,.18), transparent 32%), radial-gradient(circle at 84% 18%, rgba(34,197,94,.10), transparent 28%), radial-gradient(circle at 55% 80%, rgba(59,130,246,.08), transparent 28%)",
            }}
          />
          <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] uppercase tracking-[0.3em] text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                central de envios
              </div>
              <h1 className="text-3xl font-semibold tracking-tight">
                Envie ofertas capturadas com templates renderizados
              </h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Selecione ofertas, escolha grupos, visualize em tempo real e envie com um clique.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              {[
                { label: "total", value: stats.total },
                { label: "prontas", value: stats.readyToSend, accent: "text-emerald-400" },
                { label: "selecionadas", value: stats.selected, accent: "text-primary" },
                { label: "grupos", value: `${selectedGroups.length}/${groups.length}` },
              ].map((s) => (
                <div key={s.label} className="stat-card min-w-[120px]">
                  <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">{s.label}</div>
                  <div className={cn("mt-3 text-3xl font-semibold", s.accent)}>{s.value}</div>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Main Grid: Filter | Offers | Preview */}
        <div className="grid gap-6 grid-cols-1 xl:grid-cols-[280px_minmax(0,1fr)_360px]">
          {/* Filter Panel */}
          <FilterPanel
            filters={filters}
            onFiltersChange={setFilters}
            selectedCount={stats.selected}
            totalCount={stats.filtered}
          />

          {/* Offers Grid */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="neon-card overflow-hidden p-5"
          >
            <div className="flex items-center justify-between mb-5 pb-5 border-b border-border/70">
              <div>
                <h2 className="text-lg font-semibold">Ofertas capturadas</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {filteredOffers.length} de {stats.total} ofertas
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => loadOffers()} disabled={offersLoading}>
                  <RefreshCw className={cn("h-4 w-4 mr-2", offersLoading && "animate-spin")} />
                  Atualizar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (selectedOfferIds.size === filteredOffers.length) {
                      setSelectedOfferIds(new Set());
                    } else {
                      setSelectedOfferIds(new Set(filteredOffers.map((o) => o.id)));
                    }
                  }}
                >
                  {selectedOfferIds.size === filteredOffers.length ? (
                    <><CheckSquare className="h-4 w-4 mr-2" />Desselecionar</>
                  ) : (
                    <><Square className="h-4 w-4 mr-2" />Selecionar tudo</>
                  )}
                </Button>
              </div>
            </div>

            {offersLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-48 bg-secondary/20 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : filteredOffers.length === 0 ? (
              <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-40" />
                <p className="text-muted-foreground">Nenhuma oferta encontrada</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence mode="popLayout">
                  {filteredOffers.map((offer) => (
                    <OfferCard
                      key={offer.id}
                      offer={offer}
                      isSelected={selectedOfferIds.has(offer.id)}
                      onSelect={(id, selected) => {
                        const next = new Set(selectedOfferIds);
                        if (selected) next.add(id);
                        else next.delete(id);
                        setSelectedOfferIds(next);
                        // Auto-open preview when selecting single offer
                        if (selected) setPreviewOfferId(id);
                      }}
                      onPreview={(id) => setPreviewOfferId(id)}
                    />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </motion.section>

          {/* Preview Panel — now with groups + free editor */}
          <PreviewPanel
            offer={previewOffer || null}
            template={previewTemplate}
            templates={templates}
            groups={groups}
            selectedGroups={selectedGroups}
            onGroupsChange={setSelectedGroups}
            onTemplateChange={(id) => {
              const t = templates.find((tpl) => tpl.id === id);
              if (t) setPreviewTemplate(t);
            }}
            onEditTemplate={() => { window.location.href = "/templates"; }}
            renderedMessage={previewRendered}
            isLoading={renderingPreview}
            onClose={() => setPreviewOfferId(null)}
            onSend={handleSend}
            sending={sending}
          />
        </div>

        {/* Bottom Send Bar — only when multiple offers selected */}
        {selectedOfferIds.size > 1 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="fixed bottom-6 left-6 right-6 z-40 rounded-2xl border border-primary/30 bg-card/95 backdrop-blur-md shadow-lg p-4"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="text-sm font-medium">
                <span className="text-primary font-bold text-lg">{selectedOfferIds.size}</span>
                {" ofertas selecionadas"}
                {selectedGroups.length > 0 && (
                  <span className="text-muted-foreground ml-4">
                    → {selectedGroups.length} grupo{selectedGroups.length > 1 ? "s" : ""}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setSelectedOfferIds(new Set())} disabled={sending}>
                  Cancelar
                </Button>
                <Button
                  onClick={() => handleSend()}
                  disabled={sending || selectedGroups.length === 0 || !previewTemplate}
                  className="gap-2"
                >
                  {sending ? (
                    <><RefreshCw className="h-4 w-4 animate-spin" />Enviando...</>
                  ) : (
                    <><Send className="h-4 w-4" />Enviar todas</>
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}
