/**
 * The ONE status vocabulary for requests and payments (REVAMP_SPEC.md).
 * Render with <StatusBadge>; read labels/tones here for filters, selects, etc.
 *
 *   requestStatusConfig.in_progress.label   // "In progress"
 *   getStatusConfig("payment", "paid").tone // "success"
 *   REQUEST_STATUSES                        // ordered list for filters
 */
import type { Database } from "@/integrations/supabase/types";

export type RequestStatus = Database["public"]["Enums"]["request_status"];
export type PaymentStatus = Database["public"]["Enums"]["payment_status"];
export type StatusKind = "request" | "payment";

/** Status colours carry meaning only; the badge itself stays neutral. */
export type StatusTone = "warning" | "info" | "primary" | "success" | "destructive" | "muted";

export interface StatusConfig {
  label: string;
  tone: StatusTone;
}

export const requestStatusConfig: Record<RequestStatus, StatusConfig> = {
  pending: { label: "Pending", tone: "warning" },
  approved: { label: "Approved", tone: "info" },
  assigned: { label: "Assigned", tone: "info" },
  in_progress: { label: "In progress", tone: "primary" },
  completed: { label: "Completed", tone: "success" },
  cancelled: { label: "Cancelled", tone: "destructive" },
};

export const paymentStatusConfig: Record<PaymentStatus, StatusConfig> = {
  unpaid: { label: "Unpaid", tone: "muted" },
  pending: { label: "Payment pending", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
};

export const statusConfig = {
  request: requestStatusConfig,
  payment: paymentStatusConfig,
} as const;

export const REQUEST_STATUSES = Object.keys(requestStatusConfig) as RequestStatus[];
export const PAYMENT_STATUSES = Object.keys(paymentStatusConfig) as PaymentStatus[];

/** Dot colour class per tone (theme tokens only). */
export const statusToneDotClass: Record<StatusTone, string> = {
  warning: "bg-warning",
  info: "bg-info",
  primary: "bg-primary",
  success: "bg-success",
  destructive: "bg-destructive",
  muted: "bg-muted-foreground",
};

const humanize = (value: string) => {
  const text = value.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Config for any status string; unknown values get a neutral humanized label. */
export function getStatusConfig(kind: StatusKind, status: string | null | undefined): StatusConfig {
  const table = statusConfig[kind] as Record<string, StatusConfig>;
  if (status && Object.prototype.hasOwnProperty.call(table, status)) return table[status];
  return { label: status ? humanize(status) : "Unknown", tone: "muted" };
}

/** Amount the client pays: final cost if set, else the estimate (REVAMP_SPEC.md "Pricing"). */
export function amountDue(request: { final_cost: number | null; estimated_cost: number | null }): number | null {
  return request.final_cost ?? request.estimated_cost ?? null;
}
