import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SMSRequest {
  to: string;
  message: string;
}

// Retry fetch with timeout and retries
async function fetchWithRetry(url: string, options: RequestInit = {}, retries = 3, timeout = 30000): Promise<Response> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      return response;
    } catch (error: any) {
      console.log(`Attempt ${attempt}/${retries} failed:`, error.message);
      if (attempt === retries) throw error;
      // Wait before retry with exponential backoff
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    }
  }
  throw new Error("All retry attempts failed");
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { to, message }: SMSRequest = await req.json();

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
      console.error("Missing SMS configuration - username:", !!username, "apiKey:", !!apiKey, "senderId:", !!senderId);
      return new Response(
        JSON.stringify({ error: "SMS service not configured" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Format phone number - keep leading + if provided, otherwise normalize common formats
    let formattedPhone = to.replace(/\s+/g, "");
    if (formattedPhone.startsWith("00")) {
      formattedPhone = "+" + formattedPhone.substring(2);
    } else if (formattedPhone.startsWith("0")) {
      formattedPhone = "+254" + formattedPhone.substring(1);
    } else if (!formattedPhone.startsWith("+")) {
      // Assume already in international format without +
      formattedPhone = "+" + formattedPhone;
    }

    // Encode fields for MoveSMS (keep + as %2B)
    const encodedTo = encodeURIComponent(formattedPhone);
    const encodedMessage = encodeURIComponent(message);

    const smsUrl = `https://sms.movesms.co.ke/api/compose?username=${encodeURIComponent(username)}&api_key=${encodeURIComponent(apiKey)}&sender=${encodeURIComponent(senderId)}&to=${encodedTo}&message=${encodedMessage}&msgtype=5&dlr=0`;

    console.log(`Sending SMS to ${formattedPhone}`);
    console.log(`Message: ${message}`);
    
    try {
      const response = await fetchWithRetry(smsUrl, { method: "GET" }, 3, 45000);
      const responseText = await response.text();
      console.log("SMS API status:", response.status, "body:", responseText);

      if (!response.ok) {
        console.error("SMS API error status:", response.status, "body:", responseText);
        return new Response(
          JSON.stringify({ error: "Failed to send SMS", details: responseText }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      return new Response(
        JSON.stringify({ success: true, response: responseText }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    } catch (fetchError: any) {
      console.error("SMS fetch error after retries:", fetchError.message);
      // Return success anyway to not block the main flow - SMS is non-critical
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "SMS delivery attempted but timed out. Message may still be delivered.",
          details: fetchError.message 
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }
  } catch (error: any) {
    console.error("Error in send-sms function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
