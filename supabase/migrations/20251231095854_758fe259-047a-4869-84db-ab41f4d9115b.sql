-- Make vehicle fields optional (nullable)
ALTER TABLE public.service_requests 
  ALTER COLUMN car_make DROP NOT NULL,
  ALTER COLUMN car_model DROP NOT NULL,
  ALTER COLUMN car_year DROP NOT NULL,
  ALTER COLUMN license_plate DROP NOT NULL,
  ALTER COLUMN problem_description DROP NOT NULL;

-- Update the send_sms_notification function with better timeout handling
CREATE OR REPLACE FUNCTION public.send_sms_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  edge_function_url TEXT;
  sms_message TEXT;
  client_first_name TEXT;
BEGIN
  -- Construct the edge function URL
  edge_function_url := 'https://sdfumpsargwujxlsqltu.supabase.co/functions/v1/send-sms';
  
  -- Extract first name from client_name
  client_first_name := split_part(NEW.client_name, ' ', 1);
  
  -- Determine message based on trigger event
  IF TG_OP = 'INSERT' THEN
    sms_message := format('Dear %s, your service request has been received. We will assign a mechanic shortly. Thank you for choosing Dial A Mechanic.', client_first_name);
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    CASE NEW.status
      WHEN 'approved' THEN
        sms_message := format('Dear %s, your service request has been approved. A mechanic will be assigned to you shortly. - Dial A Mechanic', client_first_name);
      WHEN 'assigned' THEN
        sms_message := format('Dear %s, a mechanic has been assigned to your request and will contact you soon. - Dial A Mechanic', client_first_name);
      WHEN 'in_progress' THEN
        sms_message := format('Dear %s, your mechanic has started working on your vehicle. - Dial A Mechanic', client_first_name);
      WHEN 'completed' THEN
        sms_message := format('Dear %s, your service has been completed. Thank you for trusting Dial A Mechanic!', client_first_name);
      WHEN 'cancelled' THEN
        sms_message := format('Dear %s, your service request has been cancelled. Contact us if you have questions. - Dial A Mechanic', client_first_name);
      ELSE
        RETURN NEW;
    END CASE;
  ELSE
    RETURN NEW;
  END IF;
  
  -- Send SMS via edge function using pg_net with extended timeout
  PERFORM net.http_post(
    url := edge_function_url,
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object('to', NEW.client_phone, 'message', sms_message),
    timeout_milliseconds := 60000
  );
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Failed to send SMS notification: %', SQLERRM;
  RETURN NEW;
END;
$function$;