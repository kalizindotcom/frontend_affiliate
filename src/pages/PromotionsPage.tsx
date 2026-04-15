import { DashboardLayout } from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import { Wand2 } from "lucide-react";
import PromotionsCenter from "./PromotionsCenter";

export default function PromotionsPage() {
  return (
    <DashboardLayout title="Gerar Promoções">
      <div className="space-y-5 mesh-bg">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center animate-neon-breathe">
            <Wand2 className="w-6 h-6 neon-text" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Gerar Promoção</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Transforme links de produtos em promoções prontas para disparo.
            </p>
          </div>
        </motion.div>
        <PromotionsCenter initialTab="generate" allowedTabs={["generate", "history"]} />
      </div>
    </DashboardLayout>
  );
}
