/**
 * The ONE status badge: neutral pill with a coloured dot + label.
 * Config lives in src/lib/status.ts.
 *
 *   <StatusBadge status={request.status} />                      // request status
 *   <StatusBadge kind="payment" status={request.payment_status} />
 */
import { cn } from "@/lib/utils";
import { getStatusConfig, statusToneDotClass, type StatusKind } from "@/lib/status";

interface StatusBadgeProps {
  status: string | null | undefined;
  /** Defaults to "request". */
  kind?: StatusKind;
  className?: string;
}

export function StatusBadge({ status, kind = "request", className }: StatusBadgeProps) {
  const { label, tone } = getStatusConfig(kind, status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-medium text-foreground",
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", statusToneDotClass[tone])} aria-hidden />
      {label}
    </span>
  );
}
