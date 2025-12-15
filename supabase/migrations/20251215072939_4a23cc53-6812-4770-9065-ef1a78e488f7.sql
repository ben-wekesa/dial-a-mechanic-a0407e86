-- Create function to send SMS on service request status changes
CREATE OR REPLACE FUNCTION public.send_sms_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
    -- New request created
    sms_message := format('Dear %s, your service request has been received. We will assign a mechanic shortly. Thank you for choosing Dial A Mechanic.', client_first_name);
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    -- Status changed
    CASE NEW.status
      WHEN 'approved' THEN
        sms_message := format('Dear %s, your service request has been approved. A mechanic will be assigned to you shortly. - Dial A Mechanic', client_first_name);
      WHEN 'assigned' THEN
        sms_message := format('Dear %s, a mechanic has been assigned to your request and will contact you soon. - Dial A Mechanic', client_first_name);
      WHEN 'in_progress' THEN
        sms_message := format('Dear %s, your mechanic has started working on your vehicle. We take pride in treating your car like our own. - Dial A Mechanic', client_first_name);
      WHEN 'completed' THEN
        sms_message := format('Dear %s, your service has been completed. Thank you for trusting Dial A Mechanic. We hope to serve you again!', client_first_name);
      WHEN 'cancelled' THEN
        sms_message := format('Dear %s, your service request has been cancelled. Please contact us if you have any questions. - Dial A Mechanic', client_first_name);
      ELSE
        RETURN NEW;
    END CASE;
  ELSE
    RETURN NEW;
  END IF;
  
  -- Send SMS via edge function using pg_net
  PERFORM net.http_post(
    url := edge_function_url,
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object('to', NEW.client_phone, 'message', sms_message)
  );
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Log the error but don't block the operation
  RAISE WARNING 'Failed to send SMS notification: %', SQLERRM;
  RETURN NEW;
END;
$$;

-- Create trigger for new service requests
DROP TRIGGER IF EXISTS send_sms_on_request_insert ON public.service_requests;
CREATE TRIGGER send_sms_on_request_insert
  AFTER INSERT ON public.service_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.send_sms_notification();

-- Create trigger for status updates
DROP TRIGGER IF EXISTS send_sms_on_status_update ON public.service_requests;
CREATE TRIGGER send_sms_on_status_update
  AFTER UPDATE ON public.service_requests
  FOR EACH ROW
  WHEN (NEW.status IS DISTINCT FROM OLD.status)
  EXECUTE FUNCTION public.send_sms_notification();