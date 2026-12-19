-- =============================================================================
-- Haat Migration 0015: Ad Market campaigns + RLS (P4 ads core)
-- =============================================================================
-- Adds public.ad_campaigns for seller-sponsored placements across the
-- storefront. Idempotent: safe to re-run on existing Docker or Supabase DBs.
-- =============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.ad_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL REFERENCES public.sellers(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  placement TEXT NOT NULL CHECK (placement IN ('home_hero', 'shop_top', 'search_sponsored', 'pdp_related')),
  bid_cpc_paisa INTEGER NOT NULL CHECK (bid_cpc_paisa >= 100),
  daily_budget_paisa INTEGER NOT NULL CHECK (daily_budget_paisa >= 10000),
  total_budget_paisa INTEGER NOT NULL CHECK (total_budget_paisa >= daily_budget_paisa),
  spent_paisa INTEGER NOT NULL DEFAULT 0,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  conversions INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('draft', 'pending', 'active', 'paused', 'rejected', 'completed')),
  rejection_reason TEXT,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ad_campaigns_seller_id
  ON public.ad_campaigns(seller_id);
CREATE INDEX IF NOT EXISTS idx_ad_campaigns_product_id
  ON public.ad_campaigns(product_id);
CREATE INDEX IF NOT EXISTS idx_ad_campaigns_placement_status_bid
  ON public.ad_campaigns(placement, status, bid_cpc_paisa DESC);

-- Enable + FORCE RLS (P1-1 / G-SEC-01)
ALTER TABLE public.ad_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_campaigns FORCE ROW LEVEL SECURITY;

-- Least-privilege grants. haat_anon can read active campaigns only via policy;
-- haat_app can read/insert/update rows allowed by the policies below.
REVOKE ALL ON public.ad_campaigns FROM PUBLIC, haat_anon, haat_app;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON public.ad_campaigns FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON public.ad_campaigns FROM authenticated;
  END IF;
END $$;

GRANT SELECT ON public.ad_campaigns TO haat_anon;
GRANT SELECT, INSERT, UPDATE ON public.ad_campaigns TO haat_app;

-- 1) Public read: active campaigns only
DROP POLICY IF EXISTS ad_campaigns_anon_select_active ON public.ad_campaigns;
CREATE POLICY ad_campaigns_anon_select_active ON public.ad_campaigns
  FOR SELECT TO haat_anon
  USING (status = 'active');

-- 2) Authenticated read: owning approved seller, or manager/admin moderation
DROP POLICY IF EXISTS ad_campaigns_app_select ON public.ad_campaigns;
CREATE POLICY ad_campaigns_app_select ON public.ad_campaigns
  FOR SELECT TO haat_app
  USING (
    public.haat_role() IN ('manager', 'admin')
    OR (
      public.haat_role() = 'seller'
      AND EXISTS (
        SELECT 1
        FROM public.sellers s
        WHERE s.id = ad_campaigns.seller_id
          AND s.owner_id = public.haat_uid()
          AND s.status = 'approved'
      )
    )
  );

-- 3) Authenticated insert: manager/admin any campaign; seller only own approved
--    workshop product and only as a pending campaign with zero metrics.
DROP POLICY IF EXISTS ad_campaigns_app_insert ON public.ad_campaigns;
CREATE POLICY ad_campaigns_app_insert ON public.ad_campaigns
  FOR INSERT TO haat_app
  WITH CHECK (
    public.haat_role() IN ('manager', 'admin')
    OR (
      public.haat_role() = 'seller'
      AND ad_campaigns.status = 'pending'
      AND ad_campaigns.rejection_reason IS NULL
      AND ad_campaigns.spent_paisa = 0
      AND ad_campaigns.impressions = 0
      AND ad_campaigns.clicks = 0
      AND ad_campaigns.conversions = 0
      AND EXISTS (
        SELECT 1
        FROM public.sellers s
        WHERE s.id = ad_campaigns.seller_id
          AND s.owner_id = public.haat_uid()
          AND s.status = 'approved'
      )
      AND EXISTS (
        SELECT 1
        FROM public.products p
        WHERE p.id = ad_campaigns.product_id
          AND p.seller_id = ad_campaigns.seller_id
      )
    )
  );

-- 4) Authenticated update: manager/admin full moderation; seller only own
--    approved workshop rows (and only own products).
DROP POLICY IF EXISTS ad_campaigns_app_update ON public.ad_campaigns;
CREATE POLICY ad_campaigns_app_update ON public.ad_campaigns
  FOR UPDATE TO haat_app
  USING (
    public.haat_role() IN ('manager', 'admin')
    OR (
      public.haat_role() = 'seller'
      AND EXISTS (
        SELECT 1
        FROM public.sellers s
        WHERE s.id = ad_campaigns.seller_id
          AND s.owner_id = public.haat_uid()
          AND s.status = 'approved'
      )
    )
  )
  WITH CHECK (
    public.haat_role() IN ('manager', 'admin')
    OR (
      public.haat_role() = 'seller'
      AND EXISTS (
        SELECT 1
        FROM public.sellers s
        WHERE s.id = ad_campaigns.seller_id
          AND s.owner_id = public.haat_uid()
          AND s.status = 'approved'
      )
      AND EXISTS (
        SELECT 1
        FROM public.products p
        WHERE p.id = ad_campaigns.product_id
          AND p.seller_id = ad_campaigns.seller_id
      )
    )
  );

-- 5) Trigger: sellers cannot self-approve campaigns or tamper with metrics,
--    moderation fields, or campaign ownership. Managers may only touch
--    moderation fields (status / rejection_reason); admins have full control.
CREATE OR REPLACE FUNCTION public.guard_ad_campaign_seller_write()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF current_user IN ('haat_app', 'haat_anon') AND public.haat_role() = 'seller' THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.status IS DISTINCT FROM 'pending'
         OR NEW.rejection_reason IS NOT NULL
         OR NEW.spent_paisa <> 0
         OR NEW.impressions <> 0
         OR NEW.clicks <> 0
         OR NEW.conversions <> 0 THEN
        RAISE EXCEPTION 'Forbidden: seller ad campaigns must start pending with zero metrics'
          USING ERRCODE = '42501';
      END IF;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.id IS DISTINCT FROM OLD.id
         OR NEW.seller_id IS DISTINCT FROM OLD.seller_id
         OR NEW.spent_paisa IS DISTINCT FROM OLD.spent_paisa
         OR NEW.impressions IS DISTINCT FROM OLD.impressions
         OR NEW.clicks IS DISTINCT FROM OLD.clicks
         OR NEW.conversions IS DISTINCT FROM OLD.conversions
         OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
         OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
        RAISE EXCEPTION 'Forbidden: seller may not modify campaign ownership, metrics, or moderation fields'
          USING ERRCODE = '42501';
      END IF;

      IF NEW.status IS DISTINCT FROM OLD.status THEN
        IF NOT (
          (OLD.status = 'active' AND NEW.status = 'paused')
          OR (OLD.status = 'paused' AND NEW.status = 'active')
        ) THEN
          RAISE EXCEPTION 'Forbidden: seller may only transition campaign status between active and paused'
            USING ERRCODE = '42501';
        END IF;
      END IF;

      IF OLD.status IN ('active', 'paused')
         AND (
           NEW.product_id IS DISTINCT FROM OLD.product_id
           OR NEW.title IS DISTINCT FROM OLD.title
           OR NEW.placement IS DISTINCT FROM OLD.placement
         ) THEN
        RAISE EXCEPTION 'Forbidden: modifying campaign product, title, or placement requires re-moderation'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  ELSIF current_user IN ('haat_app', 'haat_anon') AND public.haat_role() = 'manager' THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.status IS DISTINCT FROM 'pending'
         OR NEW.rejection_reason IS NOT NULL
         OR NEW.spent_paisa <> 0
         OR NEW.impressions <> 0
         OR NEW.clicks <> 0
         OR NEW.conversions <> 0 THEN
        RAISE EXCEPTION 'Forbidden: manager ad campaigns must start pending with zero metrics'
          USING ERRCODE = '42501';
      END IF;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.id IS DISTINCT FROM OLD.id
         OR NEW.seller_id IS DISTINCT FROM OLD.seller_id
         OR NEW.product_id IS DISTINCT FROM OLD.product_id
         OR NEW.title IS DISTINCT FROM OLD.title
         OR NEW.placement IS DISTINCT FROM OLD.placement
         OR NEW.bid_cpc_paisa IS DISTINCT FROM OLD.bid_cpc_paisa
         OR NEW.daily_budget_paisa IS DISTINCT FROM OLD.daily_budget_paisa
         OR NEW.total_budget_paisa IS DISTINCT FROM OLD.total_budget_paisa
         OR NEW.spent_paisa IS DISTINCT FROM OLD.spent_paisa
         OR NEW.impressions IS DISTINCT FROM OLD.impressions
         OR NEW.clicks IS DISTINCT FROM OLD.clicks
         OR NEW.conversions IS DISTINCT FROM OLD.conversions
         OR NEW.starts_at IS DISTINCT FROM OLD.starts_at
         OR NEW.ends_at IS DISTINCT FROM OLD.ends_at
         OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
        RAISE EXCEPTION 'Forbidden: manager role may only moderate campaign status and rejection reason'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ad_campaigns_seller_guard ON public.ad_campaigns;
CREATE TRIGGER trg_ad_campaigns_seller_guard
  BEFORE INSERT OR UPDATE ON public.ad_campaigns
  FOR EACH ROW EXECUTE FUNCTION public.guard_ad_campaign_seller_write();

-- 6) Trigger: keep updated_at fresh
CREATE OR REPLACE FUNCTION public.touch_ad_campaigns_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ad_campaigns_updated_at ON public.ad_campaigns;
CREATE TRIGGER trg_ad_campaigns_updated_at
  BEFORE UPDATE ON public.ad_campaigns
  FOR EACH ROW EXECUTE FUNCTION public.touch_ad_campaigns_updated_at();

-- 7) Record migration
INSERT INTO public._haat_migrations (name)
VALUES ('0015_ad_market.sql')
ON CONFLICT DO NOTHING;

COMMIT;

-- =============================================================================
-- Migration 0015 complete: ad_campaigns table + hardened owner/moderation RLS
-- =============================================================================
