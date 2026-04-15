import { motion } from "framer-motion";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useDashboardState } from "@/features/dashboard/dashboard-context";

function fmt(v: number) { return new Intl.NumberFormat("pt-BR").format(v || 0); }
function Tip({ active, payload, label }: any) { if (!active||!payload?.length) return null; return <div className="rounded-xl border border-border bg-card p-3 text-xs shadow-xl"><div className="mb-1 text-muted-foreground">{label}</div>{payload.map((e:any)=><div key={e.name} style={{color:e.color}} className="font-medium">{e.name}: {e.value}</div>)}</div>; }

export default function AnalyticsPage() {
  const { filteredCaptured, filteredPending } = useDashboardState();

  const daySeries = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6-i));
    const key = d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"});
    const list = filteredCaptured.filter(x => { const s=Number(x.updatedAt||x.createdAt||0); return s && new Date(s).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})===key; });
    return { day:key, captured:list.length, sent:list.filter(x=>String(x.status||"").toLowerCase()==="sent").length, errors:list.filter(x=>String(x.status||"").toLowerCase()==="error").length };
  });

  const platformData = Object.entries(filteredCaptured.reduce<Record<string,number>>((a,x)=>{
    const r=`${x.platform||""} ${x.originalUrl||""}`.toLowerCase();
    const k=r.includes("mercado")||r.includes("meli")?"ML":r.includes("amazon")?"Amazon":r.includes("shopee")?"Shopee":r.includes("magalu")?"Magalu":r.includes("ali")?"Ali":"Outros";
    a[k]=(a[k]||0)+1; return a;
  },{})).map(([name,value],i)=>({name,value,color:["#8b5cf6","#22c55e","#06b6d4","#f59e0b","#ef4444","#a855f7"][i%6]}));

  const srcGroups = Object.entries(filteredCaptured.reduce<Record<string,number>>((a,x)=>{const k=String(typeof x.sourceGroupName==='string'?x.sourceGroupName:"Sem nome"); a[k]=(a[k]||0)+1; return a;},{})).sort((a,b)=>b[1]-a[1]).slice(0,8);

  const queueStages = [
    {name:"Waiting",value:filteredPending.filter(x=>String(x.status||"").toLowerCase().includes("waiting")).length,color:"#06b6d4"},
    {name:"Retry",value:filteredPending.filter(x=>Number(x.retryAttempts??x.retryCount??0)>0).length,color:"#f59e0b"},
    {name:"Erro",value:filteredPending.filter(x=>!!x.automationError).length,color:"#ef4444"},
    {name:"Pronto",value:filteredPending.filter(x=>String(x.affiliateFinalLink||"").trim()).length,color:"#22c55e"},
  ];

  const sentCount = filteredCaptured.filter(x=>String(x.status||"").toLowerCase()==="sent").length;
  const rate = filteredCaptured.length ? Math.round((sentCount/filteredCaptured.length)*100) : 0;

  return (
    <DashboardLayout>
      <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="space-y-6">
        <div><h1 className="text-2xl font-semibold">Analytics</h1><p className="text-sm text-muted-foreground mt-1">Indicadores operacionais do pipeline</p></div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[["Capturados",fmt(filteredCaptured.length)],["Pendentes",fmt(filteredPending.length)],["Enviados",fmt(sentCount)],["Taxa sucesso",`${rate}%`]].map(([l,v])=>(
            <div key={l} className="rounded-2xl border border-border bg-card p-4"><div className="text-xs uppercase tracking-wide text-muted-foreground">{l}</div><div className="mt-2 text-3xl font-semibold font-mono">{v}</div></div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="text-sm font-semibold mb-4">Capturas e envios por dia</div>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={daySeries}>
                <defs><linearGradient id="gCA" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/><stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))"/>
                <XAxis dataKey="day" tick={{fill:"hsl(var(--muted-foreground))",fontSize:11}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fill:"hsl(var(--muted-foreground))",fontSize:11}} axisLine={false} tickLine={false}/>
                <Tooltip content={<Tip/>}/>
                <Area dataKey="captured" stroke="#8b5cf6" fill="url(#gCA)" strokeWidth={2} name="Capturados"/>
                <Area dataKey="sent" stroke="#22c55e" fill="transparent" strokeWidth={2} name="Enviados"/>
                <Area dataKey="errors" stroke="#ef4444" fill="transparent" strokeWidth={1.5} name="Erros"/>
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="text-sm font-semibold mb-4">Por plataforma</div>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={platformData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))"/>
                <XAxis dataKey="name" tick={{fill:"hsl(var(--muted-foreground))",fontSize:10}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fill:"hsl(var(--muted-foreground))",fontSize:11}} axisLine={false} tickLine={false}/>
                <Tooltip content={<Tip/>}/>
                <Bar dataKey="value" radius={[6,6,0,0]} name="Total">{platformData.map(e=><Cell key={e.name} fill={e.color}/>)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="text-sm font-semibold mb-4">Funil pendente</div>
            <ResponsiveContainer width="100%" height={200}><PieChart><Pie data={queueStages.filter(x=>x.value>0)} innerRadius={50} outerRadius={85} dataKey="value" strokeWidth={0}>{queueStages.filter(x=>x.value>0).map(e=><Cell key={e.name} fill={e.color}/>)}</Pie><Tooltip content={<Tip/>}/></PieChart></ResponsiveContainer>
            <div className="mt-3 space-y-1.5">{queueStages.map(s=><div key={s.name} className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-2 text-sm"><div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{backgroundColor:s.color}}/>{s.name}</div><span className="font-mono font-medium">{fmt(s.value)}</span></div>)}</div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 xl:col-span-2">
            <div className="text-sm font-semibold mb-4">Top grupos fonte</div>
            <div className="space-y-2">{srcGroups.length?srcGroups.map(([name,count],i)=>(
              <div key={name} className="flex items-center justify-between rounded-xl bg-secondary/40 px-4 py-3"><div className="min-w-0"><div className="text-sm font-medium truncate">{name}</div><div className="text-xs text-muted-foreground">#{i+1}</div></div><span className="text-sm font-mono font-medium text-primary">{fmt(count)}</span></div>
            )):<div className="text-sm text-muted-foreground text-center py-8">Sem dados.</div>}</div>
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
