-- Older migrations left 3 SMS triggers firing on every insert and every status
-- change (3 identical texts per event), and 2 push triggers per notification.
-- Keep exactly one of each.
DROP TRIGGER IF EXISTS send_sms_on_service_request ON public.service_requests;
DROP TRIGGER IF EXISTS on_service_request_insert_sms ON public.service_requests;
DROP TRIGGER IF EXISTS on_service_request_update_sms ON public.service_requests;
-- Kept: send_sms_on_request_insert (AFTER INSERT)
--       send_sms_on_status_update (AFTER UPDATE WHEN status changed)

-- Vault-based dispatcher needs secrets that were never set; the direct one is kept.
DROP TRIGGER IF EXISTS notifications_after_insert_dispatch ON public.notifications;
-- Kept: on_notification_insert_push

-- Enforce a maximum of two admins in the database, not just in the UI.
CREATE OR REPLACE FUNCTION public.enforce_max_admins()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role = 'admin' THEN
    PERFORM pg_advisory_xact_lock(hashtext('user_roles_admin_cap'));
    IF (SELECT count(*) FROM public.user_roles
        WHERE role = 'admin' AND id IS DISTINCT FROM NEW.id) >= 2 THEN
      RAISE EXCEPTION 'Maximum of 2 admin accounts allowed. Remove an existing admin first.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_roles_max_admins ON public.user_roles;
CREATE TRIGGER user_roles_max_admins
  BEFORE INSERT OR UPDATE OF role ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_max_admins();
