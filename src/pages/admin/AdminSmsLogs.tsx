import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { RefreshCw, Send, CheckCircle, XCircle, Clock } from "lucide-react";
import { format } from "date-fns";

interface SmsLog {
  id: string;
  created_at: string;
  recipient: string;
  message_preview: string;
  movesms_status_code: number | null;
  movesms_response_body: string | null;
  attempt_label: string;
  success: boolean;
  error_message: string | null;
  request_id: string | null;
}

const AdminSmsLogs = () => {
  const [testPhone, setTestPhone] = useState("");
  const [testMessage, setTestMessage] = useState("Test SMS from Dial A Mechanic");
  const [isSending, setIsSending] = useState(false);

  const { data: logs, isLoading, refetch } = useQuery({
    queryKey: ["sms-logs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sms_delivery_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;
      return data as SmsLog[];
    },
  });

  const sendTestSms = async () => {
    if (!testPhone) {
      toast.error("Please enter a phone number");
      return;
    }

    setIsSending(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-sms", {
        body: { to: testPhone, message: testMessage },
      });

      if (error) throw error;

      if (data?.success) {
        toast.success(`Test SMS sent successfully (attempt ${data.attempt})`);
      } else {
        toast.error(`SMS failed: ${data?.error || "Unknown error"}`);
      }

      // Refresh logs after sending
      setTimeout(() => refetch(), 1000);
    } catch (err: any) {
      toast.error(`Failed to send test SMS: ${err.message}`);
    } finally {
      setIsSending(false);
    }
  };

  const getAttemptBadgeVariant = (label: string) => {
    if (label.startsWith("A_")) return "default";
    if (label.startsWith("B_")) return "secondary";
    if (label.startsWith("C_")) return "outline";
    return "destructive";
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">SMS Delivery Logs</h1>
            <p className="text-muted-foreground">
              Monitor SMS delivery attempts and troubleshoot issues
            </p>
          </div>
          <Button onClick={() => refetch()} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Test SMS Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Send Test SMS</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 items-end">
              <div className="flex-1">
                <label className="text-sm font-medium mb-1 block">Phone Number</label>
                <Input
                  placeholder="e.g., 0729219485 or +254729219485"
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                />
              </div>
              <div className="flex-1">
                <label className="text-sm font-medium mb-1 block">Message</label>
                <Input
                  placeholder="Test message"
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                />
              </div>
              <Button onClick={sendTestSms} disabled={isSending}>
                <Send className="h-4 w-4 mr-2" />
                {isSending ? "Sending..." : "Send Test"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Logs Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Delivery Attempts</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Clock className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : logs?.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No SMS logs yet. Send a test SMS or create a service request to see logs.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-2">Time</th>
                      <th className="text-left py-3 px-2">Recipient</th>
                      <th className="text-left py-3 px-2">Message</th>
                      <th className="text-left py-3 px-2">Attempt</th>
                      <th className="text-left py-3 px-2">Status</th>
                      <th className="text-left py-3 px-2">Response</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs?.map((log) => (
                      <tr key={log.id} className="border-b hover:bg-muted/50">
                        <td className="py-3 px-2 whitespace-nowrap">
                          {format(new Date(log.created_at), "MMM d, HH:mm:ss")}
                        </td>
                        <td className="py-3 px-2 font-mono text-xs">
                          {log.recipient}
                        </td>
                        <td className="py-3 px-2 max-w-[200px] truncate" title={log.message_preview}>
                          {log.message_preview}
                        </td>
                        <td className="py-3 px-2">
                          <Badge variant={getAttemptBadgeVariant(log.attempt_label)}>
                            {log.attempt_label}
                          </Badge>
                        </td>
                        <td className="py-3 px-2">
                          {log.success ? (
                            <div className="flex items-center gap-1 text-green-600">
                              <CheckCircle className="h-4 w-4" />
                              <span>Success</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 text-destructive">
                              <XCircle className="h-4 w-4" />
                              <span>{log.movesms_status_code || "Error"}</span>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-2 max-w-[200px] truncate text-muted-foreground" 
                            title={log.movesms_response_body || log.error_message || ""}>
                          {log.movesms_response_body || log.error_message || "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminSmsLogs;
