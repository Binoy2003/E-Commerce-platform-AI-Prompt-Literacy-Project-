# OpenCode Prompts (Human + Delegated)

> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md) (human prompts) and [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md) (delegated prompts). Do not edit by hand — re-run the script (or log a prompt via `app/scripts/log-human-prompt.py` / `app/scripts/log-delegated-prompt.py`, which refresh automatically).
>
> All prompts for the OpenCode harness — human main-harness prompts (`P-NNN`) and delegated worker prompts (`SA-NNN`, `opencode/deepseek-v4.1-flash-free`, Tier-0A).

- **Category:** OpenCode
- **Harness tag:** `OpenCode`
- **Entries in this file:** 10
- **Human prompts (`P-NNN`):** 0
- **Delegated prompts (`SA-NNN`):** 10
- **Entry IDs:** — (human) · SA-128 – SA-201 (delegated)
- **Share of all prompts:** 10 / 310
- **Generated:** 2026-12-17 15:15 (+06:00)
- **Index:** [`README.md`](./README.md) · **Source logs:** [`../PROMPTS_LOG.md`](../PROMPTS_LOG.md) · [`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)

## Summary

**Total entries: 10** — 0 human (`P-NNN`) + 10 delegated (`SA-NNN`)

### Counts by source

| Source | Entries |
|---|---:|
| Human prompts (`P-NNN`, `PROMPTS_LOG.md`) | 0 |
| Delegated prompts (`SA-NNN`, `SUBAGENT_PROMPTS_LOG.md`) | 10 |

### Counts by model

| Model | Entries |
|---|---:|
| `opencode/deepseek-v4.1-flash-free` | 10 |

### Counts by harness tag

| Harness tag | Entries |
|---|---:|
| `OpenCode` | 10 |

### Counts by harness

| Harness | Entries |
|---|---:|
| `OpenCode CLI (opencode v2.5.1)` | 10 |

### Counts by effort

| Effort | Entries |
|---|---:|
| `Default` | 10 |

### Counts by status

| Status | Entries |
|---|---:|
| `completed (exit 0)` | 8 |
| `quota_exhausted (exit 42 -> failover to Cline CLI free)` | 2 |

## Human Prompts (`P-NNN`) — 0

_Main-harness user prompts copied verbatim from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md). Each entry preserves its original `P-NNN` header and verbatim prompt/outcome._

_No human prompts recorded for this harness yet._

## Delegated Prompts (`SA-NNN`) — 10

_Delegated prompts copied verbatim from [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md). Each entry preserves its original `SA-NNN` header (ID, timestamp, harness, model, effort, role, target), verbatim prompt, and dispatch status._

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-128`)

### SA-128 · 2026-12-17 09:50 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-glass-catalog) · Target: `worktree:p1-5-glass-catalog`

**Delegated Prompt (verbatim):**

> You are working in the Haat e-commerce repo (app/). Implement these 4 exact tasks cleanly and verify with pnpm lint, pnpm typecheck, pnpm check:no-hex, and pnpm check:assets:
> 1) Inspect app/src/db/migrations/0002_demo_seed.sql and 0003_demo_seed_assets_and_makers.sql, then create an idempotent migration app/src/db/migrations/0004_demo_seed_more_catalog.sql adding 3 new categories (terracotta-pottery -> /assets/editorial/cat-pottery.webp, heritage-jewelry -> /assets/editorial/cat-jewelry.webp, artisanal-leather -> /assets/editorial/cat-leather.webp) and 6 new Bangladeshi artisan products (muslin-shawl, terracotta-tea-set, nakshi-cushion-set, kansa-thali-set, shitalpati-mat, leather-satchel) with bilingual EN/BN titles/descriptions, BDT *_paisa pricing, and both -hero.webp and -macro.webp rows in product_images.
> 2) Inspect app/src/components/BrandWordmark.tsx, VisualDemoStorefront.tsx, Footer.tsx, and app/src/app/globals.css. Update BrandWordmark.tsx to display the AI-generated emblem /assets/brand/logo-ai.webp alongside the Haat wordmark.
> 3) Upgrade both the sticky Header in VisualDemoStorefront.tsx (and any shared header) and Footer.tsx to a refined glassmorphism style (backdrop-filter: blur(18px) saturate(160%), translucent var(--surface) via color-mix, subtle translucent border & shadow) that looks crisp in both Light and Dark themes. Use CSS tokens ONLY (zero raw hex colors).
> 4) Ensure VisualDemoStorefront.tsx and its server data loader render all 8 categories and all 12 products with hover-macro inspection, and update app/scripts/check-assets.mjs (or asset manifest) if needed so pnpm check:assets, pnpm check:no-hex, pnpm lint, and pnpm typecheck all pass.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-129`)

### SA-129 · 2026-12-17 09:59 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-smooth-animations) · Target: `worktree:p1-5-smooth-animations`

**Delegated Prompt (verbatim):**

> Add smooth, refined, GPU-accelerated animations across the whole Haat UI in app/src/:
> 1) In app/src/app/globals.css, add smooth scroll behavior, cubic-bezier motion tokens (--ease-haat, --dur-fast, --dur-med, --dur-slow), keyframe animations (fade-up entrance, subtle stagger reveal, gentle float/shimmer for badges, drawer slide-in/backdrop fade), smooth interactive transitions on cards, buttons, links, inputs, and glass panels, AND strict @media (prefers-reduced-motion: reduce) fallback disabling non-essential motion. Use CSS tokens ONLY (0 raw hex colors).
> 2) Apply these smooth animations and micro-interactions consistently across VisualDemoStorefront.tsx (hero reveal, category cards, product cards, macro-image crossfade, maker cards, Bag & Concierge drawers, modal/toast transitions), Footer.tsx, AccountPortal.tsx, ThemeToggle.tsx, and LocaleSwitcher.tsx.
> 3) Verify with cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-130`)

### SA-130 · 2026-12-17 10:14 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-100plus-products) · Target: `worktree:p1-5-100plus-products`

**Delegated Prompt (verbatim):**

> Expand the Haat catalog to 100+ live products (at least 108 active products total across all 8 categories):
> 1) Create an idempotent SQL migration app/src/db/migrations/0005_demo_seed_100plus_products.sql (modelled on 0004_demo_seed_more_catalog.sql) that inserts 96+ additional authentic Bangladeshi artisan products distributed across all 8 categories (fashion, handicrafts, food-tea, home-decor, gifting, terracotta-pottery, heritage-jewelry, artisanal-leather) with bilingual EN/BN names & descriptions, BDT *_paisa prices, variants, inventory, and hero+macro product_images rows referencing existing verified /assets/products/*.webp images so pnpm check:assets passes 100%.
> 2) Inspect app/src/modules/catalog/queries.ts, demo-catalog.ts, and VisualDemoStorefront.tsx: ensure the storefront loads all 100+ products (raise any query limit, add fallback/expanded demo items if needed) and provides smooth category filtering + search/load-more or paginated grid browsing so 100+ products render fast and cleanly.
> 3) Update any tests (e.g. rls.integration.test.ts if needed) and verify: idempotent SQL test against ecommerceproject-postgres-1 (ROLLBACK), cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-131`)

### SA-131 · 2026-12-17 10:23 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-manual-product-panel) · Target: `worktree:p1-5-manual-product-panel`

**Delegated Prompt (verbatim):**

> Build a secure, bilingual Manual Product Insertion Panel for Haat so an authenticated seller or admin can manually insert new products into Postgres and see them live on the storefront:
> 1) Inspect app/src/db/schema.ts, app/src/db/index.ts (asUser), app/src/lib/auth.ts, app/src/app/api/account/addresses/route.ts (for auth + asUser + Zod pattern), and app/src/db/migrations/0001_rls.sql (for products/product_variants/inventory/product_images RLS policies).
> 2) Create POST /api/seller/products (app/src/app/api/seller/products/route.ts) with Zod validation, strict auth() check requiring role 'seller' or 'admin' (401 if unauthenticated, 403 if customer/pending), and a transaction inside asUser() inserting into products, product_variants, inventory, and product_images (hero + macro), plus revalidatePath('/[locale]', 'layout').
> 3) Build a clean, glassmorphic bilingual UI panel at /[locale]/seller/products/new (app/src/app/[locale]/seller/products/new/page.tsx + client component app/src/components/ManualProductPanel.tsx) AND link to it from the header/AccountPortal for seller & admin personas (and show a helpful 1-click prompt to switch to Seller/Admin demo persona if signed in as customer or guest). Include category selector (all 8 categories), EN/BN title & description, origin, BDT price (converted to *_paisa), stock qty, variant label, and hero/macro image picker from verified /assets/products/*.webp assets.
> 4) Add EN/BN keys in messages/en.json & messages/bn.json, write unit tests for Zod validation + auth guard, and verify: cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-132`)

### SA-132 · 2026-12-17 10:29 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-categorize-prompts) · Target: `worktree:p1-5-categorize-prompts`

**Delegated Prompt (verbatim):**

> Organize all delegated AI prompts (OpenCode, Cline, Qwen, and Antigravity subagents) into categorized Markdown files under docs/prompts/by-category/:
> 1) Write a clean Python script app/scripts/categorize_prompts.py that parses docs/prompts/SUBAGENT_PROMPTS_LOG.md and writes categorized Markdown files (preserving each entry's SA-NNN ID, timestamp, model, effort, role, status, and verbatim prompt) into:
>    - docs/prompts/by-category/opencode.md (OpenCode CLI / DeepSeek prompts)
>    - docs/prompts/by-category/qwen-colab.md (Qwen Colab prompts)
>    - docs/prompts/by-category/cline.md (Cline CLI prompts)
>    - docs/prompts/by-category/antigravity-subagents.md (Antigravity invoke_subagent / send_message prompts, with summary counts by role/model)
>    - docs/prompts/by-category/README.md (index with live counts per category)
> 2) Run python3 app/scripts/categorize_prompts.py to generate all files, and update docs/prompts/README.md to link docs/prompts/by-category/.
> 3) Wire app/scripts/log-delegated-prompt.py (and/or .agents/hooks/log-subagent-prompt.py if safe) to automatically refresh docs/prompts/by-category/ whenever a new SA-NNN entry is logged.
> 4) Do NOT edit docs/prompts/PROMPTS_LOG.md or delete anything from docs/prompts/SUBAGENT_PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-173`)

### SA-173 · 2026-12-17 11:26 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-unique-product-images) · Target: `worktree:p1-5-unique-product-images`

**Delegated Prompt (verbatim):**

> Replace all reused/copied product images in the 108-product catalog so EVERY product has its own unique, title-matched -hero.webp and -macro.webp under app/public/assets/products/:
> 1) Already present: 12 original products + 3 newly generated Jamdani products (halfsilk-tangail-jamdani-saree, dhakai-white-silk-jamdani-saree, bengal-muslin-jamdani-dupatta).
> 2) For the remaining 93 products in app/src/modules/catalog/demo-catalog-expanded.ts, write a Python script (save as app/scripts/fetch_unique_product_images.py) that queries https://api.openverse.org/v1/images/?q=<title_keywords>&page_size=15 (with progressive keyword fallback if needed, tracking used image URLs in a set so ZERO URLs are ever reused across products!). Download each unique image, verify it is a valid RGB image >= 300px, center-crop to 900x900 app/public/assets/products/<slug>-hero.webp and 55% center-crop to 900x900 <slug>-macro.webp (WebP quality tuned so EVERY file stays under the BRAND_ASSETS.md byte cap in app/scripts/security/check-assets-budget.mjs!).
> 3) Update app/src/db/migrations/0005_demo_seed_100plus_products.sql and app/src/modules/catalog/demo-catalog-expanded.ts so every one of the 96 expanded products points to /assets/products/<slug>-hero.webp and /assets/products/<slug>-macro.webp (no shared/copied product images!).
> 4) Update the product_images URLs in the live ecommerceproject-postgres-1 container DB to match, then verify: cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-174`)

### SA-174 · 2026-12-17 11:33 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-harness-prompt-sync) · Target: `worktree:p1-5-harness-prompt-sync`

**Delegated Prompt (verbatim):**

> Fix prompt logging and categorization so OpenCode, Cline, and Qwen harnesses ALWAYS update prompt files properly (both when used directly as the main harness AND when used as delegated workers):
> 1) Add fcntl.flock file locking in app/scripts/log-delegated-prompt.py (and fix any duplicate SA-168 ID if safe, or ensure future SA-NNN IDs never collide under parallel calls).
> 2) Create app/scripts/log-human-prompt.py (--harness, --model, --effort, --session, --prompt, --outcome) with fcntl.flock that appends a P-NNN entry to docs/prompts/PROMPTS_LOG.md and automatically refreshes docs/prompts/by-category/.
> 3) Update app/scripts/categorize_prompts.py so it parses BOTH docs/prompts/SUBAGENT_PROMPTS_LOG.md AND docs/prompts/PROMPTS_LOG.md (tagging each entry's Harness: OpenCode, Cline, Qwen, Antigravity) so docs/prompts/by-category/{opencode,qwen-colab,cline,antigravity}.md include ALL prompts for that harness/model (human + delegated) with clear sections & counts, and regenerate docs/prompts/by-category/.
> 4) Add .clinerules (for Cline CLI/extension) and opencode.json (pointing instructions to AGENTS.md + prompt logging rule using app/scripts/log-human-prompt.py) at repo root so OpenCode, Cline, and Qwen automatically follow AGENTS.md and log every prompt into PROMPTS_LOG.md + by-category/.
> 5) Test app/scripts/categorize_prompts.py and app/scripts/log-human-prompt.py --help (without polluting real logs). Do NOT edit docs/prompts/PROMPTS_LOG.md directly with fake entries.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-179`)

### SA-179 · 2026-12-17 11:57 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-multipage-rbac) · Target: `worktree:p1-5-multipage-rbac`

**Delegated Prompt (verbatim):**

> Transform Haat into a true multi-page website with a versatile 6-role RBAC system, updated plan docs, role-specific panels, and Postgres Force-RLS enforcement:
> 1) PLAN FIRST: Inspect docs/plan/06-data-model.md, 07-api-and-rls.md, 09-ux-and-pages.md, and docs/trackers/TODO.md + REMAINING.md. Update them and create docs/decisions/DEC-002.md documenting:
>    - 6 versatile roles: 'customer' (Buyer), 'seller' (Vendor/Workshop Owner), 'vendor_staff' (Vendor Staff / People of the Vendor, scoped to assigned seller_id), 'manager' (Operations & Catalog Manager), 'support' (Customer & Order Support Agent), 'admin' (Super Admin).
>    - Exact permission matrix & panel routes: /shop, /products/[slug], /makers, /account, /seller (Owner), /seller/products/new, /vendor-staff (Vendor Staff), /manager (Operations Manager), /support (Support Desk), /admin (Super Admin).
> 2) DB & RLS: Inspect app/src/db/schema.ts, 0000_init.sql, 0001_rls.sql, 0002_demo_seed.sql, app/src/lib/auth.ts. Create idempotent migration app/src/db/migrations/0006_rbac_multi_roles_and_staff.sql extending users.role check constraint to include vendor_staff, manager, support; adding vendor_staff_members table with ENABLE+FORCE ROW LEVEL SECURITY; updating RLS policies so vendor_staff can update inventory for their assigned seller_id only, manager can moderate products/view orders, support can view orders/dev_email_inbox; and seeding demo personas rafiq@haat.demo (vendor_staff), nadia@haat.demo (manager), tariq@haat.demo (support). Apply to ecommerceproject-postgres-1 and record in _haat_migrations.
> 3) RBAC & AUTH: Update app/src/db/schema.ts, app/src/lib/auth.ts, create app/src/lib/rbac.ts (role matrix, panel routes, permission helpers), and update AccountPortal.tsx Demo Persona Switcher to include all 6 roles with 1-click switch + link to each role's panel.
> 4) MULTI-PAGE UI & PANELS: Extract shared glassmorphic SiteHeader.tsx (links: Home, Shop, Makers, Account, Role Panel) and Footer.tsx. Implement /[locale]/shop (full 108-product catalog), /[locale]/products/[slug] (dedicated PDP), /[locale]/makers, /[locale]/seller, /[locale]/vendor-staff, /[locale]/manager, /[locale]/support, and /[locale]/admin, plus role-guarded API routes (/api/rbac/staff-stock, /api/rbac/moderate-product, /api/admin/users/role) using Zod + auth() + asUser(). Add EN/BN keys in messages/en.json & bn.json (0 raw hex colors, smooth motion classes).
> 5) VERIFY: Write unit tests for rbac.ts, run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `completed (exit 0)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-180`)

### SA-180 · 2026-12-17 12:04 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-product-variants) · Target: `worktree:p1-5-product-variants`

**Delegated Prompt (verbatim):**

> Add rich, category-appropriate multiple variants (colors, sizes, weights, finishes) to EVERY product in the 108-product catalog AND make them interactive in every product modal & PDP:
> 1) DB MIGRATION: Create idempotent app/src/db/migrations/0007_multi_variants_catalog.sql that adds 2–3 additional realistic variants + inventory rows to all 108 active products (so every product has 3–4 total variants with distinct SKU, bilingual EN/BN label or option value, BDT price_paisa adjustment, and stock):
>    - Sarees/Shawls/Dupattas/Stoles -> Color/Border variants (e.g., Crimson-Gold, Indigo-Ivory, Emerald-Brass)
>    - Panjabi/Kurta/Apparel -> Size variants (S, M, L, XL)
>    - Kantha/Bedspreads/Mats/Throws -> Size variants (Single, Queen, King / Standard, Large)
>    - Tea/Honey/Jaggery/Oil/Rice/Food -> Weight/Pack variants (250g, 500g, 1kg or 500ml, 1L)
>    - Brass/Kansa/Terracotta/Pottery/Jewelry/Leather/Gifting -> Finish/Edition variants (e.g., Antique Brass, Burnished Kansa, Gift-Boxed)
>    Apply 0007_multi_variants_catalog.sql to ecommerceproject-postgres-1 and record in _haat_migrations.
> 2) FALLBACK & QUERIES: Update app/src/modules/catalog/demo-catalog.ts & demo-catalog-expanded.ts so static fallback products also include 3–4 matching variants per product (matching DB). Verify queries.ts returns all variants ordered cleanly with stock.
> 3) UI (MODAL + PDP + BAG): Inspect VisualDemoStorefront.tsx, ShopCatalog.tsx, and ProductDetailView.tsx. Ensure every product quick-view modal AND the dedicated PDP (/products/[slug]) renders interactive variant chips (showing color swatch / size / weight / finish), updates the displayed BDT price & stock count dynamically when clicked, and adds the selected variantId + variant label to the Bag drawer! Also allow adding multiple variants in ManualProductPanel.tsx if simple/clean.
> 4) VERIFY: Add/update unit tests, run cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `quota_exhausted (exit 42 -> failover to Cline CLI free)`

---

**Harness tag:** `OpenCode` · **Source:** Delegated prompt (`SA-201`)

### SA-201 · 2026-12-17 13:57 (+06:00) · Harness: `OpenCode CLI (opencode v2.5.1)` · Model: `opencode/deepseek-v4.1-flash-free` · Effort: `Default` · Role: Tier-0A Builder (p1-5-fix-ts-checkout) · Target: `worktree:p1-5-fix-ts-checkout`

**Delegated Prompt (verbatim):**

> Fix ALL 30 TypeScript errors (and 1 lint warning in ManualProductPanel.tsx) reported by 'cd app && pnpm typecheck' after the /checkout + /track + Bag + Catalog update:
> 1) Inspect app/src/db/schema.ts, app/src/db/index.ts (asAnon, asUser, etc.), app/src/lib/bd-geo.ts (for districts/upazilas), and app/src/components/BagContext.tsx (BagItem type).
> 2) Fix all TypeScript errors in:
>    - app/src/app/api/checkout/route.ts (use real schema.ts tables/columns: orders, shipments, payments, crypto.randomUUID(), asUser/asAnon, sql`${inventory.reserved} + ...` or real columns; store line items in orders.items or shipments/orders columns that actually exist in schema.ts)
>    - app/src/modules/orders/queries.ts (use real schema.ts columns for orders, shipments, payments, products)
>    - app/src/app/[locale]/checkout/client.tsx & page.tsx (use bd-geo.ts or bd-delivery.ts real exports, fix guestToken null check and SessionUser email type)
>    - app/src/app/[locale]/track/page.tsx & client.tsx (align OrderData types)
>    - app/src/components/BagDrawer.tsx (import BagItem from BagContext)
>    - app/src/components/panels/SellerPanel.tsx (null-check data.seller)
>    - app/src/modules/catalog/queries.ts (fix line 106 type error)
>    - app/src/components/ManualProductPanel.tsx (remove unused 'user' warning)
> 3) Verify: cd app && pnpm lint && pnpm typecheck && pnpm check:no-hex && pnpm check:assets && pnpm test:run MUST ALL EXIT 0. Do NOT edit docs/prompts/PROMPTS_LOG.md.

**Dispatch Status:** `quota_exhausted (exit 42 -> failover to Cline CLI free)`
