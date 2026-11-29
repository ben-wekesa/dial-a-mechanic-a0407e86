-- Lockdown checks for 20261130000000_lockdown.sql.
-- Runs entirely inside one transaction and ROLLS BACK: nothing is kept.
-- Run as the postgres (owner) role, for example:
--   psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/lockdown_test.sql
-- Every check prints NOTICE 'PASS ...' or stops with EXCEPTION 'FAIL ...'.
--
-- SMS/push triggers call net.http_post. pg_net only queues the request as a row
-- in net.http_request_queue; its background worker sends rows after they are
-- committed. Because this script rolls back, no SMS or push is sent.
--
-- Test users (fixed ids, all rolled back):
--   client A  a0000000-0000-4000-8000-00000000000a
--   client B  b0000000-0000-4000-8000-00000000000b
--   mechanic  c0000000-0000-4000-8000-00000000000c  (mechanics row c1000000-...)
--   admin     d0000000-0000-4000-8000-00000000000d
--   B's request (made by owner) e0000000-0000-4000-8000-00000000000e

BEGIN;

-- Remember where the pg_net queue was, so only this run's requests are checked.
SELECT set_config('lockdown.queue_start', coalesce(max(id), 0)::text, true) FROM net.http_request_queue;

INSERT INTO auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lockdown-a@example.test', '{"full_name":"Test Client A"}', now(), now()),
  ('b0000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lockdown-b@example.test', '{"full_name":"Test Client B"}', now(), now()),
  ('c0000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lockdown-m@example.test', '{"full_name":"Test Mechanic"}', now(), now()),
  ('d0000000-0000-4000-8000-00000000000d', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lockdown-admin@example.test', '{"full_name":"Test Admin"}', now(), now());

-- handle_new_user may or may not exist; make sure profiles and roles are there.
INSERT INTO public.profiles (id, full_name, email)
SELECT u.id, u.raw_user_meta_data->>'full_name', u.email FROM auth.users u
WHERE u.email LIKE 'lockdown-%@example.test'
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.mechanics (id, user_id, specializations, is_available, rating, total_jobs)
VALUES ('c1000000-0000-4000-8000-00000000000c', 'c0000000-0000-4000-8000-00000000000c', '{}', true, 4.00, 3);
INSERT INTO public.user_roles (user_id, role)
VALUES ('c0000000-0000-4000-8000-00000000000c', 'mechanic') ON CONFLICT DO NOTHING;

-- The live DB may already hold the 2-admin maximum; lift the cap for this transaction only.
ALTER TABLE public.user_roles DISABLE TRIGGER user_roles_max_admins;
INSERT INTO public.user_roles (user_id, role)
VALUES ('d0000000-0000-4000-8000-00000000000d', 'admin') ON CONFLICT DO NOTHING;
ALTER TABLE public.user_roles ENABLE TRIGGER user_roles_max_admins;

-- B's request, created by the owner (guards do not apply to the owner).
INSERT INTO public.service_requests (id, client_id, service_type, location_address, client_name, client_phone, client_email, problem_description)
VALUES ('e0000000-0000-4000-8000-00000000000e', 'b0000000-0000-4000-8000-00000000000b', 'repair_at_home', 'Test road', 'Test Client B', '+254700000002', 'lockdown-b@example.test', 'B1');

-- ===========================================================================
-- anon
-- ===========================================================================
SET LOCAL ROLE anon;
SET LOCAL request.jwt.claims = '{"role":"anon"}';

DO $$
DECLARE ok boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.notifications (user_id, type, title, message)
    VALUES ('a0000000-0000-4000-8000-00000000000a', 'order_created', 'spam', 'spam');
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL anon inserted a notification'; END IF;
  RAISE NOTICE 'PASS anon cannot insert notifications';
END $$;

DO $$
DECLARE ok boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.sms_delivery_logs (recipient, message_preview, attempt_label)
    VALUES ('x', 'x', 'x');
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL anon inserted an SMS log'; END IF;
  RAISE NOTICE 'PASS anon cannot insert SMS logs';
END $$;

DO $$
DECLARE ok boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.service_requests (client_id, service_type, location_address, client_name, client_phone, client_email)
    VALUES ('a0000000-0000-4000-8000-00000000000a', 'repair_at_home', 'x', 'x', 'x', 'x');
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL anon created a service request'; END IF;
  RAISE NOTICE 'PASS anon cannot create service requests';
END $$;

DO $$
DECLARE ok boolean := false;
BEGIN
  BEGIN
    PERFORM public.submit_payment_reference('e0000000-0000-4000-8000-00000000000e', 'ABC123XYZ');
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL anon called submit_payment_reference'; END IF;
  RAISE NOTICE 'PASS anon cannot call submit_payment_reference';
END $$;

-- Anon reading tables with admin policies must not error (only empty results).
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM public.profiles;
  SELECT count(*) INTO n FROM public.service_requests;
  SELECT count(*) INTO n FROM public.user_roles;
  RAISE NOTICE 'PASS anon selects on profiles/service_requests/user_roles do not error';
END $$;

RESET ROLE;

-- ===========================================================================
-- client A
-- ===========================================================================
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}';

DO $$
DECLARE ok boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.notifications (user_id, type, title, message)
    VALUES ('b0000000-0000-4000-8000-00000000000b', 'order_created', 'spam', 'spam');
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL client inserted a notification for another user'; END IF;
  RAISE NOTICE 'PASS client cannot insert notifications';
END $$;

-- Insert with forbidden fields: they must be forced.
DO $$
DECLARE r public.service_requests;
BEGIN
  INSERT INTO public.service_requests (
    client_id, mechanic_id, service_type, status, payment_status, payment_reference,
    estimated_cost, final_cost, admin_notes, started_at, completed_at, created_at,
    location_address, client_name, client_phone, client_email, problem_description)
  VALUES (
    'b0000000-0000-4000-8000-00000000000b', 'c1000000-0000-4000-8000-00000000000c', 'repair_at_home',
    'completed', 'paid', 'FAKE123', 1, 1, 'hack', now(), now(), now() - interval '2 days',
    repeat('L', 400), repeat('N', 200), '+254700000001', 'lockdown-a@example.test', 'T1' || repeat('p', 2000))
  RETURNING * INTO r;

  IF r.client_id <> 'a0000000-0000-4000-8000-00000000000a' THEN RAISE EXCEPTION 'FAIL client_id not forced'; END IF;
  IF r.status <> 'pending' THEN RAISE EXCEPTION 'FAIL status not forced: %', r.status; END IF;
  IF r.payment_status <> 'unpaid' THEN RAISE EXCEPTION 'FAIL payment_status not forced'; END IF;
  IF r.mechanic_id IS NOT NULL OR r.estimated_cost IS NOT NULL OR r.final_cost IS NOT NULL
     OR r.payment_reference IS NOT NULL OR r.admin_notes IS NOT NULL
     OR r.started_at IS NOT NULL OR r.completed_at IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL admin-only fields not cleared';
  END IF;
  IF r.created_at < now() - interval '1 minute' THEN RAISE EXCEPTION 'FAIL created_at not forced'; END IF;
  IF length(r.client_name) <> 80 OR length(r.location_address) <> 300 OR length(r.problem_description) <> 1000 THEN
    RAISE EXCEPTION 'FAIL length caps: name %, location %, problem %',
      length(r.client_name), length(r.location_address), length(r.problem_description);
  END IF;
  RAISE NOTICE 'PASS client insert gets forced fields and length caps';
END $$;

-- Notification triggers still work without the open insert policy.
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM public.notifications
  WHERE user_id = 'a0000000-0000-4000-8000-00000000000a' AND type = 'order_created';
  IF n < 1 THEN RAISE EXCEPTION 'FAIL insert trigger did not create the client notification'; END IF;
  RAISE NOTICE 'PASS insert trigger still creates notifications';
END $$;

-- Two more are allowed, the 4th in an hour is refused.
DO $$
DECLARE ok boolean := false; msg text;
BEGIN
  INSERT INTO public.service_requests (client_id, service_type, location_address, client_name, client_phone, client_email, problem_description)
  VALUES ('a0000000-0000-4000-8000-00000000000a', 'normal_service', 'Test road', 'Test Client A', '+254700000001', 'lockdown-a@example.test', 'T2');
  INSERT INTO public.service_requests (client_id, service_type, location_address, client_name, client_phone, client_email, problem_description)
  VALUES ('a0000000-0000-4000-8000-00000000000a', 'normal_service', 'Test road', 'Test Client A', '+254700000001', 'lockdown-a@example.test', 'T3');
  BEGIN
    INSERT INTO public.service_requests (client_id, service_type, location_address, client_name, client_phone, client_email, problem_description)
    VALUES ('a0000000-0000-4000-8000-00000000000a', 'normal_service', 'Test road', 'Test Client A', '+254700000001', 'lockdown-a@example.test', 'T4');
  EXCEPTION WHEN OTHERS THEN ok := true; msg := SQLERRM;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL 4th request in an hour was accepted'; END IF;
  IF msg <> 'You have made too many requests. Please try again later or call us.' THEN
    RAISE EXCEPTION 'FAIL wrong rate limit message: %', msg;
  END IF;
  RAISE NOTICE 'PASS 4th request in an hour is refused with the friendly message';
END $$;

-- Client cannot update their request directly.
DO $$
DECLARE n int; ok boolean := false; s text;
BEGIN
  BEGIN
    UPDATE public.service_requests SET status = 'cancelled', payment_status = 'paid'
    WHERE problem_description = 'T2';
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n = 0 THEN ok := true; END IF;
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  SELECT status::text INTO s FROM public.service_requests WHERE problem_description = 'T2';
  IF NOT ok OR s <> 'pending' THEN RAISE EXCEPTION 'FAIL client updated own request (status %)', s; END IF;
  RAISE NOTICE 'PASS client cannot update own request';
END $$;

-- RPC: own request works, reference trimmed and uppercased.
DO $$
DECLARE r public.service_requests;
BEGIN
  PERFORM public.submit_payment_reference(
    (SELECT id FROM public.service_requests WHERE problem_description = 'T2'), '  qwe123rty0 ');
  SELECT * INTO r FROM public.service_requests WHERE problem_description = 'T2';
  IF r.payment_status <> 'pending' OR r.payment_reference <> 'QWE123RTY0' THEN
    RAISE EXCEPTION 'FAIL RPC result: % %', r.payment_status, r.payment_reference;
  END IF;
  RAISE NOTICE 'PASS submit_payment_reference works on own request';
END $$;

-- RPC: B's request is refused.
DO $$
DECLARE ok boolean := false;
BEGIN
  BEGIN
    PERFORM public.submit_payment_reference('e0000000-0000-4000-8000-00000000000e', 'ABC123XYZ');
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL RPC accepted another client''s request'; END IF;
  RAISE NOTICE 'PASS submit_payment_reference refuses another client''s request';
END $$;

-- RPC: bad references are refused.
DO $$
DECLARE ok1 boolean := false; ok2 boolean := false;
BEGIN
  BEGIN
    PERFORM public.submit_payment_reference((SELECT id FROM public.service_requests WHERE problem_description = 'T3'), 'ab1');
  EXCEPTION WHEN OTHERS THEN ok1 := true;
  END;
  BEGIN
    PERFORM public.submit_payment_reference((SELECT id FROM public.service_requests WHERE problem_description = 'T3'), 'http://x.co/a');
  EXCEPTION WHEN OTHERS THEN ok2 := true;
  END;
  IF NOT (ok1 AND ok2) THEN RAISE EXCEPTION 'FAIL RPC accepted a malformed reference'; END IF;
  RAISE NOTICE 'PASS submit_payment_reference refuses malformed references';
END $$;

-- Before assignment A cannot see the mechanic profile.
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM public.profiles WHERE id = 'c0000000-0000-4000-8000-00000000000c';
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL client sees an unassigned mechanic profile'; END IF;
  RAISE NOTICE 'PASS client cannot see a mechanic profile before assignment';
END $$;

RESET ROLE;

-- ===========================================================================
-- admin assigns T2 to the mechanic (admin is unrestricted)
-- ===========================================================================
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub":"d0000000-0000-4000-8000-00000000000d","role":"authenticated"}';

DO $$
DECLARE n int;
BEGIN
  UPDATE public.service_requests
     SET mechanic_id = 'c1000000-0000-4000-8000-00000000000c', status = 'assigned',
         estimated_cost = 1500, admin_notes = 'ok'
   WHERE problem_description = 'T2';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'FAIL admin could not assign (rows %)', n; END IF;
  RAISE NOTICE 'PASS admin can assign a mechanic and set costs';
END $$;

RESET ROLE;

-- ===========================================================================
-- mechanic M
-- ===========================================================================
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}';

DO $$
DECLARE ok boolean := false;
BEGIN
  BEGIN
    UPDATE public.service_requests SET payment_status = 'paid' WHERE problem_description = 'T2';
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL mechanic changed payment_status'; END IF;
  RAISE NOTICE 'PASS mechanic cannot change payment_status';
END $$;

DO $$
DECLARE ok boolean := false;
BEGIN
  BEGIN
    UPDATE public.service_requests SET client_phone = '+254711111111' WHERE problem_description = 'T2';
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL mechanic changed client_phone'; END IF;
  RAISE NOTICE 'PASS mechanic cannot change client_phone';
END $$;

DO $$
DECLARE ok boolean := false;
BEGIN
  BEGIN
    UPDATE public.service_requests SET status = 'completed' WHERE problem_description = 'T2';
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL mechanic skipped assigned -> completed'; END IF;
  RAISE NOTICE 'PASS mechanic cannot jump assigned -> completed';
END $$;

DO $$
DECLARE n int; s text;
BEGIN
  UPDATE public.service_requests SET status = 'in_progress', started_at = now()
  WHERE problem_description = 'T2';
  GET DIAGNOSTICS n = ROW_COUNT;
  SELECT status::text INTO s FROM public.service_requests WHERE problem_description = 'T2';
  IF n <> 1 OR s <> 'in_progress' THEN RAISE EXCEPTION 'FAIL assigned -> in_progress (rows %, status %)', n, s; END IF;
  RAISE NOTICE 'PASS mechanic can move assigned -> in_progress';
END $$;

DO $$
DECLARE ok boolean := false;
BEGIN
  BEGIN
    UPDATE public.service_requests SET final_cost = -5 WHERE problem_description = 'T2';
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL mechanic set a negative final_cost'; END IF;
  RAISE NOTICE 'PASS mechanic cannot set a negative final_cost';
END $$;

DO $$
DECLARE n int; r public.service_requests;
BEGIN
  UPDATE public.service_requests SET status = 'completed', completed_at = now(), final_cost = 2000
  WHERE problem_description = 'T2';
  GET DIAGNOSTICS n = ROW_COUNT;
  SELECT * INTO r FROM public.service_requests WHERE problem_description = 'T2';
  IF n <> 1 OR r.status <> 'completed' OR r.final_cost <> 2000 THEN
    RAISE EXCEPTION 'FAIL in_progress -> completed with final_cost (rows %, status %, cost %)', n, r.status, r.final_cost;
  END IF;
  RAISE NOTICE 'PASS mechanic can complete the job and set final_cost';
END $$;

DO $$
DECLARE ok boolean := false;
BEGIN
  BEGIN
    UPDATE public.service_requests SET status = 'assigned' WHERE problem_description = 'T2';
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL mechanic moved completed -> assigned'; END IF;
  RAISE NOTICE 'PASS mechanic cannot move a completed job back';
END $$;

-- Mechanic cannot touch a request not assigned to them.
DO $$
DECLARE n int := 0;
BEGIN
  BEGIN
    UPDATE public.service_requests SET status = 'in_progress' WHERE id = 'e0000000-0000-4000-8000-00000000000e';
    GET DIAGNOSTICS n = ROW_COUNT;
  EXCEPTION WHEN OTHERS THEN n := 0;
  END;
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL mechanic updated an unassigned request'; END IF;
  RAISE NOTICE 'PASS mechanic cannot update unassigned requests';
END $$;

-- Mechanic row: availability yes, rating/total_jobs no.
DO $$
DECLARE ok boolean := false; n int;
BEGIN
  BEGIN
    UPDATE public.mechanics SET rating = 5 WHERE user_id = 'c0000000-0000-4000-8000-00000000000c';
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL mechanic changed own rating'; END IF;
  ok := false;
  BEGIN
    UPDATE public.mechanics SET total_jobs = 999 WHERE user_id = 'c0000000-0000-4000-8000-00000000000c';
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL mechanic changed own total_jobs'; END IF;
  UPDATE public.mechanics SET is_available = false, specializations = ARRAY['brakes']
  WHERE user_id = 'c0000000-0000-4000-8000-00000000000c';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'FAIL mechanic could not change availability'; END IF;
  RAISE NOTICE 'PASS mechanic can change only availability and specializations';
END $$;

-- Location rows only for own assigned request (or none).
DO $$
DECLARE ok boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.mechanic_locations (mechanic_id, request_id, latitude, longitude)
    VALUES ('c1000000-0000-4000-8000-00000000000c', 'e0000000-0000-4000-8000-00000000000e', -1.28, 36.82);
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  IF NOT ok THEN RAISE EXCEPTION 'FAIL mechanic attached location to an unassigned request'; END IF;
  INSERT INTO public.mechanic_locations (mechanic_id, request_id, latitude, longitude)
  VALUES ('c1000000-0000-4000-8000-00000000000c',
          (SELECT id FROM public.service_requests WHERE problem_description = 'T2'), -1.28, 36.82);
  INSERT INTO public.mechanic_locations (mechanic_id, request_id, latitude, longitude)
  VALUES ('c1000000-0000-4000-8000-00000000000c', NULL, -1.28, 36.82);
  RAISE NOTICE 'PASS mechanic location limited to own assigned request or none';
END $$;

RESET ROLE;

-- ===========================================================================
-- client A sees the assigned mechanic profile, client B does not
-- ===========================================================================
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}';

DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM public.profiles WHERE id = 'c0000000-0000-4000-8000-00000000000c';
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL client can read the full mechanic profile row (incl. email)'; END IF;
  SELECT count(*) INTO n FROM public.get_assigned_mechanic((SELECT id FROM public.service_requests WHERE problem_description = 'T2'))
    WHERE full_name IS NOT NULL;
  IF n <> 1 THEN RAISE EXCEPTION 'FAIL client cannot get assigned mechanic name/phone/photo via RPC'; END IF;
  RAISE NOTICE 'PASS client gets only name/phone/photo of the assigned mechanic';
END $$;

DO $$
DECLARE ok boolean := false;
BEGIN
  BEGIN
    PERFORM public.submit_payment_reference((SELECT id FROM public.service_requests WHERE problem_description = 'T2'), 'ZZZ999YYY');
  EXCEPTION WHEN OTHERS THEN ok := true;
  END;
  -- T2 is still 'pending' payment, so a corrected reference is allowed.
  IF ok THEN RAISE EXCEPTION 'FAIL client could not correct a pending reference'; END IF;
  RAISE NOTICE 'PASS client can correct a pending payment reference';
END $$;

RESET ROLE;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}';

DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM public.profiles WHERE id = 'c0000000-0000-4000-8000-00000000000c';
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL client B sees a mechanic not assigned to them'; END IF;
  SELECT count(*) INTO n FROM public.get_assigned_mechanic((SELECT id FROM public.service_requests WHERE problem_description = 'T2'));
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL client B gets another client''s mechanic via RPC'; END IF;
  SELECT count(*) INTO n FROM unnest(public.get_user_roles('c0000000-0000-4000-8000-00000000000c'));
  IF n <> 0 THEN RAISE EXCEPTION 'FAIL client B can look up another user''s roles'; END IF;
  RAISE NOTICE 'PASS other clients cannot see the mechanic profile';
END $$;

RESET ROLE;

-- ===========================================================================
-- owner-level checks: SMS text, grants, storage
-- ===========================================================================
DO $$
DECLARE n int;
BEGIN
  -- Owner inserts bypass the guard, so this crafted row reaches the SMS trigger as is.
  INSERT INTO public.service_requests (client_id, service_type, location_address, client_name, client_phone, client_email, problem_description)
  VALUES ('b0000000-0000-4000-8000-00000000000b', 'emergency_rescue',
          'Near mall visit http://evil.example/x or www.bad.co or bit . ly/abc then Ngong Road', 'Win!! http://x.co Prize', '+254700000002', 'x@example.test', 'SMS');
  SELECT count(*) INTO n FROM (
    SELECT convert_from(q.body, 'UTF8')::jsonb->>'message' AS msg FROM net.http_request_queue q
    WHERE q.id > current_setting('lockdown.queue_start')::bigint) m
  WHERE m.msg ~* '(http|www\.|\.co|/)';
  IF n > 0 THEN RAISE EXCEPTION 'FAIL SMS text still contains link-like text'; END IF;
  SELECT count(*) INTO n FROM (
    SELECT convert_from(q.body, 'UTF8')::jsonb->>'message' AS msg FROM net.http_request_queue q
    WHERE q.id > current_setting('lockdown.queue_start')::bigint) m
  WHERE m.msg LIKE 'Dear Win,%Dial-a-Mechanic.';
  IF n < 1 THEN RAISE EXCEPTION 'FAIL client SMS did not use the sanitised first name'; END IF;
  SELECT count(*) INTO n FROM (
    SELECT convert_from(q.body, 'UTF8')::jsonb->>'message' AS msg FROM net.http_request_queue q
    WHERE q.id > current_setting('lockdown.queue_start')::bigint) m
  WHERE m.msg ILIKE '%Call A Mechanic%' OR m.msg LIKE '%Dial A Mechanic%';
  IF n > 0 THEN RAISE EXCEPTION 'FAIL old brand text in SMS'; END IF;
  RAISE NOTICE 'PASS SMS text is sanitised and rebranded';
END $$;

DO $$
BEGIN
  IF has_function_privilege('anon', 'public.has_role(uuid, public.app_role)', 'EXECUTE') THEN
    RAISE NOTICE 'INFO anon can still execute has_role (revoke was skipped; see migration warning)';
  ELSE
    RAISE NOTICE 'PASS anon cannot execute has_role';
  END IF;
  IF has_function_privilege('anon', 'public.submit_payment_reference(uuid, text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL anon can execute submit_payment_reference';
  END IF;
  IF NOT has_function_privilege('authenticated', 'public.submit_payment_reference(uuid, text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL authenticated cannot execute submit_payment_reference';
  END IF;
  RAISE NOTICE 'PASS submit_payment_reference grants';
END $$;

DO $$
DECLARE b record;
BEGIN
  SELECT file_size_limit, allowed_mime_types INTO b FROM storage.buckets WHERE id = 'avatars';
  IF b.file_size_limit IS DISTINCT FROM 2097152 THEN RAISE EXCEPTION 'FAIL avatars size limit %', b.file_size_limit; END IF;
  IF NOT (b.allowed_mime_types @> ARRAY['image/jpeg','image/png','image/webp','image/gif']
          AND array_length(b.allowed_mime_types, 1) = 4) THEN
    RAISE EXCEPTION 'FAIL avatars mime types %', b.allowed_mime_types;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
             AND policyname = 'Anyone can view avatars') THEN
    RAISE EXCEPTION 'FAIL public avatar listing policy still exists';
  END IF;
  RAISE NOTICE 'PASS avatars bucket limits and no public listing';
END $$;

-- ===========================================================================
-- paid jobs: mechanic cannot change the final price
-- ===========================================================================
DO $$
BEGIN
  INSERT INTO public.service_requests (id, client_id, service_type, location_address, client_name, client_phone, client_email, problem_description, status, mechanic_id, final_cost, payment_status)
  VALUES ('f0000000-0000-4000-8000-00000000000f', 'a0000000-0000-4000-8000-00000000000a', 'emergency_rescue', 'Ngong Road', 'Paid Test', '+254700000009', 'p@example.test', 'PAIDLOCK', 'completed', 'c1000000-0000-4000-8000-00000000000c', 5000, 'paid');
END $$;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}';
DO $$
DECLARE blocked boolean := false;
BEGIN
  BEGIN
    UPDATE public.service_requests SET final_cost = 1 WHERE id = 'f0000000-0000-4000-8000-00000000000f';
  EXCEPTION WHEN OTHERS THEN blocked := SQLERRM LIKE '%already paid%';
  END;
  IF NOT blocked THEN RAISE EXCEPTION 'FAIL mechanic changed the price of a paid job'; END IF;
  RAISE NOTICE 'PASS mechanic cannot change the price of a paid job';
END $$;
RESET ROLE;

ROLLBACK;
