/**
 * Payment for one request: amount due (final cost, else estimate), M-Pesa
 * Paybill steps from src/config/site.ts, and the reference form. The
 * reference goes through useSubmitPaymentReference (RPC), never a direct update.
 *
 *   <PaymentCard order={order} />
 */
import { useState } from "react";
import { Check, CheckCircle2, Clock, Copy, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useSubmitPaymentReference, type ServiceRequest } from "@/hooks/useServiceRequests";
import { amountDue } from "@/lib/status";
import { site } from "@/config/site";
import { formatKES } from "@/components/orders/orderHelpers";

export function PaymentCard({ order }: { order: ServiceRequest }) {
  const submit = useSubmitPaymentReference();
  const [reference, setReference] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const amount = amountDue(order);
  const account = site.mpesa.accountFor(order.id);

  const waiting = order.payment_status === "pending" || (submitted && order.payment_status !== "paid");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = reference.trim();
    if (!code) return;
    submit.mutate(
      { requestId: order.id, reference: code },
      {
        onSuccess: () => {
          setSubmitted(true);
          setReference("");
        },
      },
    );
  };

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5" aria-labelledby={`payment-${order.id}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 id={`payment-${order.id}`} className="text-sm font-semibold text-muted-foreground">
          Payment
        </h3>
        <StatusBadge kind="payment" status={waiting && order.payment_status !== "paid" ? "pending" : order.payment_status} />
      </div>

      <div className="flex items-baseline justify-between gap-3 border-b border-border pb-4">
        <span className="text-sm text-muted-foreground">{order.final_cost != null ? "Amount due" : "Estimated amount"}</span>
        <span className="text-2xl font-bold tabular-nums">{amount != null ? formatKES(amount) : "To be confirmed"}</span>
      </div>

      {order.payment_status === "paid" ? (
        <StateNote icon={CheckCircle2} tone="success" title="Paid. Thank you.">
          {order.payment_reference && <>M-Pesa reference <span className="font-mono">{order.payment_reference}</span></>}
        </StateNote>
      ) : waiting ? (
        <StateNote icon={Clock} tone="warning" title="Waiting for confirmation">
          We have your M-Pesa reference
          {order.payment_reference && (
            <>
              {" "}
              <span className="font-mono">{order.payment_reference}</span>
            </>
          )}
          . Our team will confirm it shortly.
        </StateNote>
      ) : amount == null ? (
        <p className="pt-4 text-sm text-muted-foreground">We will confirm the amount before you pay.</p>
      ) : (
        <div className="space-y-5 pt-4">
          <ol className="space-y-3 text-sm">
            <Step n={1}>Open M-Pesa and choose Lipa na M-Pesa, then Pay Bill.</Step>
            <Step n={2}>
              Business number <CopyValue value={site.mpesa.paybill} label="Business number" />
            </Step>
            <Step n={3}>
              Account number <CopyValue value={account} label="Account number" />
            </Step>
            <Step n={4}>
              Amount <span className="font-semibold tabular-nums">{formatKES(amount)}</span>, then enter your PIN.
            </Step>
          </ol>

          <form onSubmit={handleSubmit} className="space-y-2">
            <Label htmlFor={`payref-${order.id}`}>M-Pesa confirmation code</Label>
            <p className="text-xs text-muted-foreground">The code at the start of your M-Pesa message, e.g. QGH3X7Y2KL.</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id={`payref-${order.id}`}
                value={reference}
                onChange={(e) => setReference(e.target.value.toUpperCase().replace(/\s/g, ""))}
                placeholder="QGH3X7Y2KL"
                className="font-mono"
                autoCapitalize="characters"
                autoComplete="off"
                maxLength={20}
              />
              <Button type="submit" disabled={submit.isPending || !reference.trim()} className="sm:w-auto">
                {submit.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {submit.isPending ? "Sending" : "Submit code"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-xs font-bold tabular-nums"
        aria-hidden
      >
        {n}
      </span>
      <span className="min-w-0 pt-0.5">{children}</span>
    </li>
  );
}

function CopyValue({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the value is visible to type by hand.
    }
  };
  return (
    <span className="inline-flex items-center gap-1 align-middle">
      <span className="font-mono font-bold tabular-nums">{value}</span>
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Copy ${label.toLowerCase()}`}
      >
        {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
        {copied ? "Copied" : "Copy"}
      </button>
    </span>
  );
}

function StateNote({
  icon: Icon,
  tone,
  title,
  children,
}: {
  icon: typeof Clock;
  tone: "success" | "warning";
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 pt-4" role="status">
      <Icon className={tone === "success" ? "mt-0.5 h-5 w-5 shrink-0 text-success" : "mt-0.5 h-5 w-5 shrink-0 text-warning"} aria-hidden />
      <div className="min-w-0 text-sm">
        <p className="font-semibold">{title}</p>
        {children && <p className="mt-1 break-words text-muted-foreground">{children}</p>}
      </div>
    </div>
  );
}
