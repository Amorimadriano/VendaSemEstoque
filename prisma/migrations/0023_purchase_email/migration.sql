BEGIN;
-- Do not replay historical sales when reconciliation next checks paid orders.
ALTER TABLE public.partner_orders ADD COLUMN purchase_email_pending BOOLEAN NOT NULL DEFAULT false;
UPDATE public.partner_orders SET purchase_email_pending = true WHERE status = 'PENDING';
ALTER TABLE public.partner_orders ALTER COLUMN purchase_email_pending SET DEFAULT true;
COMMIT;
