-- =============================================================================
-- Haat Migration 0001: Portable Row-Level Security & Column Guards (SEC-05 / ADR-008)
-- =============================================================================

-- Create dedicated non-superuser roles (idempotent)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'haat_anon') THEN
    CREATE ROLE haat_anon NOLOGIN NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'haat_app') THEN
    CREATE ROLE haat_app NOLOGIN NOBYPASSRLS;
  END IF;
  EXECUTE format('GRANT haat_anon, haat_app TO %I', current_user);
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Role grant notice: %', SQLERRM;
END $$;

GRANT USAGE ON SCHEMA public TO haat_anon, haat_app;

-- Helper functions reading transaction-local session context set by db.asUser()
CREATE OR REPLACE FUNCTION public.haat_uid() RETURNS UUID
LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid;
$$;

CREATE OR REPLACE FUNCTION public.haat_role() RETURNS TEXT
LANGUAGE sql STABLE AS $$
  SELECT COALESCE(NULLIF(current_setting('app.current_user_role', true), ''), 'anon');
$$;

-- Trigger 1: Prevent non-admin role self-escalation on profiles (SEC-05)
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND public.haat_role() <> 'admin' THEN
    RAISE EXCEPTION 'Forbidden: role escalation requires admin privileges'
      USING ERRCODE = '42501';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_no_role_escalation ON public.profiles;
CREATE TRIGGER trg_profiles_no_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_self_escalation();

-- Trigger 2: Prevent seller self-approval on sellers (SEC-05)
CREATE OR REPLACE FUNCTION public.prevent_seller_self_approval()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND public.haat_role() <> 'admin' THEN
    RAISE EXCEPTION 'Forbidden: seller status changes require admin approval'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sellers_no_self_approval ON public.sellers;
CREATE TRIGGER trg_sellers_no_self_approval
  BEFORE UPDATE ON public.sellers
  FOR EACH ROW EXECUTE FUNCTION public.prevent_seller_self_approval();

-- Sanitized tenant-scoped view for customer payment visibility (never leaks raw JSONB or other users' rows)
CREATE OR REPLACE VIEW public.payments_public AS
SELECT p.id, p.order_id, p.provider, p.amount_paisa, p.status, p.created_at
FROM public.payments p
WHERE public.haat_role() = 'admin'
   OR EXISTS (
     SELECT 1 FROM public.orders o
     WHERE o.id = p.order_id AND o.user_id = public.haat_uid()
   );

-- Grants for haat_anon (strictly public catalog read-only; NEVER users/profiles/addresses/orders/payments)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM haat_anon, haat_app;

GRANT SELECT ON public.categories, public.sellers, public.product_variants, public.inventory, public.product_images TO haat_anon;
-- Server-only min_negotiable_price_paisa excluded from haat_anon SELECT on products!
GRANT SELECT (
  id, seller_id, category_id, slug, title_en, title_bn, description_en, description_bn,
  craft_origin_en, craft_origin_bn, base_price_paisa, compare_at_paisa,
  status, rating_avg, rating_count, is_featured, search_tsv, created_at
) ON public.products TO haat_anon;

-- Grants for haat_app (authenticated app role; column-level REVOKE on sensitive columns)
GRANT SELECT, UPDATE (full_name, avatar_url, phone, locale, currency) ON public.profiles TO haat_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.addresses, public.carts, public.cart_items, public.wishlist_items TO haat_app;
GRANT SELECT, INSERT, UPDATE (name, name_bn, region_en, region_bn, logo_url, bio_en, bio_bn) ON public.sellers TO haat_app;
GRANT SELECT ON public.categories, public.product_images, public.orders, public.shipments, public.payments_public TO haat_app;
GRANT SELECT (
  id, seller_id, category_id, slug, title_en, title_bn, description_en, description_bn,
  craft_origin_en, craft_origin_bn, base_price_paisa, compare_at_paisa,
  status, rating_avg, rating_count, is_featured, search_tsv, created_at
) ON public.products TO haat_app;
GRANT INSERT, UPDATE, DELETE ON public.products, public.product_variants, public.inventory, public.product_images TO haat_app;
GRANT UPDATE (status, courier, tracking_no) ON public.shipments TO haat_app;
GRANT SELECT, INSERT ON public.admin_audit_logs, public.dev_email_inbox TO haat_app;

-- Enable & Force Row-Level Security on ALL core tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users FORCE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses FORCE ROW LEVEL SECURITY;
ALTER TABLE public.sellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sellers FORCE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories FORCE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products FORCE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants FORCE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory FORCE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images FORCE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items FORCE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders FORCE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items FORCE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.dev_email_inbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dev_email_inbox FORCE ROW LEVEL SECURITY;

-- Policies: profiles
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO haat_app
  USING (id = public.haat_uid() OR public.haat_role() = 'admin');

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO haat_app
  USING (id = public.haat_uid() OR public.haat_role() = 'admin')
  WITH CHECK (id = public.haat_uid() OR public.haat_role() = 'admin');

-- Policies: addresses (strictly owner or admin read)
DROP POLICY IF EXISTS addresses_owner_all ON public.addresses;
CREATE POLICY addresses_owner_all ON public.addresses
  FOR ALL TO haat_app
  USING (user_id = public.haat_uid() OR public.haat_role() = 'admin')
  WITH CHECK (user_id = public.haat_uid());

-- Policies: categories (public read)
DROP POLICY IF EXISTS categories_read_all ON public.categories;
CREATE POLICY categories_read_all ON public.categories
  FOR SELECT TO haat_anon, haat_app USING (true);

-- Policies: sellers (approved public; owner sees own; insert forced pending)
DROP POLICY IF EXISTS sellers_read ON public.sellers;
CREATE POLICY sellers_read ON public.sellers
  FOR SELECT TO haat_anon, haat_app
  USING (status = 'approved' OR owner_id = public.haat_uid() OR public.haat_role() = 'admin');

DROP POLICY IF EXISTS sellers_insert_pending ON public.sellers;
CREATE POLICY sellers_insert_pending ON public.sellers
  FOR INSERT TO haat_app
  WITH CHECK (owner_id = public.haat_uid() AND status = 'pending');

DROP POLICY IF EXISTS sellers_update_own ON public.sellers;
CREATE POLICY sellers_update_own ON public.sellers
  FOR UPDATE TO haat_app
  USING (owner_id = public.haat_uid() OR public.haat_role() = 'admin')
  WITH CHECK (owner_id = public.haat_uid() OR public.haat_role() = 'admin');

-- Policies: products (active public; owning seller & admin read/write)
DROP POLICY IF EXISTS products_read ON public.products;
CREATE POLICY products_read ON public.products
  FOR SELECT TO haat_anon, haat_app
  USING (
    status = 'active'
    OR public.haat_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.sellers s WHERE s.id = products.seller_id AND s.owner_id = public.haat_uid())
  );

DROP POLICY IF EXISTS products_write_seller ON public.products;
CREATE POLICY products_write_seller ON public.products
  FOR ALL TO haat_app
  USING (
    public.haat_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.sellers s WHERE s.id = products.seller_id AND s.owner_id = public.haat_uid())
  )
  WITH CHECK (
    public.haat_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.sellers s WHERE s.id = products.seller_id AND s.owner_id = public.haat_uid())
  );

-- Policies: product_variants, inventory, product_images
DROP POLICY IF EXISTS variants_read ON public.product_variants;
CREATE POLICY variants_read ON public.product_variants
  FOR SELECT TO haat_anon, haat_app
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_variants.product_id AND (p.status = 'active' OR public.haat_role() = 'admin')));

DROP POLICY IF EXISTS inventory_read ON public.inventory;
CREATE POLICY inventory_read ON public.inventory
  FOR SELECT TO haat_anon, haat_app USING (true);

DROP POLICY IF EXISTS images_read ON public.product_images;
CREATE POLICY images_read ON public.product_images
  FOR SELECT TO haat_anon, haat_app USING (true);

-- Policies: carts, cart_items, wishlist_items
DROP POLICY IF EXISTS carts_owner ON public.carts;
CREATE POLICY carts_owner ON public.carts
  FOR ALL TO haat_app
  USING (user_id = public.haat_uid() OR public.haat_role() = 'admin')
  WITH CHECK (user_id = public.haat_uid());

DROP POLICY IF EXISTS cart_items_owner ON public.cart_items;
CREATE POLICY cart_items_owner ON public.cart_items
  FOR ALL TO haat_app
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_items.cart_id AND (c.user_id = public.haat_uid() OR public.haat_role() = 'admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_items.cart_id AND c.user_id = public.haat_uid()));

DROP POLICY IF EXISTS wishlist_owner ON public.wishlist_items;
CREATE POLICY wishlist_owner ON public.wishlist_items
  FOR ALL TO haat_app
  USING (user_id = public.haat_uid() OR public.haat_role() = 'admin')
  WITH CHECK (user_id = public.haat_uid());

-- Policies: orders & shipments (read-only for owner / shipment seller; zero client INSERT/UPDATE on orders!)
DROP POLICY IF EXISTS orders_read ON public.orders;
CREATE POLICY orders_read ON public.orders
  FOR SELECT TO haat_app
  USING (
    user_id = public.haat_uid()
    OR public.haat_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.shipments sh
      JOIN public.sellers s ON s.id = sh.seller_id
      WHERE sh.order_id = orders.id AND s.owner_id = public.haat_uid()
    )
  );

DROP POLICY IF EXISTS shipments_read ON public.shipments;
CREATE POLICY shipments_read ON public.shipments
  FOR SELECT TO haat_app
  USING (
    public.haat_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = shipments.order_id AND o.user_id = public.haat_uid())
    OR EXISTS (SELECT 1 FROM public.sellers s WHERE s.id = shipments.seller_id AND s.owner_id = public.haat_uid())
  );

DROP POLICY IF EXISTS shipments_update_seller ON public.shipments;
CREATE POLICY shipments_update_seller ON public.shipments
  FOR UPDATE TO haat_app
  USING (
    public.haat_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.sellers s WHERE s.id = shipments.seller_id AND s.owner_id = public.haat_uid())
  );

-- Policies: admin_audit_logs & dev_email_inbox (admin only)
DROP POLICY IF EXISTS audit_admin_only ON public.admin_audit_logs;
CREATE POLICY audit_admin_only ON public.admin_audit_logs
  FOR ALL TO haat_app
  USING (public.haat_role() = 'admin')
  WITH CHECK (public.haat_role() = 'admin');

DROP POLICY IF EXISTS dev_inbox_admin_only ON public.dev_email_inbox;
CREATE POLICY dev_inbox_admin_only ON public.dev_email_inbox
  FOR ALL TO haat_app
  USING (public.haat_role() = 'admin')
  WITH CHECK (public.haat_role() = 'admin');
