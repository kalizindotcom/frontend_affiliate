import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, Calendar, AlertCircle } from "lucide-react";
import { useState, useMemo } from "react";
import { useSyncedCoupons } from "@/features/coupons/useSyncedCoupons";

export function SyncedCouponsViewer() {
  const { coupons, loading, error } = useSyncedCoupons();
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return coupons.filter((c) =>
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.platform.toLowerCase().includes(search.toLowerCase())
    );
  }, [coupons, search]);

  const stats = {
    total: coupons.length,
    active: coupons.filter((c) => c.enabled).length,
    platforms: new Set(coupons.map((c) => c.platform)).size,
  };

  if (error && coupons.length === 0) {
    return (
      <div className="neon-card p-8">
        <div className="flex items-start gap-4 text-center">
          <AlertCircle className="h-6 w-6 text-destructive flex-shrink-0 mt-1" />
          <div className="flex-1">
            <h3 className="font-semibold text-destructive mb-1">Erro ao carregar cupons</h3>
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total de Cupons", value: stats.total },
          { label: "Ativos", value: stats.active },
          { label: "Plataformas", value: stats.platforms },
        ].map((stat) => (
          <div key={stat.label} className="neon-card p-4 space-y-1">
            <div className="text-xs text-muted-foreground">{stat.label}</div>
            <div className="text-2xl font-bold">{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="neon-card p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por código, nome ou plataforma..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* List */}
      <div className="neon-card p-4">
        {loading ? (
          <div className="py-12 text-center text-muted-foreground">
            Carregando cupons sincronizados...
          </div>
        ) : coupons.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground">
            Nenhum cupom sincronizado
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground">
            Nenhum cupom encontrado
          </div>
        ) : (
          <ScrollArea className="h-[600px]">
            <div className="space-y-2 pr-4">
              {filtered.map((coupon) => (
                <div
                  key={coupon.id}
                  className="rounded-lg border border-border/50 p-4 hover:bg-secondary/20 transition space-y-3"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="font-mono font-bold text-base">{coupon.code}</div>
                        {!coupon.enabled && (
                          <Badge variant="destructive" className="text-[10px]">
                            Desativado
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-sm mb-2">
                        <Badge variant="secondary">
                          {coupon.discountType === "fixed" && `R$ ${coupon.discountValue}`}
                          {coupon.discountType === "percent" && `${coupon.discountValue}% OFF`}
                          {coupon.discountType === "custom" && coupon.discountValue}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {coupon.platform}
                        </Badge>
                      </div>

                      {coupon.notes && (
                        <p className="text-sm text-muted-foreground">{coupon.notes}</p>
                      )}

                      {coupon.name && (
                        <p className="text-sm font-medium mt-2">{coupon.name}</p>
                      )}

                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-3">
                        <Calendar className="h-3 w-3" />
                        Criado em {new Date(coupon.createdAt).toLocaleDateString("pt-BR")}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>
    </div>
  );
}
