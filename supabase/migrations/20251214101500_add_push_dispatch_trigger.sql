-- Enable HTTP client extension for outgoing webhooks
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Notify the push dispatcher edge function whenever a notification is created
CREATE OR REPLACE FUNCTION public.notify_push_dispatcher()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  webhook_url TEXT;
  webhook_secret TEXT;
  request_headers JSONB;
BEGIN
  -- Read webhook configuration from Vault secrets (set via supabase secrets)
  SELECT decrypted_secret
  INTO webhook_url
  FROM vault.decrypted_secret('push_webhook_url')
  LIMIT 1;

  IF webhook_url IS NULL OR webhook_url = '' THEN
    -- No webhook configured; skip quietly
    RETURN NEW;
  END IF;

  SELECT decrypted_secret
  INTO webhook_secret
  FROM vault.decrypted_secret('push_webhook_secret')
  LIMIT 1;

  request_headers := jsonb_build_object(
    'Content-Type', 'application/json'
  );

  IF webhook_secret IS NOT NULL AND webhook_secret <> '' THEN
    request_headers := request_headers || jsonb_build_object(
      'Authorization', 'Bearer ' || webhook_secret
    );
  END IF;

  PERFORM
    net.http_post(
      url := webhook_url,
      headers := request_headers,
      body := jsonb_build_object('notification_id', NEW.id)
    );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notifications_after_insert_dispatch ON public.notifications;
CREATE TRIGGER notifications_after_insert_dispatch
AFTER INSERT ON public.notifications
FOR EACH ROW
EXECUTE FUNCTION public.notify_push_dispatcher();
