import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

// Syncs the client of one service request to Zoho CRM.
// Body: { requestId } only. The caller must be signed in (verify_jwt = true) and
// must be the client who owns the request; all contact details are read from
// the database, never from the request body.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status,
  });
}

async function getZohoAccessToken(clientId: string, clientSecret: string, refreshToken: string): Promise<string> {
  const res = await fetch("https://accounts.zoho.com/oauth/v2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) {
    console.error("Zoho token exchange failed:", res.status, await res.text());
    throw new Error("Zoho token exchange failed");
  }
  const data = await res.json();
  if (!data.access_token) {
    console.error("Zoho token exchange returned no access token");
    throw new Error("Zoho token exchange failed");
  }
  return data.access_token;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!supabaseUrl || !serviceKey) {
      console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
      return json({ error: "Sync is not available" }, 500);
    }
    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Who is calling?
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) {
      return json({ error: "Unauthorized" }, 401);
    }
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    if (userError || !userData?.user) {
      return json({ error: "Unauthorized" }, 401);
    }
    const callerId = userData.user.id;

    // Only { requestId } is accepted.
    let payload: unknown;
    try {
      payload = await req.json();
    } catch (_err) {
      return json({ error: "Invalid request" }, 400);
    }
    const requestId = (payload as { requestId?: unknown })?.requestId;
    if (typeof requestId !== "string" || !UUID_RE.test(requestId)) {
      return json({ error: "Invalid request" }, 400);
    }

    const { data: request, error: requestError } = await admin
      .from("service_requests")
      .select("id, client_id, client_name, client_email, client_phone, service_type")
      .eq("id", requestId)
      .maybeSingle();

    if (requestError) {
      console.error("sync-to-zoho: request lookup failed", requestError);
      return json({ error: "Sync failed" }, 500);
    }
    if (!request || request.client_id !== callerId) {
      return json({ error: "Request not found" }, 404);
    }

    // Only ever sync the caller's own account email, never a free-text email
    // typed into the booking form (it could overwrite someone else's contact).
    const callerEmail = (userData.user.email ?? "").trim().toLowerCase();
    if (!callerEmail || (request.client_email ?? "").trim().toLowerCase() !== callerEmail) {
      return json({ skipped: true }, 200);
    }

    const zohoClientId = Deno.env.get("ZOHO_CLIENT_ID");
    const zohoClientSecret = Deno.env.get("ZOHO_CLIENT_SECRET");
    const zohoRefreshToken = Deno.env.get("ZOHO_REFRESH_TOKEN");

    if (!zohoClientId || !zohoClientSecret || !zohoRefreshToken) {
      console.warn("Zoho CRM credentials not configured, skipping sync");
      return json({ skipped: true }, 200);
    }

    const accessToken = await getZohoAccessToken(zohoClientId, zohoClientSecret, zohoRefreshToken);

    const serviceLabels: Record<string, string> = {
      emergency_rescue: "Emergency Rescue",
      repair_at_home: "Repair at Home",
      normal_service: "Normal Service",
    };

    const clientName = String(request.client_name ?? "").trim();
    const nameParts = clientName.split(/\s+/).filter(Boolean);
    const firstName = nameParts[0] || clientName || "-";
    const lastName = nameParts.slice(1).join(" ") || "-";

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
            Email: callerEmail,
            Phone: request.client_phone,
            Description: `Service booked via Dial-a-Mechanic: ${
              serviceLabels[request.service_type] || request.service_type
            }. Request ID: ${request.id}`,
            // Zoho picklist value, kept exactly as configured in the CRM.
            Lead_Source: "Dial-A-Mechanic",
          },
        ],
        duplicate_check_fields: ["Email"],
      }),
    });

    if (!zohoRes.ok) {
      console.error("Zoho API error:", zohoRes.status, await zohoRes.text());
      return json({ error: "Sync failed" }, 502);
    }

    return json({ success: true }, 200);
  } catch (err) {
    console.error("sync-to-zoho error:", err);
    return json({ error: "Sync failed" }, 500);
  }
});
