/**
 * One request in an admin list: "name · car · area · time", amount in KES,
 * status + payment badges. The whole row is a button.
 *
 *   <RequestList requests={rows} isLoading={...} error={...} onRetry={refetch}
 *                onOpen={(r) => open(r.id)} empty={<EmptyState ... />} />
 */
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LoadingRows } from "@/components/shared/LoadingRows";
import { ErrorState } from "@/components/shared/ErrorState";
import type { ServiceRequest } from "@/hooks/useServiceRequests";
import { amountOf, areaOf, carLabel, formatKES, actionNeeded, requestTime } from "@/components/admin/requestLogic";
import { cn } from "@/lib/utils";

interface RequestRowProps {
  request: ServiceRequest;
  onOpen: (request: ServiceRequest) => void;
  selected?: boolean;
  /** Show the "what to do next" hint instead of the payment badge. */
  showAction?: boolean;
}

export function RequestRow({ request, onOpen, selected, showAction }: RequestRowProps) {
  const amount = amountOf(request);
  const car = carLabel(request);
  const action = showAction ? actionNeeded(request) : null;
  return (
    <button
      type="button"
      onClick={() => onOpen(request)}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        selected && "bg-accent",
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold">{request.client_name || "Client"}</span>
          {request.service_type === "emergency_rescue" && (
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-destructive">
              <span className="h-1.5 w-1.5 rounded-full bg-destructive" aria-hidden />
              Emergency
            </span>
          )}
        </div>
        <p className="mt-0.5 truncate text-sm text-muted-foreground">
          {[car === "Vehicle not given" ? null : car, areaOf(request.location_address), requestTime(request.created_at)]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:hidden">
          <StatusBadge status={request.status} />
          {action ? (
            <span className="text-xs font-medium text-nav-active">{action}</span>
          ) : (
            request.status !== "cancelled" && <StatusBadge kind="payment" status={request.payment_status} />
          )}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <span className={cn("text-sm font-semibold tabular-nums", amount === null && "font-normal text-muted-foreground")}>
          {amount === null ? "No price" : formatKES(amount)}
        </span>
        <div className="hidden items-center gap-1.5 sm:flex">
          {action ? (
            <span className="text-xs font-medium text-nav-active">{action}</span>
          ) : (
            request.status !== "cancelled" && <StatusBadge kind="payment" status={request.payment_status} />
          )}
          <StatusBadge status={request.status} />
        </div>
      </div>
      <ChevronRight className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block" aria-hidden />
    </button>
  );
}

interface RequestListProps {
  requests: ServiceRequest[];
  isLoading: boolean;
  error: unknown;
  onRetry?: () => void;
  onOpen: (request: ServiceRequest) => void;
  selectedId?: string | null;
  empty: ReactNode;
  showAction?: boolean;
  loadingRows?: number;
}

export function RequestList({
  requests,
  isLoading,
  error,
  onRetry,
  onOpen,
  selectedId,
  empty,
  showAction,
  loadingRows = 5,
}: RequestListProps) {
  if (isLoading) return <LoadingRows rows={loadingRows} />;
  if (error) return <ErrorState title="Could not load requests" error={error} onRetry={onRetry} />;
  if (requests.length === 0) return <>{empty}</>;
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {requests.map((r) => (
        <li key={r.id}>
          <RequestRow request={r} onOpen={onOpen} selected={selectedId === r.id} showAction={showAction} />
        </li>
      ))}
    </ul>
  );
}
