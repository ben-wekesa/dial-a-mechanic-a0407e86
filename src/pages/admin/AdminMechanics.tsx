import { useMemo, useState } from "react";
import { Mail, Phone, Plus, Search, SearchX, Star, Users } from "lucide-react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingRows } from "@/components/shared/LoadingRows";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatTile } from "@/components/staff/StatTile";
import { DotLabel } from "@/components/staff/DotLabel";
import { PersonAvatar } from "@/components/staff/PersonAvatar";
import { CreateMechanicDialog } from "@/components/admin/CreateMechanicDialog";
import { useMechanics } from "@/hooks/useMechanics";
import { useAllRequests } from "@/hooks/useServiceRequests";

interface JobCounts {
  active: number;
  completed: number;
}

export default function AdminMechanics() {
  const { mechanics, isLoading, error } = useMechanics();
  const { requests, isLoading: requestsLoading } = useAllRequests();
  const [query, setQuery] = useState("");

  // Job counts from the requests themselves (not a stored counter).
  const counts = useMemo(() => {
    const map = new Map<string, JobCounts>();
    for (const r of requests) {
      if (!r.mechanic_id) continue;
      const c = map.get(r.mechanic_id) ?? { active: 0, completed: 0 };
      if (r.status === "assigned" || r.status === "in_progress") c.active += 1;
      if (r.status === "completed") c.completed += 1;
      map.set(r.mechanic_id, c);
    }
    return map;
  }, [requests]);

  const list = mechanics ?? [];
  const q = query.trim().toLowerCase();
  const filtered = list
    .filter((m) =>
      !q
        ? true
        : [m.profile?.full_name, m.profile?.email, m.profile?.phone, ...(m.specializations ?? [])]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(q),
    )
    .sort(
      (a, b) =>
        Number(!!b.is_available) - Number(!!a.is_available) ||
        (a.profile?.full_name ?? "").localeCompare(b.profile?.full_name ?? ""),
    );

  const available = list.filter((m) => m.is_available).length;
  const onJob = list.filter((m) => (counts.get(m.id)?.active ?? 0) > 0).length;

  return (
    <AdminLayout>
      <PageHeader
        title="Mechanics"
        description="Who can take jobs right now."
        actions={
          <CreateMechanicDialog>
            <Button>
              <Plus aria-hidden />
              Add mechanic
            </Button>
          </CreateMechanicDialog>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Mechanics" value={list.length} loading={isLoading} />
        <StatTile label="Available" value={available} loading={isLoading} />
        <StatTile label="On a job" value={onJob} loading={isLoading || requestsLoading} />
      </div>

      <div className="relative mt-6">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          aria-label="Search mechanics"
          placeholder="Search name, phone, email or skill"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="mt-4">
        {isLoading ? (
          <LoadingRows rows={4} withAvatar />
        ) : error ? (
          <ErrorState title="Could not load mechanics" error={error} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No mechanics yet"
            description="Add a mechanic to start assigning jobs."
          />
        ) : filtered.length === 0 ? (
          <EmptyState icon={SearchX} title="No mechanics match" description="Try another name or skill." />
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {filtered.map((m) => {
              const c = counts.get(m.id) ?? { active: 0, completed: 0 };
              const rating = m.rating && m.rating > 0 ? m.rating.toFixed(1) : null;
              return (
                <li key={m.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <PersonAvatar name={m.profile?.full_name} url={m.profile?.avatar_url} />
                    <div className="min-w-0">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="truncate font-semibold">{m.profile?.full_name || "Unnamed mechanic"}</span>
                        <DotLabel tone={m.is_available ? "success" : "muted"}>
                          {m.is_available ? "Available" : "Unavailable"}
                        </DotLabel>
                      </div>
                      <p className="mt-0.5 truncate text-sm text-muted-foreground">
                        {m.specializations?.length ? m.specializations.join(", ") : "No skills listed"}
                      </p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-3 gap-2 text-sm md:w-72 md:shrink-0">
                    <div>
                      <dt className="text-xs text-muted-foreground">Active</dt>
                      <dd className="font-semibold tabular-nums">{requestsLoading ? "-" : c.active}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Completed</dt>
                      <dd className="font-semibold tabular-nums">{requestsLoading ? "-" : c.completed}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Rating</dt>
                      <dd className="flex items-center gap-1 font-semibold tabular-nums">
                        {rating ? (
                          <>
                            <Star className="h-3.5 w-3.5" aria-hidden />
                            {rating}
                          </>
                        ) : (
                          <span className="font-normal text-muted-foreground">Not rated</span>
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex gap-2 md:shrink-0">
                    {m.profile?.phone && (
                      <Button variant="outline" size="sm" className="flex-1 md:flex-none" asChild>
                        <a href={`tel:${m.profile.phone}`} aria-label={`Call ${m.profile.full_name}`}>
                          <Phone aria-hidden />
                          Call
                        </a>
                      </Button>
                    )}
                    {m.profile?.email && (
                      <Button variant="outline" size="sm" className="flex-1 md:flex-none" asChild>
                        <a href={`mailto:${m.profile.email}`} aria-label={`Email ${m.profile.full_name}`}>
                          <Mail aria-hidden />
                          Email
                        </a>
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </AdminLayout>
  );
}
