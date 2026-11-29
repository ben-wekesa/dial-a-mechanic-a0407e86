/**
 * Pure helpers for the client's "My orders" page.
 *
 *   isLocationFresh(location)     mechanic pin only if updated < 5 min ago
 *   progressStepIndex(status)     position on the progress steps (-1 = cancelled)
 *   formatKES(1500)               "KES 1,500"
 */
import type { Database } from "@/integrations/supabase/types";

type RequestStatus = Database["public"]["Enums"]["request_status"];

/** Owner decision: a location older than this is not shown to the client. */
export const LOCATION_MAX_AGE_MS = 5 * 60 * 1000;

export function isLocationFresh(
  location: { updated_at: string; is_tracking?: boolean | null } | null | undefined,
  now: number = Date.now(),
): boolean {
  if (!location || location.is_tracking === false) return false;
  const updated = Date.parse(location.updated_at);
  if (Number.isNaN(updated)) return false;
  return now - updated < LOCATION_MAX_AGE_MS;
}

/** The steps a request moves through, in order. */
export const PROGRESS_STEPS: RequestStatus[] = ["pending", "approved", "assigned", "in_progress", "completed"];

export function progressStepIndex(status: RequestStatus | string): number {
  return PROGRESS_STEPS.indexOf(status as RequestStatus);
}

/** Statuses where the mechanic is on the way or working. */
export const isLiveStatus = (status: string) => status === "assigned" || status === "in_progress";

export function formatKES(amount: number): string {
  return `KES ${Math.round(amount).toLocaleString("en-US")}`;
}

export function formatOrderDate(iso: string): string {
  return new Date(iso).toLocaleString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
