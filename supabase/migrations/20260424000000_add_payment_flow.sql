-- Add payment status enum
CREATE TYPE public.payment_status AS ENUM ('unpaid', 'pending', 'paid');

-- Add payment columns to service_requests
ALTER TABLE public.service_requests
  ADD COLUMN payment_status public.payment_status NOT NULL DEFAULT 'unpaid',
  ADD COLUMN payment_reference TEXT;
