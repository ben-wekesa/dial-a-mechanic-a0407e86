/**
 * Progress steps for one request: Pending > Approved > Assigned > In progress
 * > Completed. Vertical on phones, horizontal from sm up.
 *
 *   <OrderProgress status={order.status} />
 */
import { Check } from "lucide-react";
import { requestStatusConfig, type RequestStatus } from "@/lib/status";
import { PROGRESS_STEPS, progressStepIndex } from "@/components/orders/orderHelpers";
import { cn } from "@/lib/utils";

export function OrderProgress({ status }: { status: RequestStatus }) {
  const current = progressStepIndex(status);

  return (
    <ol className="flex flex-col gap-3 sm:grid sm:grid-cols-5 sm:gap-2" aria-label="Order progress">
      {PROGRESS_STEPS.map((step, index) => {
        const done = index < current || status === "completed";
        const isCurrent = index === current && status !== "completed";
        return (
          <li
            key={step}
            className="flex min-w-0 items-center gap-3 sm:flex-col sm:items-start sm:gap-2"
            aria-current={isCurrent ? "step" : undefined}
          >
            <div className="flex w-full items-center gap-2 sm:w-full">
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold tabular-nums",
                  done && "border-foreground bg-foreground text-background",
                  isCurrent && "border-primary bg-primary text-primary-foreground",
                  !done && !isCurrent && "border-border text-muted-foreground",
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : index + 1}
              </span>
              <span
                className={cn("hidden h-px flex-1 sm:block", index < current ? "bg-foreground" : "bg-border")}
                aria-hidden
              />
            </div>
            <span
              className={cn(
                "text-sm sm:text-xs",
                done || isCurrent ? "font-semibold text-foreground" : "text-muted-foreground",
              )}
            >
              {requestStatusConfig[step].label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
