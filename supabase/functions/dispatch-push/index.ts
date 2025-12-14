// @ts-ignore -- Deno npm specifier
import webpush from "npm:web-push@3.6.4";
// @ts-ignore -- Deno npm specifier
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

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

webpush.setVapidDetails(contactEmail, vapidPublicKey, vapidPrivateKey);

const supabase = createClient(supabaseUrl, supabaseKey);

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

  if (webhookSecret) {
    const authorization = req.headers.get("authorization") ?? "";
    if (authorization !== `Bearer ${webhookSecret}`) {
      return new Response("Unauthorized", { status: 401, headers: corsHeaders });
    }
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

  const { data: notification, error: notificationError } = await supabase
    .from<StoredNotification>("notifications")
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
    .from<StoredSubscription>("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("user_id", notification.user_id);

  if (subscriptionError) {
    console.error("Failed to load push subscriptions", subscriptionError);
    return new Response("Subscription lookup failed", {
      status: 500,
      headers: corsHeaders,
    });
  }

  if (!subscriptions || subscriptions.length === 0) {
    return new Response(JSON.stringify({ dispatched: 0, removed: 0 }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let dispatched = 0;
  let removed = 0;

  await Promise.all(
    subscriptions.map(async (subscription: StoredSubscription) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: {
              p256dh: subscription.p256dh,
              auth: subscription.auth,
            },
          },
          JSON.stringify({
            title: notification.title,
            body: notification.message,
            data: notification.data ?? {},
            notification_id: notification.id,
          })
        );
        dispatched += 1;
      } catch (unknownError) {
        const error = unknownError as { status?: number; statusCode?: number } | undefined;
        const status = error?.statusCode ?? error?.status ?? 0;
        console.error("Push delivery failed", subscription.endpoint, unknownError);
        if (status === 404 || status === 410) {
          removed += 1;
          await supabase
            .from("push_subscriptions")
            .delete()
            .eq("id", subscription.id);
        }
      }
    })
  );

  return new Response(JSON.stringify({ dispatched, removed }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
