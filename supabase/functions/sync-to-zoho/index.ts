import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SyncPayload {
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  serviceType: string;
  requestId: string;
}

async function getZohoAccessToken(clientId: string, clientSecret: string, refreshToken: string): Promise<string> {
  const res = await fetch(
    `https://accounts.zoho.com/oauth/v2/token?refresh_token=${refreshToken}&client_id=${clientId}&client_secret=${clientSecret}&grant_type=refresh_token`,
    { method: "POST" }
  );
  if (!res.ok) throw new Error(`Zoho token exchange failed: ${await res.text()}`);
  const data = await res.json();
  return data.access_token;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const zohoClientId = Deno.env.get("ZOHO_CLIENT_ID");
    const zohoClientSecret = Deno.env.get("ZOHO_CLIENT_SECRET");
    const zohoRefreshToken = Deno.env.get("ZOHO_REFRESH_TOKEN");

    if (!zohoClientId || !zohoClientSecret || !zohoRefreshToken) {
      console.warn("Zoho CRM credentials not configured — skipping sync");
      return new Response(JSON.stringify({ skipped: true, reason: "Zoho credentials not set" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const payload: SyncPayload = await req.json();
    const { clientName, clientEmail, clientPhone, serviceType, requestId } = payload;

    const accessToken = await getZohoAccessToken(zohoClientId, zohoClientSecret, zohoRefreshToken);

    const serviceLabels: Record<string, string> = {
      emergency_rescue: "Emergency Rescue",
      repair_at_home: "Repair at Home",
      normal_service: "Normal Service",
    };

    const nameParts = clientName.trim().split(" ");
    const firstName = nameParts[0] || clientName;
    const lastName = nameParts.slice(1).join(" ") || "-";

    // Create or update contact in Zoho CRM
    const zohoRes = await fetch("https://www.zohoapis.com/crm/v2/Contacts/upsert", {
      method: "POST",
      headers: {
        Authorization: `Zoho-oauthtoken ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        data: [
          {
            First_Name: firstName,
            Last_Name: lastName,
            Email: clientEmail,
            Phone: clientPhone,
            Description: `Service booked via Dial-A-Mechanic: ${serviceLabels[serviceType] || serviceType}. Request ID: ${requestId}`,
            Lead_Source: "Dial-A-Mechanic",
          },
        ],
        duplicate_check_fields: ["Email"],
      }),
    });

    const zohoData = await zohoRes.json();

    if (!zohoRes.ok) {
      console.error("Zoho API error:", JSON.stringify(zohoData));
      return new Response(JSON.stringify({ error: "Zoho API error", details: zohoData }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      });
    }

    return new Response(JSON.stringify({ success: true, zoho: zohoData }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (err) {
    console.error("sync-to-zoho error:", err);
    return new Response(JSON.stringify({ error: String(err) }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
