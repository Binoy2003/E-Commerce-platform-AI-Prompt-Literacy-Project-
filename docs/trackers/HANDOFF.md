# HANDOFF.md — Live Session Continuity State

> **Any new AI agent or AI model taking over this project: READ THIS FILE FIRST**, then check [`TODO.md`](./TODO.md), [`STATUS.md`](./STATUS.md), [`REMAINING.md`](./REMAINING.md), [`LESSONS_LEARNED.md`](./LESSONS_LEARNED.md), and [`AGENTS.md`](../../AGENTS.md). Do NOT redo completed work.

- **Last updated:** 2026-12-19 08:25 (+06:00)
- **Last session ID:** `ses_d73f548f4ffeP5xMmkNwrMCTwb` (`P-110`: verified & finished `P2-03` search/typeahead on `feat/p2-search-suggest`) · prior `ses_d73f824d8ffe9Ymo3dFEGJYjIL` (`P-109`: built `P2-03` search-normalize + suggest API + typeahead)
- **Host CLI Workers Verified (`L-015`):** BOTH `/home/tasin/.opencode/bin/opencode` (`opencode v2.5.1`, with `opencode/deepseek-v4.1-flash-free` + `colab-mcp` + `app/.env.qwen-colab`) AND `/usr/bin/cline` (`3.0.76`, with `~/.cline/data`) ARE installed on the host (hidden inside the default sandbox — MUST run with `BypassSandbox: true`). Every fitting mechanical builder task from Phase 2 onward MUST call `run-opencode-qwen-colab.sh` (when Colab is up; `colab-mcp` can also launch Colab) → `run-opencode-deepseek.sh` → `run-cline-free.sh` FIRST before falling back to Antigravity lower models on `exit 42`.
- **Free-First Routing & Token-Saver Mode (`P-033`, `P-063`, `P-070`, `P-091`, ACTIVE):** Offload **as much work as possible** (all coding, tests, i18n, seeds, scripts, refactors, docs) **1st → OpenCode DeepSeek Free** (`run-opencode-deepseek.sh`) → **2nd → Cline Free** (`run-cline-free.sh`) → **3rd → Colab Qwen** (`run-opencode-qwen-colab.sh`, auto-waking via `wake-qwen-colab.mjs`); spend Antigravity tokens **only when strictly necessary** (lean orchestration, user communication, and final merge-gate verification with bounded reads and terse replies).
- **Branch / Merge Note:** `feat/p1-5-complete-assets` (`ef00864`) PASSED all 3 clean-session gates for `P-025` (`VERIFIER: PASS`, `TESTER: PASS`, `BUG_FINDER: PASS (0 P0, 0 P1)`), but merging `feat/p1-5-complete-assets` straight into `main` is paused so we do NOT prematurely merge session `4a5187bf`'s unverified `P-029`/`P-030` Colab commits or disturb `P-031`'s uncommitted `app/scripts/colab/qwen4_vllm_server.py`. Next step on branch hygiene: cherry-pick verified `P-025` commits onto `main` and move `P-029`–`P-031` onto `feat/colab-qwen4-worker` once the user confirms.
- **Last orchestrator model:** Gemini 4 Neon (XHigh)
- **Current Phase:** **Phase 1 Core Foundation & Phase 1.5 Pre-Frontend Visual Demo COMPLETE & MERGED TO `main`** → **Awaiting Human Visual Sign-Off (`P1.5-03`)** before starting Phase 2 Core Commerce
- **Live Local Docker Stack Running:** `http://localhost:3005/en`, `http://localhost:3005/bn`, `http://localhost:3005/en/account`, `http://localhost:3005/api/health` (`PORT=3005`, Postgres 16 on `127.0.0.1:5433`, ~105 MiB total RAM)
- **Git identity configured:** `ShahriarHasan <shahriarhasantasin85@gmail.com>`
- **Remote `origin`:** `https://github.com/SHTasin/E-Commerce-platform-AI-Prompt-Literacy-Project-.git` (`main` and `feat/p1-5-complete-assets` both pushed and tracking `origin`).

---

## 1. Completed Work (Do Not Redo)

1. **Phase 0 Planning & Governance (100% Complete):**
   - Verbatim PDF brief (`docs/proposal/`), 26 planning docs (`docs/plan/01`–`26`), 4-seat Adversarial Council verdict (`DEC-001`, `ADR-008`), 12 specialist agents (`docs/agents/`), 7 skills (`.agents/skills/`), 6 Antigravity lifecycle hooks (`.agents/hooks.json`), Git hooks (`.githooks/`), 5-tier free-first routing scripts (`run-opencode-deepseek.sh`, `run-cline-free.sh`), and verbatim prompt logs (`PROMPTS_LOG.md`, `SUBAGENT_PROMPTS_LOG.md`).
2. **Phase 1 — Foundation (11/12 Complete & Merged to `main`):**
   - Next.js `15.5.29` (App Router, React `19.1.0`, TypeScript `5.9.3` strict, Tailwind CSS `4.3.5`, pnpm `12.28.0`, standalone output) inside `app/` (0 `.md` files in `app/`).
   - Strict `BRAND_ASSETS.md` CSS token system (`app/src/app/globals.css`, automated `check:no-hex` = 0 raw hex colors, Fraunces + Noto Serif Bengali + Inter + Hind Siliguri).
   - `next-intl` bilingual `/en` & `/bn` routing, integer `*_paisa` BDT (`৳`) formatting, `Asia/Dhaka` timezone, and complete Bangladesh 8-division / 64-district / 486-upazila dataset (`app/src/lib/bd-geo.json` + `bd-geo.ts`).
   - Unified PostgreSQL 16 + Drizzle ORM schema (`app/src/db/schema.ts`), idempotent SQL migrations (`0000_init.sql`, `0001_rls.sql`, `0002_demo_seed.sql`), and zero-dependency `app/scripts/db-bootstrap.mjs`.
   - **21/21 public tables with `ENABLE` + `FORCE ROW LEVEL SECURITY`**, `REVOKE ALL FROM PUBLIC`, `SECURITY DEFINER` `haat_role()` (immune to GUC/JWT spoofing), `haat_anon` read-only catalog pool, transaction-scoped `asUser()`, `security_invoker` `payments_public` & `seller_order_summaries` views, and **7/7 live peer-tenant RLS integration tests passing** (`anon`, `custA`, `custB`, `sellerA`, `sellerB`, `pendingSeller`, `admin`).
   - Portable **Auth.js v5** (`bcryptjs`, `HttpOnly` JWT, `UNLOGGED` Postgres IP + email rate limiting, platform-gated `extractClientIp`, email verification gate, uniform `202` standard-mode register parity, Google OAuth DB provisioning, fail-closed `demo-guard.ts` + `AUTH_SECRET` guard, Isolated Demo Persona Switcher, `/api/account/addresses` under RLS, `/api/admin/dev-inbox`).
   - Strict per-request cryptographic **CSP nonce** in `app/src/middleware.ts` verified live (`25/25` `<script>` tags on `/en` & `/bn` and `24/24` on `/en/account` carry matching nonce with 0 leaked middleware headers and 0 `'unsafe-inline'` in `script-src`).
   - Verified zero-config Docker Compose pull-and-run (`docker compose up --build`, ~105 MiB total RAM) and `app/Dockerfile.allinone` (`BYPASSRLS` DB owner + `NOBYPASSRLS` request roles).
   - **All 3 independent clean-session merge gates PASSED:** `VERIFIER: PASS` (`06-verifier-senior`), `TESTER: PASS` (`07-tester-qa`, 19/19 unit tests + 16/16 asset budgets), `BUG_FINDER: PASS (0 P0, 0 P1)` (`08-bug-finder-security`), plus Different-Model Feature Finder Scout #1 ([`docs/proposals/2026-12-15-phase1-feature-scout.md`](../proposals/2026-12-15-phase1-feature-scout.md): `XF-26`–`XF-29`).
3. **Phase 1.5 — Pre-Frontend Visual Demo & Complete Asset Pack (`P-025`, Verified & Live — Awaiting Human Approval):**
   - **All 45/45 planned visual assets** from `BRAND_ASSETS.md` Section 5 & `docs/plan/22-visual-media-market-research.md` live under `app/public/assets/` (`brand/` 5 files incl. `1200×630` `og-image.webp`, `editorial/` 9 WebPs incl. 5 category banners & 3 maker portraits incl. Dhamrai Brass, `products/` 12 hero+macro WebPs so all 6 flagship products have hover-macro inspection, `videos/` 15 files incl. 16:9 desktop + 9:16 mobile hero loops + 3 lazy 4:5 maker loops with WCAG pause toggle, and `empty-states/` 4 Nakshi Kantha SVGs) — automated `check:assets` verifies all 45 budgets, SVG cleanliness, `.webm`/`.mp4`/`-poster.webp` trios, and 62 source references.
   - **Self-hosted offline typography (`L-014`):** All 4 font families (`Fraunces`, `Inter`, `Noto Serif Bengali`, `Hind Siliguri`) bundled as 6 WOFF2s under `app/src/app/fonts/` via `next/font/local` with CSS `var()` fallbacks (zero Google Fonts build/runtime dependency; `font-src 'self'`; `/assets/*.svg` sandbox CSP).
   - **Idempotent DB migration `0003_demo_seed_assets_and_makers.sql`** (Banik Brass Workshop seller attribution + 4 macro product rows) + localized `[...rest]` 404 route + `<picture>` art-directed mobile/desktop LCP hero poster.
   - **Clean-session gates PASSED on `ef00864`:** `VERIFIER: PASS`, `TESTER: PASS` (incl. Chromium 159 computed font + responsive `<picture>` checks, `45/45` live HTTP 200, `7/7` RLS, `19/19` unit, 0 console errors), `BUG_FINDER: PASS (0 P0, 0 P1)`. Live at `http://localhost:3005/en` and `http://localhost:3005/bn`.
4. **Phase 2 `P2-03` — Typo-Tolerant EN/BN/Banglish Search & Typeahead (built on `feat/p2-search-suggest`, NOT yet merged):**
   - `app/src/lib/search-normalize.ts` — pure `normalizeSearchQuery()` (31 Banglish/transliteration/Bangla synonym groups incl. `shari→saree`, `nokshi→nakshi`, `teracota→terracotta`, `kansha→kansa`, Levenshtein typo correction) + `scoreProductSearchMatch()` (weighted title/category/slug/district ranking with bigram/trigram Dice fuzzy fallback).
   - `app/src/app/api/search/suggest/route.ts` — rate-limited (`consumeRateLimit` 60/min/IP), Zod-validated (`q` 1..80, `limit` 1..20 default 8), ranks active+approved products from `modules/catalog/queries.ts`, returns `{ suggestions[], normalizedQuery }` (no PII).
   - `app/src/components/ShopCatalog.tsx` — client filtering via `scoreProductSearchMatch` + accessible combobox/listbox typeahead (debounced 180 ms fetch, Escape / click-outside close, Arrow/Enter keyboard nav, `router.push('/products/[slug]')`, CSS tokens only).
   - `app/src/lib/__tests__/search-normalize.test.ts` (10 tests). Gates: `lint` ✅ `typecheck` ✅ `check:no-hex` ✅ `test:run` 128 passed ✅ `SKIP_ENV_VALIDATION=1 pnpm build` ✅ + live smoke on `:3001` (`shari/nokshi/teracota/জামদানি শাড়ি/goyna` all matched; 400 on empty/81-char/`limit=0`).

---

## 2. Waiting on Human Input (DO NOT GUESS)

1. **`P1.5-03` — Human Visual Sign-Off on Phase 1.5 Demo:** Inspect `http://localhost:3005/en`, `http://localhost:3005/bn`, and `http://localhost:3005/en/account` (demo accounts: `ayesha@haat.demo`, `karim@haat.demo`, `admin@haat.demo` or 1-click Demo Persona Switcher) and approve visual direction (or request tweaks) BEFORE building Phase 2 full frontend routes.
2. **Optional Feature Scout #1 Selection:** Decide which of `XF-26` (Karigor Provenance Passport + QR), `XF-28` (COD-Smart Trust Shield), `XF-29` (30-Sec Bangla Voice-to-Listing), and `XF-27` (Eid Gift-Box Studio) from [`docs/proposals/2026-12-15-phase1-feature-scout.md`](../proposals/2026-12-15-phase1-feature-scout.md) to fold into Phase 2/3.
3. **Remaining Open Decisions (`H-02`–`H-06`):** Submission deadline (`D1`), free-tier cloud accounts for `P1-09` (`H-05`), and clicking **Add** on the Superpowers Marketplace plugin card (`H-06`).

---

## 3. Exact Next Steps (For the Next Agent / Model)

1. **Once the user approves the Phase 1.5 Visual Demo (`P1.5-03`):**
   - Launch **Phase 2 — Core Commerce (Bangladesh Market)** on parallel branches (`feat/p2-bd-catalog-search`, `feat/p2-cart-checkout-bd`, `feat/p2-orders-reviews`):
     - Expanded BD seed dataset (`P2-01`), SSR/ISR category & multi-facet filter PLP (`P2-02`), typo-tolerant EN/BN/Banglish search + suggest (`P2-03`), full PDP (`P2-04`), persistent guest+login merged Cart (`P2-05`), ≤ 3-step Checkout (`P2-06`), COD + SSLCommerz Sandbox + Stripe Test + Docker webhook simulator + `FIN-01..10` (`P2-07`), Order History + `/track` guest lookup (`P2-08`), Verified Reviews + Wishlist (`P2-09`).
   - Route easy mechanical tasks via Tier 0A (`run-opencode-deepseek.sh`) → Tier 0B (`run-cline-free.sh`) → Tier 1 (`flash_lite`/`flash`), and enforce clean-session Verifier + Tester + Bug Finder (0 P0/P1) before merging to `main`.
2. **Whenever `SHTasin` auth is active:** Run `git push -u origin main` to sync all local commits to GitHub.
