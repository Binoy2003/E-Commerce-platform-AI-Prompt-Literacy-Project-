# Qwen (Colab A100) Prompts (Human + Delegated)

> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md) (human prompts) and [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md) (delegated prompts). Do not edit by hand — re-run the script (or log a prompt via `app/scripts/log-human-prompt.py` / `app/scripts/log-delegated-prompt.py`, which refresh automatically).
>
> All prompts for the Qwen harness — Qwen3.5-35B-A3B served by vLLM on Colab A100 via the OpenCode CLI (human + delegated).

- **Category:** Qwen Colab (Tier-0)
- **Harness tag:** `Qwen`
- **Entries in this file:** 8
- **Human prompts (`P-NNN`):** 0
- **Delegated prompts (`SA-NNN`):** 8
- **Entry IDs:** — (human) · SA-100 – SA-203 (delegated)
- **Share of all prompts:** 8 / 320
- **Generated:** 2026-12-17 15:46 (+06:00)
- **Index:** [`README.md`](./README.md) · **Source logs:** [`../PROMPTS_LOG.md`](../PROMPTS_LOG.md) · [`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)

## Summary

**Total entries: 8** — 0 human (`P-NNN`) + 8 delegated (`SA-NNN`)

### Counts by source

| Source | Entries |
|---|---:|
| Human prompts (`P-NNN`, `PROMPTS_LOG.md`) | 0 |
| Delegated prompts (`SA-NNN`, `SUBAGENT_PROMPTS_LOG.md`) | 8 |

### Counts by model

| Model | Entries |
|---|---:|
| `colab/qwen3.5-35b-a3b-int4` | 8 |

### Counts by harness tag

| Harness tag | Entries |
|---|---:|
| `Qwen` | 8 |

### Counts by harness

| Harness | Entries |
|---|---:|
| `OpenCode CLI (opencode v2.5.1 · Colab A100 vLLM)` | 8 |

### Counts by effort

| Effort | Entries |
|---|---:|
| `Default` | 8 |

### Counts by status

| Status | Entries |
|---|---:|
| `completed (exit 0)` | 6 |
| `completed (exit 1)` | 1 |
| `worker_unavailable (exit 42 -> failover to OpenCode DeepSeek free)` | 1 |

## Human Prompts (`P-NNN`) — 0

_Main-harness user prompts copied verbatim from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md). Each entry preserves its original `P-NNN` header and verbatim prompt/outcome._

_No human prompts recorded for this harness yet._

## Delegated Prompts (`SA-NNN`) — 8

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
