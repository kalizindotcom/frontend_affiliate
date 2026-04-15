import { Badge } from "@/components/ui/badge";
import { TrendingUp, Users, DollarSign, Target } from "lucide-react";
import { motion } from "framer-motion";
import { type CouponType } from "@/features/coupons/useCouponManager";

interface CouponAnalyticsCardProps {
  coupon: CouponType;
}

export function CouponAnalyticsCard({ coupon }: CouponAnalyticsCardProps) {
  const usagePercentage = (coupon.usageCount / coupon.maxUses) * 100;
  const daysRemaining = Math.ceil((coupon.expiresAt - Date.now()) / (24 * 60 * 60 * 1000));
  const isExpiring = daysRemaining < 7;

  const metrics = [
    {
      icon: Users,
      label: "Taxa de Resgate",
      value: `${(coupon.analytics.redemptionRate * 100).toFixed(1)}%`,
      color: "text-blue-500",
    },
    {
      icon: DollarSign,
      label: "Receita Gerada",
      value: `R$ ${coupon.analytics.revenueGenerated.toFixed(0)}`,
      color: "text-green-500",
    },
    {
      icon: Target,
      label: "Utilizações",
      value: `${coupon.usageCount}/${coupon.maxUses}`,
      color: "text-purple-500",
    },
    {
      icon: TrendingUp,
      label: "Dias Restantes",
      value: daysRemaining > 0 ? `${daysRemaining}d` : "Expirado",
      color: isExpiring ? "text-red-500" : "text-emerald-500",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="neon-card p-6 space-y-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-mono font-bold text-lg">{coupon.code}</h3>
          <p className="text-xs text-muted-foreground mt-1">
            {coupon.type === "percentage" && `${coupon.value}% OFF`}
            {coupon.type === "fixed" && `R$ ${coupon.value}`}
            {coupon.type === "conditional" && "Desconto Condicional"}
          </p>
        </div>
        {coupon.expiresAt < Date.now() && (
          <Badge variant="destructive">Expirado</Badge>
        )}
      </div>

      {/* Usage Progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Utilizações</span>
          <span className="font-semibold">
            {coupon.usageCount}/{coupon.maxUses}
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
          <motion.div
            className="h-full bg-primary"
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(usagePercentage, 100)}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-3">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="bg-secondary/20 rounded-lg p-3 space-y-1">
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 ${metric.color}`} />
                <span className="text-[10px] text-muted-foreground">{metric.label}</span>
              </div>
              <div className="font-semibold text-sm">{metric.value}</div>
            </div>
          );
        })}
      </div>

      {/* Top Campaigns */}
      {coupon.analytics.topCampaigns.length > 0 && (
        <div className="border-t border-border/50 pt-3 space-y-2">
          <div className="text-xs font-semibold text-muted-foreground">
            Top Campanhas
          </div>
          <div className="space-y-1">
            {coupon.analytics.topCampaigns.slice(0, 3).map((campaign, idx) => (
              <div key={campaign} className="flex items-center justify-between text-xs">
                <span className="text-foreground/70">
                  {idx + 1}. {campaign}
                </span>
                <div className="h-1.5 w-16 rounded-full bg-secondary overflow-hidden">
                  <motion.div
                    className="h-full bg-primary"
                    initial={{ width: 0 }}
                    animate={{ width: `${100 - idx * 20}%` }}
                    transition={{ duration: 0.8, delay: idx * 0.1 }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tags */}
      {coupon.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-2 border-t border-border/50">
          {coupon.tags.map((tag) => (
            <Badge key={tag} variant="outline" className="text-[9px]">
              {tag}
            </Badge>
          ))}
        </div>
      )}
    </motion.div>
  );
}
