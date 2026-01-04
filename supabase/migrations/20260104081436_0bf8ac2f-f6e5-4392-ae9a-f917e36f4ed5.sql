-- Create SMS delivery logs table for debugging
CREATE TABLE public.sms_delivery_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  request_id UUID REFERENCES public.service_requests(id),
  recipient TEXT NOT NULL,
  message_preview TEXT NOT NULL,
  movesms_status_code INTEGER,
  movesms_response_body TEXT,
  attempt_label TEXT NOT NULL,
  success BOOLEAN NOT NULL DEFAULT false,
  error_message TEXT
);

-- Enable RLS
ALTER TABLE public.sms_delivery_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can view SMS logs
CREATE POLICY "Admins can view all SMS logs"
ON public.sms_delivery_logs
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- System can insert logs (from edge function with service role)
CREATE POLICY "System can insert SMS logs"
ON public.sms_delivery_logs
FOR INSERT
WITH CHECK (true);

-- Drop duplicate triggers on service_requests
DROP TRIGGER IF EXISTS send_sms_on_service_request_insert ON public.service_requests;
DROP TRIGGER IF EXISTS send_sms_on_service_request_update ON public.service_requests;

-- Drop duplicate triggers on notifications  
DROP TRIGGER IF EXISTS dispatch_push_on_notification ON public.notifications;

-- Keep only the correctly named triggers:
-- on_service_request_insert_sms (INSERT)
-- on_service_request_update_sms (UPDATE)
-- on_notification_insert_push (INSERT)