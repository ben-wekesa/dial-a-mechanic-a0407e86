/** Available-for-jobs switch, saved on the mechanic's own row. `<AvailabilityCard />` */
import { Switch } from "@/components/ui/switch";
import { useAvailability } from "@/components/mechanic/useMechanicActions";
import { cn } from "@/lib/utils";

export function AvailabilityCard({ className }: { className?: string }) {
  const { available, set, isPending, hasMechanicRow } = useAvailability();
  return (
    <div className={cn("flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4", className)}>
      <div className="min-w-0">
        <p id="availability-label" className="flex items-center gap-2 font-semibold">
          <span className={cn("h-2 w-2 shrink-0 rounded-full", available ? "bg-success" : "bg-muted-foreground")} aria-hidden />
          {available ? "Available for jobs" : "Not taking jobs"}
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {available ? "Admins can assign new jobs to you." : "Turn on when you are ready for new jobs."}
        </p>
      </div>
      <Switch
        aria-labelledby="availability-label"
        checked={available}
        disabled={isPending || !hasMechanicRow}
        onCheckedChange={set}
      />
    </div>
  );
}
