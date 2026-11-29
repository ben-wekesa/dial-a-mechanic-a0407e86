/**
 * Admin detail sheet for one request: next step (approve / assign with an
 * estimate / mark paid / cancel), client, vehicle, location map, problem,
 * timeline with exact times, price and payment, admin notes.
 *
 *   <RequestDetailSheet request={selected} mechanics={mechanics} onOpenChange={...} />
 *
 * Opens when `request` is set. All writes go through useRequestActions.
 */
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Check, Loader2, Mail, Pencil, Phone, UserCheck, X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { InfoRow, Section } from "@/components/staff/Section";
import { LocationMap } from "@/components/staff/LocationMap";
import { ConfirmButton } from "@/components/staff/ConfirmButton";
import type { ServiceRequest } from "@/hooks/useServiceRequests";
import type { useMechanics } from "@/hooks/useMechanics";
import { useRequestActions, type RequestActions } from "@/components/admin/useRequestActions";
import {
  amountOf,
  carLabel,
  exactTime,
  formatKES,
  parsePrice,
  pricePrefill,
  serviceTypeLabel,
} from "@/components/admin/requestLogic";

export type MechanicOption = NonNullable<ReturnType<typeof useMechanics>["mechanics"]>[number];

interface RequestDetailSheetProps {
  request: ServiceRequest | null;
  mechanics: MechanicOption[];
  mechanicsLoading?: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RequestDetailSheet({ request, mechanics, mechanicsLoading, onOpenChange }: RequestDetailSheetProps) {
  const actions = useRequestActions();
  return (
    <Sheet open={!!request} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full max-w-full overflow-y-auto p-0 sm:max-w-lg"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {request && (
          <RequestDetail
            key={request.id}
            request={request}
            mechanics={mechanics}
            mechanicsLoading={mechanicsLoading}
            actions={actions}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function RequestDetail({
  request,
  mechanics,
  mechanicsLoading,
  actions,
}: {
  request: ServiceRequest;
  mechanics: MechanicOption[];
  mechanicsLoading?: boolean;
  actions: RequestActions;
}) {
  const mechanic = mechanics.find((m) => m.id === request.mechanic_id);
  const mechanicName = mechanic?.profile?.full_name || (request.mechanic_id ? "Assigned mechanic" : null);

  return (
    <div className="flex flex-col">
      <SheetHeader className="space-y-2 border-b border-border p-4 pr-12 text-left sm:p-6 sm:pr-12">
        <SheetTitle className="break-words text-lg">{request.client_name || "Client"}</SheetTitle>
        <SheetDescription>
          <span className="font-mono">#{request.id.slice(0, 8).toUpperCase()}</span> · {serviceTypeLabel(request.service_type)}
        </SheetDescription>
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={request.status} />
          <StatusBadge kind="payment" status={request.payment_status} />
          {request.service_type === "emergency_rescue" && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-destructive">
              <span className="h-1.5 w-1.5 rounded-full bg-destructive" aria-hidden />
              Emergency
            </span>
          )}
        </div>
      </SheetHeader>

      <div className="space-y-6 p-4 sm:p-6">
        <NextStep request={request} mechanics={mechanics} mechanicsLoading={mechanicsLoading} actions={actions} />

        <Section title="Client">
          <div className="divide-y divide-border rounded-lg border border-border px-3">
            <InfoRow label="Name">{request.client_name || "Not given"}</InfoRow>
            <InfoRow label="Phone">
              <a href={`tel:${request.client_phone}`} className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline">
                <Phone className="h-3.5 w-3.5" aria-hidden />
                {request.client_phone}
              </a>
            </InfoRow>
            <InfoRow label="Email">
              <a href={`mailto:${request.client_email}`} className="inline-flex items-center gap-1.5 break-all underline-offset-4 hover:underline">
                <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {request.client_email}
              </a>
            </InfoRow>
          </div>
        </Section>

        <Section title="Vehicle">
          <div className="divide-y divide-border rounded-lg border border-border px-3">
            <InfoRow label="Car">{carLabel(request)}</InfoRow>
            <InfoRow label="Plate">
              <span className="font-mono">{request.license_plate || "Not given"}</span>
            </InfoRow>
            <InfoRow label="Service">{serviceTypeLabel(request.service_type)}</InfoRow>
          </div>
        </Section>

        <Section title="Location">
          <p className="mb-3 break-words text-sm">{request.location_address || "No address given"}</p>
          <LocationMap lat={request.location_lat} lng={request.location_lng} label={request.location_address} />
        </Section>

        <Section title="Problem">
          <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
            {request.problem_description?.trim() || "No description given."}
          </p>
        </Section>

        <Section title="Timeline">
          <ol className="space-y-3 border-l border-border pl-4">
            <TimelineItem label="Requested" time={exactTime(request.created_at)} />
            {mechanicName && <TimelineItem label={`Mechanic: ${mechanicName}`} />}
            <TimelineItem label="Work started" time={exactTime(request.started_at)} />
            <TimelineItem label="Completed" time={exactTime(request.completed_at)} />
            {request.status === "cancelled" && <TimelineItem label="Cancelled" />}
            <TimelineItem label="Last change" time={exactTime(request.updated_at)} muted />
          </ol>
        </Section>

        <PriceSection request={request} actions={actions} />

        <NotesSection request={request} actions={actions} />
      </div>
    </div>
  );
}

function TimelineItem({ label, time, muted }: { label: string; time?: string | null; muted?: boolean }) {
  const done = time !== null;
  return (
    <li className="relative">
      <span
        className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ${done && !muted ? "bg-foreground" : "bg-border"}`}
        aria-hidden
      />
      <p className={`text-sm ${done ? "font-medium" : "text-muted-foreground"}`}>{label}</p>
      {time !== undefined && <p className="text-xs text-muted-foreground">{time ?? "Not yet"}</p>}
    </li>
  );
}

function NextStep({
  request,
  mechanics,
  mechanicsLoading,
  actions,
}: {
  request: ServiceRequest;
  mechanics: MechanicOption[];
  mechanicsLoading?: boolean;
  actions: RequestActions;
}) {
  const canCancel = ["pending", "approved", "assigned"].includes(request.status);
  const paymentToConfirm = request.payment_status === "pending" && request.status !== "cancelled";
  // Owner decision: admins can also record a payment made without an M-Pesa code (cash or other).
  const canMarkPaidDirect = request.status === "completed" && request.payment_status === "unpaid";
  const showStep =
    request.status === "pending" || request.status === "approved" || canCancel || paymentToConfirm || canMarkPaidDirect;
  if (!showStep) return null;

  return (
    <Section title="Next step" card className="p-4 sm:p-4">
      <div className="space-y-4">
        {request.status === "pending" && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Assign a mechanic straight away, or approve first if you still need to find one. The client gets an SMS.
            </p>
            <Button variant="outline" className="w-full" disabled={actions.isPending} onClick={() => actions.approve(request.id)}>
              <Check aria-hidden />
              Approve only
            </Button>
          </div>
        )}

        {(request.status === "pending" || request.status === "approved") && (
          <AssignForm request={request} mechanics={mechanics} mechanicsLoading={mechanicsLoading} actions={actions} />
        )}

        {request.status === "assigned" && (
          <AssignForm
            request={request}
            mechanics={mechanics}
            mechanicsLoading={mechanicsLoading}
            actions={actions}
            reassign
          />
        )}

        {canMarkPaidDirect && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              No M-Pesa code yet. If the client paid in cash or another way, record it here.
            </p>
            <ConfirmButton
              title="Record this job as paid?"
              description={`Only do this once you have received ${formatKES(amountOf(request))}.`}
              confirmLabel="Mark paid"
              onConfirm={() => actions.markPaid(request.id)}
              buttonProps={{ variant: "outline", className: "w-full", disabled: actions.isPending }}
            >
              <Check aria-hidden />
              Mark paid (cash or other)
            </ConfirmButton>
          </div>
        )}

        {paymentToConfirm && (
          <div className="space-y-2">
            <p className="text-sm">
              The client sent an M-Pesa code:{" "}
              <span className="font-mono font-semibold">{request.payment_reference || "none"}</span>
            </p>
            <p className="text-sm text-muted-foreground">
              Check it in M-Pesa for {formatKES(amountOf(request))} before you mark it paid.
            </p>
            <ConfirmButton
              title="Mark this job as paid?"
              description={`Only do this after you have seen M-Pesa code ${request.payment_reference || ""} for ${formatKES(amountOf(request))}.`}
              confirmLabel="Mark paid"
              onConfirm={() => actions.markPaid(request.id)}
              buttonProps={{ className: "w-full", disabled: actions.isPending }}
            >
              <Check aria-hidden />
              Mark paid
            </ConfirmButton>
          </div>
        )}

        {canCancel && (
          <ConfirmButton
            title="Cancel this request?"
            description="The client gets an SMS that the request was cancelled. This cannot be undone here."
            confirmLabel="Cancel request"
            destructive
            onConfirm={() => actions.cancel(request.id)}
            buttonProps={{ variant: "outline", className: "w-full", disabled: actions.isPending }}
          >
            <X aria-hidden />
            Cancel request
          </ConfirmButton>
        )}
      </div>
    </Section>
  );
}

function AssignForm({
  request,
  mechanics,
  mechanicsLoading,
  actions,
  reassign = false,
}: {
  request: ServiceRequest;
  mechanics: MechanicOption[];
  mechanicsLoading?: boolean;
  actions: RequestActions;
  /** Move an assigned (not yet started) job to another mechanic. */
  reassign?: boolean;
}) {
  const [mechanicId, setMechanicId] = useState(reassign ? request.mechanic_id ?? "" : "");
  const [estimate, setEstimate] = useState(request.estimated_cost !== null ? String(request.estimated_cost) : "");
  const [error, setError] = useState<string | null>(null);
  const sorted = useMemo(
    () =>
      [...mechanics].sort(
        (a, b) =>
          Number(!!b.is_available) - Number(!!a.is_available) ||
          (a.profile?.full_name ?? "").localeCompare(b.profile?.full_name ?? ""),
      ),
    [mechanics],
  );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!mechanicId) {
      setError("Choose a mechanic.");
      return;
    }
    if (reassign && mechanicId === request.mechanic_id && String(request.estimated_cost ?? "") === estimate.trim()) {
      setError("Choose a different mechanic or change the price.");
      return;
    }
    const price = parsePrice(estimate);
    if (!price.ok) {
      setError(price.error);
      return;
    }
    setError(null);
    await actions.assign(request.id, mechanicId, price.value);
  };

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <p className="text-sm text-muted-foreground">
        {reassign
          ? "Not started yet. You can move it to another mechanic or change the estimate. The new mechanic is notified."
          : "Choose a mechanic and set the estimated price the client will see."}
      </p>
      <div className="space-y-1.5">
        <Label htmlFor="assign-mechanic">Mechanic</Label>
        <Select value={mechanicId} onValueChange={setMechanicId} disabled={mechanicsLoading}>
          <SelectTrigger id="assign-mechanic">
            <SelectValue placeholder={mechanicsLoading ? "Loading mechanics" : "Choose a mechanic"} />
          </SelectTrigger>
          <SelectContent>
            {sorted.length === 0 && (
              <div className="px-2 py-1.5 text-sm text-muted-foreground">No mechanics yet. Add one on the Mechanics page.</div>
            )}
            {sorted.map((m) => (
              <SelectItem key={m.id} value={m.id} disabled={!m.is_available}>
                {m.profile?.full_name || "Unnamed mechanic"}
                {m.is_available ? "" : " (unavailable)"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="assign-estimate">Estimated price (KES)</Label>
        <Input
          id="assign-estimate"
          inputMode="decimal"
          autoComplete="off"
          placeholder="e.g. 2500"
          value={estimate}
          onChange={(e) => setEstimate(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? "assign-error" : undefined}
        />
      </div>
      {error && (
        <p id="assign-error" className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={actions.isPending}>
        {actions.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <UserCheck aria-hidden />}
        {reassign ? "Save changes" : "Assign mechanic"}
      </Button>
    </form>
  );
}

function PriceSection({ request, actions }: { request: ServiceRequest; actions: RequestActions }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(pricePrefill(request));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!editing) setValue(pricePrefill(request));
  }, [editing, request]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const price = parsePrice(value);
    if (!price.ok) {
      setError(price.error);
      return;
    }
    setError(null);
    if (await actions.setFinalCost(request.id, price.value)) setEditing(false);
  };

  return (
    <Section
      title="Price and payment"
      actions={
        !editing && (
          <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
            <Pencil aria-hidden />
            Edit price
          </Button>
        )
      }
    >
      <div className="divide-y divide-border rounded-lg border border-border px-3">
        <InfoRow label="Estimate">{request.estimated_cost === null ? "Not set" : formatKES(request.estimated_cost)}</InfoRow>
        <InfoRow label="Final price">{request.final_cost === null ? "Not set" : formatKES(request.final_cost)}</InfoRow>
        <InfoRow label="Client pays">{amountOf(request) === null ? "Not set" : formatKES(amountOf(request))}</InfoRow>
        <InfoRow label="Payment">
          <StatusBadge kind="payment" status={request.payment_status} />
        </InfoRow>
        <InfoRow label="M-Pesa code">
          <span className="font-mono">{request.payment_reference || "None yet"}</span>
        </InfoRow>
      </div>
      {editing && (
        <form onSubmit={save} className="mt-3 space-y-2" noValidate>
          <Label htmlFor="final-price">Final price (KES)</Label>
          <div className="flex gap-2">
            <Input
              id="final-price"
              inputMode="decimal"
              autoComplete="off"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              aria-invalid={!!error}
              autoFocus
            />
            <Button type="submit" disabled={actions.isPending}>
              {actions.isPending && <Loader2 className="animate-spin" aria-hidden />}
              Save
            </Button>
            <Button type="button" variant="ghost" onClick={() => { setEditing(false); setError(null); }}>
              Cancel
            </Button>
          </div>
          {request.payment_status === "paid" && (
            <p className="text-xs text-muted-foreground">This job is already paid. Changing the price here does not change what the client paid.</p>
          )}
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </form>
      )}
    </Section>
  );
}

function NotesSection({ request, actions }: { request: ServiceRequest; actions: RequestActions }) {
  const [notes, setNotes] = useState(request.admin_notes ?? "");
  const dirty = notes.trim() !== (request.admin_notes ?? "").trim();

  return (
    <Section title="Admin notes" description="Only admins see these.">
      <Textarea
        aria-label="Admin notes"
        rows={3}
        maxLength={2000}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="For example: called the client, parts ordered"
      />
      <div className="mt-2 flex justify-end">
        <Button size="sm" variant="secondary" disabled={!dirty || actions.isPending} onClick={() => actions.saveNotes(request.id, notes)}>
          Save notes
        </Button>
      </div>
    </Section>
  );
}
