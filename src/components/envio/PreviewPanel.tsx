import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { WhatsAppPreview } from "@/features/manual-center/WhatsAppPreview";
import { TemplateItem } from "@/features/manual-center/shared";
import { cn } from "@/lib/utils";
import { ChevronDown, Code, Copy, Edit, Eye, Loader2, X, Users, Send, PenLine } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import type { CapturedOfferData } from "./OfferCard";
import type { DestinationGroup } from "@/features/manual-center/shared";

interface PreviewPanelProps {
  offer: CapturedOfferData | null;
  template: TemplateItem | null;
  templates: TemplateItem[];
  groups: DestinationGroup[];
  selectedGroups: string[];
  onGroupsChange: (groups: string[]) => void;
  onTemplateChange: (templateId: string) => void;
  onEditTemplate?: () => void;
  renderedMessage?: string;
  isLoading?: boolean;
  onClose?: () => void;
  onSend: (overrideMessage?: string) => void;
  sending?: boolean;
}

type PanelTab = "preview" | "freeEdit" | "groups";

export function PreviewPanel({
  offer,
  template,
  templates,
  groups,
  selectedGroups,
  onGroupsChange,
  onTemplateChange,
  onEditTemplate,
  renderedMessage = "",
  isLoading = false,
  onClose,
  onSend,
  sending = false,
}: PreviewPanelProps) {
  const [previewMode, setPreviewMode] = useState<"visual" | "text">("visual");
  const [showTemplateList, setShowTemplateList] = useState(false);
  const [activeTab, setActiveTab] = useState<PanelTab>("preview");
  const [freeMessage, setFreeMessage] = useState("");

  const toggleGroup = (groupId: string) => {
    if (selectedGroups.includes(groupId)) {
      onGroupsChange(selectedGroups.filter((g) => g !== groupId));
    } else {
      onGroupsChange([...selectedGroups, groupId]);
    }
  };

  const toggleAllGroups = () => {
    if (selectedGroups.length === groups.length) {
      onGroupsChange([]);
    } else {
      onGroupsChange(groups.map((g) => g.groupId || g.id));
    }
  };

  const panelTabs = [
    { id: "preview" as const, label: "Preview", icon: Eye },
    { id: "freeEdit" as const, label: "Editar Livre", icon: PenLine },
    { id: "groups" as const, label: `Grupos (${selectedGroups.length}/${groups.length})`, icon: Users },
  ];

  if (!offer) {
    return (
      <motion.aside
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="neon-card sticky top-6 h-fit overflow-hidden"
      >
        {/* Tab bar even when empty */}
        <div className="border-b border-border/70 bg-secondary/10 px-3 py-2 flex gap-1">
          {panelTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition",
                  activeTab === tab.id
                    ? "bg-primary/20 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "preview" && (
          <div className="p-6 text-center">
            <div className="text-muted-foreground">
              <Eye className="h-12 w-12 mx-auto mb-3 opacity-40" />
              <p className="text-sm font-medium">Selecione uma oferta para pré-visualizar</p>
              <p className="text-xs mt-1 opacity-60">
                Clique em qualquer oferta da lista para ver a mensagem renderizada
              </p>
            </div>
          </div>
        )}

        {activeTab === "freeEdit" && (
          <div className="p-5 space-y-4">
            <div>
              <Label className="text-xs font-semibold text-muted-foreground block mb-2">
                MENSAGEM LIVRE
              </Label>
              <Textarea
                placeholder="Digite uma mensagem personalizada para enviar diretamente sem template..."
                value={freeMessage}
                onChange={(e) => setFreeMessage(e.target.value)}
                className="min-h-[200px] font-mono text-sm resize-none"
              />
              <div className="text-xs text-muted-foreground mt-2 text-right">
                {freeMessage.length} caracteres
              </div>
            </div>

            <WhatsAppPreview
              title="Preview Livre"
              meta="sem template"
              text={freeMessage || "Sua mensagem aparecerá aqui..."}
              mode={previewMode}
              accent="purple"
              compact
            />

            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{selectedGroups.length} grupo(s) selecionado(s)</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(freeMessage);
                }}
                disabled={!freeMessage}
              >
                <Copy className="h-3.5 w-3.5 mr-1.5" />
                Copiar
              </Button>
            </div>

            <Button
              className="w-full gap-2"
              onClick={() => onSend(freeMessage)}
              disabled={!freeMessage || selectedGroups.length === 0 || sending}
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Enviar mensagem livre
            </Button>
          </div>
        )}

        {activeTab === "groups" && (
          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-muted-foreground">
                GRUPOS DE DESTINO
              </Label>
              <button
                onClick={toggleAllGroups}
                className="text-xs text-primary hover:underline"
              >
                {selectedGroups.length === groups.length ? "Desmarcar todos" : "Marcar todos"}
              </button>
            </div>
            <div className="space-y-1 max-h-[400px] overflow-y-auto">
              {groups.map((g) => {
                const gid = g.groupId || g.id;
                const isSelected = selectedGroups.includes(gid);
                return (
                  <button
                    key={gid}
                    onClick={() => toggleGroup(gid)}
                    className={cn(
                      "w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition border",
                      isSelected
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-border/30 bg-secondary/10 text-muted-foreground hover:bg-secondary/20"
                    )}
                  >
                    <div className={cn(
                      "h-3.5 w-3.5 rounded-sm border-2 flex-shrink-0 transition",
                      isSelected ? "bg-primary border-primary" : "border-muted-foreground/50"
                    )} />
                    <span className="truncate">{g.name || gid}</span>
                  </button>
                );
              })}
              {groups.length === 0 && (
                <div className="text-center py-6 text-xs text-muted-foreground">
                  Nenhum grupo disponível
                </div>
              )}
            </div>
          </div>
        )}
      </motion.aside>
    );
  }

  return (
    <motion.aside
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="neon-card sticky top-6 h-fit overflow-hidden"
    >
      {/* Tab Bar */}
      <div className="border-b border-border/70 bg-secondary/10 px-3 py-2 flex items-center justify-between gap-1">
        <div className="flex gap-1">
          {panelTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition",
                  activeTab === tab.id
                    ? "bg-primary/20 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 hover:bg-primary/20 rounded-lg transition ml-auto">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="max-h-[80vh] overflow-y-auto">
        {/* === PREVIEW TAB === */}
        {activeTab === "preview" && (
          <div className="space-y-4 px-5 py-4">
            {/* Oferta Info */}
            <div className="rounded-lg border border-border/50 bg-secondary/20 p-4">
              <div className="text-xs font-semibold text-muted-foreground mb-2">OFERTA SELECIONADA</div>
              <h4 className="text-sm font-semibold text-foreground line-clamp-2 mb-2">{offer.title}</h4>
              {offer.subtitle && (
                <p className="text-xs text-muted-foreground mb-2 line-clamp-1">{offer.subtitle}</p>
              )}
              {(offer.oldPrice || offer.newPrice) && (
                <div className="flex items-center gap-2 mb-2">
                  {offer.oldPrice && (
                    <span className="text-xs text-muted-foreground line-through">{offer.oldPrice}</span>
                  )}
                  {offer.newPrice && (
                    <span className="text-sm font-semibold text-emerald-400">{offer.newPrice}</span>
                  )}
                </div>
              )}
              <div className="flex gap-2 flex-wrap">
                <Badge variant="secondary" className="text-[10px]">{offer.platform}</Badge>
                <Badge className="text-[10px]">{offer.status}</Badge>
              </div>
            </div>

            {/* Template Selector */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-2">TEMPLATE</label>
              <div className="relative">
                <button
                  onClick={() => setShowTemplateList(!showTemplateList)}
                  className="w-full flex items-center justify-between gap-2 rounded-lg border border-border/50 bg-secondary/30 hover:border-primary/30 px-3 py-2.5 text-sm font-medium text-foreground transition"
                >
                  <span className="truncate">{template?.name || "Selecione um template..."}</span>
                  <ChevronDown className={cn("h-4 w-4 transition-transform", showTemplateList && "rotate-180")} />
                </button>

                <AnimatePresence>
                  {showTemplateList && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute top-full left-0 right-0 z-50 mt-1 rounded-lg border border-border/70 bg-card/95 backdrop-blur-sm shadow-lg overflow-hidden"
                    >
                      <div className="max-h-[200px] overflow-y-auto">
                        {templates.length === 0 ? (
                          <div className="p-3 text-xs text-muted-foreground text-center">Nenhum template disponível</div>
                        ) : (
                          templates.map((t) => (
                            <button
                              key={t.id}
                              onClick={() => {
                                onTemplateChange(t.id);
                                setShowTemplateList(false);
                              }}
                              className={cn(
                                "w-full text-left px-4 py-2.5 text-sm border-b border-border/30 last:border-b-0 transition",
                                template?.id === t.id
                                  ? "bg-primary/20 text-primary font-medium"
                                  : "hover:bg-secondary/40 text-foreground"
                              )}
                            >
                              <div className="font-medium text-sm">{t.name}</div>
                              <div className="text-[11px] text-muted-foreground">
                                {t.kind === "offer" ? "📦 Oferta" : "🎟️ Cupom"} • {new Date(t.updatedAt).toLocaleDateString("pt-BR")}
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {template && onEditTemplate && (
                <button
                  onClick={onEditTemplate}
                  className="mt-2 w-full flex items-center justify-center gap-2 rounded-lg border border-primary/20 bg-primary/10 hover:bg-primary/15 px-3 py-2 text-xs font-medium text-primary transition"
                >
                  <Edit className="h-3.5 w-3.5" />
                  Editar template
                </button>
              )}
            </div>

            {/* Preview Tabs */}
            <div className="flex gap-1 rounded-lg border border-border/50 bg-secondary/20 p-1">
              {(["visual", "text"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setPreviewMode(mode)}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-medium transition",
                    previewMode === mode ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {mode === "visual" ? <Eye className="h-3.5 w-3.5" /> : <Code className="h-3.5 w-3.5" />}
                  {mode === "visual" ? "WhatsApp" : "Código"}
                </button>
              ))}
            </div>

            {isLoading ? (
              <div className="rounded-lg border border-border/50 bg-secondary/20 p-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Renderizando...
              </div>
            ) : (
              <WhatsAppPreview
                title={`Oferta: ${offer.title.slice(0, 40)}`}
                meta={template?.name || "template"}
                text={renderedMessage || "Selecione um template para visualizar a mensagem..."}
                mediaDataUrl={template?.mediaDataUrl || undefined}
                mediaMime={template?.mediaMime || undefined}
                mode={previewMode}
                accent="purple"
                compact
              />
            )}

            {renderedMessage && (
              <>
                <div className="flex items-center justify-between text-xs text-muted-foreground rounded-lg bg-secondary/20 p-3">
                  <span>Caracteres: <strong>{renderedMessage.length}</strong></span>
                  <span>Linhas: <strong>{renderedMessage.split("\n").length}</strong></span>
                </div>
                <Button
                  onClick={() => navigator.clipboard.writeText(renderedMessage)}
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copiar mensagem
                </Button>
              </>
            )}
          </div>
        )}

        {/* === EDITOR LIVRE TAB === */}
        {activeTab === "freeEdit" && (
          <div className="p-5 space-y-4">
            <div>
              <Label className="text-xs font-semibold text-muted-foreground block mb-1">
                MENSAGEM PERSONALIZADA
              </Label>
              <p className="text-xs text-muted-foreground mb-3">
                Escreva ou edite a mensagem diretamente. Substitui o template ao enviar.
              </p>
              <Textarea
                placeholder="Ex: 🔥 Oferta imperdível! Produto X com 50% OFF. Aproveite enquanto durar..."
                value={freeMessage || renderedMessage}
                onChange={(e) => setFreeMessage(e.target.value)}
                className="min-h-[220px] font-mono text-sm resize-none"
              />
              <div className="text-xs text-muted-foreground mt-2 text-right">
                {(freeMessage || renderedMessage).length} caracteres
              </div>
            </div>

            {(freeMessage || renderedMessage) && (
              <WhatsAppPreview
                title="Preview Edição Livre"
                meta="mensagem customizada"
                text={freeMessage || renderedMessage}
                mode="visual"
                accent="purple"
                compact
              />
            )}

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigator.clipboard.writeText(freeMessage || renderedMessage)}
                disabled={!freeMessage && !renderedMessage}
                className="flex-1"
              >
                <Copy className="h-3.5 w-3.5 mr-1.5" />
                Copiar
              </Button>
              {renderedMessage && !freeMessage && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFreeMessage(renderedMessage)}
                  className="flex-1"
                >
                  <PenLine className="h-3.5 w-3.5 mr-1.5" />
                  Carregar template
                </Button>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{selectedGroups.length} grupo(s) selecionado(s)</span>
            </div>

            <Button
              className="w-full gap-2"
              onClick={() => onSend(freeMessage || undefined)}
              disabled={selectedGroups.length === 0 || sending}
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Enviar {freeMessage ? "edição livre" : "mensagem renderizada"}
            </Button>
          </div>
        )}

        {/* === GRUPOS TAB === */}
        {activeTab === "groups" && (
          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-muted-foreground">GRUPOS DE DESTINO</Label>
              <button onClick={toggleAllGroups} className="text-xs text-primary hover:underline">
                {selectedGroups.length === groups.length ? "Desmarcar todos" : "Marcar todos"}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              {selectedGroups.length === 0
                ? "Nenhum grupo selecionado"
                : `${selectedGroups.length} de ${groups.length} grupos serão notificados`}
            </p>
            <div className="space-y-1 max-h-[380px] overflow-y-auto">
              {groups.map((g) => {
                const gid = g.groupId || g.id;
                const isSelected = selectedGroups.includes(gid);
                return (
                  <button
                    key={gid}
                    onClick={() => toggleGroup(gid)}
                    className={cn(
                      "w-full text-left flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm transition border",
                      isSelected
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-border/30 bg-secondary/10 text-muted-foreground hover:bg-secondary/20"
                    )}
                  >
                    <div className={cn(
                      "h-4 w-4 rounded-sm border-2 flex-shrink-0 transition flex items-center justify-center",
                      isSelected ? "bg-primary border-primary" : "border-muted-foreground/50"
                    )}>
                      {isSelected && <span className="text-white text-[10px] font-bold">✓</span>}
                    </div>
                    <span className="truncate flex-1">{g.name || gid}</span>
                  </button>
                );
              })}
              {groups.length === 0 && (
                <div className="text-center py-8 text-xs text-muted-foreground">Nenhum grupo disponível</div>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.aside>
  );
}
