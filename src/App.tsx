import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Main pages (6 routes, com sub-tabs internas)
import Index from "./pages/Index";
import PipelinePage from "./pages/PipelinePage";
import GroupsPage from "./pages/GroupsPage";
import PromotionsPage from "./pages/PromotionsPage";
import CouponsPage from "./pages/CouponsPage";
import SendPage from "./pages/SendPage";
import TemplatesPage from "./pages/Templates";
import CookiesPage from "./pages/CookiesPage";
import ConfigPage from "./pages/ConfigPage";
import ErrorsPage from "./pages/ErrorsPage";
import LoginPage from "./pages/LoginPage";
import NotFound from "./pages/NotFound";

// Providers
import { ConsoleProvider } from "./features/console/console-store";
import { AuthProvider, useAuth } from "./features/auth/auth-context";
import { ProtectedRoute } from "./features/auth/ProtectedRoute";
import { DashboardProvider } from "./features/dashboard/dashboard-context";
import { ThemeProvider } from "./features/theme/theme-provider";

const queryClient = new QueryClient();

function LoginRedirect() {
  const { isAuthenticated } = useAuth();
  return <Navigate to={isAuthenticated ? "/" : "/login"} replace />;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <ConsoleProvider>
              <DashboardProvider>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />

                  {/* rotas principais */}
                  <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
                  <Route path="/pipeline" element={<ProtectedRoute><PipelinePage /></ProtectedRoute>} />
                  <Route path="/promotions" element={<ProtectedRoute><PromotionsPage /></ProtectedRoute>} />
                  <Route path="/coupons" element={<ProtectedRoute><CouponsPage /></ProtectedRoute>} />
                  <Route path="/groups" element={<ProtectedRoute><GroupsPage /></ProtectedRoute>} />
                  <Route path="/send" element={<ProtectedRoute><SendPage /></ProtectedRoute>} />
                  <Route path="/templates" element={<ProtectedRoute><TemplatesPage /></ProtectedRoute>} />
                  <Route path="/cookies" element={<ProtectedRoute><CookiesPage /></ProtectedRoute>} />
                  <Route path="/errors" element={<ProtectedRoute><ErrorsPage /></ProtectedRoute>} />
                  <Route path="/config" element={<ProtectedRoute><ConfigPage /></ProtectedRoute>} />

                  {/* Redirects das rotas antigas → novas */}
                  <Route path="/captured-links" element={<Navigate to="/pipeline" replace />} />
                  <Route path="/pending" element={<Navigate to="/pipeline" replace />} />
                  <Route path="/target-groups" element={<Navigate to="/groups" replace />} />
                  <Route path="/destination-groups" element={<Navigate to="/groups" replace />} />
                  <Route path="/manual-sender" element={<Navigate to="/send" replace />} />
                  <Route path="/promocoes" element={<Navigate to="/promotions" replace />} />
                  <Route path="/cupons" element={<Navigate to="/coupons" replace />} />
                  <Route path="/trackers" element={<Navigate to="/config" replace />} />
                  <Route path="/console" element={<Navigate to="/config" replace />} />
                  <Route path="/analytics" element={<Navigate to="/pipeline" replace />} />
                  <Route path="/sessions" element={<Navigate to="/config" replace />} />
                  <Route path="/administrators" element={<Navigate to="/config" replace />} />
                  <Route path="/settings" element={<Navigate to="/config" replace />} />

                  <Route path="/home" element={<LoginRedirect />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </DashboardProvider>
            </ConsoleProvider>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
