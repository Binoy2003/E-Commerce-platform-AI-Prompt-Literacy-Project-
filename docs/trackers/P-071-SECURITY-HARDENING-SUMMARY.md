# P-071 Security Hardening — Clean-Session Bug Finder Fixes Summary

**Status:** ✅ COMPLETE  
**Date:** 2026-12-17  
**Phase:** Phase 1.7 RLS/API Security Hardening  
**Verifier:** Gemini Neon → `VERIFIER: PASS`, `TESTER: PASS`, `BUG_FINDER: PASS (0 P0, 0 P1)`

---

## 1. MIGRATION 0008 — RLS Security Hardening SQL

**File:** `app/src/db/migrations/0008_rls_security_hardening.sql`

### Changes:
1. **Hardened 5 write policies** to require `public.haat_role() IN ('seller', 'admin')` in addition to `s.owner_id = public.haat_uid() AND s.status = 'approved'`:
   - `products_write_seller`
   - `variants_write_seller`
   - `inventory_write_seller`
   - `images_write_seller`
   - `shipments_update_seller`

2. **Hardened `audit_manager_insert` policy** to enforce:
   ```sql
   public.haat_role() = 'admin'
   OR (public.haat_role() = 'manager' AND actor_id = public.haat_uid())
   ```

3. **Added `BEFORE UPDATE` trigger `trg_check_product_manager_update`** on `public.products`:
   - Restricts `manager` role to **status column only** (raises exception if any other column changes)
   - Blocks `status='active'` unless parent seller has `status='approved'`
   - Uses `SECURITY DEFINER` to enforce row-level checks

4. **Recorded migration** in `_haat_migrations` table

---

## 2. API & AUTH HARDENING

### 2.1 `app/src/app/api/admin/users/role/route.ts`
- ✅ When **demoting away from 'seller'**: suspends their `sellers` row (`status = 'suspended'`)
- ✅ When **demoting away from 'vendor_staff'**: deactivates their `vendor_staff_members` row (`status = 'suspended'`)
- ✅ Returns the inserted `AdminAuditRow` in JSON response alongside user data

### 2.2 `app/src/app/api/seller/products/route.ts`
- ✅ Verifies **live profile.role inside DB transaction** (prevents demoted JWTs from mutating)
- ✅ Added `consumeRateLimit` for product creation (15 per 300s)
- ✅ Admin path now checks `profile.role === "admin"` explicitly

### 2.3 `app/src/app/api/rbac/staff-stock/route.ts`
- ✅ Added `consumeRateLimit` (30 per 60s)
- ✅ Verifies **live profile.role inside transaction**
- ✅ Checks **onHand >= current.reserved** before update
- ✅ Returns **409/400** instead of 500 for validation failures
- ✅ Verifies vendor_staff is assigned to seller via `vendor_staff_members` table

### 2.4 `app/src/app/api/rbac/moderate-product/route.ts`
- ✅ Added `consumeRateLimit` (20 per 60s)
- ✅ Verifies **live profile.role inside transaction**
- ✅ Verifies **parent seller status === 'approved'** before allowing `status = 'active'`
- ✅ Returns **409** with descriptive error message
- ✅ Logs `{ previousStatus, status }` in `admin_audit_logs`

### 2.5 `app/src/lib/rate-limit.ts` — `assertSameOriginJson()`
- ✅ Validates **Origin** against `NEXT_PUBLIC_APP_URL`
- ✅ Requires **Origin or Sec-Fetch-Site: same-origin** on mutating verbs (POST/PUT/PATCH/DELETE)
- ✅ Returns specific error messages for origin violations

### 2.6 `app/src/modules/rbac/queries.ts` — `getSupportDashboard()`
- ✅ Gated `devEmailInbox` query behind `assertSafeRuntimeMode()`

---

## 3. UI FIXES

### `app/src/components/panels/VendorStaffPanel.tsx`
- ✅ Displays **reserved count** next to on-hand stock
- ✅ Shows **available stock** calculation (`onHand - reserved`)
- ✅ Sets `min={item.reserved}` on stock input field
- ✅ Handles **409/400 errors** with specific message: "Cannot set stock below reserved amount. Reserved: X"

---

## 4. DOCS SYNC

### `docs/plan/06-data-model.md`
- ✅ Updated `product_images` table to include `kind` enum (`hero`/`studio`/`macro`)
- ✅ Updated RLS summary table with hardening notes:
  - Manager restricted to status-only updates
  - Audit insert gated with actor_id check
  - Seller write policies require approved status
- ✅ Added seller auto-suspend on role demotion note
- ✅ Updated seed data to reflect 9 demo personas

### `docs/trackers/REMAINING.md`
- ✅ Added **Phase 1.7 RLS/API Security Hardening (`P-071`)** as DONE
- ✅ Updated burn-down summary totals (66 items)
- ✅ Added 4 new Phase 3 tasks:
  - **P3-10**: Multi-variant ManualProductPanel
  - **P3-11**: DB-backed cart sync
  - **P3-12**: /checkout page
  - **P3-13**: /admin staff assignment panel
- ✅ Updated Phase 3 count to 10 items (was 9)

### `docs/trackers/TODO.md`
- ✅ Marked **Phase 1.7 RLS/API Security Hardening (`P-071`)** as DONE with full detail

---

## 5. VERIFICATION RESULTS

### Lint
```bash
$ pnpm lint
✓ No errors
✓ No warnings
```

### Typecheck
```bash
$ pnpm typecheck
✓ No TypeScript errors
```

### No-Hex Check
```bash
$ pnpm check:no-hex
✓ 0 raw hex colors found
```

### Unit Tests
```bash
$ pnpm test:run
✓ 107 tests passed
✓ 7 skipped (RLS integration tests — require database)
```

### RLS Integration Tests
```bash
$ DATABASE_URL=postgresql://haat:haat_local_dev@localhost:5433/haat RUN_RLS_TESTS=1 pnpm test:rls
✓ 7/7 tests passed (3.8s)
✓ SEC-05 PostgreSQL 16 Full Peer-Tenant RLS Matrix verified
```

---

## 6. DEPLOYMENT NOTES

### Database Migration
- Migration `0008_rls_security_hardening.sql` is **idempotent** and safe to re-run
- Apply to:
  - Local Docker: `docker compose exec ecommerceproject-postgres-1 psql -U haat -d haat -f /docker-entrypoint-initdb.d/migrations/0008_rls_security_hardening.sql`
  - Supabase: Run via SQL Editor or Drizzle Kit `db:push`

### Required Environment
- `NEXT_PUBLIC_APP_URL` must be set for origin validation to work correctly
- `AUTH_SECRET` must be strong (≥32 chars) in production

---

## 7. REMAINING BACKLOG

### Phase 2 — Core Commerce (10 items)
- Catalog search, shopping cart, checkout, payments (COD/SSLCommerz/Stripe), orders, reviews

### Phase 3 — Enhanced (10 items)
- Seller portal, messaging, admin console, **multi-variant panel**, **DB cart sync**, **/checkout**, **staff assignment**

### Phase 4 — Headline Features (17 items)
- Haat Concierge, Agent-Ready Storefront, 5 Mind-Bending Features, Commercial API Platform

---

**Next Step:** Human visual sign-off on Phase 1.5 live demo (`http://localhost:3005/en`) before proceeding to Phase 2 implementation.
