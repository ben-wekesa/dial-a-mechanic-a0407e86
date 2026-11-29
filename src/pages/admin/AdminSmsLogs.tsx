import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Loader2, MessageSquareText, RefreshCw, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingRows } from "@/components/shared/LoadingRows";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Section } from "@/components/staff/Section";
import { DotLabel } from "@/components/staff/DotLabel";
import { functionErrorMessage } from "@/components/admin/functionError";
import { useToast } from "@/hooks/use-toast";
import { site } from "@/config/site";
import type { Tables } from "@/integrations/supabase/types";

type SmsLog = Tables<"sms_delivery_logs">;
const LOG_LIMIT = 100;

export default function AdminSmsLogs() {
  const { toast } = useToast();
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(`Test SMS from ${site.name}`);
  const [sending, setSending] = useState(false);

  const { data: logs = [], isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["sms-logs"],
    queryFn: async (): Promise<SmsLog[]> => {
      const { data, error } = await supabase
        .from("sms_delivery_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(LOG_LIMIT);
      if (error) throw error;
      return data;
    },
  });

  const sendTest = async (event: FormEvent) => {
    event.preventDefault();
    if (!phone.trim()) {
      toast({ title: "Enter a phone number", variant: "destructive" });
      return;
    }
    if (!message.trim()) {
      toast({ title: "Enter a message", variant: "destructive" });
      return;
    }
    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-sms", {
        body: { to: phone.trim(), message: message.trim() },
      });
      if (error) throw new Error(await functionErrorMessage(error, "The SMS could not be sent."));
      if (data?.success) {
        toast({ title: "Test SMS sent", description: `Delivered on attempt ${data.attempt}.` });
      } else {
        toast({ title: "SMS failed", description: data?.error || "All delivery attempts failed.", variant: "destructive" });
      }
      window.setTimeout(() => refetch(), 1000);
    } catch (err) {
      toast({
        title: "SMS failed",
        description: err instanceof Error ? err.message : "The SMS could not be sent.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <AdminLayout>
      <PageHeader
        title="SMS logs"
        description={`The last ${LOG_LIMIT} delivery attempts.`}
        actions={
          <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={isFetching ? "animate-spin" : undefined} aria-hidden />
            Refresh
          </Button>
        }
      />

      <Section title="Send a test SMS" description="Sends a real SMS and adds it to the log." card>
        <form onSubmit={sendTest} className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] md:items-end">
          <div className="space-y-1.5">
            <Label htmlFor="sms-phone">Phone number</Label>
            <Input
              id="sms-phone"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              placeholder="07XX XXX XXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sms-message">Message</Label>
            <Input id="sms-message" maxLength={160} value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
          <Button type="submit" disabled={sending}>
            {sending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
            {sending ? "Sending" : "Send test"}
          </Button>
        </form>
      </Section>

      <h2 className="mb-3 mt-8 font-semibold">Delivery attempts</h2>
      {isLoading ? (
        <LoadingRows rows={6} />
      ) : error ? (
        <ErrorState title="Could not load SMS logs" error={error} onRetry={() => refetch()} />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          title="No SMS sent yet"
          description="Texts for new requests and status changes, and test SMS, show up here."
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          <li className="hidden grid-cols-[8rem_9rem_minmax(0,1fr)_5rem_7rem] gap-4 px-4 py-2 text-xs font-medium text-muted-foreground lg:grid">
            <span>Time</span>
            <span>To</span>
            <span>Message</span>
            <span>Attempt</span>
            <span>Result</span>
          </li>
          {logs.map((log) => {
            const detail = log.error_message || log.movesms_response_body || "";
            return (
              <li
                key={log.id}
                className="grid gap-1 px-4 py-3 text-sm lg:grid-cols-[8rem_9rem_minmax(0,1fr)_5rem_7rem] lg:items-center lg:gap-4"
              >
                <div className="flex items-center justify-between gap-2 lg:contents">
                  <span className="text-muted-foreground tabular-nums">{format(new Date(log.created_at), "d MMM, HH:mm:ss")}</span>
                  <span className="lg:hidden">
                    <SmsResult log={log} />
                  </span>
                </div>
                <span className="truncate font-mono text-xs">{log.recipient}</span>
                <div className="min-w-0">
                  <p className="break-words lg:truncate" title={log.message_preview}>
                    {log.message_preview}
                  </p>
                  {!log.success && detail && (
                    <p className="mt-0.5 break-words text-xs text-muted-foreground lg:truncate" title={detail}>
                      {detail}
                    </p>
                  )}
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  <span className="lg:hidden">Attempt </span>
                  {log.attempt_label}
                </span>
                <span className="hidden lg:block">
                  <SmsResult log={log} />
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </AdminLayout>
  );
}

function SmsResult({ log }: { log: SmsLog }) {
  return log.success ? (
    <DotLabel tone="success">Sent</DotLabel>
  ) : (
    <DotLabel tone="destructive">{log.movesms_status_code ? `Failed ${log.movesms_status_code}` : "Failed"}</DotLabel>
  );
}
