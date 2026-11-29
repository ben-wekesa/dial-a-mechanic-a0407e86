/**
 * A mechanic's job with everything needed on the road: client + call link,
 * car, problem, address, map, price, and the actions the database allows
 * (start, complete) plus live location sharing for this job.
 *
 *   <JobCard job={job} />
 *   <JobCard job={job} highlight />    // the current job on the dashboard
 */
import { useMemo, useState } from "react";
import { Loader2, MapPin, Navigation, NavigationOff, Phone, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LocationMap } from "@/components/staff/LocationMap";
import { CompleteJobDialog } from "@/components/mechanic/CompleteJobDialog";
import { useJobActions } from "@/components/mechanic/useMechanicActions";
import { nextJobAction } from "@/components/mechanic/jobLogic";
import { amountOf, carLabel, exactTime, formatKES, serviceTypeLabel } from "@/components/admin/requestLogic";
import { useMechanicLocation } from "@/hooks/useMechanicLocation";
import type { ServiceRequest } from "@/hooks/useServiceRequests";
import { cn } from "@/lib/utils";

export function JobCard({ job, highlight, className }: { job: ServiceRequest; highlight?: boolean; className?: string }) {
  const { start, complete, isPending } = useJobActions();
  const { isTracking, activeRequestId, startTracking, stopTracking } = useMechanicLocation();
  const [showMap, setShowMap] = useState(!!highlight);
  const [trackingBusy, setTrackingBusy] = useState(false);
  const action = nextJobAction(job);
  const sharingHere = isTracking && activeRequestId === job.id;
  const sharingElsewhere = isTracking && !sharingHere;
  const amount = amountOf(job);

  const toggleTracking = async () => {
    setTrackingBusy(true);
    try {
      if (sharingHere) await stopTracking();
      else await startTracking(job.id);
    } finally {
      setTrackingBusy(false);
    }
  };

  return (
    <article className={cn("rounded-xl border bg-card", highlight ? "border-primary" : "border-border", className)}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-4">
        <div className="min-w-0">
          <p className="truncate font-semibold">{job.client_name || "Client"}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {serviceTypeLabel(job.service_type)} · <span className="font-mono">#{job.id.slice(0, 8).toUpperCase()}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {job.service_type === "emergency_rescue" && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-destructive">
              <span className="h-1.5 w-1.5 rounded-full bg-destructive" aria-hidden />
              Emergency
            </span>
          )}
          <StatusBadge status={job.status} />
        </div>
      </header>

      <div className="space-y-4 p-4">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Car</dt>
            <dd className="break-words font-medium">
              {carLabel(job)}
              {job.license_plate && <span className="ml-1 font-mono text-muted-foreground">{job.license_plate}</span>}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Price</dt>
            <dd className="font-medium">
              {amount === null ? "Not set" : formatKES(amount)}
              <span className="ml-2 align-middle">
                <StatusBadge kind="payment" status={job.payment_status} />
              </span>
            </dd>
          </div>
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-xs text-muted-foreground">Problem</dt>
            <dd className="whitespace-pre-wrap break-words">{job.problem_description?.trim() || "No description given."}</dd>
          </div>
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-xs text-muted-foreground">Location</dt>
            <dd className="flex items-start gap-1.5 break-words">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              {job.location_address || "No address given"}
            </dd>
          </div>
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-xs text-muted-foreground">Requested</dt>
            <dd>{exactTime(job.created_at)}</dd>
          </div>
        </dl>

        {showMap ? (
          <JobMap job={job} />
        ) : (
          <Button variant="ghost" size="sm" className="px-0" onClick={() => setShowMap(true)}>
            <MapPin aria-hidden />
            Show map
          </Button>
        )}

        {action && (
          <div className="rounded-lg border border-border p-3 text-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2">
                <span
                  className={cn("h-2 w-2 shrink-0 rounded-full", sharingHere ? "bg-success" : "bg-muted-foreground")}
                  aria-hidden
                />
                {sharingHere
                  ? "Sharing your live location with the client"
                  : sharingElsewhere
                    ? "Sharing your location for another job"
                    : "Location sharing is off"}
              </p>
              <Button variant="outline" size="sm" onClick={toggleTracking} disabled={trackingBusy}>
                {trackingBusy ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : sharingHere ? (
                  <NavigationOff aria-hidden />
                ) : (
                  <Navigation aria-hidden />
                )}
                {sharingHere ? "Stop sharing" : sharingElsewhere ? "Share for this job" : "Share location"}
              </Button>
            </div>
          </div>
        )}
      </div>

      <footer className="flex flex-col gap-2 border-t border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="outline" className="w-full sm:w-auto" asChild>
          <a href={`tel:${job.client_phone}`}>
            <Phone aria-hidden />
            Call {job.client_phone}
          </a>
        </Button>
        {action === "start" && (
          <Button className="w-full sm:w-auto" disabled={isPending} onClick={() => start(job)}>
            {isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Play aria-hidden />}
            Start job
          </Button>
        )}
        {action === "complete" && (
          <CompleteJobDialog job={job} disabled={isPending} onComplete={(price) => complete(job, price)} />
        )}
      </footer>
    </article>
  );
}

/** Map with the client pin and, while sharing for this job, your own pin. */
function JobMap({ job }: { job: ServiceRequest }) {
  const { location } = useMechanicLocation(job.id);
  const lat = location?.is_tracking ? Number(location.latitude) : null;
  const lng = location?.is_tracking ? Number(location.longitude) : null;
  const mine = useMemo<[number, number] | null>(() => (lat !== null && lng !== null ? [lat, lng] : null), [lat, lng]);
  return <LocationMap lat={job.location_lat} lng={job.location_lng} label={job.location_address} mechanic={mine} />;
}
