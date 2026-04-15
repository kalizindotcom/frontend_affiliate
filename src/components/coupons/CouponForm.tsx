import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";
import { useCouponManager, type CouponType } from "@/features/coupons/useCouponManager";

interface CouponFormProps {
  coupon?: CouponType | null;
  onClose: () => void;
}

export function CouponForm({ coupon, onClose }: CouponFormProps) {
  const { saveCoupon, saving } = useCouponManager();
  const [formData, setFormData] = useState({
    code: coupon?.code || "",
    type: coupon?.type || ("percentage" as const),
    value: coupon?.value || 0,
    minPurchase: coupon?.minPurchase || undefined,
    maxUses: coupon?.maxUses || 100,
    expiresAt: coupon?.expiresAt || Date.now() + 30 * 24 * 60 * 60 * 1000,
    tags: coupon?.tags?.join(", ") || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const couponData: Partial<CouponType> = {
      ...(coupon && { id: coupon.id }),
      code: formData.code,
      type: formData.type,
      value: formData.value,
      minPurchase: formData.minPurchase,
      maxUses: formData.maxUses,
      expiresAt: formData.expiresAt,
      tags: formData.tags
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t),
    };

    await saveCoupon(couponData);
    onClose();
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{coupon ? "Editar Cupom" : "Novo Cupom"}</DialogTitle>
          <DialogDescription>
            {coupon ? "Atualize os detalhes do cupom" : "Crie um novo cupom para suas ofertas"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="code" className="text-xs font-semibold">
              Código
            </Label>
            <Input
              id="code"
              placeholder="Ex: SUMMER2025"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              disabled={!!coupon}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="type" className="text-xs font-semibold">
                Tipo
              </Label>
              <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v as any })}>
                <SelectTrigger id="type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentual (%)</SelectItem>
                  <SelectItem value="fixed">Valor Fixo (R$)</SelectItem>
                  <SelectItem value="conditional">Condicional</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="value" className="text-xs font-semibold">
                Valor
              </Label>
              <Input
                id="value"
                type="number"
                placeholder="0"
                value={formData.value}
                onChange={(e) => setFormData({ ...formData, value: parseFloat(e.target.value) })}
                step={formData.type === "percentage" ? "1" : "0.01"}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="minPurchase" className="text-xs font-semibold">
                Compra Mínima (R$)
              </Label>
              <Input
                id="minPurchase"
                type="number"
                placeholder="Opcional"
                value={formData.minPurchase || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    minPurchase: e.target.value ? parseFloat(e.target.value) : undefined,
                  })
                }
                step="0.01"
              />
            </div>

            <div>
              <Label htmlFor="maxUses" className="text-xs font-semibold">
                Máx. Utilizações
              </Label>
              <Input
                id="maxUses"
                type="number"
                placeholder="100"
                value={formData.maxUses}
                onChange={(e) => setFormData({ ...formData, maxUses: parseInt(e.target.value) })}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="expiresAt" className="text-xs font-semibold">
              Expira em
            </Label>
            <Input
              id="expiresAt"
              type="datetime-local"
              value={new Date(formData.expiresAt).toISOString().slice(0, 16)}
              onChange={(e) => setFormData({ ...formData, expiresAt: new Date(e.target.value).getTime() })}
            />
          </div>

          <div>
            <Label htmlFor="tags" className="text-xs font-semibold">
              Tags (separadas por vírgula)
            </Label>
            <Input
              id="tags"
              placeholder="Ex: summer, promocao, novo"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            />
          </div>

          <div className="flex gap-2 justify-end pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando..." : coupon ? "Atualizar" : "Criar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
