import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Eye, Download, Search, Star, TrendingUp } from "lucide-react";
import { useState } from "react";

export interface TemplateLibraryItem {
  id: string;
  name: string;
  category: string;
  author?: string;
  downloads?: number;
  rating?: number;
  description: string;
  preview: string;
  tags?: string[];
}

const FEATURED_TEMPLATES: TemplateLibraryItem[] = [
  {
    id: "lib_ml_promo",
    name: "Promoção Mercado Livre Premium",
    category: "Ofertas",
    author: "HypeOfertas Team",
    downloads: 342,
    rating: 4.8,
    description: "Template premium para ofertas do Mercado Livre com destaque visual",
    preview: "🔥 {title}\n\n{subtitle}\n\nDe {oldPrice}\nPor {newPrice}\n\n🎟️ {coupon}\n\n👉 {link}",
    tags: ["mercadolivre", "destaque", "promo"],
  },
  {
    id: "lib_shopee_flash",
    name: "Flash Sale Shopee",
    category: "Ofertas",
    author: "Community",
    downloads: 219,
    rating: 4.6,
    description: "Para ofertas relâmpago do Shopee com urgência",
    preview: "⚡ FLASH SALE\n\n{title}\n{newPrice}\n\n⏰ Corre! {coupon}\n\n{link}",
    tags: ["shopee", "flash", "urgente"],
  },
  {
    id: "lib_coupon_rain",
    name: "Chuva de Cupons",
    category: "Cupons",
    author: "HypeOfertas Team",
    downloads: 487,
    rating: 4.9,
    description: "Perfeito para campanhas de múltiplos cupons",
    preview: "🎁 {title}\n\nCupom: {coupon}\n{discount}\n\n✅ {link}\n\n{announce_footer}",
    tags: ["cupom", "campanha", "desconto"],
  },
  {
    id: "lib_amazon_featured",
    name: "Amazon Featured Deal",
    category: "Ofertas",
    downloads: 156,
    rating: 4.7,
    description: "Estilo Amazon com foco em conversão",
    preview: "💎 {title}\n\nPreço: {newPrice}\nEconomize: {oldPrice}\n\n👉 {link}",
    tags: ["amazon", "destaque", "premium"],
  },
];

interface TemplateLibraryProps {
  onImport: (template: TemplateLibraryItem) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function TemplateLibrary({ onImport, isOpen, onClose }: TemplateLibraryProps) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const filtered = FEATURED_TEMPLATES.filter((t) => {
    if (search && !t.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (selectedCategory && t.category !== selectedCategory) return false;
    return true;
  });

  const preview = FEATURED_TEMPLATES.find((t) => t.id === previewId);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-4xl max-h-[90vh] rounded-2xl border border-border/70 bg-card overflow-hidden shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="border-b border-border/70 bg-secondary/20 px-6 py-4">
          <h2 className="text-xl font-semibold mb-3">Biblioteca de Templates</h2>
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                placeholder="Buscar templates..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-border/50 bg-background text-sm"
              />
            </div>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-border/50 hover:bg-secondary/20 text-sm font-medium transition"
            >
              Fechar
            </button>
          </div>
        </div>

        {/* Categories */}
        <div className="border-b border-border/70 bg-secondary/10 px-6 py-3 flex gap-2 overflow-x-auto">
          {["Todas", "Ofertas", "Cupons"].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat === "Todas" ? null : cat)}
              className={cn(
                "px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition",
                (cat === "Todas" && !selectedCategory) || selectedCategory === cat
                  ? "bg-primary/20 text-primary border border-primary/30"
                  : "bg-secondary/30 text-muted-foreground hover:text-foreground border border-border/50"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Content Grid */}
        <div className="flex-1 overflow-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
            {filtered.map((template) => (
              <motion.div
                key={template.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg border border-border/50 bg-secondary/20 hover:border-primary/30 transition overflow-hidden flex flex-col"
              >
                <div className="flex-1 p-4 border-b border-border/50">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1">
                      <h3 className="font-semibold text-sm">{template.name}</h3>
                      {template.author && (
                        <p className="text-xs text-muted-foreground">{template.author}</p>
                      )}
                    </div>
                    {template.rating && (
                      <div className="flex items-center gap-1 text-xs font-medium">
                        <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                        {template.rating}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">{template.description}</p>

                  {template.tags && (
                    <div className="flex flex-wrap gap-1">
                      {template.tags.slice(0, 2).map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-[9px]">
                          {tag}
                        </Badge>
                      ))}
                      {template.tags.length > 2 && (
                        <Badge variant="secondary" className="text-[9px]">
                          +{template.tags.length - 2}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>

                {template.downloads && (
                  <div className="px-4 py-2 bg-secondary/30 text-xs text-muted-foreground flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    {template.downloads} downloads
                  </div>
                )}

                <div className="flex gap-2 p-4">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setPreviewId(template.id)}
                  >
                    <Eye className="h-3.5 w-3.5 mr-1" />
                    Ver
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => onImport(template)}
                  >
                    <Download className="h-3.5 w-3.5 mr-1" />
                    Importar
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Preview Panel */}
        {preview && (
          <div className="border-t border-border/70 bg-secondary/20 p-6">
            <div className="max-w-2xl">
              <div className="text-sm font-semibold mb-3">Preview: {preview.name}</div>
              <pre className="text-xs bg-background rounded-lg border border-border/50 p-4 overflow-auto max-h-[200px] text-foreground/80 whitespace-pre-wrap break-words">
                {preview.preview}
              </pre>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

import { cn } from "@/lib/utils";
