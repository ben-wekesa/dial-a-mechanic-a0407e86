import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Coffee } from "lucide-react";
import { MechanicLayout } from "@/components/layout/MechanicLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingRows } from "@/components/shared/LoadingRows";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { StatTile } from "@/components/staff/StatTile";
import { AvailabilityCard } from "@/components/mechanic/AvailabilityCard";
import { JobCard } from "@/components/mechanic/JobCard";
import { NoMechanicRow } from "@/components/mechanic/NoMechanicRow";
import { currentJob, isActiveJob, todaysJobs } from "@/components/mechanic/jobLogic";
import { amountOf, areaOf, formatKES, requestTime } from "@/components/admin/requestLogic";
import { useMechanicJobs } from "@/hooks/useServiceRequests";
import { useAuth } from "@/hooks/useAuth";

export default function MechanicDashboard() {
  const { profile } = useAuth();
  const { requests: jobs, isLoading, error, refetch, hasMechanicRow } = useMechanicJobs();
  const now = new Date();
  const current = useMemo(() => currentJob(jobs), [jobs]);
  const today = todaysJobs(jobs, now);
  const others = today.filter((j) => j.id !== current?.id);
  const firstName = profile?.full_name?.split(/\s+/)[0];

  return (
    <MechanicLayout>
      <PageHeader
        title={firstName ? `Hi ${firstName}` : "Dashboard"}
        description={now.toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long" })}
      />

      {isLoading ? (
        <LoadingRows rows={3} />
      ) : error ? (
        <ErrorState title="Could not load your jobs" error={error} onRetry={() => refetch()} />
      ) : !hasMechanicRow ? (
        <NoMechanicRow />
      ) : (
        <div className="space-y-8">
          <AvailabilityCard />

          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Open jobs" value={jobs.filter(isActiveJob).length} />
            <StatTile
              label="Done today"
              value={today.filter((j) => j.status === "completed").length}
            />
          </div>

          <section>
            <h2 className="mb-3 font-semibold">Current job</h2>
            {current ? (
              <JobCard job={current} highlight />
            ) : (
              <EmptyState
                icon={Coffee}
                title="No job right now"
                description="When an admin assigns you a job it shows up here."
              />
            )}
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-semibold">Today</h2>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/mechanic/jobs">
                  My jobs
                  <ArrowRight aria-hidden />
                </Link>
              </Button>
            </div>
            {others.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                No other jobs today.
              </p>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {others.map((job) => {
                  const amount = amountOf(job);
                  return (
                    <li key={job.id} className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{job.client_name || "Client"}</p>
                        <p className="truncate text-sm text-muted-foreground">
                          {areaOf(job.location_address)} · {requestTime(job.created_at)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="text-sm font-semibold tabular-nums">{amount === null ? "" : formatKES(amount)}</span>
                        <StatusBadge status={job.status} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </MechanicLayout>
  );
}
