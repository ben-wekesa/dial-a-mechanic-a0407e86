/**
 * The service types a client can book. These mirror the database enum
 * `service_type` (src/integrations/supabase/types.ts); tests/serviceTypes.test.ts
 * fails if they drift apart.
 *
 *   SERVICE_TYPES                       ordered list for forms and grids
 *   serviceTypeConfig.repair_at_home    { label, description }
 *   serviceTypeLabel(order.service_type)
 *   parseServiceParam("emergency")      -> "emergency_rescue" (old links too)
 */
import type { Database } from "@/integrations/supabase/types";

export type ServiceType = Database["public"]["Enums"]["service_type"];

export interface ServiceTypeConfig {
  label: string;
  description: string;
}

export const serviceTypeConfig: Record<ServiceType, ServiceTypeConfig> = {
  emergency_rescue: {
    label: "Emergency rescue",
    description: "Broken down on the road? Tell us where you are and we send a mechanic to you.",
  },
  repair_at_home: {
    label: "Repair at home",
    description: "Repairs and fault finding at your home or office, so you can skip the garage.",
  },
  normal_service: {
    label: "Normal service",
    description: "Routine servicing at your place: oil change, filters and general checks.",
  },
};

export const SERVICE_TYPES = Object.keys(serviceTypeConfig) as ServiceType[];

export const DEFAULT_SERVICE_TYPE: ServiceType = "normal_service";

export function isServiceType(value: unknown): value is ServiceType {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(serviceTypeConfig, value);
}

export function serviceTypeLabel(value: string | null | undefined): string {
  if (isServiceType(value)) return serviceTypeConfig[value].label;
  if (!value) return "Service";
  const text = value.replace(/[_-]/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Older links used short names (?service=emergency); keep them working. */
const LEGACY_SERVICE_PARAMS: Record<string, ServiceType> = {
  emergency: "emergency_rescue",
  "home-repair": "repair_at_home",
  home: "repair_at_home",
  "regular-service": "normal_service",
};

/** The service type named in a `?service=` link, or null if none/unknown. */
export function parseServiceParam(param: string | null | undefined): ServiceType | null {
  if (!param) return null;
  if (isServiceType(param)) return param;
  return LEGACY_SERVICE_PARAMS[param] ?? null;
}
