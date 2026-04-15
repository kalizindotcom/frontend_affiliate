import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, Trash2, Copy, Plus, TrendingUp } from "lucide-react";
import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { useCouponManager, type CouponType } from "@/features/coupons/useCouponManager";
import { CouponForm } from "./CouponForm";

export function CouponManager() {
  const { coupons, loading, deleteCoupon, duplicateCoupon } = useCouponManager();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "percentage" | "fixed" | "conditional">("all");
  const [showForm, setShowForm] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CouponType | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return coupons.filter((c) => {
      const matchesSearch =
        c.code.toLowerCase().includes(search.toLowerCase()) ||
        c.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()));
      const matchesType = typeFilter === "all" || c.type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [coupons, search, typeFilter]);

  const stats = useMemo(() => {
    const total = coupons.length;
    const active = coupons.filter((c) => c.expiresAt > Date.now()).length;
    const totalRevenue = coupons.reduce((sum, c) => sum + c.analytics.revenueGenerated, 0);
    const avgRedemption =
      coupons.length > 0
        ? (coupons.reduce((sum, c) => sum + c.analytics.redemptionRate, 0) / coupons.length) * 100
        : 0;

    return { total, active, totalRevenue, avgRedemption };
  }, [coupons]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Total de Cupons", value: stats.total },
          { label: "Ativos", value: stats.active },
          { label: "Receita Gerada", value: `R$ ${stats.totalRevenue.toFixed(0)}` },
          { label: "Taxa Média de Resgate", value: `${stats.avgRedemption.toFixed(1)}%` },
        ].map((stat) => (
          <div key={stat.label} className="neon-card p-4 space-y-1">
            <div className="text-xs text-muted-foreground">{stat.label}</div>
            <div className="text-2xl font-bold">{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="neon-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm">Cupons</h3>
          <Button
            size="sm"
            onClick={() => {
              setEditingCoupon(null);
              setShowForm(true);
            }}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            Novo Cupom
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por código ou tag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as any)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os tipos</SelectItem>
              <SelectItem value="percentage">Percentual</SelectItem>
              <SelectItem value="fixed">Valor Fixo</SelectItem>
              <SelectItem value="conditional">Condicional</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* List */}
      <div className="neon-card p-4">
        {loading ? (
          <div className="py-12 text-center text-muted-foreground">
            Carregando cupons...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground">
            Nenhum cupom encontrado
          </div>
        ) : (
          <ScrollArea className="h-[600px]">
            <div className="space-y-2 pr-4">
              {filtered.map((coupon) => {
                const isExpired = coupon.expiresAt < Date.now();
                const isExhausted = coupon.usageCount >= coupon.maxUses;

                return (
                  <div
                    key={coupon.id}
                    className="rounded-lg border border-border/50 p-4 hover:bg-secondary/20 transition space-y-3"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="font-mono font-bold text-base">{coupon.code}</div>
                          {isExpired && (
                            <Badge variant="destructive" className="text-[10px]">
                              Expirado
                            </Badge>
                          )}
                          {isExhausted && (
                            <Badge variant="outline" className="text-[10px]">
                              Esgotado
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-sm mb-2">
                          <Badge variant="secondary">
                            {coupon.type === "percentage" && `${coupon.value}% OFF`}
                            {coupon.type === "fixed" && `R$ ${coupon.value}`}
                            {coupon.type === "conditional" && "Condicional"}
                          </Badge>
                          {coupon.minPurchase && (
                            <span className="text-xs text-muted-foreground">
                              Mín: R$ {coupon.minPurchase}
                            </span>
                          )}
                        </div>

                        {coupon.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-2">
                            {coupon.tags.map((tag) => (
                              <Badge key={tag} variant="outline" className="text-[9px]">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        )}

                        <div className="grid grid-cols-3 gap-3 text-xs text-muted-foreground">
                          <div>
                            Utilizações: <span className="font-semibold text-foreground">{coupon.usageCount}/{coupon.maxUses}</span>
                          </div>
                          <div>
                            Taxa: <span className="font-semibold text-foreground">{(coupon.analytics.redemptionRate * 100).toFixed(1)}%</span>
                          </div>
                          <div>
                            Receita: <span className="font-semibold text-foreground">R$ {coupon.analytics.revenueGenerated.toFixed(0)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => duplicateCoupon(coupon)}
                          className="h-8 w-8 p-0"
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingCoupon(coupon)}
                          className="h-8 px-2"
                        >
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => setDeleteConfirm(coupon.id)}
                          className="h-8 w-8 p-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {coupon.analytics.topCampaigns.length > 0 && (
                      <div className="border-t border-border/50 pt-2 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1 mb-1">
                          <TrendingUp className="h-3 w-3" />
                          Top Campanhas
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {coupon.analytics.topCampaigns.slice(0, 3).map((campaign) => (
                            <Badge key={campaign} variant="secondary" className="text-[9px]">
                              {campaign}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <CouponForm
          coupon={editingCoupon}
          onClose={() => {
            setShowForm(false);
            setEditingCoupon(null);
          }}
        />
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <AlertDialog open onOpenChange={() => setDeleteConfirm(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Deletar Cupom?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta ação não pode ser desfeita. O cupom será removido permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex gap-2 justify-end">
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  deleteCoupon(deleteConfirm);
                  setDeleteConfirm(null);
                }}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Deletar
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </motion.div>
  );
}
