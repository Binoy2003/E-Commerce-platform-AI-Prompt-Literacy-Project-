# OpenCode Prompts (Human + Delegated)

> **Auto-generated** by [`app/scripts/categorize_prompts.py`](../../../app/scripts/categorize_prompts.py) from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md) (human prompts) and [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md) (delegated prompts). Do not edit by hand — re-run the script (or log a prompt via `app/scripts/log-human-prompt.py` / `app/scripts/log-delegated-prompt.py`, which refresh automatically).
>
> All prompts for the OpenCode harness — human main-harness prompts (`P-NNN`) and delegated worker prompts (`SA-NNN`, `opencode/deepseek-v4.1-flash-free`, Tier-0A).

- **Category:** OpenCode
- **Harness tag:** `OpenCode`
- **Entries in this file:** 7
- **Human prompts (`P-NNN`):** 1
- **Delegated prompts (`SA-NNN`):** 6
- **Entry IDs:** P-072 (human) · SA-128 – SA-173 (delegated)
- **Share of all prompts:** 7 / 247
- **Generated:** 2026-12-17 11:33 (+06:00)
- **Index:** [`README.md`](./README.md) · **Source logs:** [`../PROMPTS_LOG.md`](../PROMPTS_LOG.md) · [`../SUBAGENT_PROMPTS_LOG.md`](../SUBAGENT_PROMPTS_LOG.md)

## Summary

**Total entries: 7** — 1 human (`P-NNN`) + 6 delegated (`SA-NNN`)

### Counts by source

| Source | Entries |
|---|---:|
| Human prompts (`P-NNN`, `PROMPTS_LOG.md`) | 1 |
| Delegated prompts (`SA-NNN`, `SUBAGENT_PROMPTS_LOG.md`) | 6 |

### Counts by model

| Model | Entries |
|---|---:|
| `opencode/deepseek-v4.1-flash-free` | 6 |
| `deepseek-v4.1-flash-free` | 1 |

### Counts by harness tag

| Harness tag | Entries |
|---|---:|
| `OpenCode` | 7 |

### Counts by harness

| Harness | Entries |
|---|---:|
| `OpenCode CLI (opencode v2.5.1)` | 6 |
| `OpenCode` | 1 |

### Counts by effort

| Effort | Entries |
|---|---:|
| `Default` | 7 |

### Counts by status

| Status | Entries |
|---|---:|
| `completed (exit 0)` | 6 |
| `logged (human prompt)` | 1 |

## Human Prompts (`P-NNN`) — 1

_Main-harness user prompts copied verbatim from [`docs/prompts/PROMPTS_LOG.md`](../PROMPTS_LOG.md). Each entry preserves its original `P-NNN` header and verbatim prompt/outcome._

---

**Harness tag:** `OpenCode` · **Source:** Human prompt (`P-072`)

### P-072 · 2026-12-17 11:33 (+06:00) · Harness: `OpenCode` · Model: `DeepSeek V4.1 Flash 1214 Free (deepseek-v4.1-flash-free)` · Effort: `Default` · Session `ses_d7d8546f7ffeMJmRaWh0DwtrTQ`

**Prompt (verbatim):**

> Fix prompt logging and categorization so OpenCode, Cline, and Qwen harnesses ALWAYS update prompt files properly (both when used directly as the main harness AND when used as delegated workers):
> 1) Add fcntl.flock file locking in app/scripts/log-delegated-prompt.py (and fix any duplicate SA-168 ID if safe, or ensure future SA-NNN IDs never collide under parallel calls).
> 2) Create app/scripts/log-human-prompt.py (--harness, --model, --effort, --session, --prompt, --outcome) with fcntl.flock that appends a P-NNN entry to docs/prompts/PROMPTS_LOG.md and automatically refreshes docs/prompts/by-category/.
> 3) Update app/scripts/categorize_prompts.py so it parses BOTH docs/prompts/SUBAGENT_PROMPTS_LOG.md AND docs/prompts/PROMPTS_LOG.md (tagging each entry's Harness: OpenCode, Cline, Qwen, Antigravity) so docs/prompts/by-category/{opencode,qwen-colab,cline,antigravity}.md include ALL prompts for that harness/model (human + delegated) with clear sections & counts, and regenerate docs/prompts/by-category/.
> 4) Add .clinerules (for Cline CLI/extension) and opencode.json (pointing instructions to AGENTS.md + prompt logging rule using app/scripts/log-human-prompt.py) at repo root so OpenCode, Cline, and Qwen automatically follow AGENTS.md and log every prompt into PROMPTS_LOG.md + by-category/.
> 5) Test app/scripts/categorize_prompts.py and app/scripts/log-human-prompt.py --help (without polluting real logs). Do NOT edit docs/prompts/PROMPTS_LOG.md directly with fake entries.

**Outcome:** Added fcntl.flock locking to [log-delegated-prompt.py](app/scripts/log-delegated-prompt.py) (future SA-NNN IDs safe under parallel calls; historical duplicate SA-168 left untouched per append-only rule), created [log-human-prompt.py](app/scripts/log-human-prompt.py) with flock + auto-refresh, upgraded [categorize_prompts.py](app/scripts/categorize_prompts.py) to merge PROMPTS_LOG.md + SUBAGENT_PROMPTS_LOG.md into by-category/{opencode,qwen-colab,cline,antigravity}.md with harness tags and Human/Delegated sections, added [.clinerules](.clinerules), [opencode.json](opencode.json), and [PROMPT_LOGGING_RULE.md](docs/prompts/PROMPT_LOGGING_RULE.md), wired Qwen runner instructions, and verified parallel writes + regeneration in temp tests.

## Delegated Prompts (`SA-NNN`) — 6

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
