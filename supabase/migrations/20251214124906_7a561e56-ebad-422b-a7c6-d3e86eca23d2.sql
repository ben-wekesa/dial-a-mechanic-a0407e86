-- Enable the pg_net extension for HTTP requests from database
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Update the dispatch_push_notification function to use the correct schema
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
  
  -- Use pg_net from extensions schema
  PERFORM extensions.http_post(
    url := edge_function_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json'
    ),
    body := jsonb_build_object(
      'notification_id', NEW.id
    )
  );
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Log the error but don't block the insert
  RAISE WARNING 'Failed to dispatch push notification: %', SQLERRM;
  RETURN NEW;
END;
$$;