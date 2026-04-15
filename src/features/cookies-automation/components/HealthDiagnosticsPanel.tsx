import { Activity, AlertTriangle, CircleCheckBig, ShieldCheck, Sparkles, TimerReset, TriangleAlert } from "lucide-react";

import type { DiagnosticsSnapshot } from "../types";
import { formatRelativeTimestamp, formatRuntime } from "../utils";
import { AutomationSurface, SectionHeader, StatusPill } from "./shared";

function actionToneClass(tone: DiagnosticsSnapshot["recommendedActions"][number]["tone"]) {
  switch (tone) {
    case "success":
      return "border-emerald-500/20 bg-emerald-500/10";
    case "warning":
      return "border-amber-500/20 bg-amber-500/10";
    case "critical":
      return "border-destructive/20 bg-destructive/10";
    default:
      return "border-white/8 bg-white/[0.03]";
  }
}

function actionBadgeTone(tone: DiagnosticsSnapshot["recommendedActions"][number]["tone"]) {
  switch (tone) {
    case "success":
      return "success" as const;
    case "warning":
      return "warning" as const;
    case "critical":
      return "error" as const;
    default:
      return "neutral" as const;
  }
}

export function HealthDiagnosticsPanel({ diagnostics }: { diagnostics: DiagnosticsSnapshot }) {
  return (
    <AutomationSurface className="p-4 lg:p-5">
      <SectionHeader
        title="Health / diagnostics"
        description="Session integrity, transformation quality, and fast operator guidance for this isolated marketplace route."
        action={<StatusPill tone={diagnostics.successRate24h >= 90 ? "success" : diagnostics.successRate24h >= 75 ? "warning" : "error"} label={`${diagnostics.successRate24h}% success`} />}
      />

      <div className="grid gap-4 xl:grid-cols-[1.02fr_0.98fr]">
        <div className="grid gap-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5" />
                Session validity
              </div>
              <div className="text-sm font-medium text-foreground">{diagnostics.sessionValidityLabel}</div>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                <CircleCheckBig className="h-3.5 w-3.5" />
                Cookie integrity
              </div>
              <div className="text-sm font-medium text-foreground">{diagnostics.cookieIntegrityLabel}</div>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                <Activity className="h-3.5 w-3.5" />
                Last 24h success
              </div>
              <div className="text-sm font-medium text-foreground">{diagnostics.successRate24h}%</div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-2xl border border-white/8 bg-black/20 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                <Sparkles className="h-4 w-4 text-primary" />
                Last successful transformation
              </div>
              <div className="text-sm text-foreground">{formatRelativeTimestamp(diagnostics.lastSuccessfulTransformation)}</div>
            </div>
            <div className="rounded-2xl border border-white/8 bg-black/20 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                <TimerReset className="h-4 w-4 text-primary" />
                Average execution time
              </div>
              <div className="text-sm text-foreground">{formatRuntime(diagnostics.averageExecutionTimeMs)}</div>
            </div>
            <div className="rounded-2xl border border-white/8 bg-black/20 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                <AlertTriangle className="h-4 w-4 text-primary" />
                Error count · last 24h
              </div>
              <div className="text-sm text-foreground">{diagnostics.errorCount24h}</div>
            </div>
          </div>
        </div>

        <div className="grid gap-4">
          <AutomationSurface className="bg-white/[0.02] p-4">
            <SectionHeader title="Recommended actions" compact />
            <div className="space-y-3">
              {diagnostics.recommendedActions.length === 0 ? (
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-xs text-emerald-300">
                  No immediate operator action recommended.
                </div>
              ) : (
                diagnostics.recommendedActions.map((action) => (
                  <div key={action.title} className={`rounded-2xl border p-4 ${actionToneClass(action.tone)}`}>
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <div className="text-sm font-medium text-foreground">{action.title}</div>
                      <StatusPill tone={actionBadgeTone(action.tone)} label={action.tone} className="capitalize" />
                    </div>
                    <div className="text-xs leading-6 text-muted-foreground">{action.description}</div>
                  </div>
                ))
              )}
            </div>
          </AutomationSurface>

          <AutomationSurface className="bg-white/[0.02] p-4">
            <SectionHeader title="Diagnostic reading" compact />
            <div className="space-y-2 text-xs leading-6 text-muted-foreground">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 text-primary" />
                Session validity reflects whether the currently saved cookies can still open authenticated affiliate controls.
              </div>
              <div className="flex items-start gap-2">
                <Activity className="mt-0.5 h-3.5 w-3.5 text-primary" />
                Success rate and runtime expose whether the route is stable enough for the future Trackers integration hook.
              </div>
              <div className="flex items-start gap-2">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 text-primary" />
                Recommended actions are intentionally compact so the operator can react fast without scanning noisy telemetry.
              </div>
            </div>
          </AutomationSurface>
        </div>
      </div>
    </AutomationSurface>
  );
}
