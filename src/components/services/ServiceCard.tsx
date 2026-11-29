/**
 * One bookable service on the landing page. Links to /request with the
 * service preselected.
 *
 *   <ServiceCard serviceType="emergency_rescue" />
 */
import { Link } from "react-router-dom";
import { ArrowRight, House, Siren, Wrench, type LucideIcon } from "lucide-react";
import { serviceTypeConfig, type ServiceType } from "@/components/services/serviceTypes";
import { cn } from "@/lib/utils";

// eslint-disable-next-line react-refresh/only-export-components
export const serviceTypeIcons: Record<ServiceType, LucideIcon> = {
  emergency_rescue: Siren,
  repair_at_home: House,
  normal_service: Wrench,
};

export function ServiceCard({ serviceType, className }: { serviceType: ServiceType; className?: string }) {
  const { label, description } = serviceTypeConfig[serviceType];
  const Icon = serviceTypeIcons[serviceType];

  return (
    <Link
      to={`/request?service=${serviceType}`}
      className={cn(
        "group flex h-full flex-col rounded-xl border border-border bg-card p-6 transition-colors",
        "hover:border-foreground/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-lg bg-secondary">
        <Icon className="h-5 w-5 text-foreground" aria-hidden />
      </span>
      <h3 className="text-lg font-bold">{label}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
      <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold">
        Book this
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );
}
