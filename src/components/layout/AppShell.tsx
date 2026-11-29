/**
 * The signed-in app frame for clients, mechanics and admins.
 *
 *   <AppShell role="admin">{page}</AppShell>
 *
 * Usually used through the thin wrappers ClientLayout / MechanicLayout /
 * AdminLayout. Menus come from src/config/navigation.ts.
 *
 * - Desktop (lg+): fixed left sidebar + slim top bar (bell, user menu).
 * - Mobile: top bar with menu button that opens the same nav in a drawer.
 * - Users holding admin AND mechanic get an Admin / Mechanic view switch.
 * - User menu: name, email, Settings, theme (System / Dark / Light), Sign out.
 *
 * Pages render their own PageHeader inside; the shell only adds padding.
 */
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, Settings, Wrench } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { THEME_OPTIONS } from "@/components/layout/ThemeSwitch";
import { useAuth } from "@/hooks/useAuth";
import { appNavigation, isNavItemActive, shellMeta } from "@/config/navigation";
import { site } from "@/config/site";
import { ROLE_HOME, type ShellRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

interface AppShellProps {
  role: ShellRole;
  children: ReactNode;
}

export function AppShell({ role, children }: AppShellProps) {
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Close the drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background text-foreground lg:pl-64">
      <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-64 flex-col border-r border-border bg-background">
        <SidebarContent role={role} />
      </aside>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className="w-72 max-w-[85vw] p-0 flex flex-col">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SidebarContent role={role} />
        </SheetContent>
      </Sheet>

      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background px-2 sm:px-4 lg:px-8">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="lg:hidden min-w-0">
          <Brand role={role} compact />
        </div>
        <div className="ml-auto flex items-center gap-1">
          <NotificationBell />
          <UserMenu role={role} />
        </div>
      </header>

      <main className="min-w-0 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}

function Brand({ role, compact = false }: { role: ShellRole; compact?: boolean }) {
  return (
    <Link to={ROLE_HOME[role]} className="flex items-center gap-3 min-w-0">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Wrench className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block truncate font-bold leading-tight">{site.name}</span>
        {!compact && (
          <span className="block truncate text-xs text-muted-foreground">{shellMeta[role].label}</span>
        )}
      </span>
    </Link>
  );
}

function SidebarContent({ role }: { role: ShellRole }) {
  const { pathname } = useLocation();
  const items = appNavigation[role];

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center border-b border-border px-4">
        <Brand role={role} />
      </div>
      <RoleSwitch role={role} />
      <nav className="flex-1 overflow-y-auto p-3" aria-label={`${shellMeta[role].label} navigation`}>
        <ul className="space-y-1">
          {items.map((item) => {
            const active = isNavItemActive(item, pathname);
            return (
              <li key={item.href}>
                <Link
                  to={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-primary/[0.14] text-nav-active"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

/** Admin / Mechanic view switch, only for users who hold both roles. */
function RoleSwitch({ role }: { role: ShellRole }) {
  const { isAdmin, isMechanic } = useAuth();
  if (!isAdmin || !isMechanic) return null;

  const options: ShellRole[] = ["admin", "mechanic"];
  return (
    <div className="px-3 pt-3">
      <div className="grid grid-cols-2 rounded-lg border border-border bg-muted p-1" role="group" aria-label="Switch view">
        {options.map((option) => (
          <Link
            key={option}
            to={ROLE_HOME[option]}
            aria-current={role === option ? "page" : undefined}
            className={cn(
              "rounded-md px-2 py-1.5 text-center text-xs font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              role === option ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {shellMeta[option].label}
          </Link>
        ))}
      </div>
    </div>
  );
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

function UserMenu({ role }: { role: ShellRole }) {
  const { user, profile, signOut } = useAuth();
  const { theme = "system", setTheme } = useTheme();
  const navigate = useNavigate();
  const name = profile?.full_name || user?.email || "Account";

  const handleSignOut = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full" aria-label="Account menu">
          <Avatar className="h-8 w-8">
            <AvatarImage src={profile?.avatar_url || undefined} alt="" />
            <AvatarFallback className="bg-secondary text-xs font-semibold">{initials(name)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <span className="block truncate text-sm font-semibold">{name}</span>
          {(profile?.email || user?.email) && (
            <span className="block truncate text-xs text-muted-foreground">{profile?.email || user?.email}</span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate(shellMeta[role].settingsHref)}>
          <Settings className="mr-2 h-4 w-4" aria-hidden />
          Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">Theme</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon className="mr-2 h-4 w-4" aria-hidden />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleSignOut}>
          <LogOut className="mr-2 h-4 w-4" aria-hidden />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
