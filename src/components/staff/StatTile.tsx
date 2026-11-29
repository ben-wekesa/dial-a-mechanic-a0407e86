/**
 * Flat KPI tile for admin and mechanic pages.
 *
 *   <StatTile label="Waiting" value={4} hint="Pending or approved" />
 *   <StatTile label="Paid this week" value={formatKES(n)} onClick={...} active />
 *
 * With onClick it renders a button (used as a filter shortcut).
 */
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface StatTileProps {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  loading?: boolean;
  onClick?: () => void;
  active?: boolean;
  className?: string;
}

export function StatTile({ label, value, hint, loading, onClick, active, className }: StatTileProps) {
  const body = (
    <>
      <span className="block truncate text-xs font-medium text-muted-foreground">{label}</span>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-16" />
      ) : (
        <span className="mt-1 block truncate text-2xl font-bold tabular-nums tracking-tight">{value}</span>
      )}
      {hint && <span className="mt-1 block truncate text-xs text-muted-foreground">{hint}</span>}
    </>
  );
  const base = cn(
    "min-w-0 rounded-xl border bg-card p-4 text-left",
    active ? "border-primary" : "border-border",
    className,
  );
  if (!onClick) return <div className={base}>{body}</div>;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        base,
        "transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      {body}
    </button>
  );
}
