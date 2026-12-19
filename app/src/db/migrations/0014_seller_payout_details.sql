-- =============================================================================
-- Haat Migration 0014: Seller payout details for maker onboarding (P3-01)
-- =============================================================================
-- Stores MFS/bank payout coordinates captured during `/sell` onboarding in a
-- separate owner/admin-only table so payout account numbers are NEVER exposed
-- through the public `sellers` read path (haat_anon has zero grants here).
-- Idempotent: safe to re-run on existing Docker or Supabase databases.
-- =============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.seller_payout_details (
  seller_id UUID PRIMARY KEY REFERENCES public.sellers(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('bkash', 'nagad', 'rocket', 'bank')),
  account_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.seller_payout_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_payout_details FORCE ROW LEVEL SECURITY;

-- haat_app only; haat_anon intentionally has no grants (payout PII stays private).
GRANT SELECT, INSERT, UPDATE ON public.seller_payout_details TO haat_app;

DROP POLICY IF EXISTS seller_payout_details_owner_admin ON public.seller_payout_details;
CREATE POLICY seller_payout_details_owner_admin ON public.seller_payout_details
  FOR ALL TO haat_app
  USING (
    public.haat_role() = 'admin'
    OR EXISTS (
      SELECT 1
      FROM public.sellers s
      WHERE s.id = seller_payout_details.seller_id
        AND s.owner_id = public.haat_uid()
    )
  )
  WITH CHECK (
    public.haat_role() = 'admin'
    OR EXISTS (
      SELECT 1
      FROM public.sellers s
      WHERE s.id = seller_payout_details.seller_id
        AND s.owner_id = public.haat_uid()
    )
  );

INSERT INTO public._haat_migrations (name)
VALUES ('0014_seller_payout_details.sql')
ON CONFLICT DO NOTHING;

COMMIT;

-- =============================================================================
-- Migration 0014 complete: seller_payout_details table + owner/admin RLS
-- =============================================================================
