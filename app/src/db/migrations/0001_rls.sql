-- =============================================================================
-- Haat Migration 0001: Hardened Portable Row-Level Security & Column Guards
-- Covers SEC-05, ADR-008, P1-1, P1-2, P1-6, and P2-1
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

-- Helper functions:
-- haat_uid() reads transaction-local user UUID set by db.asUser()
CREATE OR REPLACE FUNCTION public.haat_uid() RETURNS UUID
LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid;
$$;

-- haat_role() reads authoritative role directly from public.profiles (SECURITY DEFINER),
-- eliminating stale JWT role claims and session GUC spoofing (P1-6)
CREATE OR REPLACE FUNCTION public.haat_role() RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(
    (SELECT p.role FROM public.profiles p WHERE p.id = public.haat_uid()),
    'anon'
  );
$$;

-- Trigger 1: Prevent non-admin role self-escalation on profiles (SEC-05)
CREATE OR REPLACE FUNCTION public.prevent_role_self_escalation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF current_user IN ('haat_app', 'haat_anon') AND NEW.role IS DISTINCT FROM OLD.role AND public.haat_role() <> 'admin' THEN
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
  IF current_user IN ('haat_app', 'haat_anon') AND NEW.status IS DISTINCT FROM OLD.status AND public.haat_role() <> 'admin' THEN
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

-- Trigger 3: Prevent non-admin tampering with server-computed product ratings / featuring (P1-2)
CREATE OR REPLACE FUNCTION public.prevent_product_metric_tampering()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF current_user IN ('haat_app', 'haat_anon') AND public.haat_role() <> 'admin' THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.rating_avg <> 0.00 OR NEW.rating_count <> 0 OR NEW.is_featured = true THEN
        RAISE EXCEPTION 'Forbidden: only system/admin may set product ratings or featured flag'
          USING ERRCODE = '42501';
      END IF;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.rating_avg IS DISTINCT FROM OLD.rating_avg
         OR NEW.rating_count IS DISTINCT FROM OLD.rating_count
         OR NEW.is_featured IS DISTINCT FROM OLD.is_featured THEN
        RAISE EXCEPTION 'Forbidden: only system/admin may modify product ratings or featured flag'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_no_metric_tampering ON public.products;
CREATE TRIGGER trg_products_no_metric_tampering
  BEFORE INSERT OR UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.prevent_product_metric_tampering();

-- Sanitized security-invoker view for customer payment visibility (excludes `raw` JSONB, P2-1)
DROP VIEW IF EXISTS public.payments_public;
CREATE VIEW public.payments_public WITH (security_invoker = true) AS
SELECT p.id, p.order_id, p.provider, p.amount_paisa, p.status, p.created_at
FROM public.payments p;

-- Restricted view for sellers to see ONLY their own shipment order summary (zero buyer wallet/token/other-seller PII, P1-2)
DROP VIEW IF EXISTS public.seller_order_summaries;
CREATE VIEW public.seller_order_summaries WITH (security_invoker = true) AS
SELECT
  sh.id AS shipment_id,
  sh.order_id,
  sh.seller_id,
  sh.status AS shipment_status,
  sh.courier,
  sh.tracking_no,
  sh.shipping_paisa,
  sh.eta
FROM public.shipments sh;

-- Revoke ALL privileges from PUBLIC, haat_anon, haat_app, and Supabase PostgREST roles if present (P1-1)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, haat_anon, haat_app;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated;
  END IF;
END $$;

-- Grants for haat_anon (strictly public catalog read-only; NEVER users/profiles/addresses/orders/payments/min_negotiable_price_paisa)
GRANT SELECT ON public.categories, public.sellers, public.product_variants, public.inventory, public.product_images TO haat_anon;
GRANT SELECT (
  id, seller_id, category_id, slug, title_en, title_bn, description_en, description_bn,
  craft_origin_en, craft_origin_bn, base_price_paisa, compare_at_paisa,
  status, rating_avg, rating_count, is_featured, search_tsv, created_at
) ON public.products TO haat_anon;

-- Grants for haat_app (column-restricted least privilege)
GRANT SELECT, UPDATE (full_name, avatar_url, phone, locale, currency) ON public.profiles TO haat_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.addresses, public.carts, public.cart_items, public.wishlist_items TO haat_app;
GRANT SELECT, INSERT (owner_id, name, name_bn, slug, region_en, region_bn, logo_url, bio_en, bio_bn, status), UPDATE (name, name_bn, region_en, region_bn, logo_url, bio_en, bio_bn) ON public.sellers TO haat_app;
GRANT SELECT ON public.categories, public.orders, public.shipments, public.payments_public, public.seller_order_summaries TO haat_app;
-- Column-scoped SELECT on payments (NEVER exposes `raw` JSONB to haat_app)
GRANT SELECT (id, order_id, provider, amount_paisa, status, created_at) ON public.payments TO haat_app;
-- Column-scoped SELECT/INSERT/UPDATE on products (NEVER exposes min_negotiable_price_paisa via SELECT; NEVER allows updating rating/featured)
GRANT SELECT (
  id, seller_id, category_id, slug, title_en, title_bn, description_en, description_bn,
  craft_origin_en, craft_origin_bn, base_price_paisa, compare_at_paisa,
  status, rating_avg, rating_count, is_featured, search_tsv, created_at
) ON public.products TO haat_app;
GRANT INSERT (
  seller_id, category_id, slug, title_en, title_bn, description_en, description_bn,
  craft_origin_en, craft_origin_bn, base_price_paisa, compare_at_paisa,
  min_negotiable_price_paisa, status
) ON public.products TO haat_app;
GRANT UPDATE (
  category_id, title_en, title_bn, description_en, description_bn,
  craft_origin_en, craft_origin_bn, base_price_paisa, compare_at_paisa,
  min_negotiable_price_paisa, status
) ON public.products TO haat_app;
GRANT DELETE ON public.products TO haat_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_variants, public.inventory, public.product_images TO haat_app;
GRANT UPDATE (status, courier, tracking_no) ON public.shipments TO haat_app;
GRANT SELECT, INSERT ON public.admin_audit_logs, public.dev_email_inbox TO haat_app;

-- Enable & Force Row-Level Security on EVERY table in public schema (P1-1 / G-SEC-01)
ALTER TABLE public._haat_migrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public._haat_migrations FORCE ROW LEVEL SECURITY;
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
ALTER TABLE public.stock_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_reservations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements FORCE ROW LEVEL SECURITY;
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
ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limit_buckets FORCE ROW LEVEL SECURITY;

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

-- Policies: addresses (owner R/W; admin R only — P2-1)
DROP POLICY IF EXISTS addresses_owner_all ON public.addresses;
DROP POLICY IF EXISTS addresses_select ON public.addresses;
DROP POLICY IF EXISTS addresses_insert_owner ON public.addresses;
DROP POLICY IF EXISTS addresses_update_owner ON public.addresses;
DROP POLICY IF EXISTS addresses_delete_owner ON public.addresses;

CREATE POLICY addresses_select ON public.addresses
  FOR SELECT TO haat_app
  USING (user_id = public.haat_uid() OR public.haat_role() = 'admin');
CREATE POLICY addresses_insert_owner ON public.addresses
  FOR INSERT TO haat_app
  WITH CHECK (user_id = public.haat_uid());
CREATE POLICY addresses_update_owner ON public.addresses
  FOR UPDATE TO haat_app
  USING (user_id = public.haat_uid())
  WITH CHECK (user_id = public.haat_uid());
CREATE POLICY addresses_delete_owner ON public.addresses
  FOR DELETE TO haat_app
  USING (user_id = public.haat_uid());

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

-- Policies: products (active from approved seller public; owning approved seller & admin write — P1-2)
DROP POLICY IF EXISTS products_read ON public.products;
CREATE POLICY products_read ON public.products
  FOR SELECT TO haat_anon, haat_app
  USING (
    (status = 'active' AND EXISTS (SELECT 1 FROM public.sellers s WHERE s.id = products.seller_id AND s.status = 'approved'))
    OR public.haat_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.sellers s WHERE s.id = products.seller_id AND s.owner_id = public.haat_uid())
  );

DROP POLICY IF EXISTS products_write_seller ON public.products;
CREATE POLICY products_write_seller ON public.products
  FOR ALL TO haat_app
  USING (
    public.haat_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = products.seller_id AND s.owner_id = public.haat_uid() AND s.status = 'approved'
    )
  )
  WITH CHECK (
    public.haat_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = products.seller_id AND s.owner_id = public.haat_uid() AND s.status = 'approved'
    )
  );

-- Policies: product_variants, inventory, product_images (read scoped to visible product; write scoped to owning approved seller/admin — P1-2)
DROP POLICY IF EXISTS variants_read ON public.product_variants;
DROP POLICY IF EXISTS variants_write_seller ON public.product_variants;
CREATE POLICY variants_read ON public.product_variants
  FOR SELECT TO haat_anon, haat_app
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = product_variants.product_id
        AND ((p.status = 'active' AND s.status = 'approved') OR s.owner_id = public.haat_uid() OR public.haat_role() = 'admin')
    )
  );
CREATE POLICY variants_write_seller ON public.product_variants
  FOR ALL TO haat_app
  USING (
    public.haat_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = product_variants.product_id AND s.owner_id = public.haat_uid() AND s.status = 'approved'
    )
  )
  WITH CHECK (
    public.haat_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = product_variants.product_id AND s.owner_id = public.haat_uid() AND s.status = 'approved'
    )
  );

DROP POLICY IF EXISTS inventory_read ON public.inventory;
DROP POLICY IF EXISTS inventory_write_seller ON public.inventory;
CREATE POLICY inventory_read ON public.inventory
  FOR SELECT TO haat_anon, haat_app
  USING (
    EXISTS (
      SELECT 1 FROM public.product_variants v
      JOIN public.products p ON p.id = v.product_id
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE v.id = inventory.variant_id
        AND ((p.status = 'active' AND s.status = 'approved') OR s.owner_id = public.haat_uid() OR public.haat_role() = 'admin')
    )
  );
CREATE POLICY inventory_write_seller ON public.inventory
  FOR ALL TO haat_app
  USING (
    public.haat_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.product_variants v
      JOIN public.products p ON p.id = v.product_id
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE v.id = inventory.variant_id AND s.owner_id = public.haat_uid() AND s.status = 'approved'
    )
  )
  WITH CHECK (
    public.haat_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.product_variants v
      JOIN public.products p ON p.id = v.product_id
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE v.id = inventory.variant_id AND s.owner_id = public.haat_uid() AND s.status = 'approved'
    )
  );

DROP POLICY IF EXISTS images_read ON public.product_images;
DROP POLICY IF EXISTS images_write_seller ON public.product_images;
CREATE POLICY images_read ON public.product_images
  FOR SELECT TO haat_anon, haat_app
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = product_images.product_id
        AND ((p.status = 'active' AND s.status = 'approved') OR s.owner_id = public.haat_uid() OR public.haat_role() = 'admin')
    )
  );
CREATE POLICY images_write_seller ON public.product_images
  FOR ALL TO haat_app
  USING (
    public.haat_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = product_images.product_id AND s.owner_id = public.haat_uid() AND s.status = 'approved'
    )
  )
  WITH CHECK (
    public.haat_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = product_images.product_id AND s.owner_id = public.haat_uid() AND s.status = 'approved'
    )
  );

-- Policies: carts, cart_items, wishlist_items (owner R/W; admin R only — P2-1)
DROP POLICY IF EXISTS carts_owner ON public.carts;
DROP POLICY IF EXISTS carts_select ON public.carts;
DROP POLICY IF EXISTS carts_write_owner ON public.carts;
DROP POLICY IF EXISTS carts_update_owner ON public.carts;
DROP POLICY IF EXISTS carts_delete_owner ON public.carts;
CREATE POLICY carts_select ON public.carts
  FOR SELECT TO haat_app USING (user_id = public.haat_uid() OR public.haat_role() = 'admin');
CREATE POLICY carts_write_owner ON public.carts
  FOR INSERT TO haat_app WITH CHECK (user_id = public.haat_uid());
CREATE POLICY carts_update_owner ON public.carts
  FOR UPDATE TO haat_app USING (user_id = public.haat_uid()) WITH CHECK (user_id = public.haat_uid());
CREATE POLICY carts_delete_owner ON public.carts
  FOR DELETE TO haat_app USING (user_id = public.haat_uid());

DROP POLICY IF EXISTS cart_items_owner ON public.cart_items;
DROP POLICY IF EXISTS cart_items_select ON public.cart_items;
DROP POLICY IF EXISTS cart_items_insert_owner ON public.cart_items;
DROP POLICY IF EXISTS cart_items_update_owner ON public.cart_items;
DROP POLICY IF EXISTS cart_items_delete_owner ON public.cart_items;
CREATE POLICY cart_items_select ON public.cart_items
  FOR SELECT TO haat_app
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_items.cart_id AND (c.user_id = public.haat_uid() OR public.haat_role() = 'admin')));
CREATE POLICY cart_items_insert_owner ON public.cart_items
  FOR INSERT TO haat_app
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_items.cart_id AND c.user_id = public.haat_uid()));
CREATE POLICY cart_items_update_owner ON public.cart_items
  FOR UPDATE TO haat_app
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_items.cart_id AND c.user_id = public.haat_uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_items.cart_id AND c.user_id = public.haat_uid()));
CREATE POLICY cart_items_delete_owner ON public.cart_items
  FOR DELETE TO haat_app
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_items.cart_id AND c.user_id = public.haat_uid()));

DROP POLICY IF EXISTS wishlist_owner ON public.wishlist_items;
DROP POLICY IF EXISTS wishlist_select ON public.wishlist_items;
DROP POLICY IF EXISTS wishlist_insert_owner ON public.wishlist_items;
DROP POLICY IF EXISTS wishlist_delete_owner ON public.wishlist_items;
CREATE POLICY wishlist_select ON public.wishlist_items
  FOR SELECT TO haat_app USING (user_id = public.haat_uid() OR public.haat_role() = 'admin');
CREATE POLICY wishlist_insert_owner ON public.wishlist_items
  FOR INSERT TO haat_app WITH CHECK (user_id = public.haat_uid());
CREATE POLICY wishlist_delete_owner ON public.wishlist_items
  FOR DELETE TO haat_app USING (user_id = public.haat_uid());

-- Policies: orders (strictly buyer owner or admin — sellers read ONLY via shipments/seller_order_summaries, P1-2)
DROP POLICY IF EXISTS orders_read ON public.orders;
CREATE POLICY orders_read ON public.orders
  FOR SELECT TO haat_app
  USING (user_id = public.haat_uid() OR public.haat_role() = 'admin');

-- Policies: payments (buyer owner or admin SELECT non-raw cols via payments_public; zero seller access — P2-1)
DROP POLICY IF EXISTS payments_read_owner ON public.payments;
CREATE POLICY payments_read_owner ON public.payments
  FOR SELECT TO haat_app
  USING (
    public.haat_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = payments.order_id AND o.user_id = public.haat_uid())
  );

-- Policies: shipments (buyer owner, owning approved seller, or admin — P1-2)
DROP POLICY IF EXISTS shipments_read ON public.shipments;
CREATE POLICY shipments_read ON public.shipments
  FOR SELECT TO haat_app
  USING (
    public.haat_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = shipments.order_id AND o.user_id = public.haat_uid())
    OR EXISTS (SELECT 1 FROM public.sellers s WHERE s.id = shipments.seller_id AND s.owner_id = public.haat_uid() AND s.status = 'approved')
  );

DROP POLICY IF EXISTS shipments_update_seller ON public.shipments;
CREATE POLICY shipments_update_seller ON public.shipments
  FOR UPDATE TO haat_app
  USING (
    public.haat_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.sellers s WHERE s.id = shipments.seller_id AND s.owner_id = public.haat_uid() AND s.status = 'approved')
  )
  WITH CHECK (
    public.haat_role() = 'admin'
    OR EXISTS (SELECT 1 FROM public.sellers s WHERE s.id = shipments.seller_id AND s.owner_id = public.haat_uid() AND s.status = 'approved')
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
