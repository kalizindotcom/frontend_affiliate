import { ReactNode, createContext, useContext, useState } from "react";
import { NewSidebar } from "./NewSidebar";
import { RefreshCw, Moon, Sun, Menu } from "lucide-react";
import { useDashboardState } from "@/features/dashboard/dashboard-context";
import { useTheme } from "@/features/theme/theme-provider";
import { useIsMobile } from "@/hooks/use-mobile";

const LayoutContext = createContext(false);

export function DashboardLayout({ children, title }: { children: ReactNode; title?: string }) {
  const isNested = useContext(LayoutContext);
  if (isNested) return <>{children}</>;
  return (
    <LayoutContext.Provider value={true}>
      <DashboardShell title={title}>{children}</DashboardShell>
    </LayoutContext.Provider>
  );
}

function DashboardShell({ children, title }: { children: ReactNode; title?: string }) {
  const { syncNow, syncingNow } = useDashboardState();
  const { theme, toggleTheme } = useTheme();
  const isMobile = useIsMobile();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-dvh md:h-screen overflow-hidden bg-background">
      <NewSidebar isMobile={isMobile} mobileOpen={mobileMenuOpen} onMobileClose={() => setMobileMenuOpen(false)} />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header
          className="h-14 border-b border-border flex items-center justify-between px-3 md:px-6 backdrop-blur-sm flex-shrink-0 relative"
          style={{
            background: "hsl(var(--card) / 0.5)",
            boxShadow: "0 1px 30px hsl(var(--neon-purple) / 0.02)",
          }}
        >
          {/* Subtle bottom glow line */}
          <div
            className="absolute bottom-0 left-0 right-0 h-px"
            style={{
              background: "linear-gradient(90deg, transparent 5%, hsl(var(--neon-purple) / 0.15) 50%, transparent 95%)",
            }}
          />

          <div className="flex items-center gap-2 min-w-0">
            {isMobile && (
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="w-9 h-9 rounded-xl border border-border bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all flex-shrink-0"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}
            <h2 className="text-[15px] font-semibold text-foreground truncate">{title || "Afiliados SSD"}</h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => syncNow()}
              disabled={syncingNow}
              className="inline-flex items-center gap-2 px-2.5 md:px-3 py-1.5 rounded-xl border border-border bg-secondary/50 text-sm text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all duration-300 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingNow ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>
            <button
              onClick={toggleTheme}
              className="w-9 h-9 rounded-xl border border-border bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all duration-300"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>
        <main className="flex-1 p-3 sm:p-4 md:p-6 overflow-auto pb-[calc(1rem+env(safe-area-inset-bottom))] md:pb-6">
          {children}
        </main>
      </div>
    </div>
  );
}
