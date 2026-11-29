/**
 * Everything about one of the client's requests: status, progress, mechanic
 * (with live location), payment and the booking details.
 *
 *   <OrderDetail order={order} />
 */
import { Car, MapPin, Navigation, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { OrderProgress } from "@/components/orders/OrderProgress";
import { MechanicCard } from "@/components/orders/MechanicCard";
import { PaymentCard } from "@/components/orders/PaymentCard";
import { formatKES, formatOrderDate } from "@/components/orders/orderHelpers";
import { serviceTypeLabel } from "@/components/services/serviceTypes";
import type { ServiceRequest } from "@/hooks/useServiceRequests";
import { amountDue } from "@/lib/status";
import { site } from "@/config/site";

export function OrderDetail({ order }: { order: ServiceRequest }) {
  const cancelled = order.status === "cancelled";
  const showPayment = order.status === "completed" || order.payment_status !== "unpaid";
  const amount = amountDue(order);
  const vehicle = [order.car_make, order.car_model, order.car_year].filter(Boolean).join(" ");

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">
              Order <span className="font-mono font-semibold text-foreground">{site.mpesa.accountFor(order.id)}</span>
            </p>
            <h2 className="mt-1 text-xl font-bold">{serviceTypeLabel(order.service_type)}</h2>
            <p className="mt-1 text-sm text-muted-foreground">Requested {formatOrderDate(order.created_at)}</p>
          </div>
          <StatusBadge status={order.status} />
        </div>

        <div className="mt-5 border-t border-border pt-5">
          {cancelled ? (
            <div className="flex items-start gap-3 text-sm">
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
              <div>
                <p className="font-semibold">This order was cancelled.</p>
                <p className="mt-1 text-muted-foreground">
                  Questions? Call us on{" "}
                  <a href={site.phoneHref} className="font-medium text-foreground underline underline-offset-2">
                    {site.phoneDisplay}
                  </a>
                  .
                </p>
              </div>
            </div>
          ) : (
            <OrderProgress status={order.status} />
          )}
        </div>
      </section>

      {order.mechanic_id && !cancelled && <MechanicCard order={order} />}

      {showPayment ? (
        <PaymentCard order={order} />
      ) : (
        amount != null &&
        !cancelled && (
          <section className="flex items-baseline justify-between gap-3 rounded-xl border border-border bg-card p-4 sm:p-5">
            <span className="text-sm text-muted-foreground">Estimated cost</span>
            <span className="text-lg font-bold tabular-nums">{formatKES(amount)}</span>
          </section>
        )
      )}

      <section className="grid gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 sm:p-5">
        <div className="min-w-0">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <MapPin className="h-4 w-4" aria-hidden />
            Location
          </h3>
          <p className="break-words text-sm">{order.location_address}</p>
          {order.location_lat != null && order.location_lng != null && (
            <Button variant="outline" size="sm" asChild className="mt-3">
              <a
                href={`https://www.google.com/maps?q=${order.location_lat},${order.location_lng}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Navigation className="h-4 w-4" aria-hidden />
                Open in Maps
              </a>
            </Button>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <Car className="h-4 w-4" aria-hidden />
            Car
          </h3>
          <p className="text-sm">{vehicle || "Not given"}</p>
          {order.license_plate && <p className="mt-1 font-mono text-sm">{order.license_plate}</p>}
        </div>
        {order.problem_description && (
          <div className="min-w-0 sm:col-span-2">
            <h3 className="mb-2 text-sm font-semibold text-muted-foreground">What is wrong</h3>
            <p className="whitespace-pre-line break-words text-sm">{order.problem_description}</p>
          </div>
        )}
      </section>
    </div>
  );
}
