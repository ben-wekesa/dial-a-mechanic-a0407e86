/**
 * Visitor landing page ("/"). Signed-in users never see it (VisitorOnlyRoute
 * sends them to their home). Contact details come from src/config/site.ts.
 * No ratings, reviews, counts or other made-up numbers on this page.
 */
import { Link } from "react-router-dom";
import { ArrowRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { ServiceCard } from "@/components/services/ServiceCard";
import { SERVICE_TYPES } from "@/components/services/serviceTypes";
import { site } from "@/config/site";

const steps = [
  {
    title: "Request a mechanic",
    body: "Tell us about your car, what is wrong and where it is. It takes a couple of minutes.",
  },
  {
    title: "We assign a mechanic",
    body: "Our team checks your request and assigns a mechanic. You see their name and phone number in your account.",
  },
  {
    title: "Track them live",
    body: "Follow your mechanic on the map while they make their way to you.",
  },
  {
    title: "Pay by M-Pesa",
    body: `When the job is done, pay through Paybill ${site.mpesa.paybill} using your order number as the account.`,
  },
];

function SectionHeading({ id, eyebrow, title, intro }: { id: string; eyebrow: string; title: string; intro?: string }) {
  return (
    <div className="mb-10 max-w-2xl">
      <p className="mb-3 text-sm font-semibold text-nav-active">{eyebrow}</p>
      <h2 id={id} className="text-2xl font-bold tracking-tight sm:text-3xl">
        {title}
      </h2>
      {intro && <p className="mt-3 text-muted-foreground">{intro}</p>}
    </div>
  );
}

const Index = () => {
  return (
    <PublicLayout>
      {/* Hero */}
      {/* The hero sits on the roadside photo, so it always uses the dark tokens (white text) in both themes. */}
      <section
        aria-labelledby="hero-heading"
        className="dark relative overflow-hidden border-b border-border bg-background text-foreground"
      >
        <picture aria-hidden>
          <source media="(max-width: 768px)" srcSet="/hero-roadside-mobile.jpg" />
          <img
            src="/hero-roadside.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-bottom lg:object-center"
            loading="eager"
            fetchPriority="high"
          />
        </picture>
        <div className="absolute inset-0 bg-background/55 lg:bg-background/35" aria-hidden />
        <div className="relative container mx-auto px-4 py-20 sm:py-24 lg:py-32">
          <div className="max-w-3xl">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" aria-hidden />
              Mobile mechanics in Nairobi
            </p>
            <h1 id="hero-heading" className="text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              A mechanic comes to you, wherever your car is.
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-foreground/85">
              Broken down on the road or need a service at home? Request a mechanic online, follow them live on the
              map and pay by M-Pesa when the job is done.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild className="w-full sm:w-auto">
                <Link to="/request">
                  Request a mechanic
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="w-full sm:w-auto">
                <a href={site.phoneHref}>
                  <Phone className="h-4 w-4" aria-hidden />
                  Call {site.phoneDisplay}
                </a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" aria-labelledby="services-heading" className="scroll-mt-20 lg:scroll-mt-24">
        <div className="container mx-auto px-4 py-16 lg:py-24">
          <SectionHeading
            id="services-heading"
            eyebrow="Services"
            title="What we can help with"
            intro="Pick the one that fits. You can describe the problem in your own words when you book."
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {SERVICE_TYPES.map((type) => (
              <ServiceCard key={type} serviceType={type} />
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-heading" className="border-y border-border bg-card">
        <div className="container mx-auto px-4 py-16 lg:py-24">
          <SectionHeading id="how-heading" eyebrow="How it works" title="From request to paid, in four steps" />
          <ol className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.title} className="min-w-0">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-sm font-bold tabular-nums"
                  aria-hidden
                >
                  {index + 1}
                </span>
                <h3 className="mt-4 font-bold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Coverage + contact */}
      <section aria-labelledby="coverage-heading">
        <div className="container mx-auto grid grid-cols-1 gap-12 px-4 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <SectionHeading
              id="coverage-heading"
              eyebrow="Coverage"
              title="We work across Nairobi"
              intro="Our mechanics come to homes, offices, parking lots and the roadside in Nairobi. Not sure we reach you? Call us and ask."
            />
            <Button asChild>
              <Link to="/request">
                Request a mechanic
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          </div>

          <div id="contact" className="min-w-0">
            <h2 className="mb-4 text-lg font-bold">Talk to us</h2>
            <ul className="divide-y divide-border rounded-xl border border-border bg-card">
              <ContactRow href={site.phoneHref} icon={Phone} label="Call" value={site.phoneDisplay} />
              <ContactRow
                href={site.whatsappHref("Hi, I need a mechanic")}
                external
                icon={MessageCircle}
                label="WhatsApp"
                value={site.phoneDisplay}
              />
              <ContactRow href={site.emailHref} icon={Mail} label="Email" value={site.email} />
            </ul>
          </div>
        </div>
      </section>

      {/* WhatsApp shortcut (visitor landing only) */}
      <a
        href={site.whatsappHref("Hi, I need a mechanic")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Message us on WhatsApp"
        className="fixed bottom-4 right-4 z-40 flex h-12 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold text-foreground shadow-popover transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <MessageCircle className="h-5 w-5" aria-hidden />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </PublicLayout>
  );
};

function ContactRow({
  href,
  icon: Icon,
  label,
  value,
  external = false,
}: {
  href: string;
  icon: typeof Phone;
  label: string;
  value: string;
  external?: boolean;
}) {
  return (
    <li>
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="flex items-center gap-4 p-4 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block text-xs text-muted-foreground">{label}</span>
          <span className="block truncate font-semibold">{value}</span>
        </span>
      </a>
    </li>
  );
}

export default Index;
