/**
 * Shown when a list or page failed to load.
 *
 *   const { requests, isLoading, error, refetch } = useClientRequests();
 *   if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
 *
 * `title` defaults to "Something went wrong"; the error message is shown
 * underneath when available.
 */
import type { ReactNode } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: ReactNode;
  /** An Error, a message, or anything with a `message`. */
  error?: unknown;
  description?: ReactNode;
  onRetry?: () => void;
  className?: string;
}

function messageOf(error: unknown): string | null {
  if (!error) return null;
  if (typeof error === "string") return error;
  if (typeof error === "object" && "message" in error && typeof error.message === "string") return error.message;
  return null;
}

export function ErrorState({ title = "Something went wrong", error, description, onRetry, className }: ErrorStateProps) {
  const detail = description ?? messageOf(error);
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-border px-6 py-12 text-center",
        className,
      )}
    >
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="h-5 w-5 text-destructive" aria-hidden />
      </span>
      <p className="font-semibold">{title}</p>
      {detail && <p className="mt-1 max-w-sm break-words text-sm text-muted-foreground">{detail}</p>}
      {onRetry && (
        <Button variant="outline" className="mt-6" onClick={onRetry}>
          <RotateCw className="h-4 w-4" aria-hidden />
          Try again
        </Button>
      )}
    </div>
  );
}
