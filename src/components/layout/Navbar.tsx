/**
 * Visitor navigation bar (signed-out users only; renders nothing for a
 * signed-in user, who gets the AppShell instead).
 *
 *   <Navbar />   usually via <PublicLayout>
 *
 * Links come from visitorNavigation in src/config/navigation.ts.
 */
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, Phone, Wrench, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { site } from "@/config/site";
import { visitorLogin, visitorNavigation } from "@/config/navigation";

type NavbarProps = {
  /** @deprecated No longer used: the bar is always solid. Kept so callers compile. */
  transparentOnHero?: boolean;
};

/** Scroll to `#id` (falls back to `#id-heading`, used by the landing page). */
function scrollToHash(hash: string) {
  const id = decodeURIComponent(hash.replace(/^#/, ""));
  if (!id) return;
  const target = document.getElementById(id) ?? document.getElementById(`${id}-heading`);
  target?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function Navbar(props: NavbarProps = {}) {
  void props;
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    setIsOpen(false);
    if (location.hash) {
      // Wait a frame so the target section is rendered.
      requestAnimationFrame(() => scrollToHash(location.hash));
    }
  }, [location.pathname, location.hash]);

  if (user) return null;

  const isActive = (href: string) => {
    const [path, hash] = href.split("#");
    if (hash) return location.pathname === (path || "/") && location.hash === `#${hash}`;
    return location.pathname === href;
  };

  const linkClass = (href: string) =>
    cn(
      "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      isActive(href) ? "text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent",
    );

  return (
    <nav className="fixed inset-x-0 top-0 z-50 border-b border-border bg-background" aria-label="Main">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between gap-3 lg:h-20">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Wrench className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-lg font-bold">{site.name}</span>
              <span className="hidden text-xs text-muted-foreground sm:block">{site.tagline}</span>
            </span>
          </Link>

          <div className="hidden items-center gap-1 lg:flex">
            {visitorNavigation.map((link) => (
              <Link key={link.href} to={link.href} className={linkClass(link.href)}>
                {link.label}
              </Link>
            ))}
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            <Button variant="ghost" size="sm" asChild>
              <Link to={visitorLogin.href}>{visitorLogin.label}</Link>
            </Button>
            <Button size="sm" asChild>
              <a href={site.phoneHref}>
                <Phone className="h-4 w-4" aria-hidden />
                Emergency 24/7
              </a>
            </Button>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setIsOpen((open) => !open)}
            aria-label={isOpen ? "Close menu" : "Open menu"}
            aria-expanded={isOpen}
          >
            {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {isOpen && (
        <div className="border-t border-border bg-background lg:hidden">
          <div className="container mx-auto flex flex-col gap-1 px-4 py-3">
            {visitorNavigation.map((link) => (
              <Link key={link.href} to={link.href} className={cn(linkClass(link.href), "py-3")}>
                {link.label}
              </Link>
            ))}
            <Link to={visitorLogin.href} className={cn(linkClass(visitorLogin.href), "py-3")}>
              {visitorLogin.label}
            </Link>
            <Button className="mt-2" asChild>
              <a href={site.phoneHref}>
                <Phone className="h-4 w-4" aria-hidden />
                Emergency 24/7: {site.phoneDisplay}
              </a>
            </Button>
          </div>
        </div>
      )}
    </nav>
  );
}
