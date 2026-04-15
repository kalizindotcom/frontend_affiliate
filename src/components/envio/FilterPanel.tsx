import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ChevronDown,
  Search,
  Sliders,
  X,
  TrendingDown,
  Clock,
  Package,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export interface EnvioFilters {
  search: string;
  status: string[];
  platform: string[];
  priceMin?: number;
  priceMax?: number;
  hasOldPrice: "all" | "with" | "without";
  hasCoupon: "all" | "with" | "without";
  dateRange: "all" | "today" | "week" | "custom";
  source?: string;
}

interface FilterPanelProps {
  filters: EnvioFilters;
  onFiltersChange: (filters: EnvioFilters) => void;
  presetFilters?: { name: string; filters: EnvioFilters }[];
  onSavePreset?: (name: string) => void;
  selectedCount?: number;
  totalCount?: number;
}

const STATUS_OPTIONS = [
  { value: "captured", label: "Capturada", icon: "📦" },
  { value: "processing", label: "Processando", icon: "⚙️" },
  { value: "waiting_affiliate", label: "Aguardando link", icon: "🔗" },
  { value: "queued_send", label: "Na fila", icon: "⏳" },
  { value: "sent", label: "Enviada", icon: "✅" },
  { value: "failed", label: "Falha", icon: "❌" },
  { value: "manual_review", label: "Revisão manual", icon: "👁️" },
];

const PLATFORM_OPTIONS = [
  { value: "mercadolivre", label: "Mercado Livre", color: "bg-amber-500/20" },
  { value: "amazon", label: "Amazon", color: "bg-orange-500/20" },
  { value: "shopee", label: "Shopee", color: "bg-red-500/20" },
  { value: "unknown", label: "Desconhecido", color: "bg-gray-500/20" },
];

export function FilterPanel({
  filters,
  onFiltersChange,
  presetFilters = [],
  onSavePreset,
  selectedCount = 0,
  totalCount = 0,
}: FilterPanelProps) {
  const [showMore, setShowMore] = useState(false);
  const hasActiveFilters =
    filters.search ||
    filters.status.length > 0 ||
    filters.platform.length > 0 ||
    filters.hasOldPrice !== "all" ||
    filters.hasCoupon !== "all" ||
    filters.dateRange !== "all";

  const handleStatusToggle = (status: string) => {
    const next = filters.status.includes(status)
      ? filters.status.filter(s => s !== status)
      : [...filters.status, status];
    onFiltersChange({ ...filters, status: next });
  };

  const handlePlatformToggle = (platform: string) => {
    const next = filters.platform.includes(platform)
      ? filters.platform.filter(p => p !== platform)
      : [...filters.platform, platform];
    onFiltersChange({ ...filters, platform: next });
  };

  const handleClearAll = () => {
    onFiltersChange({
      search: "",
      status: [],
      platform: [],
      hasOldPrice: "all",
      hasCoupon: "all",
      dateRange: "all",
    });
  };

  return (
    <motion.aside
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="neon-card sticky top-6 h-fit overflow-hidden"
    >
      <div className="border-b border-border/70 bg-secondary/15 px-5 py-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Sliders className="h-4 w-4 text-primary" />
            Filtros
          </h3>
          {hasActiveFilters && (
            <button
              onClick={handleClearAll}
              className="text-[11px] text-primary hover:text-primary/80 font-medium"
            >
              Limpar
            </button>
          )}
        </div>

        {selectedCount > 0 && (
          <div className="rounded-lg bg-primary/10 border border-primary/20 px-3 py-2 text-xs text-primary font-medium">
            ✓ {selectedCount} selecionada{selectedCount > 1 ? "s" : ""}
          </div>
        )}
      </div>

      <div className="space-y-4 p-5 max-h-[72vh] overflow-y-auto">
        {/* Busca */}
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-2">
            Buscar por título
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              type="text"
              placeholder="Digite o título..."
              value={filters.search}
              onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
              className="pl-10 h-9 text-sm"
            />
          </div>
        </div>

        {/* Status */}
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-2 flex items-center gap-1">
            <Package className="h-3.5 w-3.5" />
            Status
          </label>
          <div className="space-y-1.5">
            {STATUS_OPTIONS.map((option) => (
              <label key={option.value} className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={filters.status.includes(option.value)}
                  onChange={() => handleStatusToggle(option.value)}
                  className="h-4 w-4 rounded accent-primary"
                />
                <span className="text-sm text-muted-foreground group-hover:text-foreground transition">
                  {option.icon} {option.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Platforms */}
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-2">
            Plataformas
          </label>
          <div className="grid grid-cols-2 gap-2">
            {PLATFORM_OPTIONS.map((option) => (
              <button
                key={option.value}
                onClick={() => handlePlatformToggle(option.value)}
                className={`relative rounded-lg px-3 py-2 text-xs font-medium transition border-2 ${
                  filters.platform.includes(option.value)
                    ? `border-primary/50 ${option.color} text-foreground`
                    : "border-border/50 bg-secondary/20 text-muted-foreground hover:border-primary/30"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Preço antigo */}
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-2 flex items-center gap-1">
            <TrendingDown className="h-3.5 w-3.5" />
            Preço original
          </label>
          <div className="flex gap-1">
            {(["all", "with", "without"] as const).map((value) => (
              <button
                key={value}
                onClick={() => onFiltersChange({ ...filters, hasOldPrice: value })}
                className={`flex-1 py-2 px-2 rounded-lg text-xs font-medium transition border-2 ${
                  filters.hasOldPrice === value
                    ? "border-primary/50 bg-primary/15 text-primary"
                    : "border-border/50 bg-secondary/20 text-muted-foreground hover:border-primary/30"
                }`}
              >
                {{
                  all: "Tudo",
                  with: "Com",
                  without: "Sem",
                }[value]}
              </button>
            ))}
          </div>
        </div>

        {/* Cupom */}
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-2 flex items-center gap-1">
            🎟️ Cupom
          </label>
          <div className="flex gap-1">
            {(["all", "with", "without"] as const).map((value) => (
              <button
                key={value}
                onClick={() => onFiltersChange({ ...filters, hasCoupon: value })}
                className={`flex-1 py-2 px-2 rounded-lg text-xs font-medium transition border-2 ${
                  filters.hasCoupon === value
                    ? "border-primary/50 bg-primary/15 text-primary"
                    : "border-border/50 bg-secondary/20 text-muted-foreground hover:border-primary/30"
                }`}
              >
                {{
                  all: "Tudo",
                  with: "Com",
                  without: "Sem",
                }[value]}
              </button>
            ))}
          </div>
        </div>

        {/* Data */}
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-2 flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            Capturada
          </label>
          <div className="space-y-1.5">
            {(["all", "today", "week"] as const).map((value) => (
              <label key={value} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="dateRange"
                  checked={filters.dateRange === value}
                  onChange={() => onFiltersChange({ ...filters, dateRange: value })}
                  className="h-4 w-4 accent-primary"
                />
                <span className="text-sm text-muted-foreground">
                  {{
                    all: "Qualquer período",
                    today: "Hoje",
                    week: "Esta semana",
                  }[value]}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Preset filters */}
        {presetFilters.length > 0 && (
          <div className="pt-4 border-t border-border/70">
            <label className="text-xs font-semibold text-muted-foreground block mb-2">
              Filtros salvos
            </label>
            <div className="space-y-2">
              {presetFilters.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => onFiltersChange(preset.filters)}
                  className="w-full text-left rounded-lg border border-border/50 bg-secondary/20 px-3 py-2 text-xs font-medium text-muted-foreground hover:border-primary/30 hover:text-foreground transition"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.aside>
  );
}
