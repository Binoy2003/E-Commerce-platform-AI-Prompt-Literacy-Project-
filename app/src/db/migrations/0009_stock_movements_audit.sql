-- =============================================================================
-- Haat Migration 0009: Stock Movements Audit Trail + Low-Stock Thresholds (P3-03)
-- =============================================================================
-- Creates public.stock_movements table with idempotent DDL:
--   - id UUID PK default gen_random_uuid()
--   - variant_id UUID NOT NULL FK -> product_variants(id) ON DELETE CASCADE
--   - seller_id UUID NOT NULL FK -> sellers(id) ON DELETE CASCADE
--   - actor_id UUID FK -> profiles(id) ON DELETE SET NULL
--   - previous_on_hand INTEGER NOT NULL
--   - new_on_hand INTEGER NOT NULL
--   - delta INTEGER NOT NULL
--   - reason TEXT NOT NULL
--   - created_at TIMESTAMPTZ NOT NULL default now()
--
-- Enables + FORCE RLS on public.stock_movements
-- Grants SELECT, INSERT to haat_app
-- RLS policies:
--   - stock_movements_read_seller: seller (approved/active), assigned active vendor_staff, or admin can read for their seller_id
--   - stock_movements_write_seller: same principals can insert for their seller_id, PLUS actor_id must match
--
-- Idempotent: safe to re-run on existing Docker or Supabase databases.
-- =============================================================================

-- 1) Create stock_movements table (if fresh) and extend existing 0000_init table idempotently
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES public.sellers(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  previous_on_hand INTEGER NOT NULL,
  new_on_hand INTEGER NOT NULL,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  ref_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Idempotent column additions (for any existing 0000_init rows that might lack these)
ALTER TABLE public.stock_movements
  ADD COLUMN IF NOT EXISTS seller_id UUID REFERENCES public.sellers(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS previous_on_hand INTEGER,
  ADD COLUMN IF NOT EXISTS new_on_hand INTEGER,
  ADD COLUMN IF NOT EXISTS ref_id TEXT;

ALTER TABLE public.stock_movements
  DROP CONSTRAINT IF EXISTS stock_movements_reason_check;

-- 2) Enable + FORCE RLS on stock_movements
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements FORCE ROW LEVEL SECURITY;

-- 3) Least-privilege grants
GRANT SELECT, INSERT ON public.stock_movements TO haat_app;

-- 4) Read policy: mirror 0008_rls_security_hardening.sql pattern
--    - admin can read all
--    - seller can read if they own approved seller AND seller_id matches
--    - vendor_staff can read if they have active assignment to seller_id
DROP POLICY IF EXISTS stock_movements_read_seller ON public.stock_movements;
CREATE POLICY stock_movements_read_seller ON public.stock_movements
  FOR SELECT TO haat_app
  USING (
    public.haat_role() = 'admin'
    OR EXISTS (
      SELECT 1
      FROM public.sellers s
      WHERE s.id = stock_movements.seller_id
        AND (
          (public.haat_role() = 'seller' AND s.owner_id = public.haat_uid() AND s.status = 'approved')
          OR (public.haat_role() = 'vendor_staff' AND s.status = 'approved' AND public.haat_is_vendor_staff_for(s.id))
        )
    )
  );

-- 5) Insert policy: same principals as read, PLUS require actor_id = haat_uid() for non-admin
--    This ensures sellers can only record movements they personally made (or admin can do all)
DROP POLICY IF EXISTS stock_movements_write_seller ON public.stock_movements;
CREATE POLICY stock_movements_write_seller ON public.stock_movements
  FOR INSERT TO haat_app
  WITH CHECK (
    public.haat_role() = 'admin'
    OR (
      stock_movements.actor_id = public.haat_uid()
      AND EXISTS (
        SELECT 1
        FROM public.product_variants v
        JOIN public.products p ON p.id = v.product_id
        JOIN public.sellers s ON s.id = p.seller_id
        WHERE v.id = stock_movements.variant_id
          AND s.id = stock_movements.seller_id
          AND s.status = 'approved'
          AND (
            (public.haat_role() = 'seller' AND s.owner_id = public.haat_uid())
            OR (public.haat_role() = 'vendor_staff' AND public.haat_is_vendor_staff_for(s.id))
          )
      )
    )
  );

-- 6) Index for common query patterns
CREATE INDEX IF NOT EXISTS idx_stock_movements_variant_id ON public.stock_movements(variant_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_seller_id ON public.stock_movements(seller_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_actor_id ON public.stock_movements(actor_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_created_at ON public.stock_movements(created_at DESC);

-- 7) Record migration
INSERT INTO public._haat_migrations (name)
VALUES ('0009_stock_movements_audit.sql')
ON CONFLICT DO NOTHING;

-- =============================================================================
-- Migration 0009 complete: stock_movements audit trail table + RLS policies
-- =============================================================================
