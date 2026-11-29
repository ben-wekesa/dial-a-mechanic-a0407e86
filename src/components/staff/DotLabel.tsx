/**
 * Neutral pill with a coloured dot, for states that are not request/payment
 * statuses (availability, roles, SMS result). Same look as StatusBadge.
 *
 *   <DotLabel tone="success">Available</DotLabel>
 */
import type { ReactNode } from "react";
import { statusToneDotClass, type StatusTone } from "@/lib/status";
import { cn } from "@/lib/utils";

export function DotLabel({ tone, children, className }: { tone: StatusTone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-medium text-foreground",
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", statusToneDotClass[tone])} aria-hidden />
      {children}
    </span>
  );
}
