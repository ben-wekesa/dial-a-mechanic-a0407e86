-- Follow-ups decided by the owner on 2026-11-29.

-- 1. Clients see only name, phone and photo of their assigned mechanic (no email):
--    replace the row-level profiles policy with a narrow RPC.
DROP POLICY IF EXISTS "Clients can view their assigned mechanic profile" ON public.profiles;

CREATE OR REPLACE FUNCTION public.get_assigned_mechanic(p_request_id uuid)
RETURNS TABLE (full_name text, phone text, avatar_url text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.full_name, p.phone, p.avatar_url
  FROM public.service_requests sr
  JOIN public.mechanics m ON m.id = sr.mechanic_id
  JOIN public.profiles p ON p.id = m.user_id
  WHERE sr.id = p_request_id
    AND (sr.client_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
$$;
REVOKE EXECUTE ON FUNCTION public.get_assigned_mechanic(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_assigned_mechanic(uuid) TO authenticated, service_role;

-- 2. Once a job is paid, only an admin may change its final price.
CREATE OR REPLACE FUNCTION public.service_requests_lock_paid_price()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon')
     AND NOT public.has_role(auth.uid(), 'admin')
     AND OLD.payment_status = 'paid'
     AND NEW.final_cost IS DISTINCT FROM OLD.final_cost THEN
    RAISE EXCEPTION 'This job is already paid. Ask an admin to change the price.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS service_requests_lock_paid_price ON public.service_requests;
CREATE TRIGGER service_requests_lock_paid_price
  BEFORE UPDATE OF final_cost ON public.service_requests
  FOR EACH ROW EXECUTE FUNCTION public.service_requests_lock_paid_price();

-- 3. Role lookups: only your own roles, unless you are an admin.
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id uuid)
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.user_roles
  WHERE user_id = _user_id
    AND (_user_id = auth.uid() OR auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin'))
  ORDER BY CASE role WHEN 'admin' THEN 1 WHEN 'mechanic' THEN 2 ELSE 3 END
  LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.get_user_roles(_user_id uuid)
RETURNS app_role[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(array_agg(role), ARRAY[]::app_role[])
  FROM public.user_roles
  WHERE user_id = _user_id
    AND (_user_id = auth.uid() OR auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin'))
$$;
