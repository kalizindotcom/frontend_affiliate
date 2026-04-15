import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Copy, Eye } from "lucide-react";
import { motion } from "framer-motion";
import { type OfferEditorState } from "@/features/offers/useOfferEditor";
import { toast } from "@/components/ui/use-toast";

interface LivePreviewEngineProps {
  state: OfferEditorState;
  renderTime: number;
}

export function LivePreviewEngine({ state, renderTime }: LivePreviewEngineProps) {
  const charCount = state.body.length + state.title.length + (state.subtitle?.length || 0);
  const lineCount = state.body.split("\n").length;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="neon-card sticky top-6 h-fit p-6 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <Eye className="h-4 w-4 text-primary" />
          Preview ao vivo
        </h3>
        <Badge variant="secondary" className="text-xs">
          Real-time
        </Badge>
      </div>

      {/* Oferta Preview Box */}
      <div className="rounded-lg border border-border/50 bg-secondary/30 p-4 space-y-3">
        <div>
          <div className="text-xs text-muted-foreground mb-1">OFERTA</div>
          <h4 className="font-semibold text-base">{state.title || "Seu título aqui"}</h4>
          {state.subtitle && (
            <p className="text-sm text-muted-foreground mt-1">{state.subtitle}</p>
          )}
        </div>

        {state.media.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {state.media.map((media) => (
              <div
                key={media.id}
                className="h-16 w-16 rounded-lg bg-background/50 flex items-center justify-center text-xs"
              >
                {media.type === "image" && "🖼️"}
                {media.type === "video" && "🎥"}
                {media.type === "audio" && "🔊"}
              </div>
            ))}
          </div>
        )}

        <div className="text-sm text-foreground/80 whitespace-pre-wrap line-clamp-5">
          {state.body || "Seu conteúdo aparecerá aqui..."}
        </div>

        {state.coupon && (
          <div className="rounded-lg border border-primary/20 bg-primary/10 p-3 text-center">
            <div className="text-xs text-muted-foreground">Cupom</div>
            <div className="font-mono font-bold text-sm text-primary">
              {state.coupon.code}
            </div>
            <div className="text-xs text-primary/80">
              {state.coupon.type === "percentage" && `${state.coupon.value}% OFF`}
              {state.coupon.type === "fixed" && `R$ ${state.coupon.value}`}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-1">
          {state.channels.map((channel) => (
            <Badge key={channel} variant="outline" className="text-[10px]">
              {channel === "whatsapp" && "💬"}
              {channel === "email" && "📧"}
              {channel === "sms" && "📱"}
              {channel === "telegram" && "🔔"}
              {channel}
            </Badge>
          ))}
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground bg-secondary/20 rounded-lg p-3">
        <div>
          <div className="font-semibold text-foreground">{charCount}</div>
          caracteres
        </div>
        <div>
          <div className="font-semibold text-foreground">{lineCount}</div>
          linhas
        </div>
        <div>
          <div className="font-semibold text-foreground">{state.media.length}</div>
          mídia
        </div>
      </div>

      {/* Render Time */}
      <div className="text-[10px] text-muted-foreground text-center">
        Renderizado em <span className="font-mono font-semibold">{renderTime.toFixed(0)}ms</span>
      </div>

      {/* Copy Button */}
      <Button
        variant="outline"
        size="sm"
        className="w-full gap-2"
        onClick={() => {
          navigator.clipboard.writeText(state.body);
          toast({ title: "✅ Copiado para a área de transferência!" });
        }}
      >
        <Copy className="h-4 w-4" />
        Copiar texto
      </Button>
    </motion.div>
  );
}
