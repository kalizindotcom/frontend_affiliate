import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, X, Gift } from "lucide-react";
import { useState, useMemo } from "react";
import { useCouponManager, type CouponType } from "@/features/coupons/useCouponManager";

interface CouponPickerProps {
  selected?: CouponType | null;
  onChange: (coupon: CouponType | null) => void;
}

export function CouponPicker({ selected, onChange }: CouponPickerProps) {
  const { coupons, loading } = useCouponManager();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    return coupons.filter(
      (c) =>
        c.code.toLowerCase().includes(search.toLowerCase()) ||
        c.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()))
    );
  }, [coupons, search]);

  return (
    <div className="space-y-3">
      <Label className="text-xs font-semibold">Cupom (Opcional)</Label>

      {selected ? (
        <div className="rounded-lg border border-primary/30 bg-primary/10 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-mono font-bold text-primary">{selected.code}</div>
              <div className="text-xs text-muted-foreground mt-1">
                {selected.type === "percentage" && `${selected.value}% OFF`}
                {selected.type === "fixed" && `R$ ${selected.value}`}
                {selected.type === "conditional" && `Desconto Condicional`}
              </div>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onChange(null)}
              className="h-7 w-7 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {selected.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-2 border-t border-primary/20">
              {selected.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-[10px]">
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          <div className="text-[10px] text-muted-foreground pt-1">
            {selected.usageCount}/{selected.maxUses} utilizações
          </div>
        </div>
      ) : (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="w-full justify-start gap-2">
              <Gift className="h-4 w-4" />
              Selecionar cupom
            </Button>
          </DialogTrigger>

          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Selecionar Cupom</DialogTitle>
              <DialogDescription>
                Escolha um cupom para incluir nesta oferta
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por código ou tag..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              <ScrollArea className="h-[400px] border rounded-lg p-3 space-y-2">
                {loading ? (
                  <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                    Carregando cupons...
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                    Nenhum cupom encontrado
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filtered.map((coupon) => (
                      <button
                        key={coupon.id}
                        onClick={() => {
                          onChange(coupon);
                          setOpen(false);
                          setSearch("");
                        }}
                        className="w-full text-left p-3 rounded-lg border border-border/50 hover:bg-secondary/30 hover:border-primary/30 transition space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <div className="font-mono font-bold text-sm">
                            {coupon.code}
                          </div>
                          <Badge variant="secondary" className="text-[10px]">
                            {coupon.type === "percentage" && `${coupon.value}%`}
                            {coupon.type === "fixed" && `R$ ${coupon.value}`}
                            {coupon.type === "conditional" && "Condicional"}
                          </Badge>
                        </div>

                        {coupon.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {coupon.tags.slice(0, 2).map((tag) => (
                              <Badge key={tag} variant="outline" className="text-[9px]">
                                {tag}
                              </Badge>
                            ))}
                            {coupon.tags.length > 2 && (
                              <Badge variant="outline" className="text-[9px]">
                                +{coupon.tags.length - 2}
                              </Badge>
                            )}
                          </div>
                        )}

                        <div className="text-xs text-muted-foreground">
                          {coupon.usageCount}/{coupon.maxUses} utilizações • Taxa:{" "}
                          {(coupon.analytics.redemptionRate * 100).toFixed(1)}%
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
