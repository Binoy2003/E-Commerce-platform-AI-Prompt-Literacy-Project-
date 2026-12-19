-- =============================================================================
-- Haat Migration 0010: Unique User Cart Partial Index + Deduplication (P1-1)
-- =============================================================================
-- Ensures every authenticated user has at most one cart row in public.carts
-- (guest carts with user_id IS NULL continue to use unique guest_token).
--
-- Steps:
--   1. Deduplicate any existing public.carts rows sharing a non-null user_id
--      (keep the oldest row by updated_at ASC, id ASC; merge cart_items safely
--      with GREATEST(qty) on conflict; delete duplicate cart rows).
--   2. Create partial unique index uq_carts_user_id on (user_id) WHERE user_id IS NOT NULL.
--   3. Record migration in public._haat_migrations.
--
-- Idempotent: safe to re-run on existing Docker or Supabase databases.
-- =============================================================================

BEGIN;

WITH ranked_carts AS (
  SELECT
    id,
    user_id,
    FIRST_VALUE(id) OVER (
      PARTITION BY user_id
      ORDER BY updated_at ASC, id ASC
    ) AS keep_id,
    ROW_NUMBER() OVER (
      PARTITION BY user_id
      ORDER BY updated_at ASC, id ASC
    ) AS rn
  FROM public.carts
  WHERE user_id IS NOT NULL
),
dup_items AS (
  SELECT
    rc.keep_id,
    ci.variant_id,
    MAX(ci.qty) AS max_qty
  FROM ranked_carts rc
  JOIN public.cart_items ci ON ci.cart_id = rc.id
  WHERE rc.rn > 1
  GROUP BY rc.keep_id, ci.variant_id
)
INSERT INTO public.cart_items (cart_id, variant_id, qty)
SELECT keep_id, variant_id, max_qty
FROM dup_items
ON CONFLICT (cart_id, variant_id) DO UPDATE
  SET qty = GREATEST(public.cart_items.qty, EXCLUDED.qty);

WITH ranked_carts AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY user_id
      ORDER BY updated_at ASC, id ASC
    ) AS rn
  FROM public.carts
  WHERE user_id IS NOT NULL
)
DELETE FROM public.carts
WHERE id IN (SELECT id FROM ranked_carts WHERE rn > 1);

CREATE UNIQUE INDEX IF NOT EXISTS uq_carts_user_id
  ON public.carts (user_id)
  WHERE user_id IS NOT NULL;

INSERT INTO public._haat_migrations (name)
VALUES ('0010_unique_user_cart.sql')
ON CONFLICT DO NOTHING;

COMMIT;
