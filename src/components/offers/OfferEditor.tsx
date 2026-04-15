import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useOfferEditor, type OfferEditorState } from "@/features/offers/useOfferEditor";
import { motion } from "framer-motion";
import {
  Save,
  X,
  Plus,
  Type,
  FileText,
  Image,
  Gift,
  Send,
} from "lucide-react";
import { useState } from "react";
import { LivePreviewEngine } from "./LivePreviewEngine";
import { MediaUploader } from "./MediaUploader";
import { CouponPicker } from "@/components/coupons/CouponPicker";

interface OfferEditorProps {
  offer?: any | null;
  onSave: (offer: any) => void;
  onCancel: () => void;
}

const OFFER_VARIABLES = [
  "{title}",
  "{subtitle}",
  "{oldPrice}",
  "{newPrice}",
  "{coupon}",
  "{link}",
  "{discount}",
];

const CHANNELS = ["whatsapp", "email", "sms", "telegram"];

export function OfferEditor({ offer, onSave, onCancel }: OfferEditorProps) {
  const editor = useOfferEditor(offer);
  const [showVariablePalette, setShowVariablePalette] = useState(false);

  const handleSave = async () => {
    const saved = await editor.handleSave();
    if (saved) onSave(saved);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid grid-cols-2 gap-6"
    >
      {/* Editor Column */}
      <div className="neon-card p-6 space-y-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">
            {offer ? "Editar oferta" : "Nova oferta"}
          </h2>
          <Button
            size="sm"
            variant="ghost"
            onClick={onCancel}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <Tabs defaultValue="content" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="content">Conteúdo</TabsTrigger>
            <TabsTrigger value="media">Mídia</TabsTrigger>
            <TabsTrigger value="coupon">Cupom</TabsTrigger>
            <TabsTrigger value="channels">Canais</TabsTrigger>
          </TabsList>

          {/* Content Tab */}
          <TabsContent value="content" className="space-y-4 mt-4">
            <div>
              <Label className="text-xs font-semibold mb-2 block">
                <Type className="inline h-3.5 w-3.5 mr-1" />
                Título
              </Label>
              <Input
                placeholder="Ex: Cadeira Ergonômica com 45% OFF"
                value={editor.state.title}
                onChange={(e) =>
                  editor.setState({
                    ...editor.state,
                    title: e.target.value,
                  })
                }
                className="h-10"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold mb-2 block">
                Subtítulo
              </Label>
              <Input
                placeholder="Ex: Apoio lombar reforçado + ajuste completo"
                value={editor.state.subtitle}
                onChange={(e) =>
                  editor.setState({
                    ...editor.state,
                    subtitle: e.target.value,
                  })
                }
                className="h-10"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-xs font-semibold">
                  <FileText className="inline h-3.5 w-3.5 mr-1" />
                  Mensagem
                </Label>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowVariablePalette(!showVariablePalette)}
                  className="h-7 text-xs"
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Variáveis
                </Button>
              </div>

              {showVariablePalette && (
                <div className="mb-2 flex flex-wrap gap-1">
                  {OFFER_VARIABLES.map((variable) => (
                    <Badge
                      key={variable}
                      variant="secondary"
                      className="cursor-pointer text-xs"
                      onClick={() => {
                        editor.insertVariable(variable);
                        setShowVariablePalette(false);
                      }}
                    >
                      {variable}
                    </Badge>
                  ))}
                </div>
              )}

              <textarea
                placeholder="Escreva o conteúdo da oferta..."
                value={editor.state.body}
                onChange={(e) =>
                  editor.setState({
                    ...editor.state,
                    body: e.target.value,
                  })
                }
                className="w-full p-3 rounded-lg border border-border/50 bg-background text-sm font-mono min-h-[200px] focus:border-primary focus:ring-1 focus:ring-primary/20"
              />
            </div>
          </TabsContent>

          {/* Media Tab */}
          <TabsContent value="media" className="mt-4">
            <MediaUploader
              media={editor.state.media}
              onAdd={editor.addMedia}
              onRemove={editor.removeMedia}
            />
          </TabsContent>

          {/* Coupon Tab */}
          <TabsContent value="coupon" className="mt-4">
            <CouponPicker
              selected={editor.state.coupon}
              onChange={(coupon) =>
                editor.setState({
                  ...editor.state,
                  coupon,
                })
              }
            />
          </TabsContent>

          {/* Channels Tab */}
          <TabsContent value="channels" className="mt-4">
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Enviar via:</Label>
              {CHANNELS.map((channel) => (
                <label key={channel} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={editor.state.channels.includes(channel)}
                    onCheckedChange={(checked) => {
                      editor.setState({
                        ...editor.state,
                        channels: checked
                          ? [...editor.state.channels, channel]
                          : editor.state.channels.filter((c) => c !== channel),
                      });
                    }}
                  />
                  <span className="text-sm capitalize">
                    {channel === "whatsapp" && "💬 WhatsApp"}
                    {channel === "email" && "📧 Email"}
                    {channel === "sms" && "📱 SMS"}
                    {channel === "telegram" && "🔔 Telegram"}
                  </span>
                </label>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* Footer */}
        <div className="flex gap-2 pt-4 border-t border-border/70">
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={editor.saving}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleSave}
            disabled={editor.saving}
            className="gap-2"
          >
            {editor.saving ? (
              <>
                <span className="animate-spin">⏳</span>
                Salvando...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Salvar oferta
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Preview Column */}
      <LivePreviewEngine state={editor.state} renderTime={editor.preview.renderTime} />
    </motion.div>
  );
}
