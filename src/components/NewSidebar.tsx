import { NavLink, useLocation } from "react-router-dom";
import { LayoutDashboard, Zap, Users, Send, Cookie, Settings, ChevronLeft, Moon, Sun, AlertTriangle, X, Wand2, Ticket, Layers } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useTheme } from "@/features/theme/theme-provider";
import { useDashboardState } from "@/features/dashboard/dashboard-context";
import { motion, AnimatePresence } from "framer-motion";

const navItems = [
  { title: "Dashboard", path: "/", icon: LayoutDashboard },
  { title: "Pipeline", path: "/pipeline", icon: Zap, badgeKey: "pending" },
  { title: "Gerar Promocoes", path: "/promotions", icon: Wand2 },
  { title: "Cupons", path: "/coupons", icon: Ticket },
  { title: "Grupos", path: "/groups", icon: Users },
  { title: "Envio", path: "/send", icon: Send },
  { title: "Templates", path: "/templates", icon: Layers },
  { title: "Cookies", path: "/cookies", icon: Cookie },
  { title: "Erros", path: "/errors", icon: AlertTriangle },
  { title: "Config", path: "/config", icon: Settings },
];

export function NewSidebar({ isMobile, mobileOpen, onMobileClose }: { isMobile?: boolean; mobileOpen?: boolean; onMobileClose?: () => void }) {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { filteredPending, overview } = useDashboardState();
  const pendingCount = filteredPending?.length || 0;
  const isConnected = overview?.runtime?.connectionStatus === "connected";

  const asideClass = cn(
    "h-dvh md:h-screen sticky top-0 flex flex-col bg-sidebar border-r border-sidebar-border z-50 transition-all duration-300",
    collapsed ? "w-[64px]" : "w-[220px]"
  );

  const sidebarContent = (
    <aside className={asideClass} style={{ boxShadow: "1px 0 40px hsl(var(--neon-purple) / 0.03)" }}>
      {/* Logo */}
      <div className="h-14 flex items-center px-4 border-b border-sidebar-border gap-3">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 relative"
          style={{
            background: "linear-gradient(135deg, hsl(var(--neon-purple) / 0.2) 0%, hsl(var(--neon-purple) / 0.1) 100%)",
            boxShadow: "0 0 20px hsl(var(--neon-purple) / 0.15), inset 0 0 10px hsl(var(--neon-purple) / 0.05)",
          }}>
          <Zap className="w-4 h-4 text-primary" />
        </div>
        {!collapsed && (
          <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="overflow-hidden">
            <h1 className="text-sm font-semibold text-foreground whitespace-nowrap">Afiliados SSD</h1>
            <p className="text-[10px] text-muted-foreground whitespace-nowrap">Centro de Controle</p>
          </motion.div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {navItems.map((item) => {
          const isActive = item.path === "/"
            ? location.pathname === "/"
            : location.pathname.startsWith(item.path);

          const badge = item.badgeKey === "pending" && pendingCount > 0 ? pendingCount : null;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => { if (isMobile) onMobileClose?.(); }}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-300 group relative",
                isActive
                  ? "text-primary font-medium"
                  : "text-sidebar-foreground hover:text-foreground"
              )}
              style={isActive ? {
                background: "linear-gradient(135deg, hsl(var(--neon-purple) / 0.12) 0%, hsl(var(--neon-purple) / 0.05) 100%)",
                boxShadow: "0 0 20px hsl(var(--neon-purple) / 0.05), inset 0 0 15px hsl(var(--neon-purple) / 0.03)",
              } : undefined}
            >
              {/* Neon left bar indicator */}
              {isActive && (
                <motion.div
                  layoutId="sidebar-active"
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
                  style={{
                    background: "hsl(var(--neon-purple))",
                    boxShadow: "0 0 8px hsl(var(--neon-purple) / 0.6), 0 0 20px hsl(var(--neon-purple) / 0.3)",
                  }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}

              <item.icon className={cn(
                "w-[18px] h-[18px] flex-shrink-0 transition-all duration-300",
                isActive && "text-primary drop-shadow-[0_0_6px_hsl(var(--neon-purple)/0.5)]",
                !isActive && "group-hover:scale-110"
              )} />

              {!collapsed && (
                <>
                  <span className="truncate flex-1">{item.title}</span>
                  {badge && (
                    <span className="ml-auto font-mono text-[10px] px-1.5 py-0.5 rounded-md font-medium"
                      style={{
                        background: "hsl(var(--destructive) / 0.15)",
                        color: "hsl(var(--destructive))",
                        boxShadow: "0 0 10px hsl(var(--destructive) / 0.1)",
                      }}>
                      {badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-2 border-t border-sidebar-border space-y-2">
        {/* Connection status */}
        {!collapsed ? (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/30 text-xs">
            <span className={cn(
              "w-2.5 h-2.5 rounded-full flex-shrink-0 transition-all",
              isConnected
                ? "bg-emerald-400"
                : "bg-red-400"
            )} style={{
              boxShadow: isConnected
                ? "0 0 8px hsl(155 80% 50% / 0.6), 0 0 20px hsl(155 80% 50% / 0.3)"
                : "0 0 8px hsl(0 72% 51% / 0.6), 0 0 20px hsl(0 72% 51% / 0.3)",
            }} />
            <span className="text-muted-foreground truncate font-mono">
              {overview?.session?.sessionPhone
                ? `+${String(overview.session.sessionPhone).replace(/^(\d{2})(\d{2})(\d{4,5})(\d{4})$/, "$1 $2 $3-$4")}`
                : isConnected ? "Conectado" : "Offline"
              }
            </span>
          </div>
        ) : (
          <div className="flex justify-center py-1">
            <span className={cn("w-2.5 h-2.5 rounded-full", isConnected ? "bg-emerald-400" : "bg-red-400")}
              style={{ boxShadow: isConnected ? "0 0 8px hsl(155 80% 50% / 0.6)" : "0 0 8px hsl(0 72% 51% / 0.6)" }} />
          </div>
        )}

        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all duration-300"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          {!collapsed && <span>{theme === "dark" ? "Tema claro" : "Tema escuro"}</span>}
        </button>

        {!isMobile && (
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center p-2 rounded-xl hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-all duration-300"
          >
            <ChevronLeft className={cn("w-4 h-4 transition-transform duration-300", collapsed && "rotate-180")} />
          </button>
        )}
      </div>
    </aside>
  );

  if (!isMobile) return sidebarContent;

  return (
    <>
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onMobileClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-40"
          />
        )}
      </AnimatePresence>
      <div className={cn(
        "fixed left-0 top-0 z-50 h-dvh transition-transform duration-300",
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="absolute right-2 top-2 z-10">
          <button
            onClick={onMobileClose}
            className="w-8 h-8 rounded-lg border border-sidebar-border bg-sidebar flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {sidebarContent}
      </div>
    </>
  );
}
