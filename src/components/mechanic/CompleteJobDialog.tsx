/**
 * Confirm completion with the final price (KES), prefilled from the final
 * price or the admin's estimate. On a paid job the price cannot change, so
 * the field is shown read-only.
 *
 *   <CompleteJobDialog job={job} onComplete={(price) => complete(job, price)} disabled={isPending} />
 */
import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { ServiceRequest } from "@/hooks/useServiceRequests";
import { amountOf, formatKES, parsePrice, pricePrefill } from "@/components/admin/requestLogic";
import { canEditPrice } from "@/components/mechanic/jobLogic";

interface CompleteJobDialogProps {
  job: ServiceRequest;
  disabled?: boolean;
  /** Resolve true to close the dialog. `price` is null when the price may not change. */
  onComplete: (price: number | null) => Promise<boolean>;
}

export function CompleteJobDialog({ job, disabled, onComplete }: CompleteJobDialogProps) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const editable = canEditPrice(job);

  const openChange = (next: boolean) => {
    if (busy) return;
    if (next) {
      setValue(pricePrefill(job));
      setError(null);
    }
    setOpen(next);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    let price: number | null = null;
    if (editable) {
      const parsed = parsePrice(value);
      if (!parsed.ok) {
        setError(parsed.error);
        return;
      }
      price = parsed.value;
    }
    setBusy(true);
    const ok = await onComplete(price);
    setBusy(false);
    if (ok) setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={openChange}>
      <DialogTrigger asChild>
        <Button className="w-full sm:w-auto" disabled={disabled}>
          <CheckCircle2 aria-hidden />
          Complete job
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>Complete this job?</DialogTitle>
            <DialogDescription>
              {editable
                ? "Confirm the final price. The client pays this amount by M-Pesa."
                : "The client has already paid, so the price stays as it is."}
            </DialogDescription>
          </DialogHeader>

          <div className="my-6 space-y-2">
            <Label htmlFor={`final-${job.id}`}>Final price (KES)</Label>
            {editable ? (
              <>
                <Input
                  id={`final-${job.id}`}
                  inputMode="decimal"
                  autoComplete="off"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby={`final-${job.id}-hint`}
                  autoFocus
                />
                <p id={`final-${job.id}-hint`} className="text-xs text-muted-foreground">
                  {job.estimated_cost !== null
                    ? `Admin estimate: ${formatKES(job.estimated_cost)}. Change it if the work cost more or less.`
                    : "No estimate was set. Enter what the client should pay."}
                </p>
                {error && (
                  <p className="text-sm text-destructive" role="alert">
                    {error}
                  </p>
                )}
              </>
            ) : (
              <p id={`final-${job.id}`} className="text-lg font-semibold">
                {formatKES(amountOf(job))}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" onClick={() => openChange(false)} disabled={busy}>
              Back
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="animate-spin" aria-hidden />}
              Complete job
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
