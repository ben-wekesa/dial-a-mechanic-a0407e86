-- Make vehicle details optional to support lighter request form
ALTER TABLE public.service_requests
  ALTER COLUMN car_make DROP NOT NULL,
  ALTER COLUMN car_model DROP NOT NULL,
  ALTER COLUMN car_year DROP NOT NULL,
  ALTER COLUMN license_plate DROP NOT NULL,
  ALTER COLUMN problem_description DROP NOT NULL;

-- Increase SMS trigger timeout and ensure consistent call shape
CREATE OR REPLACE FUNCTION public.send_sms_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  message_text text;
BEGIN
  -- Build SMS message based on status
  IF NEW.status = 'pending' THEN
    message_text := 'Thanks for your request! Our team will review and assign a mechanic shortly. Order ID: ' || NEW.id;
  ELSIF NEW.status = 'approved' THEN
    message_text := 'Good news! Your request has been approved. We are assigning a mechanic now. Order ID: ' || NEW.id;
  ELSIF NEW.status = 'assigned' THEN
    message_text := 'A mechanic has been assigned to your request. We\'ll share their location when en route. Order ID: ' || NEW.id;
  ELSIF NEW.status = 'in_progress' THEN
    message_text := 'Your mechanic is on the way! Track progress in the app. Order ID: ' || NEW.id;
  ELSIF NEW.status = 'completed' THEN
    message_text := 'Your service is complete. Thank you for choosing Call A Mechanic! Order ID: ' || NEW.id;
  ELSIF NEW.status = 'cancelled' THEN
    message_text := 'Your service request was cancelled. If this is unexpected, please contact support. Order ID: ' || NEW.id;
  ELSE
    RETURN NULL;
  END IF;

  PERFORM
    net.http_post(
      url := current_setting(''supabase.edge_function_url'', true) || ''/send-sms'',
      headers := jsonb_build_object(''Content-Type'', ''application/json''),
      body := jsonb_build_object(''to'', NEW.client_phone, ''message'', message_text),
      timeout_milliseconds := 45000
    );

  RETURN NULL;
END;
$$;

-- Recreate trigger to ensure latest function is used
DROP TRIGGER IF EXISTS send_sms_on_service_request ON public.service_requests;
CREATE TRIGGER send_sms_on_service_request
  AFTER INSERT OR UPDATE OF status ON public.service_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.send_sms_notification();
