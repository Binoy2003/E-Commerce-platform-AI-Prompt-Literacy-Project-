-- =============================================================================
-- Haat Migration 0011: Coupons Seed (EID15 / BOISHAKH10) + Seller Earnings (P3-06)
-- =============================================================================
-- Adds public.coupons (idempotent DDL), RLS policies and least-privilege grants,
-- seeds the two launch promo coupons idempotently with ON CONFLICT DO NOTHING,
-- and adds a SECURITY DEFINER read helper that exposes shipment-level financial
-- fields scoped strictly to the calling seller's own approved workshop (or
-- elevated admin/manager/support roles) with zero buyer PII.
--
-- Idempotent: safe to re-run on existing Docker or Supabase databases.
-- =============================================================================

BEGIN;

-- 1) Coupons table (matches app/src/db/schema.ts `coupons`)
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code CITEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('percent', 'fixed')),
  value INTEGER NOT NULL CHECK (value > 0),
  min_subtotal_paisa INTEGER NOT NULL DEFAULT 0 CHECK (min_subtotal_paisa >= 0),
  max_discount_paisa INTEGER CHECK (max_discount_paisa IS NULL OR max_discount_paisa >= 0),
  description_en TEXT NOT NULL,
  description_bn TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  usage_limit INTEGER CHECK (usage_limit IS NULL OR usage_limit >= 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_coupons_active_window
  ON public.coupons(starts_at, expires_at);

-- 2) Seed launch promo coupons idempotently
--    EID15: 15% off, min ৳1,500 (150,000 paisa), cap ৳1,000 (100,000 paisa)
--    BOISHAKH10: 10% off, min ৳1,000 (100,000 paisa), cap ৳500 (50,000 paisa)
INSERT INTO public.coupons (
  id,
  code,
  type,
  value,
  min_subtotal_paisa,
  max_discount_paisa,
  description_en,
  description_bn,
  starts_at,
  expires_at,
  usage_limit,
  used_count
)
VALUES
  (
    'f0111111-1111-4111-8111-111111111111',
    'EID15',
    'percent',
    15,
    150000,
    100000,
    'Eid special — 15% off orders over ৳1,500 (max ৳1,000 off)',
    'ঈদ বিশেষ অফার — ৳১,৫০০ এর বেশি অর্ডারে ১৫% ছাড় (সর্বোচ্চ ৳১,০০০)',
    '2025-01-01T00:00:00Z',
    NULL,
    NULL,
    0
  ),
  (
    'f0111111-1111-4111-8111-111111111112',
    'BOISHAKH10',
    'percent',
    10,
    100000,
    50000,
    'Boishakh special — 10% off orders over ৳1,000 (max ৳500 off)',
    'বৈশাখ বিশেষ অফার — ৳১,০০০ এর বেশি অর্ডারে ১০% ছাড় (সর্বোচ্চ ৳৫০০)',
    '2025-01-01T00:00:00Z',
    NULL,
    NULL,
    0
  )
ON CONFLICT (code) DO NOTHING;

-- 3) Enable + FORCE RLS on coupons
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons FORCE ROW LEVEL SECURITY;

-- 4) Least-privilege grants: public validation may only SELECT active coupons
REVOKE ALL ON public.coupons FROM PUBLIC;
GRANT SELECT ON public.coupons TO haat_anon, haat_app;

DROP POLICY IF EXISTS coupons_read_active_anon ON public.coupons;
CREATE POLICY coupons_read_active_anon ON public.coupons
  FOR SELECT TO haat_anon
  USING (
    starts_at <= now()
    AND (expires_at IS NULL OR expires_at >= now())
    AND (usage_limit IS NULL OR used_count < usage_limit)
  );

DROP POLICY IF EXISTS coupons_read_app ON public.coupons;
CREATE POLICY coupons_read_app ON public.coupons
  FOR SELECT TO haat_app
  USING (
    public.haat_role() IN ('admin', 'manager')
    OR (
      (starts_at IS NULL OR starts_at <= now())
      AND (expires_at IS NULL OR expires_at >= now())
      AND (usage_limit IS NULL OR used_count < usage_limit)
    )
  );

-- 5) Seller Earnings & COD Settlement read helper
--    Returns only shipment-level financial fields (zero buyer PII) and scopes
--    rows to the caller's own approved seller or elevated order/ops roles.
CREATE OR REPLACE FUNCTION public.haat_seller_earnings_rows()
RETURNS TABLE (
  shipment_id UUID,
  seller_id UUID,
  shipment_status TEXT,
  shipping_paisa INTEGER,
  sales_paisa INTEGER,
  payment_provider TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    sh.id AS shipment_id,
    sh.seller_id,
    sh.status AS shipment_status,
    sh.shipping_paisa,
    CASE
      WHEN COALESCE(o.address_snapshot ->> 'itemsJson', '') ~ '^\s*\['
      THEN COALESCE(
        (
          SELECT SUM(
            GREATEST(0::bigint, COALESCE((item ->> 'unitPricePaisa')::bigint, 0))
            * GREATEST(0::bigint, COALESCE((item ->> 'quantity')::bigint, 0))
          )::bigint
          FROM jsonb_array_elements((o.address_snapshot ->> 'itemsJson')::jsonb) AS item
          WHERE item ->> 'sellerId' = sh.seller_id::text
        ),
        0
      )::integer
      WHEN (SELECT count(*) FROM public.shipments s2 WHERE s2.order_id = o.id) = 1
      THEN o.subtotal_paisa
      ELSE 0
    END AS sales_paisa,
    COALESCE(
      (
        SELECT p.provider
        FROM public.payments p
        WHERE p.order_id = o.id
        ORDER BY p.created_at DESC
        LIMIT 1
      ),
      'cod'
    ) AS payment_provider
  FROM public.shipments sh
  JOIN public.orders o ON o.id = sh.order_id
  WHERE o.status NOT IN ('cancelled', 'refunded')
    AND (
      public.haat_role() IN ('admin', 'manager', 'support')
      OR (
        public.haat_role() = 'seller'
        AND EXISTS (
          SELECT 1
          FROM public.sellers s
          WHERE s.id = sh.seller_id
            AND s.owner_id = public.haat_uid()
            AND s.status = 'approved'
        )
      )
    );
$$;

REVOKE ALL ON FUNCTION public.haat_seller_earnings_rows() FROM PUBLIC, haat_anon;
GRANT EXECUTE ON FUNCTION public.haat_seller_earnings_rows() TO haat_app;

-- 6) Record migration
INSERT INTO public._haat_migrations (name)
VALUES ('0011_coupons_seed_and_earnings.sql')
ON CONFLICT DO NOTHING;

COMMIT;
