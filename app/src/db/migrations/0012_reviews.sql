-- =============================================================================
-- Haat Migration 0012: Verified-Buyer Reviews + Wishlist RLS (P2-09)
-- =============================================================================
-- Adds public.reviews (idempotent DDL), ENABLE + FORCE RLS, least-privilege
-- grants, owner-write/public-read policies, and a SECURITY DEFINER helper that
-- lets the public review listing show reviewer display names without exposing
-- profiles.email or other PII.
--
-- Existing public.wishlist_items table, grants and owner RLS policies from
-- 0000_init.sql / 0001_rls.sql are reused unchanged.
--
-- Idempotent: safe to re-run on existing Docker or Supabase databases.
-- =============================================================================

BEGIN;

-- 1) Reviews table (matches app/src/db/schema.ts `reviews`)
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 120),
  body TEXT NOT NULL CHECK (char_length(btrim(body)) BETWEEN 5 AND 1500),
  verified_purchase BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_reviews_product_user UNIQUE (product_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_product_created_at
  ON public.reviews(product_id, created_at DESC);

-- 2) Enable + FORCE RLS on reviews
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews FORCE ROW LEVEL SECURITY;

-- 3) SECURITY DEFINER helper: verify a delivered order for the calling user
--    contains the reviewed product. Safely ignores malformed snapshots.
CREATE OR REPLACE FUNCTION public.haat_is_verified_buyer(p_product_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_row RECORD;
  v_items JSONB;
BEGIN
  FOR v_row IN
    SELECT o.address_snapshot ->> 'itemsJson' AS items_json
    FROM public.orders o
    WHERE o.user_id = public.haat_uid()
      AND o.status = 'delivered'
  LOOP
    BEGIN
      IF v_row.items_json IS NULL
         OR left(btrim(v_row.items_json), 1) <> '[' THEN
        CONTINUE;
      END IF;

      v_items := v_row.items_json::jsonb;
      IF jsonb_typeof(v_items) = 'array' AND EXISTS (
        SELECT 1
        FROM jsonb_array_elements(v_items) AS item
        WHERE item ->> 'productId' = p_product_id::text
      ) THEN
        RETURN true;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      -- Malformed/legacy order snapshot: skip safely and keep checking.
      CONTINUE;
    END;
  END LOOP;

  RETURN false;
END;
$$;

-- 4) SECURITY DEFINER helper: public reviewer display name only (no email/PII)
CREATE OR REPLACE FUNCTION public.haat_reviewer_display_name(p_review_id UUID)
RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT p.full_name
  FROM public.reviews r
  JOIN public.profiles p ON p.id = r.user_id
  WHERE r.id = p_review_id
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.haat_is_verified_buyer(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.haat_reviewer_display_name(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.haat_is_verified_buyer(UUID) TO haat_app;
GRANT EXECUTE ON FUNCTION public.haat_reviewer_display_name(UUID) TO haat_anon, haat_app;

-- 5) Least-privilege grants
--    haat_anon: public review columns only (NEVER user_id)
--    haat_app: owner R/W/delete plus admin delete via policy
REVOKE ALL ON public.reviews FROM PUBLIC, haat_anon, haat_app;
GRANT SELECT (
  id, product_id, rating, title, body, verified_purchase, created_at
) ON public.reviews TO haat_anon;
GRANT SELECT, DELETE ON public.reviews TO haat_app;
GRANT INSERT (product_id, user_id, rating, title, body, verified_purchase, created_at)
  ON public.reviews TO haat_app;
GRANT UPDATE (rating, title, body) ON public.reviews TO haat_app;

-- 6) Policies: public read for active approved products; owner/admin extras
DROP POLICY IF EXISTS reviews_select_public ON public.reviews;
CREATE POLICY reviews_select_public ON public.reviews
  FOR SELECT TO haat_anon, haat_app
  USING (
    EXISTS (
      SELECT 1
      FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = reviews.product_id
        AND p.status = 'active'
        AND s.status = 'approved'
    )
    OR reviews.user_id = public.haat_uid()
    OR public.haat_role() = 'admin'
  );

-- Authenticated users may only insert their own review for a public product;
-- verified_purchase can only be true when the helper confirms a delivered match.
DROP POLICY IF EXISTS reviews_insert_own ON public.reviews;
CREATE POLICY reviews_insert_own ON public.reviews
  FOR INSERT TO haat_app
  WITH CHECK (
    reviews.user_id = public.haat_uid()
    AND EXISTS (
      SELECT 1
      FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = reviews.product_id
        AND p.status = 'active'
        AND s.status = 'approved'
    )
    AND (
      reviews.verified_purchase = false
      OR public.haat_is_verified_buyer(reviews.product_id)
    )
  );

DROP POLICY IF EXISTS reviews_update_own ON public.reviews;
CREATE POLICY reviews_update_own ON public.reviews
  FOR UPDATE TO haat_app
  USING (reviews.user_id = public.haat_uid())
  WITH CHECK (
    reviews.user_id = public.haat_uid()
    AND EXISTS (
      SELECT 1
      FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = reviews.product_id
        AND p.status = 'active'
        AND s.status = 'approved'
    )
    AND (
      reviews.verified_purchase = false
      OR public.haat_is_verified_buyer(reviews.product_id)
    )
  );

DROP POLICY IF EXISTS reviews_delete_own_or_admin ON public.reviews;
CREATE POLICY reviews_delete_own_or_admin ON public.reviews
  FOR DELETE TO haat_app
  USING (reviews.user_id = public.haat_uid() OR public.haat_role() = 'admin');

-- 7) Record migration
INSERT INTO public._haat_migrations (name)
VALUES ('0012_reviews.sql')
ON CONFLICT DO NOTHING;

COMMIT;

-- =============================================================================
-- Migration 0012 complete: reviews table + hardened RLS + display-name helper
-- =============================================================================
