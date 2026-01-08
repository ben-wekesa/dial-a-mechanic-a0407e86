import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PushNotificationPrompt } from "@/components/notifications/PushNotificationPrompt";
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

// SEO wrapper component that updates meta tags on route changes
function SEOWrapper({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  useSEO(location.pathname);
  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <BrowserRouter>
        <AuthProvider>
          <SEOWrapper>
            <Toaster />
            <Sonner />
            <PushNotificationPrompt />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/request" element={<RequestService />} />
              <Route path="/orders" element={<OrderStatus />} />
              <Route path="/login" element={<Login />} />
              <Route path="/settings" element={
                <ProtectedRoute>
                  <ClientSettings />
                </ProtectedRoute>
              } />
              
              {/* Admin Routes */}
              <Route path="/admin" element={
                <ProtectedRoute requiredRole="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              } />
              <Route path="/admin/requests" element={
                <ProtectedRoute requiredRole="admin">
                  <AdminRequests />
                </ProtectedRoute>
              } />
              <Route path="/admin/mechanics" element={
                <ProtectedRoute requiredRole="admin">
                  <AdminMechanics />
                </ProtectedRoute>
              } />
              <Route path="/admin/users" element={
                <ProtectedRoute requiredRole="admin">
                  <AdminUsers />
                </ProtectedRoute>
              } />
              <Route path="/admin/settings" element={
                <ProtectedRoute requiredRole="admin">
                  <AdminSettings />
                </ProtectedRoute>
              } />
              <Route path="/admin/sms-logs" element={
                <ProtectedRoute requiredRole="admin">
                  <AdminSmsLogs />
                </ProtectedRoute>
              } />
              
              {/* Mechanic Routes */}
              <Route path="/mechanic" element={
                <ProtectedRoute requiredRole="mechanic">
                  <MechanicDashboard />
                </ProtectedRoute>
              } />
              <Route path="/mechanic/jobs" element={
                <ProtectedRoute requiredRole="mechanic">
                  <MechanicJobs />
                </ProtectedRoute>
              } />
              <Route path="/mechanic/settings" element={
                <ProtectedRoute requiredRole="mechanic">
                  <MechanicSettings />
                </ProtectedRoute>
              } />
              <Route path="/mechanic/history" element={
                <ProtectedRoute requiredRole="mechanic">
                  <MechanicHistory />
                </ProtectedRoute>
              } />
              
              <Route path="*" element={<NotFound />} />
            </Routes>
          </SEOWrapper>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;