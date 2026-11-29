/**
 * Role helpers shared by routing, guards, Login and the AppShell.
 *
 *   getRoleHome(roles)            -> "/admin" | "/mechanic" | "/orders"
 *   getShellRole(roles)           -> which AppShell a user gets by default
 *   canAccessPath(path, roles)    -> may a signed-in user open this path?
 *
 * A "client" is any signed-in user who is neither admin nor mechanic (some
 * mechanics also carry the client role from sign-up, so we never test for it).
 */
import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];
/** The three signed-in experiences, each with its own AppShell menu. */
export type ShellRole = "admin" | "mechanic" | "client";

export const ROLE_HOME: Record<ShellRole, string> = {
  admin: "/admin",
  mechanic: "/mechanic",
  client: "/orders",
};

export const isAdminRoles = (roles: readonly AppRole[]) => roles.includes("admin");
export const isMechanicRoles = (roles: readonly AppRole[]) => roles.includes("mechanic");
export const isClientRoles = (roles: readonly AppRole[]) =>
  !isAdminRoles(roles) && !isMechanicRoles(roles);

/** Default shell for a user. Admin wins over mechanic for dual-role users. */
export function getShellRole(roles: readonly AppRole[]): ShellRole {
  if (isAdminRoles(roles)) return "admin";
  if (isMechanicRoles(roles)) return "mechanic";
  return "client";
}

/** Where a signed-in user lands after login, on "/", or when blocked. */
export function getRoleHome(roles: readonly AppRole[]): string {
  return ROLE_HOME[getShellRole(roles)];
}

/** Paths only clients (not admins or mechanics) may open. */
export const CLIENT_ONLY_PATHS = ["/orders", "/request", "/settings"] as const;

const startsWithSegment = (path: string, base: string) =>
  path === base || path.startsWith(`${base}/`);

/**
 * Whether a signed-in user with these roles may open `path`. Used for the
 * Login redirect (location.state.from). "/" and "/login" are never a target
 * for signed-in users; they are sent to their home instead.
 */
export function canAccessPath(path: string, roles: readonly AppRole[]): boolean {
  const clean = path.split(/[?#]/)[0] || "/";
  if (clean === "/" || clean === "/login") return false;
  if (startsWithSegment(clean, "/admin")) return isAdminRoles(roles);
  if (startsWithSegment(clean, "/mechanic")) return isMechanicRoles(roles);
  if (CLIENT_ONLY_PATHS.some((p) => startsWithSegment(clean, p))) return isClientRoles(roles);
  return true;
}
