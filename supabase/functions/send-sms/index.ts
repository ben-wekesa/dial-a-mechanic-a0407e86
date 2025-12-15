import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SMSRequest {
  to: string;
  message: string;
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
      console.error("Missing SMS configuration");
      return new Response(
        JSON.stringify({ error: "SMS service not configured" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Format phone number - remove any spaces and ensure it starts with country code
    let formattedPhone = to.replace(/\s+/g, "").replace(/^\+/, "");
    
    // Encode message for URL
    const encodedMessage = encodeURIComponent(message);

    const smsUrl = `https://sms.movesms.co.ke/api/compose?username=${encodeURIComponent(username)}&api_key=${encodeURIComponent(apiKey)}&sender=${encodeURIComponent(senderId)}&to=${formattedPhone}&message=${encodedMessage}&msgtype=5&dlr=0`;

    console.log(`Sending SMS to ${formattedPhone}`);
    
    const response = await fetch(smsUrl, {
      method: "GET",
    });

    const responseText = await response.text();
    console.log("SMS API Response:", responseText);

    if (!response.ok) {
      console.error("SMS API error:", responseText);
      return new Response(
        JSON.stringify({ error: "Failed to send SMS", details: responseText }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, response: responseText }),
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
