-- =============================================================================
-- Haat Migration 0006: Multi-Page 6-Role RBAC, Vendor Staff & Force-RLS (DEC-002)
-- Extends profile roles to: customer, seller, vendor_staff, manager, support, admin
-- Adds vendor_staff_members (ENABLE + FORCE RLS), scoped inventory policies,
-- manager moderation/order-read policies, support order/inbox policies, and
-- isolated-demo seed personas (rafiq/nadia/tariq).
-- Idempotent: safe to re-run on existing Docker or Supabase databases.
-- =============================================================================

-- 1) Extend the authoritative role CHECK constraint on profiles (6 roles)
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('customer', 'seller', 'vendor_staff', 'manager', 'support', 'admin'));

-- 2) Vendor staff membership: People of the Vendor scoped to one seller_id
CREATE TABLE IF NOT EXISTS public.vendor_staff_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES public.sellers(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'invited', 'suspended')),
  title TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_vendor_staff_members_user_seller UNIQUE (user_id, seller_id)
);
CREATE INDEX IF NOT EXISTS idx_vendor_staff_members_seller_id
  ON public.vendor_staff_members(seller_id);

ALTER TABLE public.vendor_staff_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_staff_members FORCE ROW LEVEL SECURITY;

-- 3) Least-privilege grants (role column update guarded by existing trigger; users PII column-scoped)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendor_staff_members TO haat_app;
GRANT SELECT (id, email, email_verified_at, created_at) ON public.users TO haat_app;
GRANT UPDATE (role) ON public.profiles TO haat_app;

-- 4) SECURITY DEFINER helper avoids recursive RLS when checking vendor staff assignment
CREATE OR REPLACE FUNCTION public.haat_is_vendor_staff_for(p_seller_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.vendor_staff_members m
    WHERE m.seller_id = p_seller_id
      AND m.user_id = public.haat_uid()
      AND m.status = 'active'
  );
$$;

-- 5) Users: own row or admin can read (admin console needs email + role)
DROP POLICY IF EXISTS users_select_self_or_admin ON public.users;
CREATE POLICY users_select_self_or_admin ON public.users
  FOR SELECT TO haat_app
  USING (id = public.haat_uid() OR public.haat_role() = 'admin');

-- 6) Vendor staff membership policies
DROP POLICY IF EXISTS vendor_staff_members_owner_admin ON public.vendor_staff_members;
CREATE POLICY vendor_staff_members_owner_admin ON public.vendor_staff_members
  FOR ALL TO haat_app
  USING (
    public.haat_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = vendor_staff_members.seller_id
        AND s.owner_id = public.haat_uid()
    )
  )
  WITH CHECK (
    public.haat_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = vendor_staff_members.seller_id
        AND s.owner_id = public.haat_uid()
    )
  );

DROP POLICY IF EXISTS vendor_staff_members_self_select ON public.vendor_staff_members;
CREATE POLICY vendor_staff_members_self_select ON public.vendor_staff_members
  FOR SELECT TO haat_app
  USING (
    user_id = public.haat_uid()
    OR public.haat_role() IN ('manager', 'support')
  );

-- 7) Products: manager reads all + moderates; vendor staff read assigned workshop (incl. drafts)
DROP POLICY IF EXISTS products_read ON public.products;
CREATE POLICY products_read ON public.products
  FOR SELECT TO haat_anon, haat_app
  USING (
    (status = 'active' AND EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = products.seller_id AND s.status = 'approved'
    ))
    OR public.haat_role() IN ('admin', 'manager')
    OR EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = products.seller_id AND s.owner_id = public.haat_uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = products.seller_id AND public.haat_is_vendor_staff_for(s.id)
    )
  );

DROP POLICY IF EXISTS products_moderate_manager ON public.products;
CREATE POLICY products_moderate_manager ON public.products
  FOR UPDATE TO haat_app
  USING (public.haat_role() IN ('manager', 'admin'))
  WITH CHECK (public.haat_role() IN ('manager', 'admin'));

-- 8) Variants: manager + assigned vendor staff can read (writes stay owner/admin)
DROP POLICY IF EXISTS variants_read ON public.product_variants;
CREATE POLICY variants_read ON public.product_variants
  FOR SELECT TO haat_anon, haat_app
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = product_variants.product_id
        AND (
          (p.status = 'active' AND s.status = 'approved')
          OR s.owner_id = public.haat_uid()
          OR public.haat_role() IN ('admin', 'manager')
          OR public.haat_is_vendor_staff_for(s.id)
        )
    )
  );

-- 9) Inventory: vendor staff may UPDATE only variants belonging to their assigned seller_id
DROP POLICY IF EXISTS inventory_read ON public.inventory;
CREATE POLICY inventory_read ON public.inventory
  FOR SELECT TO haat_anon, haat_app
  USING (
    EXISTS (
      SELECT 1 FROM public.product_variants v
      JOIN public.products p ON p.id = v.product_id
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE v.id = inventory.variant_id
        AND (
          (p.status = 'active' AND s.status = 'approved')
          OR s.owner_id = public.haat_uid()
          OR public.haat_role() IN ('admin', 'manager')
          OR public.haat_is_vendor_staff_for(s.id)
        )
    )
  );

DROP POLICY IF EXISTS inventory_write_vendor_staff ON public.inventory;
CREATE POLICY inventory_write_vendor_staff ON public.inventory
  FOR UPDATE TO haat_app
  USING (
    public.haat_role() = 'vendor_staff'
    AND EXISTS (
      SELECT 1 FROM public.product_variants v
      JOIN public.products p ON p.id = v.product_id
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE v.id = inventory.variant_id
        AND s.status = 'approved'
        AND public.haat_is_vendor_staff_for(s.id)
    )
  )
  WITH CHECK (
    public.haat_role() = 'vendor_staff'
    AND EXISTS (
      SELECT 1 FROM public.product_variants v
      JOIN public.products p ON p.id = v.product_id
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE v.id = inventory.variant_id
        AND s.status = 'approved'
        AND public.haat_is_vendor_staff_for(s.id)
    )
  );

-- 10) Product images: manager + assigned vendor staff read access
DROP POLICY IF EXISTS images_read ON public.product_images;
CREATE POLICY images_read ON public.product_images
  FOR SELECT TO haat_anon, haat_app
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = product_images.product_id
        AND (
          (p.status = 'active' AND s.status = 'approved')
          OR s.owner_id = public.haat_uid()
          OR public.haat_role() IN ('admin', 'manager')
          OR public.haat_is_vendor_staff_for(s.id)
        )
    )
  );

-- 11) Orders & shipments: manager + support can view all orders (read-only)
DROP POLICY IF EXISTS orders_read ON public.orders;
CREATE POLICY orders_read ON public.orders
  FOR SELECT TO haat_app
  USING (
    user_id = public.haat_uid()
    OR public.haat_role() IN ('admin', 'manager', 'support')
  );

DROP POLICY IF EXISTS shipments_read ON public.shipments;
CREATE POLICY shipments_read ON public.shipments
  FOR SELECT TO haat_app
  USING (
    public.haat_role() IN ('admin', 'manager', 'support')
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = shipments.order_id AND o.user_id = public.haat_uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = shipments.seller_id
        AND s.owner_id = public.haat_uid()
        AND s.status = 'approved'
    )
  );

-- 12) Support desk can view captured dev emails (admin keeps full control)
DROP POLICY IF EXISTS dev_inbox_support_select ON public.dev_email_inbox;
CREATE POLICY dev_inbox_support_select ON public.dev_email_inbox
  FOR SELECT TO haat_app
  USING (public.haat_role() IN ('support', 'admin'));

-- 13) Managers may append audit trail entries for moderation actions (read stays admin-only)
DROP POLICY IF EXISTS audit_manager_insert ON public.admin_audit_logs;
CREATE POLICY audit_manager_insert ON public.admin_audit_logs
  FOR INSERT TO haat_app
  WITH CHECK (public.haat_role() IN ('manager', 'admin'));

-- 14) Seed demo personas ONLY when the isolated demo seed is present (never in clean prod)
INSERT INTO public.users (id, email, password_hash, email_verified_at)
SELECT v.id, v.email, crypt('HaatDemo2026!', gen_salt('bf', 10)), now()
FROM (
  VALUES
    ('44444444-4444-4444-8444-444444444441'::uuid, 'nadia@haat.demo'),
    ('44444444-4444-4444-8444-444444444442'::uuid, 'tariq@haat.demo')
) AS v(id, email)
WHERE EXISTS (SELECT 1 FROM public.users WHERE email = 'ayesha@haat.demo')
ON CONFLICT (email) DO NOTHING;

-- Manager persona (Nadia)
INSERT INTO public.profiles (id, full_name, phone, role, locale, currency)
SELECT u.id, 'Nadia Chowdhury (Operations Manager)', '+8801911000002', 'manager', 'en', 'BDT'
FROM public.users u
WHERE u.email = 'nadia@haat.demo'
ON CONFLICT (id) DO NOTHING;

-- Support persona (Tariq)
INSERT INTO public.profiles (id, full_name, phone, role, locale, currency)
SELECT u.id, 'Tariq Hasan (Support Desk)', '+8801911000003', 'support', 'en', 'BDT'
FROM public.users u
WHERE u.email = 'tariq@haat.demo'
ON CONFLICT (id) DO NOTHING;

-- Vendor Staff persona (Rafiq — reuses existing demo user from 0002 and scopes to Karim Handloom)
INSERT INTO public.profiles (id, full_name, phone, role, locale, currency)
SELECT u.id, 'Rafiqul Islam', '+8801711998877', 'vendor_staff', 'bn', 'BDT'
FROM public.users u
WHERE u.email = 'rafiq@haat.demo'
ON CONFLICT (id) DO UPDATE
  SET role = 'vendor_staff',
      updated_at = now();

INSERT INTO public.vendor_staff_members (id, user_id, seller_id, status, title)
SELECT
  '44444444-4444-4444-8444-444444444444'::uuid,
  u.id,
  s.id,
  'active',
  'Inventory & Loom Operations'
FROM public.users u
CROSS JOIN public.sellers s
WHERE u.email = 'rafiq@haat.demo'
  AND s.slug = 'karim-handloom-tangail'
ON CONFLICT DO NOTHING;
