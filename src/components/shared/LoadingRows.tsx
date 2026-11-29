/**
 * Skeleton placeholder for a list while it loads.
 *
 *   if (isLoading) return <LoadingRows />;            // 5 rows
 *   <LoadingRows rows={3} />                          // fewer rows
 *   <LoadingRows rows={4} withAvatar />               // leading circle
 */
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface LoadingRowsProps {
  rows?: number;
  withAvatar?: boolean;
  className?: string;
}

export function LoadingRows({ rows = 5, withAvatar = false, className }: LoadingRowsProps) {
  return (
    <div className={cn("divide-y divide-border rounded-xl border border-border", className)} role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 p-4">
          {withAvatar && <Skeleton className="h-10 w-10 shrink-0 rounded-full" />}
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="h-5 w-20 shrink-0 rounded-full" />
        </div>
      ))}
      <span className="sr-only">Loading</span>
    </div>
  );
}
