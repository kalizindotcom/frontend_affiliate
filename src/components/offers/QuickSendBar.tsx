import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";
import { Send, ChevronDown, Loader2 } from "lucide-react";
import { useState } from "react";
import { useSendEngine } from "@/features/offers/useSendEngine";

interface QuickSendBarProps {
  offerId: string;
  title: string;
  channelsCount: number;
  couponCode?: string;
  segmentLabel?: string;
  onClose?: () => void;
}

export function QuickSendBar({
  offerId,
  title,
  channelsCount,
  couponCode,
  segmentLabel,
  onClose,
}: QuickSendBarProps) {
  const [showOptions, setShowOptions] = useState(false);
  const [timing, setTiming] = useState("now");
  const { sendOffer, sending, sendProgress } = useSendEngine();

  const handleSend = async (channels: string[]) => {
    await sendOffer(offerId, channels, undefined, {
      immediate: timing === "now",
      delay: timing === "in-5" ? 5000 : undefined,
    });
    setShowOptions(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-6 left-6 right-6 z-40 rounded-2xl border border-primary/30 bg-card/95 backdrop-blur-md shadow-xl p-4"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1">
          <p className="font-medium text-sm">
            📢 {segmentLabel || "Pronto para enviar"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {title.slice(0, 40)}
            {title.length > 40 ? "..." : ""}
            {couponCode && ` • 🎟️ ${couponCode}`}
            {channelsCount > 0 && ` • ${channelsCount} canal(is)`}
          </p>
        </div>

        <Popover open={showOptions} onOpenChange={setShowOptions}>
          <PopoverTrigger asChild>
            <Button size="lg" className="gap-2">
              <Send className="h-4 w-4" />
              Enviar agora
              <ChevronDown className="h-4 w-4" />
            </Button>
          </PopoverTrigger>

          <PopoverContent align="end" className="w-80 p-4">
            <div className="space-y-4">
              <h4 className="font-semibold text-sm">Opções de envio</h4>

              {/* Timing */}
              <div>
                <Label className="text-xs mb-2 block">Quando?</Label>
                <RadioGroup value={timing} onValueChange={setTiming}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="now" id="timing-now" />
                    <Label htmlFor="timing-now" className="text-sm font-normal">
                      Agora
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="in-5" id="timing-5" />
                    <Label htmlFor="timing-5" className="text-sm font-normal">
                      Daqui a 5 minutos
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Progress */}
              {sending && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span>Enviando...</span>
                    <span className="font-semibold">{sendProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
                    <motion.div
                      className="h-full bg-primary"
                      initial={{ width: 0 }}
                      animate={{ width: `${sendProgress}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </div>
              )}

              {/* Send Buttons */}
              <div className="grid grid-cols-2 gap-2">
                {["whatsapp", "email", "sms", "telegram"].map((channel) => (
                  <Button
                    key={channel}
                    size="sm"
                    variant="outline"
                    onClick={() => handleSend([channel])}
                    disabled={sending}
                    className="text-xs"
                  >
                    {channel === "whatsapp" && "💬"}
                    {channel === "email" && "📧"}
                    {channel === "sms" && "📱"}
                    {channel === "telegram" && "🔔"}
                    {channel}
                  </Button>
                ))}
              </div>

              <Button
                className="w-full"
                onClick={() =>
                  handleSend(["whatsapp", "email", "sms", "telegram"])
                }
                disabled={sending}
              >
                {sending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Enviar para todos
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </motion.div>
  );
}
