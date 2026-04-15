import { ArrowUpRight, GaugeCircle, Link2, PlugZap, Router, SatelliteDish, Webhook } from "lucide-react";

import type { ApiPanelSnapshot, PlatformVisualMeta } from "../types";
import { formatRelativeTimestamp } from "../utils";
import { AutomationSurface, InlineKeyValue, SectionHeader, StatusPill } from "./shared";

function routeTone(status: ApiPanelSnapshot["routeStatus"]) {
  switch (status) {
    case "online":
      return "success" as const;
    case "degraded":
      return "warning" as const;
    case "offline":
      return "error" as const;
    default:
      return "neutral" as const;
  }
}

function trackersTone(state: ApiPanelSnapshot["trackersIntegrationState"]) {
  switch (state) {
    case "prepared":
      return "success" as const;
    case "pending_final_hook":
      return "warning" as const;
    default:
      return "neutral" as const;
  }
}

export function PlatformApiPanel({
  api,
  platform,
}: {
  api: ApiPanelSnapshot;
  platform: PlatformVisualMeta;
}) {
  return (
    <AutomationSurface className="p-4 lg:p-5">
      <SectionHeader
        title="Platform API"
        description="Dedicated route health, request posture, and Trackers routing readiness for this marketplace."
        action={<StatusPill tone={routeTone(api.routeStatus)} label={api.routeStatus} className="capitalize" />}
      />

      <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="grid gap-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                <Router className="h-3.5 w-3.5" />
                Endpoint identity
              </div>
              <div className="text-sm font-medium text-foreground">{api.endpointName}</div>
              <div className="mt-1 font-mono text-xs text-muted-foreground">{api.method} {api.route}</div>
            </div>

            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
              <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                <PlugZap className="h-3.5 w-3.5" />
                Route posture
              </div>
              <div className="mb-1 flex items-center gap-2">
                <StatusPill tone={routeTone(api.routeStatus)} label={api.lastResponseStatus} />
              </div>
              <div className="text-xs text-muted-foreground">Last request {formatRelativeTimestamp(api.lastRequestAt)}</div>
            </div>
          </div>

          <AutomationSurface className="bg-white/[0.02] p-4">
            <SectionHeader title="Route telemetry" compact />
            <div>
              <InlineKeyValue label="Method" value={api.method} />
              <InlineKeyValue label="Route" value={api.route} mono valueClassName="max-w-[260px] truncate" />
              <InlineKeyValue label="Current status" value={api.routeStatus} valueClassName="capitalize" />
              <InlineKeyValue label="Last request" value={formatRelativeTimestamp(api.lastRequestAt)} />
              <InlineKeyValue label="Last response" value={api.lastResponseStatus} />
            </div>
          </AutomationSurface>
        </div>

        <div className="grid gap-4">
          <div className="rounded-2xl border border-primary/15 bg-primary/[0.08] p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-primary">
              <Webhook className="h-4 w-4" />
              Automatic routing from Trackers
            </div>
            <div className="mb-3 max-w-xl text-xs leading-6 text-primary/90">
              {api.trackersIntegrationLabel}. The final automatic capture trigger is intentionally scaffolded and ready for the backend hook.
            </div>
            <StatusPill tone={trackersTone(api.trackersIntegrationState)} label={api.trackersIntegrationState.replace(/_/g, " ")} className="capitalize" />
          </div>

          <AutomationSurface className="bg-white/[0.02] p-4">
            <SectionHeader title="Trigger placeholder" compact />
            <div className="rounded-2xl border border-white/8 bg-black/20 p-4">
              <div className="mb-2 flex items-center gap-2 text-sm text-foreground">
                <SatelliteDish className="h-4 w-4 text-primary" />
                Pending webhook / dispatcher hook
              </div>
              <div className="text-xs leading-6 text-muted-foreground">{api.triggerPlaceholder}</div>
            </div>
          </AutomationSurface>

          <AutomationSurface className="bg-white/[0.02] p-4">
            <SectionHeader title="Operator notes" compact />
            <div className="space-y-2 text-xs leading-6 text-muted-foreground">
              <div className="flex items-start gap-2">
                <GaugeCircle className="mt-0.5 h-3.5 w-3.5 text-primary" />
                Each platform keeps a fully isolated transformation route to avoid cookie leakage across marketplaces.
              </div>
              <div className="flex items-start gap-2">
                <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 text-primary" />
                Trackers will later forward the original {platform.name} URL directly into this route once the final backend hook is enabled.
              </div>
              <div className="flex items-start gap-2">
                <Link2 className="mt-0.5 h-3.5 w-3.5 text-primary" />
                The manual transformation panel already uses the same isolated platform logic, but without automatic routing.
              </div>
            </div>
          </AutomationSurface>
        </div>
      </div>
    </AutomationSurface>
  );
}
