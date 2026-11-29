-- Edge functions now require a shared secret (stored in Vault) so they cannot be called by strangers.
-- Secrets are created out of band: vault secrets sms_webhook_secret, push_webhook_secret.

CREATE OR REPLACE FUNCTION public.send_sms_notification()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  hook_secret text := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'sms_webhook_secret' LIMIT 1);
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
      headers := jsonb_build_object('Content-Type','application/json','x-webhook-secret',coalesce(hook_secret,'')),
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
        headers := jsonb_build_object('Content-Type','application/json','x-webhook-secret',coalesce(hook_secret,'')),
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
            headers := jsonb_build_object('Content-Type','application/json','x-webhook-secret',coalesce(hook_secret,'')),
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
      headers := jsonb_build_object('Content-Type','application/json','x-webhook-secret',coalesce(hook_secret,'')),
      body := jsonb_build_object('to', NEW.client_phone, 'message', sms_message),
      timeout_milliseconds := 60000
    );
  END IF;
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Failed to send SMS notification: %', SQLERRM;
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.dispatch_push_notification()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  hook_secret text := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'push_webhook_secret' LIMIT 1);
  edge_function_url TEXT;
BEGIN
  -- Construct the edge function URL
  edge_function_url := 'https://iqbirlcabsutqljdromq.supabase.co/functions/v1/dispatch-push';
  
  -- Use pg_net http_post from net schema
  PERFORM net.http_post(
    url := edge_function_url,
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || coalesce(hook_secret,'')),
    body := jsonb_build_object('notification_id', NEW.id)
  );
  
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Log the error but don't block the insert
  RAISE WARNING 'Failed to dispatch push notification: %', SQLERRM;
  RETURN NEW;
END;
$function$
;

