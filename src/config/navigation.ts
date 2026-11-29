/**
 * Menus for every role, in one place (REVAMP_SPEC.md "Roles, menus, landing").
 *
 *   appNavigation[role]  -> sidebar/drawer items for the AppShell
 *   visitorNavigation    -> Navbar links for signed-out visitors
 *   shellMeta[role]      -> shell label + settings path
 *   isNavItemActive(item, pathname)
 *
 * Add a page: add its item here; the AppShell picks it up.
 */
import type { LucideIcon } from "lucide-react";
import {
  ClipboardList,
  History,
  LayoutDashboard,
  MessageSquareText,
  PlusCircle,
  Settings,
  UserCog,
  Users,
  Wrench,
} from "lucide-react";
import type { ShellRole } from "@/lib/roles";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Only active on an exact path match (used for section home pages). */
  exact?: boolean;
}

export const appNavigation: Record<ShellRole, NavItem[]> = {
  client: [
    { label: "My orders", href: "/orders", icon: ClipboardList },
    { label: "Request a mechanic", href: "/request", icon: PlusCircle },
    { label: "Settings", href: "/settings", icon: Settings },
  ],
  mechanic: [
    { label: "Dashboard", href: "/mechanic", icon: LayoutDashboard, exact: true },
    { label: "My jobs", href: "/mechanic/jobs", icon: Wrench },
    { label: "Job history", href: "/mechanic/history", icon: History },
    { label: "Settings", href: "/mechanic/settings", icon: Settings },
  ],
  admin: [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
    { label: "Requests", href: "/admin/requests", icon: ClipboardList },
    { label: "Mechanics", href: "/admin/mechanics", icon: Users },
    { label: "Users", href: "/admin/users", icon: UserCog },
    { label: "SMS logs", href: "/admin/sms-logs", icon: MessageSquareText },
    { label: "Settings", href: "/admin/settings", icon: Settings },
  ],
};

export interface VisitorNavItem {
  label: string;
  href: string;
}

/** Signed-out visitors only. "Services" scrolls to #services on the landing page. */
export const visitorNavigation: VisitorNavItem[] = [
  { label: "Services", href: "/#services" },
  { label: "Request a mechanic", href: "/request" },
];

export const visitorLogin: VisitorNavItem = { label: "Log in", href: "/login" };

export const shellMeta: Record<ShellRole, { label: string; settingsHref: string }> = {
  client: { label: "My account", settingsHref: "/settings" },
  mechanic: { label: "Mechanic", settingsHref: "/mechanic/settings" },
  admin: { label: "Admin", settingsHref: "/admin/settings" },
};

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
