# Qwen (Colab A100) Prompts (Human + Delegated)

> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md) (human prompts) and [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md) (delegated prompts). Do not edit by hand — re-run the script (or log a prompt via `app/scripts/log-human-prompt.py` / `app/scripts/log-delegated-prompt.py`, which refresh automatically).
>
> All prompts for the Qwen harness — Qwen3.5-35B-A3B served by vLLM on Colab A100 via the OpenCode CLI (human + delegated).

- **Category:** Qwen Colab (Tier-0)
- **Harness tag:** `Qwen`
- **Entries in this file:** 12
- **Human prompts (`P-NNN`):** 0
- **Delegated prompts (`SA-NNN`):** 12
- **Entry IDs:** — (human) · SA-100 – SA-229 (delegated)
- **Share of all prompts:** 12 / 360
- **Generated:** 2026-12-19 09:21 (+06:00)
- **Index:** [`README.md`](./README.md) · **Source logs:** [`../PROMPTS_LOG.md`](../PROMPTS_LOG.md) · [`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)

## Summary

**Total entries: 12** — 0 human (`P-NNN`) + 12 delegated (`SA-NNN`)

### Counts by source

| Source | Entries |
|---|---:|
| Human prompts (`P-NNN`, `PROMPTS_LOG.md`) | 0 |
| Delegated prompts (`SA-NNN`, `SUBAGENT_PROMPTS_LOG.md`) | 12 |

### Counts by model

| Model | Entries |
|---|---:|
| `colab/qwen3.5-35b-a3b-int4` | 12 |

### Counts by harness tag

| Harness tag | Entries |
|---|---:|
| `Qwen` | 12 |

### Counts by harness

| Harness | Entries |
|---|---:|
| `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` | 12 |

### Counts by effort

| Effort | Entries |
|---|---:|
| `Default` | 12 |

### Counts by status

| Status | Entries |
|---|---:|
| `completed (exit 0)` | 10 |
| `completed (exit 1)` | 1 |
| `worker_unavailable (exit 42 -> failover to OpenCode DeepSeek free)` | 1 |

## Human Prompts (`P-NNN`) — 0

_Main-harness user prompts copied verbatim from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md). Each entry preserves its original `P-NNN` header and verbatim prompt/outcome._

_No human prompts recorded for this harness yet._

## Delegated Prompts (`SA-NNN`) — 12

_Delegated prompts copied verbatim from [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md). Each entry preserves its original `SA-NNN` header (ID, timestamp, harness, model, effort, role, target), verbatim prompt, and dispatch status._

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-100`)

### SA-100 · 2026-12-17 09:11 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Qwen4-35B-A3B on Colab A100 80GB)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (qwen-colab-smoke) · Target: `worktree:qwen-colab-smoke`

**Delegated Prompt (verbatim):**

> Inspect app/src/lib/ and existing Vitest unit tests under app/src/. Add a concise Vitest edge-case test (or test file) for an existing pure utility in app/src/lib/, run 'cd app && npm run test:run' to verify all tests pass, and report the modified file and test count.

**Dispatch Status:** `completed (exit 1)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-101`)

### SA-101 · 2026-12-17 09:17 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (qwen-colab-smoke) · Target: `worktree:qwen-colab-smoke`

**Delegated Prompt (verbatim):**

> Inspect app/src/lib/ and existing Vitest unit tests under app/src/. Add a concise Vitest edge-case test (or test file) for an existing pure utility in app/src/lib/, run 'cd app && npm run test:run' to verify all tests pass, and report the modified file and test count.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-181`)

### SA-181 · 2026-12-17 12:07 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (wake-smoke-test) · Target: `worktree:wake-smoke-test`

**Delegated Prompt (verbatim):**

> Reply with exactly: QWEN_AUTOWAKE_OK

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-189`)

### SA-189 · 2026-12-17 12:33 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (p1-5-qwen-fix-images) · Target: `worktree:p1-5-qwen-fix-images`

**Delegated Prompt (verbatim):**

> Audit and fix mismatched product images in app/public/assets/products/ using app/scripts/fetch_unique_product_images.py and app/public/assets/products/.openverse-credits.json:
> 1) Inspect app/public/assets/products/.openverse-credits.json and app/src/modules/catalog/demo-catalog-expanded.ts. Identify every product whose Openverse image query/title poorly matches its actual product titleEn (for example: generic 1-word queries like 'brass', 'kurta', 'craft', or off-topic Openverse matches).
> 2) Improve app/scripts/fetch_unique_product_images.py with tighter, product-specific multi-word queries + strict title/tag relevance filtering (rejecting off-topic results like random portraits, unrelated buildings, or generic textures) and re-fetch ONLY the mismatched products (keeping unique URLs & hashes, 900x900 -hero.webp and -macro.webp, <= 80,000 bytes each).
> 3) Also write a concise manifest docs/benchmarks/image-audit-mismatches.md listing which products were replaced and any remaining products queued for Nano Banana once its 2h17m cooldown resets.
> 4) Verify: cd app && pnpm check:assets && pnpm lint && pnpm typecheck && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `worker_unavailable (exit 42 -> failover to OpenCode DeepSeek free)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-192`)

### SA-192 · 2026-12-17 13:03 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (p1-5-qwen-bd-delivery-test) · Target: `worktree:p1-5-qwen-bd-delivery-test`

**Delegated Prompt (verbatim):**

> Inspect app/src/lib/bd-delivery.ts and write comprehensive Vitest unit tests in app/src/lib/__tests__/bd-delivery.test.ts covering all BD delivery zones, free-shipping thresholds, second-seller discount, and edge cases. Run cd app && pnpm test:run -- src/lib/__tests__/bd-delivery.test.ts && pnpm lint && pnpm typecheck to verify. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-199`)

### SA-199 · 2026-12-17 13:23 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (p1-5-qwen-p0-p1-fixes) · Target: `worktree:p1-5-qwen-p0-p1-fixes`

**Delegated Prompt (verbatim):**

> Fix ALL P0 and P1 security/RLS/API bugs found by the Clean-Session Bug Finder and sync the plan/trackers:
> 1) MIGRATION 0008: Create idempotent app/src/db/migrations/0008_rls_security_hardening.sql:
>    - Update products_write_seller, variants_write_seller, inventory_write_seller, images_write_seller, and shipments_update_seller RLS policies to require public.haat_role() IN ('seller', 'admin') in addition to s.owner_id = public.haat_uid() AND s.status = 'approved'.
>    - Update audit_manager_insert policy to enforce: public.haat_role() = 'admin' OR (public.haat_role() = 'manager' AND actor_id = public.haat_uid()).
>    - Add a BEFORE UPDATE trigger on public.products restricting role='manager' updates to the status column only (raising exception if any other column changes) and blocking status='active' unless the parent seller has status='approved'.
>    Apply 0008_rls_security_hardening.sql to ecommerceproject-postgres-1 and record in _haat_migrations.
> 2) API & AUTH HARDENING:
>    - In app/src/app/api/admin/users/role/route.ts: when demoting a user away from 'seller', suspend their sellers row; when demoting away from 'vendor_staff', remove/deactivate their vendor_staff_members row; return the inserted AdminAuditRow in the JSON response.
>    - In app/src/app/api/seller/products/route.ts, rbac/staff-stock/route.ts, and rbac/moderate-product/route.ts: verify live profiles.role inside the DB transaction (or before mutating) so demoted JWTs cannot mutate; add consumeRateLimit to all 3 RBAC routes.
>    - In app/src/lib/rate-limit.ts assertSameOriginJson(): validate Origin against request.nextUrl.origin (or configured NEXT_PUBLIC_APP_URL) and require Origin or Sec-Fetch-Site: same-origin on mutating verbs (POST/PUT/PATCH/DELETE).
>    - In app/src/app/api/rbac/staff-stock/route.ts & app/src/components/panels/VendorStaffPanel.tsx: check onHand >= current.reserved before updating (return 409/400 instead of 500), display reserved count in VendorStaffPanel, and set min={item.reserved}.
>    - In app/src/app/api/rbac/moderate-product/route.ts: verify parent seller status === 'approved' before allowing status = 'active' (return 409), and log { previousStatus, status } in admin_audit_logs.
>    - In app/src/modules/rbac/queries.ts: gate devEmailInbox query in getSupportDashboard() behind assertSafeRuntimeMode().
> 3) PLAN & TRACKERS: Update docs/plan/06-data-model.md, 07-api-and-rls.md, 08-sitemap-and-ia.md, docs/trackers/TODO.md, and docs/trackers/REMAINING.md to accurately mark implemented vs planned tables/APIs/pages and add multi-variant ManualProductPanel, /checkout, DB cart sync, and /admin staff assignment to the backlog.
> 4) VERIFY: Run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run && DATABASE_URL=postgresql://haat:haat_local_dev@localhost:5433/haat RUN_RLS_TESTS=1 pnpm test:rls. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-200`)

### SA-200 · 2026-12-17 13:55 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (p1-5-qwen-ux-fixes) · Target: `worktree:p1-5-qwen-ux-fixes`

**Delegated Prompt (verbatim):**

> Fix ALL remaining P1 and P2 real-world e-commerce UX, Bag, Catalog, Checkout/Order, and Panel bugs found by Bug Finder & Feature Finder:
> 1) CATALOG & FALLBACK (queries.ts):
>    - In getFeaturedStorefrontProducts() and getStorefrontProductBySlug(): NEVER fall back to static ALL_DEMO_PRODUCTS when Postgres succeeds with 0 rows (drafted/archived products must stay hidden!). Only fall back inside catch or when SKIP_ENV_VALIDATION==='1'.
>    - Order products by desc(products.isFeatured), desc(products.createdAt) so newly created products via ManualProductPanel appear immediately on page 1.
>    - Select productVariants.compareAtPaisa on DemoVariant and fix compareAtPaisa comparison in ProductDetailView.tsx & ProductQuickViewModal.tsx.
> 2) BAG & CHECKOUT REAL-WORLD FLOW (BagContext.tsx, BagDrawer.tsx, messages/{en,bn}.json, new /[locale]/checkout):
>    - In BagContext.tsx: validate localStorage hydration with Zod (finite non-negative unitPricePaisa, integer qty >= 1 clamped to maxStock, valid heroImage); return false from addToBag() when qty >= maxStock so callers don't show fake 'Added' feedback; track sellerName & sellerSlug on BagItem.
>    - In BagDrawer.tsx: add a working BD District selector inside the drawer, compute per-seller shipping + ৳2,500 per-seller free-shipping progress, fix hardcoded 'Estimated Dhaka delivery' copy in en.json/bn.json to 'Estimated delivery', and point the Checkout CTA to /[locale]/checkout.
>    - Build a clean, real-world /[locale]/checkout page (app/src/app/[locale]/checkout/page.tsx + client CheckoutView.tsx + POST /api/checkout route) that supports Guest & Signed-in checkout with BD district/upazila/address/phone validation, payment selector (Open-Box COD, bKash/SSLCommerz Sandbox, Stripe Test), server-side re-pricing from Postgres, transactional stock decrement + order/shipment/payment creation, and redirects to /[locale]/track?order=<orderNumber>&token=<guestToken>.
>    - Build /[locale]/track (app/src/app/[locale]/track/page.tsx) showing order status timeline & items!
> 3) STOREFRONT, SHOP, MAKERS & PANELS:
>    - In ShopCatalog.tsx: support ?category= and ?maker= URL query params, add Sort selector (featured, price_asc, price_desc, rating), reset visibleCount on clearSearch, show 'Out of stock' when !hasStock, and lazy-mount macro images on hover/focus.
>    - In MakersDirectory.tsx & SellerPanel.tsx: link 'View Shop' to /shop?maker=<slug>.
>    - In app/src/app/[locale]/seller/products/new/page.tsx & ManualProductPanel.tsx: render shared <SiteHeader active='panel' /> for both states, remove bespoke header + dead !isPublisher branch, run createSellerProductSchema.safeParse client-side before fetch, and fall back to titleEn || titleBn in preview.
>    - In app/src/modules/rbac/queries.ts & AdminPanel.tsx: when role==='admin', let getSellerDashboard & getVendorStaffDashboard show all workshops/inventory; prepend newly created AdminAuditRow in AdminPanel immediately after role update.
>    - In VisualDemoStorefront.tsx & page.tsx: ensure mobile bottom nav doesn't overlap Footer (pb-20 md:pb-0 on outer wrapper).
> 4) VERIFY: Run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-203`)

### SA-203 · 2026-12-17 14:25 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (p1-5-fix-ts-checkout) · Target: `worktree:p1-5-fix-ts-checkout`

**Delegated Prompt (verbatim):**

> Execute these exact 9 TypeScript/lint fixes so 'cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run' all exit 0:
> 1) app/src/app/api/checkout/route.ts:
>    - Replace uuid with crypto.randomUUID() + crypto.createHash('sha256').update(guestToken).digest('hex') for guestTokenHash.
>    - Replace db with rawDb from '@/db/raw' (only for guest/checkout order tx, or asUser when signed in) and remove orderItems import/insert (no orderItems table in schema.ts).
>    - Use ONLY real orders columns: id, number, userId, guestEmail, guestTokenHash, status ('pending_payment' or 'placed'), currency ('BDT'), subtotalPaisa, shippingPaisa, discountPaisa, totalPaisa, addressSnapshot (include recipientName, phone, division, district, upazila, addressLine, items snapshot), source.
>    - Fix inventory reserved increment: sql`${inventory.reserved} + ${item.quantity}`.
>    - Insert into shipments using real columns (id, orderId, sellerId, status, courier, trackingNo, shippingPaisa, eta) and payments using real columns (id, orderId, provider, providerRef, amountPaisa, status, raw).
> 2) app/src/modules/orders/queries.ts:
>    - Import and, products/orders/shipments/payments from schema.ts; use real columns (orders.guestTokenHash hashed via sha256 when token provided, shipments.trackingNo/courier/eta, payments.provider/status/amountPaisa) and read items from orders.addressSnapshot.items if present (or []).
> 3) app/src/app/[locale]/checkout/client.tsx:
>    - Import DEMO_BD_DISTRICTS only from '@/lib/bd-delivery' and getUpazilasByDistrict from '@/lib/bd-geo' (fix upazila map & implicit any). Fix token: guestToken ?? ''.
> 4) app/src/app/[locale]/checkout/page.tsx:
>    - Coalesce session.user.email ?? '' when passing sessionUser.
> 5) app/src/app/[locale]/track/client.tsx & page.tsx:
>    - Import type { OrderData } from '@/modules/orders/queries' in client.tsx and remove duplicate local interfaces so types match track/page.tsx.
> 6) app/src/components/BagDrawer.tsx:
>    - Import type { BagItem } from './BagContext'.
> 7) app/src/components/panels/SellerPanel.tsx:
>    - Null-check data.seller?.slug at line 165.
> 8) app/src/modules/catalog/queries.ts:
>    - Select compareAtPaisa: productVariants.compareAtPaisa in variants query (line 106).
> 9) app/src/components/ManualProductPanel.tsx:
>    - Rename unused user prop to _user (or remove unused destructure) to clear the lint warning.
> Verify: cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-221`)

### SA-221 · 2026-12-17 16:03 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (p3-seller-inventory) · Target: `worktree:p3-seller-inventory`

**Delegated Prompt (verbatim):**

> Implement P3-03 (Seller Inventory Manager, low-stock threshold alerts, and stock_movements audit trail) on the current Next.js 15 + Drizzle + Postgres 16 RLS codebase:
> 1. Database migration app/src/db/migrations/0009_stock_movements_audit.sql (idempotent, recorded in _haat_migrations):
>    - Create public.stock_movements table (id uuid PK default gen_random_uuid(), variant_id uuid NOT NULL FK -> product_variants(id) on delete cascade, seller_id uuid NOT NULL FK -> sellers(id) on delete cascade, actor_id uuid FK -> profiles(id) on delete set null, previous_on_hand integer NOT NULL, new_on_hand integer NOT NULL, delta integer NOT NULL, reason text NOT NULL, created_at timestamptz NOT NULL default now()).
>    - Enable + FORCE RLS on public.stock_movements; grant SELECT, INSERT to haat_app; create RLS policy allowing seller owner (approved or active), assigned active vendor_staff, or admin to read/insert movements for their seller_id.
> 2. Drizzle schema in app/src/db/schema.ts: add stockMovements pgTable matching 0009_stock_movements_audit.sql.
> 3. API route app/src/app/api/seller/inventory/route.ts:
>    - POST: assertSameOriginJson, rate-limited via consumeRateLimit, auth() required (seller, vendor_staff, or admin), Zod-validated { variantId: uuid, onHand: int(0..1_000_000), lowStockThreshold?: int(0..10_000), reason?: string(max 120) }.
>    - Inside db.asUser(...) transaction: verify variant belongs to caller's seller (or assigned seller for vendor_staff, or any for admin), verify onHand >= reserved (return 409 if not), update inventory.onHand (and lowStockThreshold if provided), and insert a row into stock_movements with delta = newOnHand - previousOnHand. Return updated inventory + movement row.
> 4. Queries in app/src/modules/rbac/queries.ts: add getSellerInventoryDashboardData(userId, role) returning variant rows (productTitleEn/Bn, sku, variantLabel, onHand, reserved, available, lowStockThreshold, isLowStock) and recent 20 stockMovements.
> 5. UI in app/src/components/panels/SellerPanel.tsx (and en.json / bn.json translations): add a Seller Inventory Manager section with a Low-Stock Alert filter toggle, inline onHand + lowStockThreshold quick-edit saving to POST /api/seller/inventory, and a Recent Stock Movements audit log table. Use CSS tokens only (zero raw hex colors).
> 6. Unit test in app/src/lib/__tests__/seller-inventory-schema.test.ts for the Zod validation schema.
> 7. Run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run and fix any issues.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-222`)

### SA-222 · 2026-12-17 16:18 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (p3-seller-inventory) · Target: `worktree:p3-seller-inventory`

**Delegated Prompt (verbatim):**

> Implement P3-03 (Seller Inventory Manager, low-stock threshold alerts, and stock_movements audit trail) on the current Next.js 15 + Drizzle + Postgres 16 RLS codebase:
> 1. Database migration app/src/db/migrations/0009_stock_movements_audit.sql (idempotent, recorded in _haat_migrations):
>    - Create public.stock_movements table (id uuid PK default gen_random_uuid(), variant_id uuid NOT NULL FK -> product_variants(id) on delete cascade, seller_id uuid NOT NULL FK -> sellers(id) on delete cascade, actor_id uuid FK -> profiles(id) on delete set null, previous_on_hand integer NOT NULL, new_on_hand integer NOT NULL, delta integer NOT NULL, reason text NOT NULL, created_at timestamptz NOT NULL default now()).
>    - Enable + FORCE RLS on public.stock_movements; grant SELECT, INSERT to haat_app; create RLS policy allowing seller owner (approved or active), assigned active vendor_staff, or admin to read/insert movements for their seller_id.
> 2. Drizzle schema in app/src/db/schema.ts: add stockMovements pgTable matching 0009_stock_movements_audit.sql.
> 3. API route app/src/app/api/seller/inventory/route.ts:
>    - POST: assertSameOriginJson, rate-limited via consumeRateLimit, auth() required (seller, vendor_staff, or admin), Zod-validated { variantId: uuid, onHand: int(0..1_000_000), lowStockThreshold?: int(0..10_000), reason?: string(max 120) }.
>    - Inside db.asUser(...) transaction: verify variant belongs to caller's seller (or assigned seller for vendor_staff, or any for admin), verify onHand >= reserved (return 409 if not), update inventory.onHand (and lowStockThreshold if provided), and insert a row into stock_movements with delta = newOnHand - previousOnHand. Return updated inventory + movement row.
> 4. Queries in app/src/modules/rbac/queries.ts: add getSellerInventoryDashboardData(userId, role) returning variant rows (productTitleEn/Bn, sku, variantLabel, onHand, reserved, available, lowStockThreshold, isLowStock) and recent 20 stockMovements.
> 5. UI in app/src/components/panels/SellerPanel.tsx, app/src/app/[locale]/seller/page.tsx, and app/messages/en.json + app/messages/bn.json: wire getSellerInventoryDashboardData in seller/page.tsx and pass it to SellerPanel.tsx; add a Seller Inventory Manager section with a Low-Stock Alert filter toggle, inline onHand + lowStockThreshold quick-edit saving to POST /api/seller/inventory, and a Recent Stock Movements audit log table. Use CSS tokens only (zero raw hex colors).
> 6. Unit test in app/src/lib/__tests__/seller-inventory-schema.test.ts for the Zod validation schema.
> 7. Run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run and fix any issues.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-225`)

### SA-225 · 2026-12-17 16:36 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (p3-seller-inventory-fixes) · Target: `worktree:p3-seller-inventory-fixes`

**Delegated Prompt (verbatim):**

> Fix ALL 1 P0, 7 P1, and 5 P2 findings from the Senior Audit on branch feat/p3-seller-inventory:
>
> 1. [P0 + P2-4] Move sellerInventoryUpdateSchema out of app/src/app/api/seller/inventory/route.ts into a new file app/src/lib/seller-inventory-schema.ts (matching app/src/lib/seller-product-schema.ts). Import it in BOTH app/src/app/api/seller/inventory/route.ts and app/src/lib/__tests__/seller-inventory-schema.test.ts (remove the inline duplicate schema from the test).
>
> 2. [P1-1 + P1-2 + P2-5] Fix app/src/db/migrations/0009_stock_movements_audit.sql:
>    - Drop the unused haat_is_seller_owner_or_staff function (or replace cleanly).
>    - Mirror 0008_rls_security_hardening.sql and 0006_rbac_multi_roles_and_staff.sql in stock_movements_read_seller:
>      (public.haat_role() = 'admin')
>      OR EXISTS (SELECT 1 FROM public.sellers s WHERE s.id = stock_movements.seller_id AND ((public.haat_role() = 'seller' AND s.owner_id = public.haat_uid() AND s.status = 'approved') OR (public.haat_role() = 'vendor_staff' AND s.status = 'approved' AND public.haat_is_vendor_staff_for(s.id))))
>    - In stock_movements_write_seller (FOR INSERT TO haat_app):
>      Require the same seller/staff/admin ownership check PLUS:
>      (public.haat_role() = 'admin' OR stock_movements.actor_id = public.haat_uid())
>      AND EXISTS (SELECT 1 FROM public.product_variants pv JOIN public.products p ON p.id = pv.product_id WHERE pv.id = stock_movements.variant_id AND p.seller_id = stock_movements.seller_id).
>    - Note: keep seller_id/previous_on_hand/new_on_hand ADD COLUMN IF NOT EXISTS idempotent, and ensure schema.ts matches (e.g. if existing 0000_init rows could exist without seller_id, or keep nullable in schema.ts if needed, or backfill any null rows from product_variants->products if any).
>
> 3. [P1-3 + P1-4 + P2-1] Fix app/src/app/api/seller/inventory/route.ts:
>    - Check auth() and role ('seller' | 'vendor_staff' | 'admin') BEFORE consumeRateLimit.
>    - Determine allowed seller scope cleanly: for 'seller' match ownerId = session.user.id & status = 'approved'; for 'vendor_staff' match active vendor_staff_members for the variant's actual seller_id (so staff with multiple assignments work); for 'admin' allow any approved seller's variant without picking an arbitrary .limit(1) seller!
>    - Lock the inventory row with .for('update') when selecting from inventory!
>    - If !currentInventory: if role === 'vendor_staff', return 403/404; otherwise insert { variantId, onHand, reserved: 0, lowStockThreshold: lowStockThreshold ?? 3 } directly (so onHand is actually saved, not 0!) and insert stock_movements with previousOnHand: 0, newOnHand: onHand, delta: onHand.
>    - In the catch block, map Postgres SQLSTATE '23514' (err.code === '23514' || err.cause?.code === '23514') to 409 Conflict ({ title: 'Cannot set on-hand below reserved quantity', status: 409 }).
>
> 4. [P1-5 + P2-1] Fix app/src/modules/rbac/queries.ts (getSellerInventoryDashboardData):
>    - For 'vendor_staff': filter vendorStaffMembers with BOTH eq(vendorStaffMembers.userId, userId) AND eq(vendorStaffMembers.status, 'active') (support all active assigned sellerIds if multiple).
>    - For 'admin': do NOT pick an arbitrary .limit(1) seller; return variants/movements across approved sellers (or first approved ordered by createdAt if scoped, or all approved sellers' variants).
>
> 5. [P1-6 + P1-7 + P2-2 + P2-3] Fix app/src/components/panels/SellerPanel.tsx & app/messages/en.json & app/messages/bn.json:
>    - Lift variants and recentMovements into client state in SellerPanel (or sync when props change) AND update them immediately from the POST /api/seller/inventory JSON response (plus call router.refresh()).
>    - On !res.ok: parse JSON error title, keep the inline editor OPEN (do not close editing[variantId]), and display error in a red danger banner (border-danger/40 bg-danger/10 text-danger with role='alert') instead of green success banner!
>    - Replace hardcoded English strings ('Out of stock', 'Low stock', 'In stock', 'Save', 'Cancel', 'Edit', 'Recent stock changes for your workshop products.') with proper translation keys in en.json and bn.json.
>    - Fix status badge order: check v.available === 0 ('Out of stock') BEFORE v.isLowStock ('Low stock') so out-of-stock is reachable!
>    - Add accessible aria-label to the inline onHand and lowStockThreshold inputs, and ensure Edit/Save/Cancel buttons meet min-h-[44px] or clean accessible sizing.
>    - Fix Bengali typos in app/messages/bn.json: 'মুভমেন্ট' (Bengali U+09C2, not Devanagari), use '।' instead of '.' at end of Bengali sentences, and fix 'inventoryMovementTo' ('হয়েছে' or 'পর্যন্ত' instead of 'ব্যাপে').
>
> 6. Run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run && pnpm build and fix any issues.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `Qwen` · **Source:** Delegated prompt (`SA-229`)

### SA-229 · 2026-12-17 16:50 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` · Model: `colab/qwen3.5-35b-a3b-int4 (Colab A100 vLLM)` · Effort: `Default` · Role: Tier-0 Colab Qwen Builder (p3-seller-inventory-r2) · Target: `worktree:p3-seller-inventory-r2`

**Delegated Prompt (verbatim):**

> Fix ALL P0, P1, and P2 findings from the R2 Senior Audit on branch feat/p3-seller-inventory:
>
> 1. [P0] app/src/db/migrations/0009_stock_movements_audit.sql:
>    - Fix stock_movements_write_seller WITH CHECK so admin is NOT blocked by the EXISTS subquery:
>      WITH CHECK (
>        public.haat_role() = 'admin'
>        OR (
>          stock_movements.actor_id = public.haat_uid()
>          AND EXISTS (
>            SELECT 1
>            FROM public.product_variants v
>            JOIN public.products p ON p.id = v.product_id
>            JOIN public.sellers s ON s.id = p.seller_id
>            WHERE v.id = stock_movements.variant_id
>              AND s.id = stock_movements.seller_id
>              AND s.status = 'approved'
>              AND (
>                (public.haat_role() = 'seller' AND s.owner_id = public.haat_uid())
>                OR (public.haat_role() = 'vendor_staff' AND public.haat_is_vendor_staff_for(s.id))
>              )
>          )
>        )
>      );
>
> 2. [P1-2, P1-4, P1-5, P2-1, P2-2, P2-3] app/src/app/api/seller/inventory/route.ts:
>    - Return 403 Forbidden (not 401) when an authenticated user lacks role 'seller' | 'vendor_staff' | 'admin'.
>    - In the admin branch, join sellers and enforce eq(sellers.status, 'approved') so admin only mutates approved workshops.
>    - Lock the parent productVariants row with .for('update') before querying inventory (preventing concurrent initial inventory insert race).
>    - Remove unused 'active' seller status checks (sellers.status enum is 'pending' | 'approved' | 'suspended').
>    - Use revalidatePath('/en/seller') and revalidatePath('/bn/seller').
>    - In the catch block, extract pgCode = (err as { code?: string } | null)?.code ?? (err instanceof Error ? (err.cause as { code?: string } | null)?.code : undefined); and handle '23514' -> 409, '23505' -> 409, '23503' -> 400, '42501' -> 403.
>
> 3. [P1-3, P1-5, P2-6] app/src/components/panels/SellerPanel.tsx:
>    - Change onUpdateInventory return type to Promise<boolean> (return false on !res.ok or network error, true on success). In handleSave, only setEditing false if ok === true!
>    - Render the Seller Inventory Manager section whenever dashboardData.seller OR inventoryData.variants.length > 0 (so admin also sees it on /seller!).
>    - Remove duplicate router.refresh() call.
>    - Replace hover:bg-primary-disabled with hover:bg-primary-hover.
>    - In status badge class/label order, check v.available === 0 BEFORE v.isLowStock so Out of stock is reachable.
>    - Set min={v.reserved} on the onHand input and allow typing cleanly (parse on Save or store string draft in state so users can clear/type freely).
>
> 4. [P2-4, P2-5] app/src/modules/rbac/queries.ts & app/src/app/[locale]/seller/page.tsx:
>    - In queries.ts vendor_staff branch, return { variants: [], recentMovements: [] } immediately if activeSellerIds.length === 0 (never run inArray(..., [])).
>    - In queries.ts admin branch, add .limit(200) on variantRows.
>    - In app/src/app/[locale]/seller/page.tsx, use Promise.all([getSellerDashboard(...), getSellerInventoryDashboardData(...)]) when allowed.
>
> 5. [P2-7] Add an RLS integration test for stock_movements in app/src/db/__tests__/rls.integration.test.ts (testing sellerA can read/insert own stock_movements, sellerB/custA cannot, and admin can read/insert).
>
> 6. Run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm test:run and fix any issues.

**Dispatch Status:** `completed (exit 0)`
