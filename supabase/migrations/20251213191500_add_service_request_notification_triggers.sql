-- Service request notifications automation

CREATE OR REPLACE FUNCTION public.handle_service_request_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  payload JSONB := jsonb_build_object(
    'request_id', NEW.id,
    'status', NEW.status,
    'service_type', NEW.service_type,
    'client_id', NEW.client_id
  );
BEGIN
  -- Notify admins about the new request
  INSERT INTO public.notifications (user_id, type, title, message, data)
  SELECT
    ur.user_id,
    'order_created',
    'New service request',
    format('New %s request from %s', NEW.service_type::text, NEW.client_name),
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

DROP TRIGGER IF EXISTS service_request_after_insert_notify ON public.service_requests;
CREATE TRIGGER service_request_after_insert_notify
AFTER INSERT ON public.service_requests
FOR EACH ROW
EXECUTE FUNCTION public.handle_service_request_insert();

CREATE OR REPLACE FUNCTION public.handle_service_request_update()
RETURNS TRIGGER
LANGUAGE plpgsql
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
BEGIN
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
        format('You have been assigned to %s''s %s request.', NEW.client_name, NEW.service_type::text),
        payload
      );
    END IF;
  END IF;

  -- Notify client on status changes
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    CASE NEW.status
      WHEN 'approved' THEN
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          NEW.client_id,
          'order_updated',
          'Request approved',
          'An administrator approved your service request.',
          payload
        );
      WHEN 'assigned' THEN
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          NEW.client_id,
          'order_assigned',
          'Mechanic assigned',
          'A mechanic has been assigned to your service request.',
          payload
        );
      WHEN 'in_progress' THEN
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          NEW.client_id,
          'order_started',
          'Work in progress',
          'Your mechanic has started working on your request.',
          payload
        );
      WHEN 'completed' THEN
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          NEW.client_id,
          'order_completed',
          'Request completed',
          'Your service request has been marked as completed.',
          payload
        );
      WHEN 'cancelled' THEN
        INSERT INTO public.notifications (user_id, type, title, message, data)
        VALUES (
          NEW.client_id,
          'order_cancelled',
          'Request cancelled',
          'Your service request has been cancelled.',
          payload
        );
      ELSE
        NULL;
    END CASE;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS service_request_after_update_notify ON public.service_requests;
CREATE TRIGGER service_request_after_update_notify
AFTER UPDATE ON public.service_requests
FOR EACH ROW
WHEN (OLD.* IS DISTINCT FROM NEW.*)
EXECUTE FUNCTION public.handle_service_request_update();
