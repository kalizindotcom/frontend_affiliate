import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Edit3, Send } from "lucide-react";
import { useState } from "react";
import { OfferEditor } from "@/components/offers/OfferEditor";
import { QuickSendBar } from "@/components/offers/QuickSendBar";

interface Offer {
  id: string;
  title: string;
  subtitle?: string;
  body: string;
  channels: string[];
  couponCode?: string;
  status: "draft" | "scheduled" | "sent" | "archived";
  media?: Array<{ id: string; type: string; url: string }>;
  createdAt: number;
  updatedAt: number;
}

export function OffersCenterPage() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [activeTab, setActiveTab] = useState("draft");

  const handleSaveOffer = async (offer: Offer) => {
    if (editingOffer) {
      setOffers(offers.map((o) => (o.id === offer.id ? offer : o)));
    } else {
      setOffers([...offers, { ...offer, id: `offer_${Date.now()}`, createdAt: Date.now(), updatedAt: Date.now() }]);
    }
    setShowEditor(false);
    setEditingOffer(null);
  };

  const handleDeleteOffer = (offerId: string) => {
    setOffers(offers.filter((o) => o.id !== offerId));
  };

  const handleDuplicateOffer = (offer: Offer) => {
    const newOffer: Offer = {
      ...offer,
      id: `offer_${Date.now()}`,
      title: `${offer.title} (Cópia)`,
      status: "draft" as const,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setOffers([...offers, newOffer]);
  };

  const filteredOffers = offers.filter((o) => o.status === activeTab);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Criar Ofertas</h2>
          <p className="text-muted-foreground mt-1">
            Crie e edite ofertas para enviar em múltiplos canais
          </p>
        </div>
        <Button
          size="lg"
          onClick={() => {
            setEditingOffer(null);
            setShowEditor(true);
          }}
          className="gap-2"
        >
          <Plus className="h-4 w-4" />
          Nova Oferta
        </Button>
      </div>

      {showEditor && (
        <OfferEditor
          offer={editingOffer}
          onSave={handleSaveOffer}
          onCancel={() => {
            setShowEditor(false);
            setEditingOffer(null);
          }}
        />
      )}

      {/* Tabs */}
      <div className="neon-card">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="p-6 space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="draft">
              Rascunhos ({offers.filter((o) => o.status === "draft").length})
            </TabsTrigger>
            <TabsTrigger value="scheduled">
              Agendadas ({offers.filter((o) => o.status === "scheduled").length})
            </TabsTrigger>
            <TabsTrigger value="sent">
              Enviadas ({offers.filter((o) => o.status === "sent").length})
            </TabsTrigger>
            <TabsTrigger value="archived">
              Arquivadas ({offers.filter((o) => o.status === "archived").length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="space-y-2">
            {filteredOffers.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                Nenhuma oferta nesta categoria
              </div>
            ) : (
              <div className="space-y-2">
                {filteredOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="rounded-lg border border-border/50 p-4 hover:bg-secondary/20 transition flex items-center justify-between gap-4"
                  >
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-base">{offer.title}</h3>
                      {offer.subtitle && (
                        <p className="text-sm text-muted-foreground truncate">
                          {offer.subtitle}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-2">
                        {offer.channels.map((ch) => (
                          <span key={ch} className="text-xs bg-secondary/50 rounded px-2 py-1">
                            {ch === "whatsapp" && "💬"}
                            {ch === "email" && "📧"}
                            {ch === "sms" && "📱"}
                            {ch === "telegram" && "🔔"}
                            {ch}
                          </span>
                        ))}
                        {offer.couponCode && (
                          <span className="text-xs bg-primary/20 text-primary rounded px-2 py-1">
                            🎟️ {offer.couponCode}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingOffer(offer);
                          setShowEditor(true);
                        }}
                        className="gap-2"
                      >
                        <Edit3 className="h-4 w-4" />
                        Editar
                      </Button>
                      {activeTab === "draft" && (
                        <Button
                          size="sm"
                          onClick={() => setSelectedOffer(offer)}
                          className="gap-2"
                        >
                          <Send className="h-4 w-4" />
                          Enviar
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Quick Send Bar */}
      {selectedOffer && (
        <QuickSendBar
          offerId={selectedOffer.id}
          title={selectedOffer.title}
          channelsCount={selectedOffer.channels.length}
          couponCode={selectedOffer.couponCode}
          onClose={() => setSelectedOffer(null)}
        />
      )}
    </div>
  );
}
