BEGIN;

ALTER TABLE public.partner_orders
  ADD COLUMN whatsapp_notification_claimed_at TIMESTAMPTZ,
  ADD COLUMN whatsapp_notification_sent_at TIMESTAMPTZ;

COMMIT;
