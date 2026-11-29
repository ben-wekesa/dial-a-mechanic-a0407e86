/**
 * Mount once (App does) to keep every service request list live: one realtime
 * subscription that invalidates the ["service-requests"] queries.
 */
import { useServiceRequestsRealtime } from "@/hooks/useServiceRequests";

export function ServiceRequestsRealtime() {
  useServiceRequestsRealtime();
  return null;
}
