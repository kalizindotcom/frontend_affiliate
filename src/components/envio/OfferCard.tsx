import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChevronRight, Eye, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export type CapturedOfferData = {
  id: string;
  title: string;
  subtitle?: string | null;
  oldPrice?: string | null;
  newPrice?: string | null;
  coupon?: string | null;
  platform: string;
  sourceGroup?: string;
  status: "captured" | "processing" | "waiting_affiliate" | "queued_send" | "sent" | "failed" | "manual_review";
  imageRef?: { path?: string; mimeType?: string } | null;
  error?: string | null;
};

interface OfferCardProps {
  offer: CapturedOfferData;
  isSelected: boolean;
  onSelect: (offerId: string, selected: boolean) => void;
  onPreview: (offerId: string) => void;
  isLoading?: boolean;
}

const STATUS_BADGE: Record<string, { label: string; color: string }> = {
  captured: { label: "Capturada", color: "bg-slate-500/15 text-slate-300" },
  processing: { label: "Processando", color: "bg-blue-500/15 text-blue-300" },
  waiting_affiliate: { label: "Aguardando link", color: "bg-yellow-500/15 text-yellow-300" },
  queued_send: { label: "Na fila", color: "bg-indigo-500/15 text-indigo-300" },
  sent: { label: "Enviada", color: "bg-emerald-500/15 text-emerald-300" },
  failed: { label: "Falha", color: "bg-red-500/15 text-red-300" },
  manual_review: { label: "Revisão manual", color: "bg-orange-500/15 text-orange-300" },
};

const PLATFORM_COLOR: Record<string, string> = {
  mercadolivre: "bg-amber-500/10 text-amber-300",
  amazon: "bg-orange-500/10 text-orange-300",
  shopee: "bg-red-500/10 text-red-300",
  unknown: "bg-gray-500/10 text-gray-300",
};

export function OfferCard({
  offer,
  isSelected,
  onSelect,
  onPreview,
  isLoading,
}: OfferCardProps) {
  const statusInfo = STATUS_BADGE[offer.status] || STATUS_BADGE.captured;
  const platformColor = PLATFORM_COLOR[offer.platform?.toLowerCase()] || PLATFORM_COLOR.unknown;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      onClick={() => onSelect(offer.id, !isSelected)}
      className={cn(
        "group relative cursor-pointer overflow-hidden rounded-[24px] border transition-all duration-200",
        isSelected
          ? "border-primary/50 bg-primary/8 shadow-[0_0_30px_rgba(168,85,247,0.15)]"
          : "border-border/50 bg-card/40 hover:border-primary/30 hover:bg-card/60"
      )}
    >
      {/* Background gradient effect */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-50 transition-opacity" style={{
        background: "radial-gradient(circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(168,85,247,0.1), transparent 80%)"
      }} />

      <div className="relative p-4 z-10">
        {/* Header com checkbox e status */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            {/* Título */}
            <h3 className="text-sm font-semibold text-foreground truncate hover:text-clip">
              {offer.title}
            </h3>
            {/* Subtitle */}
            {offer.subtitle && (
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {offer.subtitle}
              </p>
            )}
          </div>
          {/* Checkbox */}
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onSelect(offer.id, !isSelected)}
            onClick={(e) => e.stopPropagation()}
            className="mt-1 h-5 w-5 rounded-md border-2 border-primary/30 cursor-pointer accent-primary"
          />
        </div>

        {/* Preços */}
        {(offer.oldPrice || offer.newPrice) && (
          <div className="flex items-center gap-2 mb-3">
            {offer.oldPrice && (
              <span className="text-xs text-muted-foreground line-through">
                {offer.oldPrice}
              </span>
            )}
            {offer.newPrice && (
              <span className="text-sm font-semibold text-emerald-400">
                {offer.newPrice}
              </span>
            )}
          </div>
        )}

        {/* Cupom e badges */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {offer.coupon && (
            <Badge variant="secondary" className="text-[10px]">
              🎟️ {offer.coupon}
            </Badge>
          )}
          <Badge className={cn("text-[10px]", statusInfo.color)}>
            {statusInfo.label}
          </Badge>
          <Badge className={cn("text-[10px]", platformColor)}>
            {offer.platform}
          </Badge>
        </div>

        {/* Source e ações */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/30">
          <div className="text-[11px] text-muted-foreground truncate">
            {offer.sourceGroup ? `de ${offer.sourceGroup}` : "origem desconhecida"}
          </div>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0 hover:bg-primary/20"
            onClick={(e) => {
              e.stopPropagation();
              onPreview(offer.id);
            }}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Error message se houver */}
        {offer.error && offer.status === "failed" && (
          <div className="mt-2 rounded-lg bg-red-500/10 px-2 py-1.5 border border-red-500/20">
            <p className="text-[10px] text-red-300 line-clamp-2">
              {offer.error}
            </p>
          </div>
        )}
      </div>

      {/* Selection indicator */}
      {isSelected && (
        <motion.div
          layoutId="selected-offer"
          className="absolute inset-0 rounded-[24px] border border-primary/50 pointer-events-none"
          transition={{ type: "spring", stiffness: 400, damping: 40 }}
        />
      )}
    </motion.div>
  );
}
