import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { StatTile } from "@/components/staff/StatTile";
import { RequestList } from "@/components/admin/RequestRow";
import { RequestDetailSheet } from "@/components/admin/RequestDetailSheet";
import { computeAdminKpis, formatKES, needsAction } from "@/components/admin/requestLogic";
import { useAllRequests } from "@/hooks/useServiceRequests";
import { useMechanics } from "@/hooks/useMechanics";

const LATEST_LIMIT = 8;

export default function AdminDashboard() {
  const { requests, isLoading, error, refetch } = useAllRequests();
  const { mechanics, isLoading: mechanicsLoading } = useMechanics();
  const [openId, setOpenId] = useState<string | null>(null);

  const kpis = useMemo(() => computeAdminKpis(requests, new Date()), [requests]);
  const needingAction = useMemo(() => requests.filter(needsAction), [requests]);
  const latest = needingAction.slice(0, LATEST_LIMIT);
  const selected = requests.find((r) => r.id === openId) ?? null;

  return (
    <AdminLayout>
      <PageHeader title="Dashboard" description="What needs you now, from live request data." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Waiting" value={kpis.waiting} hint="Pending or approved" loading={isLoading} />
        <StatTile label="On the road" value={kpis.onTheRoad} hint="Assigned or in progress" loading={isLoading} />
        <StatTile label="Completed today" value={kpis.completedToday} loading={isLoading} />
        <StatTile
          label="Paid this week"
          value={formatKES(kpis.paidThisWeek)}
          hint="Paid jobs completed since Monday"
          loading={isLoading}
        />
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-semibold">Needs action</h2>
            <p className="text-sm text-muted-foreground">
              {isLoading || error
                ? "Approve, assign or confirm payment."
                : needingAction.length > latest.length
                  ? `Newest ${latest.length} of ${needingAction.length}`
                  : `${needingAction.length} ${needingAction.length === 1 ? "request" : "requests"}`}
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/admin/requests">
              All requests
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
        <RequestList
          requests={latest}
          isLoading={isLoading}
          error={error}
          onRetry={() => refetch()}
          onOpen={(r) => setOpenId(r.id)}
          selectedId={openId}
          showAction
          loadingRows={4}
          empty={
            <EmptyState
              icon={CheckCircle2}
              title="Nothing needs you right now"
              description="New requests and M-Pesa codes to confirm will show up here."
            />
          }
        />
      </section>

      <RequestDetailSheet
        request={selected}
        mechanics={mechanics ?? []}
        mechanicsLoading={mechanicsLoading}
        onOpenChange={(open) => !open && setOpenId(null)}
      />
    </AdminLayout>
  );
}
