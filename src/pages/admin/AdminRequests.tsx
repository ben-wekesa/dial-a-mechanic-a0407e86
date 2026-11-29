import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ClipboardList, Search, SearchX } from "lucide-react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatTile } from "@/components/staff/StatTile";
import { RequestList } from "@/components/admin/RequestRow";
import { RequestDetailSheet } from "@/components/admin/RequestDetailSheet";
import {
  computeAdminKpis,
  filterRequests,
  type PaymentFilter,
  type StatusFilter,
} from "@/components/admin/requestLogic";
import { PAYMENT_STATUSES, REQUEST_STATUSES, paymentStatusConfig, requestStatusConfig } from "@/lib/status";
import { useAllRequests } from "@/hooks/useServiceRequests";
import { useMechanics } from "@/hooks/useMechanics";

const STATUS_VALUES: StatusFilter[] = ["all", "active", ...REQUEST_STATUSES];
const PAYMENT_VALUES: PaymentFilter[] = ["all", ...PAYMENT_STATUSES];

const pick = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T =>
  value && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;

export default function AdminRequests() {
  const { requests, isLoading, error, refetch } = useAllRequests();
  const { mechanics, isLoading: mechanicsLoading } = useMechanics();
  const [params, setParams] = useSearchParams();

  const status = pick(params.get("status"), STATUS_VALUES, "all");
  const payment = pick(params.get("payment"), PAYMENT_VALUES, "all");
  const query = params.get("q") ?? "";
  const openId = params.get("id");

  const setParam = (key: string, value: string | null) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (!value || value === "all") next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );
  };

  const kpis = useMemo(() => computeAdminKpis(requests, new Date()), [requests]);
  const filtered = useMemo(
    () => filterRequests(requests, { status, payment, query }),
    [requests, status, payment, query],
  );
  const selected = openId ? (requests.find((r) => r.id === openId) ?? null) : null;
  const hasFilters = status !== "all" || payment !== "all" || query.trim() !== "";

  const quick = (nextStatus: StatusFilter, nextPayment: PaymentFilter = "all") => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        const same = status === nextStatus && payment === nextPayment;
        next.delete("status");
        next.delete("payment");
        if (!same) {
          if (nextStatus !== "all") next.set("status", nextStatus);
          if (nextPayment !== "all") next.set("payment", nextPayment);
        }
        return next;
      },
      { replace: true },
    );
  };

  return (
    <AdminLayout>
      <PageHeader title="Requests" description="Every service request, newest first." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Pending"
          value={requests.filter((r) => r.status === "pending").length}
          loading={isLoading}
          onClick={() => quick("pending")}
          active={status === "pending" && payment === "all"}
        />
        <StatTile
          label="Approved, no mechanic"
          value={requests.filter((r) => r.status === "approved").length}
          loading={isLoading}
          onClick={() => quick("approved")}
          active={status === "approved" && payment === "all"}
        />
        <StatTile
          label="On the road"
          value={kpis.onTheRoad}
          loading={isLoading}
          onClick={() => quick("in_progress")}
          active={status === "in_progress" && payment === "all"}
        />
        <StatTile
          label="Payments to confirm"
          value={kpis.paymentsToConfirm}
          loading={isLoading}
          onClick={() => quick("all", "pending")}
          active={status === "all" && payment === "pending"}
        />
      </div>

      <div className="mt-6 flex flex-col gap-3 md:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            aria-label="Search requests"
            placeholder="Search name, phone, car, plate, area"
            value={query}
            onChange={(e) => setParam("q", e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 md:flex">
          <Select value={status} onValueChange={(v) => setParam("status", v)}>
            <SelectTrigger className="md:w-44" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Open (not done)</SelectItem>
              {REQUEST_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {requestStatusConfig[s].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={payment} onValueChange={(v) => setParam("payment", v)}>
            <SelectTrigger className="md:w-44" aria-label="Filter by payment">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All payments</SelectItem>
              {PAYMENT_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {paymentStatusConfig[s].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mb-3 mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <span>
          {isLoading ? "Loading" : `${filtered.length} of ${requests.length} ${requests.length === 1 ? "request" : "requests"}`}
        </span>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={() => setParams(openId ? { id: openId } : {}, { replace: true })}>
            Clear filters
          </Button>
        )}
      </div>

      <RequestList
        requests={filtered}
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        onOpen={(r) => setParam("id", r.id)}
        selectedId={openId}
        empty={
          requests.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No requests yet" description="Client requests will show up here." />
          ) : (
            <EmptyState
              icon={SearchX}
              title="No requests match"
              description="Try another status, payment or search."
            />
          )
        }
      />

      <RequestDetailSheet
        request={selected}
        mechanics={mechanics ?? []}
        mechanicsLoading={mechanicsLoading}
        onOpenChange={(open) => !open && setParam("id", null)}
      />
    </AdminLayout>
  );
}
