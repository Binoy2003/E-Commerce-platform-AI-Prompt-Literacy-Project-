-- =============================================================================
-- Haat Migration 0016: Ad Market RLS trigger hardening (EGM Goldfish audit)
-- =============================================================================
-- Idempotent: safe to re-run on existing Docker or Supabase DBs.
-- Replaces public.guard_ad_campaign_seller_write() so that:
--   * an owning approved seller may only transition status between
--     active <-> paused (all other status mutations raise 42501);
--   * a seller cannot modify product_id, title, or placement while the
--     campaign is active or paused (requires re-moderation, raises 42501);
--   * a manager may only mutate status, rejection_reason, and updated_at.
-- =============================================================================

BEGIN;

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

INSERT INTO public._haat_migrations (name)
VALUES ('0016_ad_market_rls_hardening')
ON CONFLICT DO NOTHING;

COMMIT;

-- =============================================================================
-- Migration 0016 complete: seller transition + re-moderation guard hardened
-- =============================================================================
