/**
 * Route guard.
 *
 *   <ProtectedRoute requiredRole="admin">...</ProtectedRoute>      admins only
 *   <ProtectedRoute requiredRole="mechanic">...</ProtectedRoute>   mechanics only
 *   <ProtectedRoute clientOnly>...</ProtectedRoute>                clients only (not admin/mechanic)
 *   <ProtectedRoute clientOnly allowVisitors>...</ProtectedRoute>  clients + signed-out visitors
 *   <ProtectedRoute>...</ProtectedRoute>                           any signed-in user
 *
 * Visitors (unless allowVisitors) go to /login with `state.from` so Login can
 * send them back. Signed-in users who are not allowed go to THEIR home
 * (getRoleHome), never to the marketing page.
 */
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { FullPageLoader } from "@/components/shared/FullPageLoader";
import type { AppRole } from "@/lib/roles";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: Exclude<AppRole, "client">;
  allowedRoles?: Array<Exclude<AppRole, "client">>;
  /** Only users who are neither admin nor mechanic. */
  clientOnly?: boolean;
  /** Let signed-out visitors through (the page handles login itself). */
  allowVisitors?: boolean;
}

export function ProtectedRoute({
  children,
  requiredRole,
  allowedRoles,
  clientOnly = false,
  allowVisitors = false,
}: ProtectedRouteProps) {
  const { user, loading, hasRole, isClient, home } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoader />;

  if (!user) {
    if (allowVisitors) return <>{children}</>;
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const blocked =
    (requiredRole && !hasRole(requiredRole)) ||
    (allowedRoles && !allowedRoles.some((r) => hasRole(r))) ||
    (clientOnly && !isClient);

  if (blocked) return <Navigate to={home} replace />;

  return <>{children}</>;
}

/** For "/" and "/login": visitors see the page, signed-in users go home. */
export function VisitorOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, home } = useAuth();
  if (loading) return <FullPageLoader />;
  if (user) return <Navigate to={home} replace />;
  return <>{children}</>;
}
