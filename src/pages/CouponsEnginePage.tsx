import { motion } from "framer-motion";
import { CouponManager } from "@/components/coupons/CouponManager";

export function CouponsEnginePage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="min-h-screen p-6 space-y-6"
    >
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Motor de Cupons</h1>
        <p className="text-muted-foreground mt-1">
          Gerencie cupons, acompanhe desempenho e integre com suas campanhas
        </p>
      </div>

      {/* Manager */}
      <CouponManager />
    </motion.div>
  );
}
