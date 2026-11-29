/**
 * One bookable service on the landing page. Links to /request with the
 * service preselected.
 *
 *   <ServiceCard serviceType="emergency_rescue" />
 */
import { Link } from "react-router-dom";
import {
  ArrowRight,
  House,
  Siren,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import {
  serviceTypeConfig,
  type ServiceType,
} from "@/components/services/serviceTypes";
import { cn } from "@/lib/utils";

// eslint-disable-next-line react-refresh/only-export-components
export const serviceTypeIcons: Record<ServiceType, LucideIcon> = {
  emergency_rescue: Siren,
  repair_at_home: House,
  normal_service: Wrench,
};

// eslint-disable-next-line react-refresh/only-export-components
export const serviceTypeImages: Record<
  ServiceType,
  { src: string; alt: string }
> = {
  emergency_rescue: {
    src: "/images/service-emergency.jpg",
    alt: "A mechanic jump-starting a broken-down car on a Nairobi highway while the driver watches",
  },
  repair_at_home: {
    src: "/images/service-home.jpg",
    alt: "A mechanic repairing a car's front brake in a home driveway",
  },
  normal_service: {
    src: "/images/service-service.jpg",
    alt: "A mechanic doing an oil change on a car in an office parking lot",
  },
};

export function ServiceCard({
  serviceType,
  className,
}: {
  serviceType: ServiceType;
  className?: string;
}) {
  const { label, description } = serviceTypeConfig[serviceType];
  const Icon = serviceTypeIcons[serviceType];
  const image = serviceTypeImages[serviceType];

  return (
    <Link
      to={`/request?service=${serviceType}`}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors",
        "hover:border-foreground/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <div className="aspect-[3/2] overflow-hidden bg-secondary">
        <img
          src={image.src}
          alt={image.alt}
          loading="lazy"
          width={960}
          height={640}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <Icon className="h-5 w-5 text-foreground" aria-hidden />
          {label}
        </h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
        <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold">
          Book this
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </span>
      </div>
    </Link>
  );
}
