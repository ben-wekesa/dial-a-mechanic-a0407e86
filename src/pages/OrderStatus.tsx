/**
 * My orders (/orders), clients only.
 *
 * List + detail. The selected order lives in the URL (?id=...), so the back
 * button works: on phones the list and the detail are separate screens, from
 * lg up they sit side by side (first order selected by default). The list
 * stays live through the app-wide realtime subscription.
 */
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ChevronRight, ClipboardList, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClientLayout } from "@/components/layout/ClientLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingRows } from "@/components/shared/LoadingRows";
import { OrderDetail } from "@/components/orders/OrderDetail";
import { formatKES, formatOrderDate } from "@/components/orders/orderHelpers";
import { serviceTypeLabel } from "@/components/services/serviceTypes";
import { useClientRequests, type ServiceRequest } from "@/hooks/useServiceRequests";
import { amountDue } from "@/lib/status";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";

export default function OrderStatus() {
  const { requests, isLoading, error, refetch } = useClientRequests();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get("id");

  const select = (id: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (id) next.set("id", id);
    else next.delete("id");
    setSearchParams(next);
    window.scrollTo(0, 0);
  };

  const requestButton = (
    <Button asChild>
      <Link to="/request">
        <Plus className="h-4 w-4" aria-hidden />
        Request a mechanic
      </Link>
    </Button>
  );

  let body: React.ReactNode;
  if (isLoading) {
    body = <LoadingRows rows={4} />;
  } else if (error) {
    body = <ErrorState title="Could not load your orders" error={error} onRetry={() => refetch()} />;
  } else if (requests.length === 0) {
    body = (
      <EmptyState
        icon={ClipboardList}
        title="No orders yet"
        description="When you request a mechanic, you can follow it here from start to payment."
        action={requestButton}
      />
    );
  } else {
    const selected = selectedId ? requests.find((r) => r.id === selectedId) ?? null : null;
    const shown = selected ?? (selectedId ? null : requests[0]);

    body = (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
        <div className={cn(selectedId && "hidden lg:block")}>
          <OrderList requests={requests} activeId={shown?.id ?? null} onSelect={select} />
        </div>

        <div className={cn("min-w-0", !selectedId && "hidden lg:block")}>
          {selectedId && (
            <Button variant="ghost" size="sm" className="-ml-2 mb-3 lg:hidden" onClick={() => select(null)}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
              All orders
            </Button>
          )}
          {shown ? (
            <OrderDetail order={shown} />
          ) : (
            <EmptyState
              title="Order not found"
              description="It may still be loading, or it belongs to another account."
              action={
                <Button variant="outline" onClick={() => select(null)}>
                  Show all orders
                </Button>
              }
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <ClientLayout>
      <PageHeader
        title="My orders"
        description="Follow your requests, your mechanic and payment."
        actions={requests.length > 0 ? requestButton : undefined}
      />
      {body}
    </ClientLayout>
  );
}

function OrderList({
  requests,
  activeId,
  onSelect,
}: {
  requests: ServiceRequest[];
  activeId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card" aria-label="Orders">
      {requests.map((order) => {
        const active = order.id === activeId;
        const amount = amountDue(order);
        return (
          <li key={order.id}>
            <button
              type="button"
              onClick={() => onSelect(order.id)}
              aria-current={active ? "true" : undefined}
              className={cn(
                "flex w-full items-center gap-3 p-4 text-left transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                active ? "lg:bg-accent" : "hover:bg-accent",
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold">{serviceTypeLabel(order.service_type)}</span>
                  <StatusBadge status={order.status} />
                </span>
                <span className="mt-1 block truncate text-xs text-muted-foreground">
                  <span className="font-mono">{site.mpesa.accountFor(order.id)}</span> · {formatOrderDate(order.created_at)}
                </span>
                {(amount != null || order.payment_status !== "unpaid") && (
                  <span className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    {amount != null && <span className="font-semibold tabular-nums">{formatKES(amount)}</span>}
                    {order.payment_status !== "unpaid" && <StatusBadge kind="payment" status={order.payment_status} />}
                  </span>
                )}
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground lg:hidden" aria-hidden />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
