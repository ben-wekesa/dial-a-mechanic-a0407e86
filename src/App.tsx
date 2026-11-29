import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute, VisitorOnlyRoute } from "@/components/ProtectedRoute";
import { PushNotificationPrompt } from "@/components/notifications/PushNotificationPrompt";
import { ServiceRequestsRealtime } from "@/components/shared/ServiceRequestsRealtime";
import { MechanicLocationProvider } from "@/hooks/useMechanicLocation";
import { useSEO } from "@/hooks/useSEO";
import Index from "./pages/Index";
import RequestService from "./pages/RequestService";
import OrderStatus from "./pages/OrderStatus";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminRequests from "./pages/admin/AdminRequests";
import AdminMechanics from "./pages/admin/AdminMechanics";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminSmsLogs from "./pages/admin/AdminSmsLogs";
import MechanicDashboard from "./pages/mechanic/MechanicDashboard";
import MechanicJobs from "./pages/mechanic/MechanicJobs";
import MechanicSettings from "./pages/mechanic/MechanicSettings";
import MechanicHistory from "./pages/mechanic/MechanicHistory";
import ClientSettings from "./pages/ClientSettings";

const queryClient = new QueryClient();

// Updates title/meta tags on route changes (marketing vs app pages).
function SEOWrapper({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  useSEO(location.pathname);
  return <>{children}</>;
}

const admin = (page: React.ReactNode) => <ProtectedRoute requiredRole="admin">{page}</ProtectedRoute>;
const mechanic = (page: React.ReactNode) => <ProtectedRoute requiredRole="mechanic">{page}</ProtectedRoute>;
const client = (page: React.ReactNode) => <ProtectedRoute clientOnly>{page}</ProtectedRoute>;

/*
 * Role homes (src/lib/roles.ts): admin /admin, mechanic /mechanic, client /orders.
 * Signed-in users on "/" go to their home; blocked users go to THEIR home.
 */
const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <BrowserRouter>
        <AuthProvider>
          <MechanicLocationProvider>
            <SEOWrapper>
              <Toaster />
              <Sonner />
              <ServiceRequestsRealtime />
              <PushNotificationPrompt />
              <Routes>
                {/* Visitors */}
                <Route path="/" element={<VisitorOnlyRoute><Index /></VisitorOnlyRoute>} />
                <Route path="/login" element={<Login />} />

                {/* Clients (not admins or mechanics). Visitors may fill the request form; submitting asks them to log in. */}
                <Route path="/request" element={<ProtectedRoute clientOnly allowVisitors><RequestService /></ProtectedRoute>} />
                <Route path="/orders" element={client(<OrderStatus />)} />
                <Route path="/settings" element={client(<ClientSettings />)} />

                {/* Admin */}
                <Route path="/admin" element={admin(<AdminDashboard />)} />
                <Route path="/admin/requests" element={admin(<AdminRequests />)} />
                <Route path="/admin/mechanics" element={admin(<AdminMechanics />)} />
                <Route path="/admin/users" element={admin(<AdminUsers />)} />
                <Route path="/admin/sms-logs" element={admin(<AdminSmsLogs />)} />
                <Route path="/admin/settings" element={admin(<AdminSettings />)} />

                {/* Mechanic */}
                <Route path="/mechanic" element={mechanic(<MechanicDashboard />)} />
                <Route path="/mechanic/jobs" element={mechanic(<MechanicJobs />)} />
                <Route path="/mechanic/history" element={mechanic(<MechanicHistory />)} />
                <Route path="/mechanic/settings" element={mechanic(<MechanicSettings />)} />

                <Route path="*" element={<NotFound />} />
              </Routes>
            </SEOWrapper>
          </MechanicLocationProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
