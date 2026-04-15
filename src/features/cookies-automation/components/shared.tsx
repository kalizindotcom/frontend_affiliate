import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, LoaderCircle, LucideIcon, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { HealthTone } from "../types";

const toneStyles: Record<HealthTone, string> = {
  neutral: "border-border/70 bg-muted/25 text-muted-foreground",
  success: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
  warning: "border-amber-500/20 bg-amber-500/10 text-amber-300",
  error: "border-destructive/25 bg-destructive/10 text-destructive",
  info: "border-primary/25 bg-primary/10 text-primary",
};

const toneIconMap: Record<HealthTone, LucideIcon> = {
  neutral: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  info: LoaderCircle,
};

export function AutomationSurface({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "glass-panel relative overflow-hidden rounded-2xl border border-white/5 bg-card/45 p-4 shadow-[0_12px_50px_rgba(0,0,0,0.35)] backdrop-blur-xl",
        className
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  action,
  compact = false,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4", compact ? "mb-3" : "mb-4")}>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold tracking-tight text-foreground">{title}</h3>
        </div>
        {description ? <p className="text-xs leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function StatusPill({
  tone,
  label,
  className,
}: {
  tone: HealthTone;
  label: string;
  className?: string;
}) {
  const Icon = toneIconMap[tone];
  return (
    <Badge
      variant="outline"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-[0.01em]",
        toneStyles[tone],
        className
      )}
    >
      <Icon className={cn("h-3.5 w-3.5", tone === "info" && "animate-spin")} />
      {label}
    </Badge>
  );
}

export function MetricStat({
  label,
  value,
  hint,
  tone = "neutral",
  icon: Icon,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: HealthTone;
  icon?: LucideIcon;
}) {
  return (
    <AutomationSurface className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
          <div className="text-xl font-semibold tracking-tight text-foreground">{value}</div>
          {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        {Icon ? (
          <div className={cn("rounded-xl border p-2.5", toneStyles[tone])}>
            <Icon className="h-4 w-4" />
          </div>
        ) : null}
      </div>
    </AutomationSurface>
  );
}

export function InlineKeyValue({
  label,
  value,
  mono = false,
  valueClassName,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/5 py-2.5 last:border-b-0 last:pb-0 first:pt-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={cn("text-right text-xs text-foreground", mono && "font-mono", valueClassName)}>{value}</span>
    </div>
  );
}

export function CompactActionBar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("flex flex-wrap items-center gap-2", className)}>{children}</div>;
}

export function SecondaryGhostButton({
  children,
  className,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      variant="outline"
      className={cn(
        "h-9 rounded-xl border-white/10 bg-white/[0.03] text-foreground hover:border-primary/30 hover:bg-primary/10 hover:text-primary",
        className
      )}
      {...props}
    >
      {children}
    </Button>
  );
}
