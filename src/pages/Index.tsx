import { motion } from "framer-motion";
import { AlertTriangle, Clock3, Link2, RefreshCw, Send, XCircle } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useDashboardState } from "@/features/dashboard/dashboard-context";

function fmt(v: number) { return new Intl.NumberFormat("pt-BR").format(v || 0); }

function Tip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (<div className="rounded-xl border border-border bg-card p-3 text-xs shadow-xl"><div className="mb-1 text-muted-foreground">{label}</div>{payload.map((e: any) => <div key={e.name} style={{ color: e.color }} className="font-medium">{e.name}: {e.value}</div>)}</div>);
}

const a = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

export default function Index() {
  const { overview, filteredCaptured, filteredPending, alerts, loading } = useDashboardState();
  const stats = overview?.stats || {} as any;
  const runtime = overview?.runtime || {} as any;

  const hourly = Array.from({ length: 8 }, (_, i) => {
    const s = filteredCaptured.filter((x) => { const t = Number(x.updatedAt || x.createdAt || 0); return t && Math.floor((Date.now() - t) / 3600000) === 7 - i; });
    return { hour: `${7 - i}h`, captured: s.length, sent: s.filter((x) => String(x.status || "").toLowerCase() === "sent").length, failed: s.filter((x) => String(x.status || "").toLowerCase() === "error").length };
  });

  const kpis = [
    { label: "Capturados hoje", value: filteredCaptured.length, icon: Link2, color: "text-cyan-400", bg: "bg-cyan-500/10", trend: "live" },
    { label: "Enviados", value: Number(stats.offersSentCount || 0), icon: Send, color: "text-emerald-400", bg: "bg-emerald-500/10", trend: `${filteredCaptured.length ? Math.round((Number(stats.offersSentCount || 0) / Math.max(filteredCaptured.length, 1)) * 100) : 0}% taxa` },
    { label: "Pendentes", value: filteredPending.length, icon: Clock3, color: "text-amber-400", bg: "bg-amber-500/10", trend: `${filteredPending.filter((x) => x.automationError).length} com erro` },
    { label: "Erros", value: Number(stats.offersErrorCount || 0), icon: XCircle, color: "text-red-400", bg: "bg-red-500/10", trend: "review" },
  ];

  const feed = [...filteredCaptured].sort((a, b) => Number(b.updatedAt || b.createdAt || 0) - Number(a.updatedAt || a.createdAt || 0)).slice(0, 12);

  return (
    <DashboardLayout>
      <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.05 } } }} className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((k) => (
            <motion.div key={k.label} variants={a} className="rounded-2xl border border-border bg-card p-5 hover:border-primary/20 transition-all">
              <div className={`w-9 h-9 rounded-xl ${k.bg} flex items-center justify-center mb-3`}><k.icon className={`w-[18px] h-[18px] ${k.color}`} /></div>
              <div className={`text-3xl font-semibold font-mono ${k.color}`}>{fmt(k.value)}</div>
              <div className="text-sm text-muted-foreground mt-1">{k.label}</div>
              <div className="text-xs text-muted-foreground/70 mt-2 font-mono">{k.trend}</div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[2fr_1fr]">
          <motion.div variants={a} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div><div className="text-sm font-semibold">Pulso de captura e envio</div><div className="text-xs text-muted-foreground">Últimas 8 horas</div></div>
              <RefreshCw className={`w-4 h-4 text-primary ${loading ? "animate-spin" : ""}`} />
            </div>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={hourly}>
                <defs>
                  <linearGradient id="gC" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} /><stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} /></linearGradient>
                  <linearGradient id="gS" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.25} /><stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="hour" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<Tip />} />
                <Area dataKey="captured" stroke="hsl(var(--primary))" fill="url(#gC)" strokeWidth={2} name="Capturados" />
                <Area dataKey="sent" stroke="hsl(var(--success))" fill="url(#gS)" strokeWidth={2} name="Enviados" />
                <Area dataKey="failed" stroke="hsl(var(--destructive))" fill="transparent" strokeWidth={1.5} name="Erros" />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>

          <motion.div variants={a} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div><div className="text-sm font-semibold">Ações necessárias</div><div className="text-xs text-muted-foreground">{alerts.length} alertas</div></div>
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            </div>
            <div className="space-y-2 max-h-[280px] overflow-y-auto">
              {alerts.length ? alerts.slice(0, 6).map((al) => (
                <div key={al.id} className="rounded-xl bg-secondary/50 p-3">
                  <div className="flex items-start gap-2">
                    <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${al.severity === "critical" ? "bg-red-400" : al.severity === "warning" ? "bg-amber-400" : "bg-cyan-400"}`} />
                    <div><div className="text-xs font-medium">{al.title}</div><div className="text-[11px] text-muted-foreground mt-0.5">{al.description}</div></div>
                  </div>
                </div>
              )) : <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Tudo limpo.</div>}
            </div>
          </motion.div>
        </div>

        <motion.div variants={a} className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div><div className="text-sm font-semibold">Fila em tempo real</div><div className="text-xs text-muted-foreground">Últimos itens no pipeline</div></div>
            <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-mono"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />LIVE</div>
          </div>
          <div className="space-y-1 max-h-[340px] overflow-y-auto">
            {feed.length ? feed.map((item) => {
              const st = String(item.status || "").toLowerCase();
              const ico = st === "sent" ? "📤" : st === "error" || st === "manual_review" ? "❌" : st.includes("queue") ? "📨" : "📥";
              const sc = st === "sent" ? "text-emerald-400" : st === "error" ? "text-red-400" : "text-cyan-400";
              const t = Number(item.updatedAt || item.createdAt || 0);
              const m = t ? Math.floor((Date.now() - t) / 60000) : 0;
              const ts = m < 1 ? "agora" : m < 60 ? `${m}m` : `${Math.floor(m / 60)}h`;
              return (<div key={item.id} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-secondary/40 transition-colors"><span className="text-sm">{ico}</span><div className="flex-1 min-w-0"><div className="text-xs font-medium truncate">{item.title || "Oferta"}</div><div className="text-[11px] text-muted-foreground truncate">{typeof item.sourceGroupName === 'string' ? item.sourceGroupName : '—'} · <span className={sc}>{st || "captured"}</span></div></div><div className="text-[10px] text-muted-foreground font-mono flex-shrink-0">{ts}</div></div>);
            }) : <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Vazio.</div>}
          </div>
        </motion.div>

        <motion.div variants={a} className="rounded-2xl border border-border bg-card p-5">
          <div className="text-sm font-semibold mb-4">Saúde do sistema</div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {([["WhatsApp", runtime.connectionStatus === "connected" ? "conectado" : "offline", runtime.connectionStatus === "connected"], ["Pode enviar", overview?.health?.canSendMessages ? "sim" : "não", overview?.health?.canSendMessages], ["Store sync", overview?.health?.storeSynced ? "sim" : "não", overview?.health?.storeSynced], ["Grupos", `${stats.monitoredGroups || 0}/${stats.destinationGroups || 0}`, true], ["Heartbeat", runtime.lastHeartbeatAt ? new Date(runtime.lastHeartbeatAt).toLocaleTimeString("pt-BR") : "—", !!runtime.lastHeartbeatAt], ["Reconexões", stats.reconnectCount ?? 0, (stats.reconnectCount || 0) < 3]] as const).map(([l, v, ok]) => (
              <div key={String(l)} className="rounded-xl bg-secondary/50 p-3"><div className="text-[10px] uppercase tracking-wide text-muted-foreground">{l}</div><div className={`mt-1.5 text-sm font-medium ${ok ? "text-foreground" : "text-red-400"}`}>{String(v)}</div></div>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </DashboardLayout>
  );
}
