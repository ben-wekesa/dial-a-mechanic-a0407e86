-- Update the dispatch_push_notification function to use correct pg_net function
CREATE OR REPLACE FUNCTION public.dispatch_push_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  edge_function_url TEXT;
BEGIN
  -- Construct the edge function URL
  edge_function_url := 'https://iqbirlcabsutqljdromq.supabase.co/functions/v1/dispatch-push';
  
  -- Use pg_net http_post from net schema
  PERFORM net.http_post(
    url := edge_function_url,
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object('notification_id', NEW.id)
  );
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Log the error but don't block the insert
  RAISE WARNING 'Failed to dispatch push notification: %', SQLERRM;
  RETURN NEW;
END;
$$;