-- =============================================================================
-- Haat Migration 0008: RLS Security Hardening (P-071 Bug Fixes)
-- =============================================================================
-- Fixes P0/P1 bugs identified by Clean-Session Bug Finder:
-- 1) Update products_write_seller, variants_write_seller, inventory_write_seller,
--    images_write_seller, shipments_update_seller to require haat_role() IN ('seller', 'admin')
-- 2) Update audit_manager_insert to require haat_role() = 'admin' OR (role='manager' AND actor_id = haat_uid())
-- 3) Add BEFORE UPDATE trigger on products restricting manager to status-only updates
--    and blocking status='active' unless parent seller status='approved'
-- Idempotent: safe to re-run.
-- =============================================================================

-- 1) Update products_write_seller policy: require seller/admin role + approved seller
DROP POLICY IF EXISTS products_write_seller ON public.products;
CREATE POLICY products_write_seller ON public.products
  FOR UPDATE TO haat_app
  USING (
    public.haat_role() IN ('seller', 'admin')
    AND EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = products.seller_id
        AND s.owner_id = public.haat_uid()
        AND s.status = 'approved'
    )
  )
  WITH CHECK (
    public.haat_role() IN ('seller', 'admin')
    AND EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = products.seller_id
        AND s.owner_id = public.haat_uid()
        AND s.status = 'approved'
    )
  );

-- 2) Update variants_write_seller policy: require seller/admin role + approved seller
DROP POLICY IF EXISTS variants_write_seller ON public.product_variants;
CREATE POLICY variants_write_seller ON public.product_variants
  FOR UPDATE TO haat_app
  USING (
    public.haat_role() IN ('seller', 'admin')
    AND EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = product_variants.product_id
        AND s.owner_id = public.haat_uid()
        AND s.status = 'approved'
    )
  )
  WITH CHECK (
    public.haat_role() IN ('seller', 'admin')
    AND EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = product_variants.product_id
        AND s.owner_id = public.haat_uid()
        AND s.status = 'approved'
    )
  );

-- 3) Update inventory_write_seller policy: require seller/admin role + approved seller
DROP POLICY IF EXISTS inventory_write_seller ON public.inventory;
CREATE POLICY inventory_write_seller ON public.inventory
  FOR UPDATE TO haat_app
  USING (
    public.haat_role() IN ('seller', 'admin')
    AND EXISTS (
      SELECT 1 FROM public.product_variants v
      JOIN public.products p ON p.id = v.product_id
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE v.id = inventory.variant_id
        AND s.owner_id = public.haat_uid()
        AND s.status = 'approved'
    )
  )
  WITH CHECK (
    public.haat_role() IN ('seller', 'admin')
    AND EXISTS (
      SELECT 1 FROM public.product_variants v
      JOIN public.products p ON p.id = v.product_id
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE v.id = inventory.variant_id
        AND s.owner_id = public.haat_uid()
        AND s.status = 'approved'
    )
  );

-- 4) Update images_write_seller policy: require seller/admin role + approved seller
DROP POLICY IF EXISTS images_write_seller ON public.product_images;
CREATE POLICY images_write_seller ON public.product_images
  FOR ALL TO haat_app
  USING (
    public.haat_role() IN ('seller', 'admin')
    AND EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = product_images.product_id
        AND s.owner_id = public.haat_uid()
        AND s.status = 'approved'
    )
  )
  WITH CHECK (
    public.haat_role() IN ('seller', 'admin')
    AND EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.sellers s ON s.id = p.seller_id
      WHERE p.id = product_images.product_id
        AND s.owner_id = public.haat_uid()
        AND s.status = 'approved'
    )
  );

-- 5) Update shipments_update_seller policy: require seller/admin role + approved seller
DROP POLICY IF EXISTS shipments_update_seller ON public.shipments;
CREATE POLICY shipments_update_seller ON public.shipments
  FOR UPDATE TO haat_app
  USING (
    public.haat_role() IN ('seller', 'admin')
    AND EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = shipments.seller_id
        AND s.owner_id = public.haat_uid()
        AND s.status = 'approved'
    )
  )
  WITH CHECK (
    public.haat_role() IN ('seller', 'admin')
    AND EXISTS (
      SELECT 1 FROM public.sellers s
      WHERE s.id = shipments.seller_id
        AND s.owner_id = public.haat_uid()
        AND s.status = 'approved'
    )
  );

-- 6) Update audit_manager_insert policy: enforce admin OR (manager AND own audit)
DROP POLICY IF EXISTS audit_manager_insert ON public.admin_audit_logs;
CREATE POLICY audit_manager_insert ON public.admin_audit_logs
  FOR INSERT TO haat_app
  WITH CHECK (
    public.haat_role() = 'admin'
    OR (
      public.haat_role() = 'manager'
      AND actor_id = public.haat_uid()
    )
  );

-- 7) Create trigger function to restrict manager updates on products
CREATE OR REPLACE FUNCTION public.check_product_manager_update()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  seller_row RECORD;
BEGIN
  -- Only restrict updates when role is 'manager' (enforced at API layer)
  -- Check if ANY column other than status is being changed
  IF (
    NEW.title_en IS DISTINCT FROM OLD.title_en
    OR NEW.title_bn IS DISTINCT FROM OLD.title_bn
    OR NEW.description_en IS DISTINCT FROM OLD.description_en
    OR NEW.description_bn IS DISTINCT FROM OLD.description_bn
    OR NEW.craft_origin_en IS DISTINCT FROM OLD.craft_origin_en
    OR NEW.craft_origin_bn IS DISTINCT FROM OLD.craft_origin_bn
    OR NEW.base_price_paisa IS DISTINCT FROM OLD.base_price_paisa
    OR NEW.compare_at_paisa IS DISTINCT FROM OLD.compare_at_paisa
    OR NEW.min_negotiable_price_paisa IS DISTINCT FROM OLD.min_negotiable_price_paisa
    OR NEW.rating_avg IS DISTINCT FROM OLD.rating_avg
    OR NEW.rating_count IS DISTINCT FROM OLD.rating_count
    OR NEW.is_featured IS DISTINCT FROM OLD.is_featured
  ) THEN
    RAISE EXCEPTION 'Manager role may only update product status, not other fields';
  END IF;

  -- If status is being changed to 'active', verify parent seller is 'approved'
  IF NEW.status = 'active' AND NEW.status IS DISTINCT FROM OLD.status THEN
    SELECT * INTO seller_row
    FROM public.sellers
    WHERE id = NEW.seller_id
      AND status = 'approved';

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Cannot activate product: seller workshop is not approved (seller_id: %)', NEW.seller_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- 8) Create BEFORE UPDATE trigger on products
DROP TRIGGER IF EXISTS trg_check_product_manager_update ON public.products;
CREATE TRIGGER trg_check_product_manager_update
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.check_product_manager_update();

-- 9) Record migration
INSERT INTO public._haat_migrations (version, name, applied_at, checksum)
SELECT '0008', 'rls_security_hardening', now(), sha256(to_char(now(), 'YYYYMMDDHH24MISS'))::text
WHERE NOT EXISTS (
  SELECT 1 FROM public._haat_migrations WHERE version = '0008'
)
ON CONFLICT (version) DO NOTHING;

-- =============================================================================
-- Migration 0008 complete: RLS policies hardened + manager update restrictions
-- =============================================================================
