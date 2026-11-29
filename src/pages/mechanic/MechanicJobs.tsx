import { Coffee } from "lucide-react";
import { MechanicLayout } from "@/components/layout/MechanicLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingRows } from "@/components/shared/LoadingRows";
import { JobCard } from "@/components/mechanic/JobCard";
import { NoMechanicRow } from "@/components/mechanic/NoMechanicRow";
import { currentJob, isActiveJob } from "@/components/mechanic/jobLogic";
import { useMechanicJobs } from "@/hooks/useServiceRequests";

export default function MechanicJobs() {
  const { requests: jobs, isLoading, error, refetch, hasMechanicRow } = useMechanicJobs();
  const active = jobs.filter(isActiveJob);
  const current = currentJob(active);
  // Current job first, then the rest oldest first (first come, first served).
  const ordered = [
    ...(current ? [current] : []),
    ...active
      .filter((j) => j.id !== current?.id)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
  ];

  return (
    <MechanicLayout>
      <PageHeader
        title="My jobs"
        description="Jobs assigned to you. Start a job when you set off, complete it when the work is done."
      />
      {isLoading ? (
        <LoadingRows rows={3} />
      ) : error ? (
        <ErrorState title="Could not load your jobs" error={error} onRetry={() => refetch()} />
      ) : !hasMechanicRow ? (
        <NoMechanicRow />
      ) : ordered.length === 0 ? (
        <EmptyState
          icon={Coffee}
          title="No open jobs"
          description="New jobs show up here as soon as an admin assigns them to you."
        />
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          {ordered.map((job) => (
            <JobCard key={job.id} job={job} highlight={job.id === current?.id} />
          ))}
        </div>
      )}
    </MechanicLayout>
  );
}
