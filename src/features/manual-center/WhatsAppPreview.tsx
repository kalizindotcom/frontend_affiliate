import { motion } from "framer-motion";
import { AudioLines, Eye, MessageSquareText, ScanText, Video } from "lucide-react";
import { cn } from "@/lib/utils";

type WhatsAppPreviewProps = {
  title: string;
  meta: string;
  text: string;
  mediaDataUrl?: string | null;
  mediaMime?: string | null;
  mode?: "visual" | "text";
  accent?: "purple" | "green";
  compact?: boolean;
};

export function WhatsAppPreview({
  title,
  meta,
  text,
  mediaDataUrl,
  mediaMime,
  mode = "visual",
  accent = "purple",
  compact = false,
}: WhatsAppPreviewProps) {
  const accentRing = accent === "green" ? "shadow-[0_0_45px_hsl(var(--neon-green)/0.12)]" : "shadow-[0_0_45px_hsl(var(--neon-purple)/0.12)]";

  return (
    <div className={cn("neon-card overflow-hidden", accentRing)}>
      <div className="flex items-center justify-between border-b border-border/80 bg-secondary/20 px-4 py-3">
        <div>
          <div className="text-sm font-semibold">Preview</div>
          <div className="text-[11px] text-muted-foreground">Simulacao de leitura antes do disparo</div>
        </div>
        <div className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[10px] text-primary">
          {mode === "visual" ? <Eye className="mr-1 inline h-3 w-3" /> : <ScanText className="mr-1 inline h-3 w-3" />}
          {mode === "visual" ? "WhatsApp" : "Texto"}
        </div>
      </div>

      {mode === "visual" ? (
        <div className="wa-preview-container rounded-none border-0">
          <div className="wa-preview-header">
            <motion.div
              initial={{ scale: 0.92, opacity: 0.7 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4 }}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white",
                accent === "green" ? "bg-emerald-600" : "bg-primary"
              )}
            >
              <MessageSquareText className="h-4 w-4" />
            </motion.div>
            <div>
              <div className="text-sm font-medium text-white">{title}</div>
              <div className="text-[10px] text-white/55">{meta}</div>
            </div>
          </div>

          <div className={cn("relative overflow-hidden p-3", compact ? "min-h-[220px]" : "min-h-[320px]")}>
            <div className="absolute inset-0 opacity-30" style={{
              background: accent === "green"
                ? "radial-gradient(circle at 80% 20%, rgba(16,185,129,.12), transparent 35%), radial-gradient(circle at 20% 85%, rgba(34,197,94,.08), transparent 30%)"
                : "radial-gradient(circle at 80% 20%, rgba(168,85,247,.15), transparent 35%), radial-gradient(circle at 15% 80%, rgba(59,130,246,.08), transparent 30%)",
            }} />
            <div className="relative z-10">
              {mediaDataUrl && (
                mediaMime?.startsWith("video/")
                  ? <div className="mb-2 ml-auto w-full max-w-[320px] overflow-hidden rounded-[18px] border border-white/10 bg-black/20">
                      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2 text-[11px] text-white/70">
                        <span><Video className="mr-1 inline h-3.5 w-3.5" /> video</span>
                        <span>{mediaMime}</span>
                      </div>
                      <video src={mediaDataUrl} controls className="w-full" />
                    </div>
                  : mediaMime?.startsWith("audio/")
                    ? <div className="mb-2 ml-auto w-full max-w-[320px] rounded-[18px] border border-white/10 bg-white/5 p-3">
                        <div className="mb-3 flex items-center gap-2 text-sm text-white/85">
                          <AudioLines className="h-4 w-4" />
                          Audio pronto para envio
                        </div>
                        <audio src={mediaDataUrl} controls className="w-full" />
                      </div>
                    : <img src={mediaDataUrl} alt="" className="mb-2 ml-auto w-full max-w-[320px] rounded-[18px] border border-white/10 object-cover" />
              )}
              <motion.div
                key={text}
                initial={{ opacity: 0.25, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28 }}
                className="wa-preview-bubble max-w-[340px] bg-[#005c4b] shadow-[0_18px_60px_rgba(0,0,0,.25)]"
              >
                {text || "A composicao vai aparecer aqui."}
              </motion.div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-none border-0 bg-secondary/15 p-4">
          <pre className="min-h-[220px] whitespace-pre-wrap break-words rounded-2xl border border-border/70 bg-background/70 p-4 text-xs leading-6 text-foreground/90">
            {text || "Nenhum texto montado ainda."}
          </pre>
        </div>
      )}
    </div>
  );
}
