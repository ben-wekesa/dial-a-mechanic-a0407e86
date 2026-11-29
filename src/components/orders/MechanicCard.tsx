/**
 * The client's view of the assigned mechanic: name, photo, call button and,
 * while the job is live, their position on the map. The pin only shows when
 * the latest location update is under 5 minutes old (owner decision).
 *
 *   <MechanicCard order={order} />
 */
import { useEffect, useMemo, useState } from "react";
import { MapPinOff, Phone } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LeafletMap } from "@/components/map/LeafletMap";
import { useAssignedMechanic, type ServiceRequest } from "@/hooks/useServiceRequests";
import { useMechanicLocation } from "@/hooks/useMechanicLocation";
import { isLiveStatus, isLocationFresh } from "@/components/orders/orderHelpers";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";

export function MechanicCard({ order }: { order: ServiceRequest }) {
  const { mechanic, isLoading, error } = useAssignedMechanic(order.mechanic_id ? order.id : null);
  const live = isLiveStatus(order.status);

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5" aria-labelledby={`mechanic-${order.id}`}>
      <h3 id={`mechanic-${order.id}`} className="mb-4 text-sm font-semibold text-muted-foreground">
        Your mechanic
      </h3>

      {isLoading ? (
        <div className="flex items-center gap-3" role="status" aria-label="Loading mechanic">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ) : error ? (
        <p className="text-sm text-muted-foreground">Could not load your mechanic's details. Try again in a moment.</p>
      ) : !mechanic ? (
        <p className="text-sm text-muted-foreground">Their details will show here once they are confirmed.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Avatar className="h-12 w-12">
            <AvatarImage src={mechanic.avatar_url || undefined} alt="" />
            <AvatarFallback className="bg-secondary font-semibold">{initials(mechanic.full_name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{mechanic.full_name}</p>
            {mechanic.phone && <p className="truncate text-sm text-muted-foreground tabular-nums">{mechanic.phone}</p>}
          </div>
          {mechanic.phone && (
            <Button variant="outline" asChild className="w-full sm:w-auto">
              <a href={`tel:${mechanic.phone.replace(/[^\d+]/g, "")}`}>
                <Phone className="h-4 w-4" aria-hidden />
                Call
              </a>
            </Button>
          )}
        </div>
      )}

      {live && <LiveLocation order={order} />}
    </section>
  );
}

function LiveLocation({ order }: { order: ServiceRequest }) {
  const { location } = useMechanicLocation(order.id);
  const [now, setNow] = useState(() => Date.now());

  // Re-check freshness every 30 s so a stale pin disappears on its own.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const fresh = isLocationFresh(location, Math.max(now, Date.now()));
  const mechanicLat = fresh ? location!.latitude : null;
  const mechanicLng = fresh ? location!.longitude : null;
  const clientLat = order.location_lat;
  const clientLng = order.location_lng;

  const mechanicPosition = useMemo<[number, number] | undefined>(
    () => (mechanicLat !== null && mechanicLng !== null ? [mechanicLat, mechanicLng] : undefined),
    [mechanicLat, mechanicLng],
  );
  const clientPosition = useMemo<[number, number] | undefined>(
    () => (clientLat != null && clientLng != null ? [clientLat, clientLng] : undefined),
    [clientLat, clientLng],
  );
  const center = mechanicPosition ?? clientPosition;

  if (!fresh || !mechanicPosition || !center) {
    return (
      <div className="mt-4 flex items-center gap-3 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
        <MapPinOff className="h-4 w-4 shrink-0" aria-hidden />
        <p>Location not available right now.</p>
      </div>
    );
  }

  return (
    <div className="mt-4 isolate overflow-hidden rounded-lg border border-border">
      <LeafletMap
        className="h-64 rounded-none"
        center={center}
        zoom={14}
        mechanicPosition={mechanicPosition}
        clientPosition={clientPosition}
      />
      <p className="border-t border-border bg-secondary px-4 py-2 text-xs text-muted-foreground">
        Live position. Updated {new Date(location!.updated_at).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}.
      </p>
    </div>
  );
}
