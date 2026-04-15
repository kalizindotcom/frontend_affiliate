import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useRef, useState, useEffect } from "react";

type Tab = { key: string; label: string; icon?: React.ReactNode };

export function SubTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: Tab[];
  active: string;
  onChange: (key: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const activeEl = container.querySelector(`[data-tab-key="${active}"]`) as HTMLElement | null;
    if (!activeEl) return;
    setIndicator({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
    });
  }, [active, tabs]);

  return (
    <div className="mb-4 md:mb-6 overflow-x-auto">
      <div
        ref={containerRef}
        className="relative flex gap-0.5 bg-card/60 backdrop-blur-sm p-1 rounded-xl border border-border min-w-max w-fit"
      >
        {/* Animated indicator */}
        <motion.div
          className="absolute top-1 bottom-1 rounded-lg"
          style={{
            background: "linear-gradient(135deg, hsl(var(--neon-purple) / 0.9) 0%, hsl(var(--neon-purple) / 0.7) 100%)",
            boxShadow: "0 0 20px hsl(var(--neon-purple) / 0.3), 0 0 40px hsl(var(--neon-purple) / 0.1), inset 0 1px 0 rgba(255,255,255,0.15)",
          }}
          animate={{
            left: indicator.left,
            width: indicator.width,
          }}
          transition={{
            type: "spring",
            stiffness: 400,
            damping: 30,
          }}
        />

        {tabs.map((t) => (
          <button
            key={t.key}
            data-tab-key={t.key}
            onClick={() => onChange(t.key)}
            className={cn(
              "relative z-10 flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium transition-colors duration-200 whitespace-nowrap",
              active === t.key
                ? "text-white font-semibold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
