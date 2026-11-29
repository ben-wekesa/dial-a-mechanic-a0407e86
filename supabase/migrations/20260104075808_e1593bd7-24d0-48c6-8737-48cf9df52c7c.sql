-- Create trigger for SMS on new service requests
CREATE TRIGGER on_service_request_insert_sms
  AFTER INSERT ON public.service_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.send_sms_notification();

-- Create trigger for SMS on service request status updates
CREATE TRIGGER on_service_request_update_sms
  AFTER UPDATE ON public.service_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.send_sms_notification();

-- Create trigger for push notifications on new notifications
CREATE TRIGGER on_notification_insert_push
  AFTER INSERT ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.dispatch_push_notification();

-- Replace the send_sms_notification function to also notify admins
CREATE OR REPLACE FUNCTION public.send_sms_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  edge_function_url TEXT;
  sms_message TEXT;
  admin_message TEXT;
  client_first_name TEXT;
  admin_record RECORD;
BEGIN
  -- Construct the edge function URL
  edge_function_url := 'https://iqbirlcabsutqljdromq.supabase.co/functions/v1/send-sms';
  
  -- Extract first name from client_name
  client_first_name := split_part(NEW.client_name, ' ', 1);
  
  -- Handle INSERT (new request)
  IF TG_OP = 'INSERT' THEN
    -- Send SMS to client
    sms_message := format('Dear %s, your service request has been received. We will assign a mechanic shortly. Thank you for choosing Dial A Mechanic.', client_first_name);
    
    PERFORM net.http_post(
      url := edge_function_url,
      headers := '{"Content-Type": "application/json"}'::jsonb,
      body := jsonb_build_object('to', NEW.client_phone, 'message', sms_message),
      timeout_milliseconds := 60000
    );
    
    -- Send SMS to all admins
    admin_message := format('New service request from %s for %s service. Location: %s. Phone: %s', 
      NEW.client_name, NEW.service_type::text, NEW.location_address, NEW.client_phone);
    
    FOR admin_record IN 
      SELECT p.phone 
      FROM public.profiles p
      INNER JOIN public.user_roles ur ON ur.user_id = p.id
      WHERE ur.role = 'admin' AND p.phone IS NOT NULL AND p.phone != ''
    LOOP
      PERFORM net.http_post(
        url := edge_function_url,
        headers := '{"Content-Type": "application/json"}'::jsonb,
        body := jsonb_build_object('to', admin_record.phone, 'message', admin_message),
        timeout_milliseconds := 60000
      );
    END LOOP;
    
    RETURN NEW;
  END IF;
  
  -- Handle UPDATE (status changes)
  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    CASE NEW.status
      WHEN 'approved' THEN
        sms_message := format('Dear %s, your service request has been approved. A mechanic will be assigned to you shortly. - Dial A Mechanic', client_first_name);
      WHEN 'assigned' THEN
        sms_message := format('Dear %s, a mechanic has been assigned to your request and will contact you soon. - Dial A Mechanic', client_first_name);
      WHEN 'in_progress' THEN
        sms_message := format('Dear %s, your mechanic has started working on your vehicle. - Dial A Mechanic', client_first_name);
      WHEN 'completed' THEN
        sms_message := format('Dear %s, your service has been completed. Thank you for trusting Dial A Mechanic!', client_first_name);
        
        -- Also notify admins on completion
        admin_message := format('Service request for %s (%s) has been completed.', NEW.client_name, NEW.service_type::text);
        
        FOR admin_record IN 
          SELECT p.phone 
          FROM public.profiles p
          INNER JOIN public.user_roles ur ON ur.user_id = p.id
          WHERE ur.role = 'admin' AND p.phone IS NOT NULL AND p.phone != ''
        LOOP
          PERFORM net.http_post(
            url := edge_function_url,
            headers := '{"Content-Type": "application/json"}'::jsonb,
            body := jsonb_build_object('to', admin_record.phone, 'message', admin_message),
            timeout_milliseconds := 60000
          );
        END LOOP;
        
      WHEN 'cancelled' THEN
        sms_message := format('Dear %s, your service request has been cancelled. Contact us if you have questions. - Dial A Mechanic', client_first_name);
      ELSE
        RETURN NEW;
    END CASE;
    
    -- Send SMS to client for status change
    PERFORM net.http_post(
      url := edge_function_url,
      headers := '{"Content-Type": "application/json"}'::jsonb,
      body := jsonb_build_object('to', NEW.client_phone, 'message', sms_message),
      timeout_milliseconds := 60000
    );
  END IF;
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Failed to send SMS notification: %', SQLERRM;
  RETURN NEW;
END;
$function$;