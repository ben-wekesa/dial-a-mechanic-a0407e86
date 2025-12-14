-- Trigger function to dispatch push notifications via pg_net
CREATE OR REPLACE FUNCTION public.dispatch_push_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  edge_function_url TEXT;
  service_role_key TEXT;
BEGIN
  -- Construct the edge function URL
  edge_function_url := 'https://sdfumpsargwujxlsqltu.supabase.co/functions/v1/dispatch-push';
  
  -- Get service role key from vault or use a webhook secret approach
  -- For now, we'll call without auth and let the function handle public calls
  -- or configure webhook secret in the edge function
  
  PERFORM net.http_post(
    url := edge_function_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json'
    ),
    body := jsonb_build_object(
      'notification_id', NEW.id
    )
  );
  
  RETURN NEW;
END;
$$;

-- Create trigger on notifications table to dispatch push
DROP TRIGGER IF EXISTS dispatch_push_on_notification ON public.notifications;
CREATE TRIGGER dispatch_push_on_notification
  AFTER INSERT ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.dispatch_push_notification();