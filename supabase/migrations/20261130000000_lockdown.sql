-- Dial-a-Mechanic database lockdown.
--
-- Enforcement model: the guard triggers below only restrict statements run by
-- the API roles (current_user = 'authenticated' or 'anon', which is what
-- PostgREST switches to). The service role, the postgres owner, SECURITY
-- DEFINER functions (for example submit_payment_reference) and dashboard SQL
-- run as other roles and are not restricted.
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- a/b. Remove "anyone can insert" policies.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;
DROP POLICY IF EXISTS "System can insert SMS logs" ON public.sms_delivery_logs;

-- The notification triggers were SECURITY INVOKER and relied on the policy
-- dropped above. Redefine them as SECURITY DEFINER so they keep working, and
-- strip anything but letters/spaces from the client name they quote.
CREATE OR REPLACE FUNCTION public.handle_service_request_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  payload JSONB := jsonb_build_object(
    'request_id', NEW.id,
    'status', NEW.status,
    'service_type', NEW.service_type,
    'client_id', NEW.client_id
  );
  safe_name TEXT := left(btrim(regexp_replace(regexp_replace(regexp_replace(coalesce(NEW.client_name, ''), '\S*(https?|www|://|\.[[:alpha:]]{2,})\S*', ' ', 'gi'), '[^[:alpha:] ]', ' ', 'g'), '\s+', ' ', 'g')), 40);
BEGIN
  IF safe_name = '' THEN
    safe_name := 'a client';
  END IF;

  -- Notify admins about the new request
  INSERT INTO public.notifications (user_id, type, title, message, data)
  SELECT
    ur.user_id,
    'order_created',
    'New service request',
    format('New %s request from %s', NEW.service_type::text, safe_name),
    payload
  FROM public.user_roles ur
  WHERE ur.role = 'admin';

  -- Acknowledge receipt for the client
  INSERT INTO public.notifications (user_id, type, title, message, data)
  VALUES (
    NEW.client_id,
    'order_created',
    'Request received',
    'We have received your service request and will keep you updated.',
    payload
  );

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_service_request_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  mechanic_user_id UUID;
  payload JSONB := jsonb_build_object(
    'request_id', NEW.id,
    'status', NEW.status,
    'service_type', NEW.service_type,
    'client_id', NEW.client_id,
    'mechanic_id', NEW.mechanic_id
  );
  safe_name TEXT := left(btrim(regexp_replace(regexp_replace(regexp_replace(coalesce(NEW.client_name, ''), '\S*(https?|www|://|\.[[:alpha:]]{2,})\S*', ' ', 'gi'), '[^[:alpha:] ]', ' ', 'g'), '\s+', ' ', 'g')), 40);
BEGIN
  IF safe_name = '' THEN
    safe_name := 'a client';
  END IF;

  -- Notify mechanic when assigned or reassigned
  IF NEW.mechanic_id IS NOT NULL AND NEW.mechanic_id IS DISTINCT FROM OLD.mechanic_id THEN
    SELECT m.user_id INTO mechanic_user_id
    FROM public.mechanics m
    WHERE m.id = NEW.mechanic_id;

    IF mechanic_user_id IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, type, title, message, data)
      VALUES (
        mechanic_user_id,
        'mechanic_assigned',
        'New job assignment',
        format('You have been assigned to %s''s %s request.', safe_name, NEW.service_type::text),
        payload
      );
    END IF;
  END IF;

  -- Notify client on status changes
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    CASE NEW.status
      WHEN 'approved' THEN
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (NEW.client_id, 'order_updated', 'Request approved',
                'An administrator approved your service request.', payload);
      WHEN 'assigned' THEN
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (NEW.client_id, 'order_assigned', 'Mechanic assigned',
                'A mechanic has been assigned to your service request.', payload);
      WHEN 'in_progress' THEN
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (NEW.client_id, 'order_started', 'Work in progress',
                'Your mechanic has started working on your request.', payload);
      WHEN 'completed' THEN
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (NEW.client_id, 'order_completed', 'Request completed',
                'Your service request has been marked as completed.', payload);
      WHEN 'cancelled' THEN
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (NEW.client_id, 'order_cancelled', 'Request cancelled',
                'Your service request has been cancelled.', payload);
      ELSE
        NULL;
    END CASE;
  END IF;

  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- c. service_requests BEFORE INSERT guard (clients).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.service_requests_guard_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_last_hour INTEGER;
  v_last_day INTEGER;
BEGIN
  -- Service role, owner and SECURITY DEFINER code are not restricted.
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Please sign in to request a mechanic.' USING ERRCODE = '42501';
  END IF;

  IF public.has_role(v_uid, 'admin') THEN
    RETURN NEW;
  END IF;

  NEW.client_id := v_uid;
  NEW.status := 'pending';
  NEW.payment_status := 'unpaid';
  NEW.mechanic_id := NULL;
  NEW.estimated_cost := NULL;
  NEW.final_cost := NULL;
  NEW.payment_reference := NULL;
  NEW.admin_notes := NULL;
  NEW.started_at := NULL;
  NEW.completed_at := NULL;
  -- Timestamps are forced too, otherwise a back-dated created_at would dodge the rate limit.
  NEW.created_at := now();
  NEW.updated_at := now();

  NEW.client_name := left(btrim(NEW.client_name), 80);
  NEW.problem_description := left(NEW.problem_description, 1000);
  NEW.location_address := left(NEW.location_address, 300);

  -- Serialise inserts per client so parallel requests cannot slip past the limit.
  PERFORM pg_advisory_xact_lock(hashtext('service_requests_rate:' || v_uid::text));

  SELECT count(*) FILTER (WHERE sr.created_at > now() - interval '1 hour'),
         count(*)
    INTO v_last_hour, v_last_day
    FROM public.service_requests sr
   WHERE sr.client_id = v_uid
     AND sr.created_at > now() - interval '24 hours';

  IF v_last_hour >= 3 OR v_last_day >= 10 THEN
    RAISE EXCEPTION 'You have made too many requests. Please try again later or call us.'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS service_requests_guard_insert ON public.service_requests;
CREATE TRIGGER service_requests_guard_insert
  BEFORE INSERT ON public.service_requests
  FOR EACH ROW EXECUTE FUNCTION public.service_requests_guard_insert();

-- ---------------------------------------------------------------------------
-- d. service_requests BEFORE UPDATE guard (mechanics; clients get nothing).
-- Fires before update_service_requests_updated_at (triggers run in name order),
-- so updated_at is excluded from the comparison and then set by that trigger.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.service_requests_guard_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_mech_cols TEXT[] := ARRAY['status', 'started_at', 'completed_at', 'final_cost', 'updated_at'];
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Please sign in to update this request.' USING ERRCODE = '42501';
  END IF;

  IF public.has_role(v_uid, 'admin') THEN
    RETURN NEW;
  END IF;

  IF OLD.mechanic_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.mechanics m
    WHERE m.id = OLD.mechanic_id AND m.user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'Only an administrator can change this request.' USING ERRCODE = '42501';
  END IF;

  -- Assigned mechanic: only the job progress columns may change.
  IF (to_jsonb(NEW) - v_mech_cols) IS DISTINCT FROM (to_jsonb(OLD) - v_mech_cols) THEN
    RAISE EXCEPTION 'Mechanics can only update the job status, start and completion times and the final cost.'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status AND NOT (
       (OLD.status = 'assigned'    AND NEW.status = 'in_progress')
    OR (OLD.status = 'in_progress' AND NEW.status = 'completed')
    OR (OLD.status = 'approved'    AND NEW.status = 'in_progress')  -- mechanic_id is already theirs (checked above)
  ) THEN
    RAISE EXCEPTION 'A job cannot move from % to %.', OLD.status, NEW.status
      USING ERRCODE = '42501';
  END IF;

  IF NEW.final_cost IS DISTINCT FROM OLD.final_cost
     AND (NEW.final_cost IS NULL OR NEW.final_cost < 0) THEN
    RAISE EXCEPTION 'The final cost must be zero or more.' USING ERRCODE = '22023';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS service_requests_guard_update ON public.service_requests;
CREATE TRIGGER service_requests_guard_update
  BEFORE UPDATE ON public.service_requests
  FOR EACH ROW EXECUTE FUNCTION public.service_requests_guard_update();

-- ---------------------------------------------------------------------------
-- e. Client payment reference RPC.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_payment_reference(p_request_id UUID, p_reference TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_ref TEXT := upper(btrim(coalesce(p_reference, '')));
  v_req RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Please sign in to submit a payment.' USING ERRCODE = '42501';
  END IF;

  IF v_ref !~ '^[A-Z0-9]{6,20}$' THEN
    RAISE EXCEPTION 'Enter a valid M-Pesa reference (6 to 20 letters and numbers).' USING ERRCODE = '22023';
  END IF;

  SELECT sr.client_id, sr.status, sr.payment_status
    INTO v_req
    FROM public.service_requests sr
   WHERE sr.id = p_request_id
   FOR UPDATE;

  IF NOT FOUND OR v_req.client_id IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'Request not found.' USING ERRCODE = '42501';
  END IF;

  IF v_req.status = 'cancelled' THEN
    RAISE EXCEPTION 'This request was cancelled, so no payment is needed.' USING ERRCODE = '22023';
  END IF;

  IF v_req.payment_status NOT IN ('unpaid', 'pending') THEN
    RAISE EXCEPTION 'This request is already paid.' USING ERRCODE = '22023';
  END IF;

  UPDATE public.service_requests
     SET payment_status = 'pending',
         payment_reference = v_ref
   WHERE id = p_request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_payment_reference(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.submit_payment_reference(UUID, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.submit_payment_reference(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_payment_reference(UUID, TEXT) TO service_role;

-- ---------------------------------------------------------------------------
-- f. SMS text safety + Dial-a-Mechanic brand.
-- Vault secret header logic is unchanged from 20261129000100_secure_function_calls.sql.
-- ---------------------------------------------------------------------------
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
  admin_name TEXT;
  admin_location TEXT;
  admin_phone TEXT;
  admin_record RECORD;
BEGIN
  -- Construct the edge function URL
  edge_function_url := 'https://iqbirlcabsutqljdromq.supabase.co/functions/v1/send-sms';

  -- Client-supplied text is sanitised so it cannot carry links.
  -- First name: letters only, max 20 chars.
  client_first_name := left(regexp_replace(
    (regexp_split_to_array(btrim(regexp_replace(coalesce(NEW.client_name, ''), '\S*(https?|www|://|\.[[:alpha:]]{2,})\S*', ' ', 'gi')), '\s+'))[1],
    '[^[:alpha:]]', '', 'g'), 20);
  IF client_first_name IS NULL OR client_first_name = '' THEN
    client_first_name := 'there';
  END IF;

  -- Admin copy of the name: letters and spaces, max 40 chars.
  admin_name := left(btrim(regexp_replace(regexp_replace(regexp_replace(coalesce(NEW.client_name, ''), '\S*(https?|www|://|\.[[:alpha:]]{2,})\S*', ' ', 'gi'), '[^[:alpha:] ]', ' ', 'g'), '\s+', ' ', 'g')), 40);
  IF admin_name = '' THEN
    admin_name := 'a client';
  END IF;

  -- Location: drop URL-like words, then keep only letters, digits, spaces, commas,
  -- apostrophes and hyphens (no dots, slashes or colons left to form a link), max 60 chars.
  admin_location := regexp_replace(coalesce(NEW.location_address, ''),
    '\S*(https?|://|www\.|[[:alnum:]]\.[[:alpha:]]{2,})\S*', ' ', 'gi');
  admin_location := regexp_replace(admin_location, '[^[:alnum:] ,''-]', ' ', 'g');
  admin_location := left(btrim(regexp_replace(admin_location, '\s+', ' ', 'g')), 60);
  IF admin_location = '' THEN
    admin_location := 'not given';
  END IF;

  -- Phone: digits and a leading plus only.
  admin_phone := left(regexp_replace(coalesce(NEW.client_phone, ''), '[^0-9+]', '', 'g'), 16);

  -- Handle INSERT (new request)
  IF TG_OP = 'INSERT' THEN
    -- Send SMS to client
    sms_message := format('Dear %s, your service request has been received. We will assign a mechanic shortly. Thank you for choosing Dial-a-Mechanic.', client_first_name);

    PERFORM net.http_post(
      url := edge_function_url,
      headers := jsonb_build_object('Content-Type','application/json','x-webhook-secret',coalesce(hook_secret,'')),
      body := jsonb_build_object('to', NEW.client_phone, 'message', sms_message),
      timeout_milliseconds := 60000
    );

    -- Send SMS to all admins
    admin_message := format('New service request from %s for %s service. Location: %s. Phone: %s',
      admin_name, NEW.service_type::text, admin_location, admin_phone);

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
        sms_message := format('Dear %s, your service request has been approved. A mechanic will be assigned to you shortly. - Dial-a-Mechanic', client_first_name);
      WHEN 'assigned' THEN
        sms_message := format('Dear %s, a mechanic has been assigned to your request and will contact you soon. - Dial-a-Mechanic', client_first_name);
      WHEN 'in_progress' THEN
        sms_message := format('Dear %s, your mechanic has started working on your vehicle. - Dial-a-Mechanic', client_first_name);
      WHEN 'completed' THEN
        sms_message := format('Dear %s, your service has been completed. Thank you for trusting Dial-a-Mechanic!', client_first_name);

        -- Also notify admins on completion
        admin_message := format('Service request for %s (%s) has been completed.', admin_name, NEW.service_type::text);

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
        sms_message := format('Dear %s, your service request has been cancelled. Contact us if you have questions. - Dial-a-Mechanic', client_first_name);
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
$function$;

-- ---------------------------------------------------------------------------
-- g. Clients can read the profile of the mechanic assigned to their request.
-- (RLS is row level: the whole profile row is readable, including email.)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Clients can view their assigned mechanic profile" ON public.profiles;
CREATE POLICY "Clients can view their assigned mechanic profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.service_requests sr
      JOIN public.mechanics m ON m.id = sr.mechanic_id
      WHERE sr.client_id = auth.uid()
        AND m.user_id = profiles.id
    )
  );

-- ---------------------------------------------------------------------------
-- h. Mechanics may only change is_available and specializations on their row.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.mechanics_guard_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_cols TEXT[] := ARRAY['is_available', 'specializations', 'updated_at'];
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF (to_jsonb(NEW) - v_cols) IS DISTINCT FROM (to_jsonb(OLD) - v_cols) THEN
    RAISE EXCEPTION 'You can only change your availability and specializations.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS mechanics_guard_update ON public.mechanics;
CREATE TRIGGER mechanics_guard_update
  BEFORE UPDATE ON public.mechanics
  FOR EACH ROW EXECUTE FUNCTION public.mechanics_guard_update();

-- ---------------------------------------------------------------------------
-- i. Mechanic location rows may only point at their own assigned request.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Mechanics can manage their own location" ON public.mechanic_locations;
CREATE POLICY "Mechanics can manage their own location"
  ON public.mechanic_locations FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.mechanics m
      WHERE m.id = mechanic_locations.mechanic_id AND m.user_id = auth.uid()
    )
    AND (
      mechanic_locations.request_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.service_requests sr
        WHERE sr.id = mechanic_locations.request_id
          AND sr.mechanic_id = mechanic_locations.mechanic_id
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.mechanics m
      WHERE m.id = mechanic_locations.mechanic_id AND m.user_id = auth.uid()
    )
    AND (
      mechanic_locations.request_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.service_requests sr
        WHERE sr.id = mechanic_locations.request_id
          AND sr.mechanic_id = mechanic_locations.mechanic_id
      )
    )
  );

-- ---------------------------------------------------------------------------
-- j. Role helper functions: not callable by anon.
-- Admin policies were created without a TO clause (so they also applied to
-- anon). Scope them to authenticated first, otherwise an anon query on those
-- tables would hit "permission denied for function has_role".
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  p RECORD;
BEGIN
  FOR p IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (tablename, policyname) IN (
        ('profiles', 'Admins can view all profiles'),
        ('user_roles', 'Admins can manage all roles'),
        ('mechanics', 'Admins can manage all mechanics'),
        ('service_requests', 'Admins can manage all requests'),
        ('mechanic_locations', 'Admins can view all locations'),
        ('sms_delivery_logs', 'Admins can view all SMS logs')
      )
  LOOP
    EXECUTE format('ALTER POLICY %I ON %I.%I TO authenticated', p.policyname, p.schemaname, p.tablename);
  END LOOP;
END;
$$;

-- Revoke only if no remaining policy that anon is subject to calls the helpers.
DO $$
DECLARE
  v_blockers TEXT;
BEGIN
  SELECT string_agg(format('%s.%s "%s"', schemaname, tablename, policyname), ', ')
    INTO v_blockers
    FROM pg_policies
   WHERE roles && ARRAY['public', 'anon']::name[]
     AND (coalesce(qual, '') ~ '(has_role|get_user_role)'
          OR coalesce(with_check, '') ~ '(has_role|get_user_role)');

  IF v_blockers IS NOT NULL THEN
    RAISE WARNING 'Not revoking role helpers from anon; these policies still apply to anon and call them: %', v_blockers;
    RETURN;
  END IF;

  REVOKE EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) FROM PUBLIC, anon;
  REVOKE EXECUTE ON FUNCTION public.get_user_role(UUID) FROM PUBLIC, anon;
  REVOKE EXECUTE ON FUNCTION public.get_user_roles(UUID) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated, service_role;
  GRANT EXECUTE ON FUNCTION public.get_user_role(UUID) TO authenticated, service_role;
  GRANT EXECUTE ON FUNCTION public.get_user_roles(UUID) TO authenticated, service_role;
END;
$$;

-- ---------------------------------------------------------------------------
-- k. Avatars bucket: size/type limits, no public listing.
-- The bucket is public, so files are served by URL without any SELECT policy.
-- Owners keep SELECT on their own folder because upload with upsert and
-- remove() need it.
-- ---------------------------------------------------------------------------
UPDATE storage.buckets
   SET file_size_limit = 2097152,
       allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
 WHERE id = 'avatars';

DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own avatar files" ON storage.objects;
CREATE POLICY "Users can view their own avatar files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );
