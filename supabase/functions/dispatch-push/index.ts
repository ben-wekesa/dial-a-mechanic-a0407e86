import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const vapidPublicKey = Deno.env.get("PUSH_VAPID_PUBLIC_KEY") ?? "";
const vapidPrivateKey = Deno.env.get("PUSH_VAPID_PRIVATE_KEY") ?? "";
const webhookSecret = Deno.env.get("PUSH_WEBHOOK_SECRET") ?? "";
const contactEmail = Deno.env.get("PUSH_CONTACT_EMAIL") ?? "mailto:ndegwaofficial@gmail.com";

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variable.");
}

if (!vapidPublicKey || !vapidPrivateKey) {
  throw new Error("Missing VAPID keys. Set PUSH_VAPID_PUBLIC_KEY and PUSH_VAPID_PRIVATE_KEY secrets.");
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Helper functions for base64url encoding/decoding
function base64UrlEncode(data: Uint8Array): string {
  const base64 = btoa(String.fromCharCode(...data));
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): Uint8Array {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  const binary = atob(str);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// Create JWT for VAPID authentication
async function createVapidJwt(audience: string): Promise<string> {
  const header = { typ: "JWT", alg: "ES256" };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    aud: audience,
    exp: now + 12 * 60 * 60, // 12 hours
    sub: contactEmail,
  };

  const headerB64 = base64UrlEncode(new TextEncoder().encode(JSON.stringify(header)));
  const payloadB64 = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)));
  const unsignedToken = `${headerB64}.${payloadB64}`;

  // Import private key - VAPID private keys are raw 32-byte values
  const privateKeyBytes = base64UrlDecode(vapidPrivateKey);
  
  // Create the key pair for ECDSA P-256
  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    await createPkcs8FromRaw(privateKeyBytes),
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );

  // Sign the token
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    cryptoKey,
    new TextEncoder().encode(unsignedToken)
  );

  const signatureB64 = base64UrlEncode(new Uint8Array(signature));

  return `${unsignedToken}.${signatureB64}`;
}

// Convert raw private key to PKCS8 format
async function createPkcs8FromRaw(rawKey: Uint8Array): Promise<ArrayBuffer> {
  // PKCS8 header for ECDSA P-256
  const pkcs8Header = new Uint8Array([
    0x30, 0x41, // SEQUENCE, length 65
    0x02, 0x01, 0x00, // INTEGER, version 0
    0x30, 0x13, // SEQUENCE, length 19
    0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01, // OID 1.2.840.10045.2.1 (ecPublicKey)
    0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07, // OID 1.2.840.10045.3.1.7 (P-256)
    0x04, 0x27, // OCTET STRING, length 39
    0x30, 0x25, // SEQUENCE, length 37
    0x02, 0x01, 0x01, // INTEGER, version 1
    0x04, 0x20, // OCTET STRING, length 32
  ]);
  
  const result = new Uint8Array(pkcs8Header.length + rawKey.length);
  result.set(pkcs8Header);
  result.set(rawKey, pkcs8Header.length);
  
  return result.buffer;
}

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  }
  return diff === 0;
}

interface StoredNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
}

interface StoredSubscription {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

interface NotificationPayload {
  notification_id?: string;
  id?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: corsHeaders,
    });
  }

  // Fail closed: without a configured secret nobody may trigger pushes.
  const authorization = req.headers.get("authorization") ?? "";
  if (!webhookSecret || !timingSafeEqual(authorization, `Bearer ${webhookSecret}`)) {
    return new Response("Unauthorized", { status: 401, headers: corsHeaders });
  }

  let payload: NotificationPayload;
  try {
    payload = await req.json();
  } catch (_error) {
    return new Response("Invalid JSON payload", {
      status: 400,
      headers: corsHeaders,
    });
  }

  const notificationId = payload.notification_id ?? payload.id;
  if (!notificationId) {
    return new Response("Missing notification_id", {
      status: 400,
      headers: corsHeaders,
    });
  }

  console.log("Processing push notification for:", notificationId);

  const { data: notification, error: notificationError } = await supabase
    .from("notifications")
    .select("id, user_id, title, message, data")
    .eq("id", notificationId)
    .single();

  if (notificationError || !notification) {
    console.error("Failed to load notification", notificationError);
    return new Response("Notification not found", {
      status: 404,
      headers: corsHeaders,
    });
  }

  const { data: subscriptions, error: subscriptionError } = await supabase
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("user_id", (notification as StoredNotification).user_id);

  if (subscriptionError) {
    console.error("Failed to load push subscriptions", subscriptionError);
    return new Response("Subscription lookup failed", {
      status: 500,
      headers: corsHeaders,
    });
  }

  if (!subscriptions || subscriptions.length === 0) {
    console.log("No push subscriptions found for user");
    return new Response(JSON.stringify({ dispatched: 0, removed: 0 }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let dispatched = 0;
  let removed = 0;

  const pushPayload = JSON.stringify({
    title: notification.title,
    body: notification.message,
    data: notification.data ?? {},
    notification_id: notification.id,
  });

  await Promise.all(
    subscriptions.map(async (subscription: StoredSubscription) => {
      try {
        const url = new URL(subscription.endpoint);
        const audience = `${url.protocol}//${url.host}`;
        
        const jwt = await createVapidJwt(audience);
        
        const response = await fetch(subscription.endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "TTL": "86400",
            "Authorization": `vapid t=${jwt}, k=${vapidPublicKey}`,
          },
          body: pushPayload,
        });

        if (response.ok) {
          dispatched += 1;
          console.log("Push sent successfully to:", subscription.endpoint);
        } else {
          const status = response.status;
          console.error("Push delivery failed", subscription.endpoint, status);
          
          if (status === 404 || status === 410) {
            removed += 1;
            await supabase
              .from("push_subscriptions")
              .delete()
              .eq("id", subscription.id);
          }
        }
      } catch (unknownError) {
        console.error("Push delivery error", subscription.endpoint, unknownError);
      }
    })
  );

  console.log(`Push dispatch complete: ${dispatched} sent, ${removed} removed`);

  return new Response(JSON.stringify({ dispatched, removed }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
