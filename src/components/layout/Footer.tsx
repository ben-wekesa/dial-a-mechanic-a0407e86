/**
 * Marketing footer for visitor pages (usually via <PublicLayout>).
 * Contact details come from src/config/site.ts. No address or social links
 * until real ones exist.
 */
import { Link } from "react-router-dom";
import { Mail, MessageCircle, Phone, Wrench } from "lucide-react";
import { site } from "@/config/site";
import { visitorLogin, visitorNavigation } from "@/config/navigation";

const linkClass = "text-sm text-muted-foreground transition-colors hover:text-foreground";

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Wrench className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="font-bold text-foreground">{site.name}</p>
                <p className="text-xs text-muted-foreground">{site.tagline}</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Professional mechanics at your doorstep, day and night.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-foreground">Quick links</h2>
            <nav className="flex flex-col gap-2" aria-label="Footer">
              {[...visitorNavigation, visitorLogin].map((link) => (
                <Link key={link.href} to={link.href} className={linkClass}>
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-foreground">Contact us</h2>
            <div className="flex flex-col gap-3">
              <a href={site.phoneHref} className={`flex items-center gap-2 ${linkClass}`}>
                <Phone className="h-4 w-4" aria-hidden />
                {site.phoneDisplay}
              </a>
              <a href={site.whatsappHref()} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-2 ${linkClass}`}>
                <MessageCircle className="h-4 w-4" aria-hidden />
                WhatsApp
              </a>
              <a href={site.emailHref} className={`flex items-center gap-2 break-all ${linkClass}`}>
                <Mail className="h-4 w-4 shrink-0" aria-hidden />
                {site.email}
              </a>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-foreground">Working hours</h2>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>
                Emergency service: <span className="font-medium text-foreground">24/7</span>
              </p>
              <p>Regular service: Mon to Sat, 8AM to 8PM</p>
              <p>Sunday: 10AM to 6PM</p>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-border pt-6">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} {site.name}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
