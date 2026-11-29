import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SMSRequest {
  to: string;
  message: string;
  request_id?: string;
}

// Initialize Supabase client for logging
const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Log SMS attempt to database
async function logSmsAttempt(
  recipient: string,
  message: string,
  requestId: string | null,
  attemptLabel: string,
  statusCode: number | null,
  responseBody: string | null,
  success: boolean,
  errorMessage: string | null
) {
  try {
    await supabase.from("sms_delivery_logs").insert({
      recipient,
      message_preview: message.substring(0, 100),
      request_id: requestId,
      attempt_label: attemptLabel,
      movesms_status_code: statusCode,
      movesms_response_body: responseBody?.substring(0, 500),
      success,
      error_message: errorMessage,
    });
  } catch (err) {
    console.error("Failed to log SMS attempt:", err);
  }
}

// Format phone number to digits-only international format (no +)
function formatPhoneDigitsOnly(phone: string): string {
  // Remove all whitespace
  let cleaned = phone.replace(/\s+/g, "");
  
  // Remove the + prefix if present
  if (cleaned.startsWith("+")) {
    cleaned = cleaned.substring(1);
  }
  
  // Handle 00 prefix (international)
  if (cleaned.startsWith("00")) {
    cleaned = cleaned.substring(2);
  }
  
  // Handle local Kenyan numbers starting with 0
  if (cleaned.startsWith("0") && cleaned.length === 10) {
    cleaned = "254" + cleaned.substring(1);
  }
  
  // If it's already in international format without +, return as-is
  return cleaned;
}

// Try sending SMS with a specific format
async function trySendSms(
  phone: string,
  message: string,
  username: string,
  apiKey: string,
  senderId: string,
  msgtype: string,
  attemptLabel: string,
  requestId: string | null
): Promise<{ success: boolean; statusCode: number; body: string }> {
  const encodedTo = encodeURIComponent(phone);
  const encodedMessage = encodeURIComponent(message);
  
  const smsUrl = `https://sms.movesms.co.ke/api/compose?username=${encodeURIComponent(username)}&api_key=${encodeURIComponent(apiKey)}&sender=${encodeURIComponent(senderId)}&to=${encodedTo}&message=${encodedMessage}&msgtype=${msgtype}&dlr=0`;

  console.log(`[${attemptLabel}] Sending SMS to ${phone} with msgtype=${msgtype}`);
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);
    
    const response = await fetch(smsUrl, { 
      method: "GET",
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    const responseText = await response.text();
    
    console.log(`[${attemptLabel}] Response: status=${response.status}, body=${responseText}`);
    
    const success = response.ok && !responseText.toLowerCase().includes("error");
    
    await logSmsAttempt(
      phone,
      message,
      requestId,
      attemptLabel,
      response.status,
      responseText,
      success,
      success ? null : `HTTP ${response.status}: ${responseText}`
    );
    
    return { success, statusCode: response.status, body: responseText };
  } catch (error: any) {
    console.error(`[${attemptLabel}] Fetch error:`, error.message);
    
    await logSmsAttempt(
      phone,
      message,
      requestId,
      attemptLabel,
      null,
      null,
      false,
      error.message
    );
    
    return { success: false, statusCode: 0, body: error.message };
  }
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Only the database triggers (shared secret) or a signed-in admin may send SMS.
  const hookSecret = Deno.env.get("SMS_WEBHOOK_SECRET") ?? "";
  const sentSecret = req.headers.get("x-webhook-secret") ?? "";
  let allowed = hookSecret.length > 0 && sentSecret === hookSecret;
  if (!allowed) {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (token) {
      const { data: { user } } = await supabase.auth.getUser(token);
      if (user) {
        const { data: role } = await supabase
          .from("user_roles").select("role")
          .eq("user_id", user.id).eq("role", "admin").maybeSingle();
        allowed = !!role;
      }
    }
  }
  if (!allowed) {
    return new Response(
      JSON.stringify({ error: "Unauthorized" }),
      { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }

  try {
    const { to, message, request_id }: SMSRequest = await req.json();

    if (!to || !message) {
      console.error("Missing required fields: to or message");
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const username = Deno.env.get("MOVESMS_USERNAME");
    const apiKey = Deno.env.get("MOVESMS_API_KEY");
    const senderId = Deno.env.get("MOVESMS_SENDER_ID");

    if (!username || !apiKey || !senderId) {
      console.error("Missing SMS configuration");
      await logSmsAttempt(to, message, request_id || null, "CONFIG_ERROR", null, null, false, "Missing SMS configuration");
      return new Response(
        JSON.stringify({ error: "SMS service not configured" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Format phone to digits-only (no + prefix)
    const digitsOnlyPhone = formatPhoneDigitsOnly(to);
    console.log(`Original phone: ${to} -> Digits-only: ${digitsOnlyPhone}`);

    // Attempt A: Digits-only with msgtype=5 (flash/priority)
    let result = await trySendSms(
      digitsOnlyPhone, message, username, apiKey, senderId, "5", "A_DIGITS_MSGTYPE5", request_id || null
    );
    
    if (result.success) {
      return new Response(
        JSON.stringify({ success: true, attempt: "A", response: result.body }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Attempt B: Digits-only with msgtype=0 (standard text)
    result = await trySendSms(
      digitsOnlyPhone, message, username, apiKey, senderId, "0", "B_DIGITS_MSGTYPE0", request_id || null
    );
    
    if (result.success) {
      return new Response(
        JSON.stringify({ success: true, attempt: "B", response: result.body }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Attempt C: With + prefix and msgtype=5 (original format, for comparison)
    const plusPhone = digitsOnlyPhone.startsWith("254") ? "+" + digitsOnlyPhone : to;
    result = await trySendSms(
      plusPhone, message, username, apiKey, senderId, "5", "C_PLUS_MSGTYPE5", request_id || null
    );
    
    if (result.success) {
      return new Response(
        JSON.stringify({ success: true, attempt: "C", response: result.body }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // All attempts failed
    console.error("All SMS attempts failed");
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: "All SMS delivery attempts failed",
        lastStatus: result.statusCode,
        lastBody: result.body
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
    
  } catch (error: any) {
    console.error("Error in send-sms function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
