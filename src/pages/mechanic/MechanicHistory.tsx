import { useMemo, useState } from "react";
import { History } from "lucide-react";
import { MechanicLayout } from "@/components/layout/MechanicLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingRows } from "@/components/shared/LoadingRows";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatTile } from "@/components/staff/StatTile";
import { NoMechanicRow } from "@/components/mechanic/NoMechanicRow";
import { historyTotals, isHistoryJob } from "@/components/mechanic/jobLogic";
import { amountOf, areaOf, carLabel, exactTime, formatKES, serviceTypeLabel } from "@/components/admin/requestLogic";
import { useMechanicJobs } from "@/hooks/useServiceRequests";

type Show = "all" | "completed" | "cancelled";

const finishedAt = (j: { completed_at: string | null; updated_at: string }) => j.completed_at ?? j.updated_at;

export default function MechanicHistory() {
  const { requests: jobs, isLoading, error, refetch, hasMechanicRow } = useMechanicJobs();
  const [show, setShow] = useState<Show>("all");

  const history = useMemo(
    () =>
      jobs
        .filter(isHistoryJob)
        .sort((a, b) => new Date(finishedAt(b)).getTime() - new Date(finishedAt(a)).getTime()),
    [jobs],
  );
  const totals = useMemo(() => historyTotals(history), [history]);
  const visible = show === "all" ? history : history.filter((j) => j.status === show);

  return (
    <MechanicLayout>
      <PageHeader
        title="Job history"
        description="Finished and cancelled jobs with their price and payment."
        actions={
          <Select value={show} onValueChange={(v) => setShow(v as Show)}>
            <SelectTrigger className="w-40" aria-label="Show">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      {isLoading ? (
        <LoadingRows rows={5} />
      ) : error ? (
        <ErrorState title="Could not load your history" error={error} onRetry={() => refetch()} />
      ) : !hasMechanicRow ? (
        <NoMechanicRow />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatTile label="Completed" value={totals.completed} className="col-span-2 sm:col-span-1" />
            <StatTile label="Billed" value={formatKES(totals.billed)} hint="Completed jobs" />
            <StatTile label="Paid" value={formatKES(totals.paid)} hint="Confirmed by admin" />
          </div>

          <div className="mt-6">
            {visible.length === 0 ? (
              <EmptyState
                icon={History}
                title={history.length === 0 ? "No finished jobs yet" : "Nothing to show"}
                description={history.length === 0 ? "Completed and cancelled jobs show up here." : "Try another filter."}
              />
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {visible.map((job) => {
                  const amount = amountOf(job);
                  const changed =
                    job.final_cost !== null && job.estimated_cost !== null && job.final_cost !== job.estimated_cost;
                  return (
                    <li key={job.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{job.client_name || "Client"}</p>
                        <p className="truncate text-sm text-muted-foreground">
                          {[serviceTypeLabel(job.service_type), carLabel(job), areaOf(job.location_address)].join(" · ")}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {job.status === "completed" ? "Completed " : "Cancelled "}
                          {exactTime(finishedAt(job))}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                        <span className="font-semibold tabular-nums">
                          {amount === null ? <span className="font-normal text-muted-foreground">No price</span> : formatKES(amount)}
                        </span>
                        {changed && (
                          <span className="text-xs text-muted-foreground">Estimate {formatKES(job.estimated_cost)}</span>
                        )}
                        <div className="flex gap-1.5">
                          <StatusBadge status={job.status} />
                          {job.status === "completed" && <StatusBadge kind="payment" status={job.payment_status} />}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </MechanicLayout>
  );
}
