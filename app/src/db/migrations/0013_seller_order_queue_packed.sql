-- =============================================================================
-- Haat Migration 0013: Seller Order Queue shipment status ("packed")
-- =============================================================================
-- Adds the "packed" fulfillment step to public.shipments so the Seller Order
-- Queue state machine (pending -> packed -> shipped -> delivered) can persist.
-- Keeps the legacy "processing" value so existing seeded shipments remain valid.
-- Idempotent: safe to re-run on existing Docker or Supabase databases.
-- =============================================================================

BEGIN;

ALTER TABLE public.shipments
  DROP CONSTRAINT IF EXISTS shipments_status_check;

ALTER TABLE public.shipments
  ADD CONSTRAINT shipments_status_check
  CHECK (status IN ('pending', 'processing', 'packed', 'shipped', 'delivered', 'cancelled'));

-- Record migration
INSERT INTO public._haat_migrations (name)
VALUES ('0013_seller_order_queue_packed.sql')
ON CONFLICT DO NOTHING;

COMMIT;

-- =============================================================================
-- Migration 0013 complete: shipments.status accepts "packed"
-- =============================================================================
