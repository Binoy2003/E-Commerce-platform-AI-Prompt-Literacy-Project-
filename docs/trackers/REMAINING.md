# REMAINING.md — Live Record of Everything Left To Do

> **Purpose:** Tracks ONLY what has **NOT been done yet**.
> - Completed work is checked off in [`TODO.md`](./TODO.md) and **removed from this file** so any human, judge, or AI agent/model sees the exact remaining backlog at a glance with zero clutter.
> - **Rule for every AI agent:** Whenever you finish a task, delete its bullet here, update the Burn-Down Summary counts below, and check it off `[x]` in [`TODO.md`](./TODO.md).

**Last updated:** 2026-12-15 15:26 (+06:00) · **Current Phase:** Phase 0 Planning (`docs/plan/01`–`25`, Council `DEC-001`, Docker/GHCR, Commercial API Platform) COMPLETE → Ready to Push & Start Phase 1

---

## 📊 Remaining Burn-Down Summary

| Category | Remaining Items | Blocking? |
|---|---|---|
| 0. Human Blockers (Auth, Decisions, Free-Tier Accounts) | **6** | 🔴 Yes — blocks push & Phase 1 kickoff |
| 1. Phase 1 — Foundation (Next.js, Auth.js + Unified Postgres 16 RLS, Docker, BD Geo/i18n) | **12** | Starts immediately after Phase 0 sign-off |
| 1.5 Phase 1.5 — Pre-Frontend Visual Demo & Gemini/Flow Media Gate | **3** | 🔴 **Hard visual gate — human approves Demo BEFORE Phase 2 full frontend** |
| 2. Phase 2 — Core Commerce (BD Catalog, Cart, COD/SSLCommerz/Stripe, `/track`, Orders) | **10** | Depends on Phase 1.5 visual approval |
| 3. Phase 3 — Messaging, Seller Portal & Tabbed Admin Console | **9** | Depends on Phase 2 |
| 4. Phase 4 — Headline, Mind-Bending Features & Commercial API Platform (`XF-01..25`) | **17** | Depends on Phase 3 |
| 5. Phase 5 — Autoresearch (Tracks A/B/C), Benchmarks & Security Scans | **11** | Depends on Phase 4 |
| 6. Phase 6 — Polish, QA Sign-Off, Demo Video, GHCR Pull-Test & Submission | **8** | Final release gate |
| **TOTAL REMAINING** | **76** | |

---

## 🔴 0. Immediate Human Actions Not Done Yet (6 items)

- [ ] **H-01 — Authenticate `SHTasin` GitHub & push `main`:** Run `gh auth login` → `gh auth switch --user SHTasin` (or add `hacksawn` as collaborator on `SHTasin/E-Commerce-platform-AI-Prompt-Literacy-Project-`), then push local commits via `git push -u origin main`.
- [ ] **H-02 — Confirm submission deadline (`D1`):** Give exact due date so `docs/14-roadmap.md` dates are locked.
- [ ] **H-03 — Confirm project name (*Haat* / *হাট*) & solo vs team (`D3`, `D5`):** Confirm whether keeping *Haat* and solo mode.
- [ ] **H-04 — Confirm Headline Feature (`D4`):** Confirm **Haat Concierge + Visual Search + Agent-Ready Storefront** (or ask for changes).
- [ ] **H-05 — Create free-tier service accounts (`D9`, \$0 only):** Supabase Free (Singapore), Vercel Hobby, Google AI Studio (Gemini Free), SSLCommerz Sandbox, Stripe Test Mode, Resend Free, Sentry Free, PostHog Free — see [`docs/19-free-tier-deployment.md`](../plan/19-free-tier-deployment.md).
- [ ] **H-06 — Install recommended Marketplace plugins (one-click from cards):** **Superpowers** (`antigravity-plugins-partners/plugin/superpowers`, Must — `P-020`), Supabase, Stripe, Vercel, Chrome DevTools, Gemini API.

---

## ⬜ 1. Phase 1 — Foundation Not Done Yet (11 items)

*Target parallel branches: `feat/p1-next-scaffold`, `feat/p1-design-tokens`, `feat/p1-db-auth`*

- [ ] **P1-01** (`02-builder-lite` → `06-verifier-senior`): Scaffold Next.js App Router (TypeScript strict, pnpm, `output: "standalone"`), `@t3-oss/env-nextjs`, ESLint module-boundary rules (`app -> modules -> db/lib`), and record pinned versions in `docs/10-tech-stack-and-adrs.md`.
- [ ] **P1-02** (`04-ui-craftsman`): Configure Tailwind CSS + shadcn/ui + [`BRAND_ASSETS.md`](./BRAND_ASSETS.md) tokens (`#FBF8F3`, `#1B365D`, `#B84A27`, `#D98A16`, `#1F6B45`, light/dark, Fraunces + Noto Serif Bengali + Inter + Hind Siliguri, nakshi kantha SVG texture) `[XF-10]`.
- [ ] **P1-03** (`02-builder-lite`): Set up `next-intl` bilingual Bangla/English routing (`/bn/...`, `/en/...`), integer `*_paisa` BDT (`৳`) formatter, `Asia/Dhaka` timezone helper, and `src/lib/bd-geo.json` (8 Divisions → 64 Districts → 495 Upazilas/Dhaka Thanas) `[NFR-UX-03]`.
- [ ] **P1-04** (`03-builder-fullstack`): Write complete Drizzle schema + SQL migrations (`docs/06-data-model.md`, `ADR-008`: `users`, `*_paisa`, `stock_reservations.expires_at`, `orders.guest_token_hash`, `admin_audit_logs`, `dev_email_inbox`, `payments_public` view, `vector(768)`), `scripts/db-bootstrap.mjs`, and verify identical execution on local Docker `pgvector/pgvector:pg16` AND Supabase Free Postgres.
- [ ] **P1-05** (`03-builder-fullstack` + `07-tester-qa`): Enable RLS on all tables + column-level `REVOKE UPDATE (role)` triggers + lint-enforced `db.asUser(session, tx)` & `haat_anon` read pool + automated RLS integration tests (`security/rls-matrix.md`) `[SEC-05, NFR-SEC-03]`.
- [ ] **P1-06** (`03-builder-fullstack`): Implement portable **Auth.js v5** (`bcryptjs` + `HttpOnly`/`Secure`/`SameSite=Lax` JWT, Google OAuth, password reset, email verification / `/admin/dev-inbox` in isolated demo mode, `UNLOGGED` Postgres rate limiting) + hard fail-closed `src/lib/demo-guard.ts` boot guard + Floating Demo Persona Switcher (`HAAT_DEMO_MODE=isolated` only) `[FR-AUTH-01..03, 06, ADR-008]`.
- [ ] **P1-07** (`03-builder-fullstack`): Implement Customer Profile & BD Address Book (Division/District/Upazila picker + BD phone `+8801[3-9]...` validation + default address handling) `[FR-AUTH-04]`.
- [ ] **P1-08** (`04-ui-craftsman`): Build responsive global shell (~24 consolidated tabbed routes per `DEC-001`, desktop header, mobile bottom bar incl. **Cart**, footer, `error.tsx`, `not-found.tsx`), runtime Server-Component config injection, Next.js `middleware.ts` route-split security headers (Docker/Render/Vercel parity), and `GET /api/health` `[NFR-UX-01, SEC-04, NFR-REL-01, NFR-REL-04]`.
- [ ] **P1-09** (`03-builder-fullstack`): Wire Vercel Hobby production deployment, GitHub Secrets (`DEPLOY_URL`, `DATABASE_URL`, `CRON_SECRET`, `BACKUP_PASSPHRASE`), Sentry Free, PostHog Free, and verify `scripts/security/check-headers.mjs` passes 8/8 `[SEC-04]`.
- [ ] **P1-10** (`03-builder-fullstack`): Verify **zero-config Docker pull-and-run** (`docker compose up --build`, `docker compose -f docker-compose.ghcr.yml up`, and `Dockerfile.allinone` `:demo` single-command run) boots clean with auto-migrate + auto-seed + `/api/health` 200 on a brand-new environment `[DEC-001]`.
- [ ] **P1-11** (`09-feature-finder` / research): Re-verify all ⚠️-marked stats in `docs/02-market-research.md` against primary sources & run initial design/UX scan on Daraz BD, Aarong, and Etsy.
- [ ] **P1-12** (**Phase 1 Gate**): Run `06-verifier-senior`, clean-session `07-tester-qa` (`TC-AUTH-001..015`), clean-session `08-bug-finder-security` (`0 P0/P1`), and different-model `09-feature-finder` scout #1 before merging to `main`.

---

## 🎨 1.5 Phase 1.5 — Pre-Frontend Visual Demo & Gemini/Flow Media Gate (3 items)

*Mandatory gate (P-012): Show the human a real, clickable, anti-AI-slop storefront Demo BEFORE building the full 43-route frontend.*

- [ ] **P1.5-01** (`04-ui-craftsman` + `image` skill): Generate research-backed starter visual assets strictly per [`docs/22-visual-media-market-research.md`](../plan/22-visual-media-market-research.md) & [`BRAND_ASSETS.md`](./BRAND_ASSETS.md) — 12 flagship Gemini 35mm product/editorial photos + 1 hero & 2 maker silent Google Flow (Veo) video loops compressed with `ffmpeg` (`webm` + `mp4` + Frame-0 `webp` poster).
- [ ] **P1.5-02** (`04-ui-craftsman`): Build an interactive, clickable **Pre-Frontend Visual Demo** (real editorial Hero with Flow film loop, Category strip, Lookbook/Maker story strip, Product Card Grid with macro weave hover, PDP preview, Concierge drawer preview, Bangla/English toggle, Light/Dark toggle) adhering 100% to `BRAND_ASSETS.md` (zero AI slop).
- [ ] **P1.5-03** (**Human Visual Sign-Off Gate**): Present the live Demo to the human for inspection and iterate until explicitly approved before starting Phase 2 full frontend implementation.

---

## ⬜ 2. Phase 2 — Core Commerce (Bangladesh Market) Not Done Yet (10 items)

*Target parallel branches: `feat/p2-bd-catalog-search`, `feat/p2-cart-checkout-bd`, `feat/p2-orders-reviews`*

- [ ] **P2-01** (`02-builder-lite` + `image` skill): Build BD seed dataset — 5 categories, ~25 bilingual subcategories, 12 Bangladeshi maker/brand sellers, ~300 products (Tangail/Jamdani/Nakshi Kantha/Sylhet Tea/Sundarbans Honey/etc.) with variants, stock, and compressed AVIF/WebP demo photos.
- [ ] **P2-02** (`03-builder-fullstack` + `04-ui-craftsman`): Build Category tree pages (SSR/ISR with `revalidateTag`) `[FR-CAT-01]` and URL-persisted multi-facet filters (category, BDT price range, rating, seller, in-stock, sort) `[FR-CAT-02]`.
- [ ] **P2-03** (`03-builder-fullstack`): Implement typo-tolerant English + Bangla + Banglish search (Postgres FTS + `pg_trgm` + Banglish synonym/transliteration normalization) & typeahead `/api/search/suggest` `[FR-CAT-03]`.
- [ ] **P2-04** (`04-ui-craftsman`): Build Product Detail Page (zoomable gallery, variant chips, BD delivery zone ETA widget, Verified BD Maker card, Open-Box COD badge, reviews, JSON-LD `Product`/`Offer`/`AggregateRating`) `[FR-CAT-05]`.
- [ ] **P2-05** (`03-builder-fullstack`): Build Shopping Cart — guest cookie cart + login merge with stock clamping `[FR-CART-01]`, stock-bounded optimistic stepper `[FR-CART-02]`, interactive BD Zone selector with transparent per-seller shipping + per-seller `৳2,500` free-shipping progress bar + 50% second-seller shipping discount `[FR-CART-03, FR-CART-04, DEC-001]`.
- [ ] **P2-06** (`03-builder-fullstack` + `04-ui-craftsman`): Build ≤ 3-step single-page Checkout + Guest Checkout with BD address & phone validation `[FR-PAY-01, NFR-UX-04]`.
- [ ] **P2-07** (`03-builder-fullstack`): Implement Payments behind `PaymentProvider`: **Cash on Delivery (COD)** `[FR-PAY-04]`, **SSLCommerz Sandbox** (bKash/Nagad/Rocket/BD cards in BDT) `[FR-PAY-03]`, **Stripe Test Mode** `[FR-PAY-02]`, offline local Docker webhook simulator (`/api/sandbox/*` under `HAAT_DEMO_MODE=isolated`), signed webhook verification, idempotency, transactional `SELECT ... FOR UPDATE`, and 15-min lazy stock-reservation expiry `[FR-PAY-05, FIN-01..10]`.
- [ ] **P2-08** (`03-builder-fullstack`): Build Order History `[FR-ORD-01]`, Order State Machine & Tracking Timeline with simulated BD courier milestones, **token-secured public `/track` page (`orders.guest_token_hash`)** for guest tracking/pre-ship cancel, and **COD return bKash/Nagad refund wallet capture** `[FR-ORD-02, DEC-001]`.
- [ ] **P2-09** (`03-builder-fullstack`): Build Verified-Buyer Reviews with photo upload `[XF-04]` and Wishlist + back-in-stock alerts `[XF-05]`.
- [ ] **P2-10** (**Phase 2 Gate**): Pass E2E journeys 1–2, `TC-CAT-001..016`, `TC-CART-001..011`, `TC-PAY-001..014`, `FIN-01..10` via `06-verifier-senior`, clean-session `07-tester-qa`, and clean-session `08-bug-finder-security`.

---

## ⬜ 3. Phase 3 — Messaging, Seller Portal & Admin Console Not Done Yet (9 items)

*Target parallel branches: `feat/p3-seller-portal`, `feat/p3-realtime-messaging`, `feat/p3-admin-console`*

- [ ] **P3-01** (`03-builder-fullstack` + `04-ui-craftsman`): Build `/sell` "Become a BD Maker/Seller" onboarding + admin approval workflow `[FR-AUTH-05]`.
- [ ] **P3-02** (`03-builder-fullstack`): Build Seller Product & Variant CRUD + `StorageProvider` uploads + **inline stock/price quick-edit** + **single-photo `en↔bn` AI auto-draft lite (`FR-PM-05`, pulled forward per `DEC-001`)** `[FR-PM-01]`.
- [ ] **P3-03** (`03-builder-fullstack`): Build Seller Inventory manager, low-stock threshold alerts, and `stock_movements` audit trail `[FR-PM-02]`.
- [ ] **P3-04** (`03-builder-fullstack`): Build Seller Order Queue (accept, pick BD courier, enter tracking number, mark shipped) `[FR-PM-03]`, portable cursor-poll live buyer order updates + Resend/dev-inbox emails `[FR-ORD-03]`, and pre-ship cancel / post-delivery return request `[FR-ORD-04]`.
- [ ] **P3-05** (`03-builder-fullstack`): Build Portable Real-Time Buyer ↔ Seller Messaging (`/api/realtime/events`, typing indicator, read receipts, product/order/image attachments, 3 one-tap Bangla/English seller quick-replies, unread badges, 10-min unread email debounce) `[FR-MSG-01..03, 05, DEC-001]`.
- [ ] **P3-06** (`03-builder-fullstack`): Build Coupons & Seller Discounts (`EID15`, `BOISHAKH10`) `[XF-06]` and Seller Earnings & COD Settlement Summary Dashboard `[XF-08, DEC-001]`.
- [ ] **P3-07** (`03-builder-fullstack`): Build Consolidated Tabbed Admin Console (bulk seller/product moderation queue, support inbox, refund handling, Agent API key manager, `/admin/dev-inbox` in demo mode, `admin_audit_logs`) `[FR-PM-04, DEC-001]`.
- [ ] **P3-08** (`03-builder-fullstack`): Build daily maintenance cron route (`/api/cron/daily-maintenance`) authorized by `CRON_SECRET` for Vercel Hobby daily schedule.
- [ ] **P3-09** (**Phase 3 Gate — All 7 Required FRs Complete**): Pass E2E journeys 3, 5, 7, `TC-ORD-001..009`, `TC-SEL-001..008`, `TC-ADM-001..004`, `TC-MSG-001..009`, plus `09-feature-finder` scout #2.

---

## ⬜ 4. Phase 4 — Headline, Mind-Bending Features & Commercial API Platform Not Done Yet (17 items)

*Target parallel branches: `feat/p4-embeddings-visual`, `feat/p4-concierge`, `feat/p4-agent-api`, `feat/p4-tryon-dordam-room`, `feat/p4-commercial-api`*

- [ ] **P4-01** (`05-ai-concierge-engineer`): Build Gemini text + image embedding pipeline (`product_embeddings` + HNSW indexes) and tunable hybrid ranker (`ranker.ts` + `ranker.config.ts`) `[FR-CAT-04]`.
- [ ] **P4-02** (`05-ai-concierge-engineer`): Build Visual Photo Search (`/search/visual`, `/api/search/visual` with magic-byte + 5 MB validation) `[XF-02]`.
- [ ] **P4-03** (`05-ai-concierge-engineer` + `04-ui-craftsman`): Build **Haat Concierge** (`/api/concierge`, Vercel AI SDK + Gemini Free Tier) with all 8 tools, English/Bangla/Banglish understanding, generative UI cards, explicit Approve-gated `CartDiffCard`, prompt-injection delimiters, per-user rate limits, and graceful HTTP 429 fallback to Postgres FTS `[XF-01, G-AI-01..06]`.
- [ ] **P4-04** (`05-ai-concierge-engineer`): Wire Concierge human handoff (`handoff_to_human`) into real-time Seller/Support chat `[FR-MSG-04]`.
- [ ] **P4-05** (`05-ai-concierge-engineer`): Build grounded AI review summaries `[XF-04]`, "Similar / Complete the look" recommendations `[XF-07]`, and BD district delivery ETA tool `[XF-14]`.
- [ ] **P4-06** (`05-ai-concierge-engineer`): Build **Agent-Ready Storefront**: `/.well-known/ucp`, `/llms.txt`, `/api/agent/v1/feed.json`, `/api/agent/v1/products`, `/api/agent/v1/checkout-sessions/*` (Bearer hashed keys, scopes, RFC 9457 errors, `Idempotency-Key`, mandatory `awaiting_buyer` approval link), OpenAPI 3.1 + `/developers` page, and `pnpm agent:demo` CLI `[XF-03]`.
- [ ] **P4-07** (`05-ai-concierge-engineer` + `04-ui-craftsman`): Build **AI Virtual Dress Trial** (`/api/tryon` via free HF ZeroGPU `CatVTON` + `@gradio/client`, client `<canvas>` resize to `768×1024`, 4 pre-cached BD model presets, Before/After slider, 1-hour auto-delete privacy TTL, and offline 2D drape fallback) `[XF-17, TC-AI-014, RT-23]`.
- [ ] **P4-08** (`05-ai-concierge-engineer`): Build **AI *Dor-Dam* (Bangladeshi *Haat* Bargain & Bundle Negotiator)** (`/api/bargain` on Gemini Flash Free + deterministic 3-round offline fallback, strictly clamping single-use 15-min coupons at or above server-only `products.min_negotiable_price_paisa`) `[XF-18, TC-AI-015, RT-22]`.
- [ ] **P4-09** (`04-ui-craftsman`): Build **Voice-First Bangla / Banglish / English Shopping** ("বলে কিনুন" using native browser Web Speech API `bn-BD` / `en-US` with graceful unsupported-browser hide) `[XF-19, TC-AI-016]`.
- [ ] **P4-10** (`04-ui-craftsman` + `05-ai-concierge-engineer`): Build **"See It in Your Dhaka Room" 2D Interactive Visualizer** (60fps zero-WebGL HTML5 Canvas drag/scale/shadow blend + 3 Dhaka room presets + Gemini Flash Vision Free room-harmony stylist check) `[XF-20, TC-AI-017]`.
- [ ] **P4-11** (`02-builder-lite` + `05-ai-concierge-engineer`): Build **South Asian Smart Fit & Size Predictor** ("My Exact Fit" — deterministic < 1ms TS sizing model + Dhaka-summer fabric shrink tip + saved fit profile) `[XF-21, TC-AI-018]`.
- [ ] **P4-12** (`05-ai-concierge-engineer`): Build frozen evaluation harnesses with 20% held-out splits: `evals/search/` (60 en/bn/Banglish queries), `evals/concierge/` (30 scenarios + all 23 `docs/security/llm-redteam-cases.yaml` cases `RT-01`–`RT-23`), and `evals/visual/` (40 photo queries) `[B7, B8, B9, SEC-10]`.
- [ ] **P4-13** (`03-builder-fullstack`): Build Commercial API Gateway (`src/modules/api-platform/`: `/api/v1/products`, `/search`, `/bd/geo`, `/bd/shipping-quote`, `/ai/fit-predict`, `/ai/concierge`, `/ai/bargain-quote`) with prefix + timing-safe SHA-256 `api_keys` auth, scope checks, 24h key rotation, and RFC 9457 errors `[XF-22, TC-API-001..003]`.
- [ ] **P4-14** (`03-builder-fullstack`): Build Postgres `UNLOGGED` RPM rate-limiter + atomic monthly quota metering (`api_usage_monthly`, weighted 10-unit AI calls, `RateLimit-*` headers) + API plan subscriptions (Sandbox ৳0 / Starter ৳1,499 / Growth ৳4,999 via SSLCommerz Sandbox, Stripe Billing Test & Docker simulator) `[XF-24, TC-API-004..005]`.
- [ ] **P4-15** (`03-builder-fullstack`): Build Signed Outbound Webhooks (`webhook_endpoints`, `webhook_deliveries`, `X-Haat-Signature` HMAC-SHA256, 3× retry backoff, DNS/private-IP anti-SSRF blocker, "Send Test Event") `[XF-25, TC-API-006..007]`.
- [ ] **P4-16** (`04-ui-craftsman` + `03-builder-fullstack`): Build Public `/developers` (Scalar OpenAPI 3.1 playground + BDT/USD pricing calculator) & Tabbed `/developers/dashboard` (Keys, Usage & Metering, Webhooks & Logs, Billing/Invoices) + `/admin` API Revenue tab `[XF-23, TC-API-008]`.
- [ ] **P4-17** (**Phase 4 Gate**): Pass E2E journeys 4, 6, 8, `TC-AI-001..018`, `TC-API-001..008`, 23/23 `RT-01..23` red-team cases, and pre-autoresearch Concierge score ≥ 75% (0 price hallucinations).

---

## ⬜ 5. Phase 5 — Autoresearch, Benchmarks & Cybersecurity Verification Not Done Yet (11 items)

- [ ] **P5-01** (`11-benchmark-perf-engineer`): Capture and commit initial baselines `B1–B11` into `docs/benchmarks/BASELINES.md`.
- [ ] **P5-02** (`10-autoresearch-scientist`): Run Karpathy-style **Track A (`search-relevance`)** on `autoresearch/search-<tag>` → validate `--heldout` → summarize in `docs/benchmarks/` → PR merge.
- [ ] **P5-03** (`10-autoresearch-scientist`): Run Karpathy-style **Track B (`concierge-prompt`)** (free-tier/budget-capped) on `autoresearch/concierge-<tag>` → validate `--heldout` + 20/20 red-team → summarize → PR merge.
- [ ] **P5-04** (`10-autoresearch-scientist`): Run Karpathy-style **Track C (`storefront-perf`)** on `autoresearch/perf-<tag>` → verify visual & a11y ≥ 95 gates → summarize → PR merge.
- [ ] **P5-05** (`11-benchmark-perf-engineer`): Run public-page competitor benchmark (PageSpeed Insights + Lighthouse median of 5) comparing Haat vs **Daraz BD**, **Aarong**, **Etsy**, and **Shopify Dawn** `[B1, B5, B10]`.
- [ ] **P5-06** (`11-benchmark-perf-engineer`): Run k6 load tests (25/50/100 VUs) & 10,000-product / 1,000-user scale test against Haat deployment `[B3, B4, TC-NFR-004, TC-NFR-005]`.
- [ ] **P5-07** (`08-bug-finder-security` + `11-benchmark-perf-engineer`): Run full cybersecurity regression (`SEC-01..11`): Gitleaks, `pnpm audit`, CodeQL, `check-headers.mjs` (8/8), Supabase Security Advisor, and OWASP ZAP Baseline on Haat URL.
- [ ] **P5-08** (`03-builder-fullstack`): Execute weekly `pg_dump` backup workflow + full restore drill into a clean scratch DB and document in `docs/runbooks/restore.md` `[NFR-REL-02, TC-NFR-008]`.
- [ ] **P5-09** (`04-ui-craftsman` + `03-builder-fullstack`): Build `/how-we-built-it` showcase page (live prompt count, autoresearch progress charts, BD competitor benchmark tables) and Admin analytics funnel `[XF-09]`.
- [ ] **P5-10** *(Optional appendix)*: Run original `karpathy/autoresearch` on free Kaggle/Colab GPU notebook and attach `results.tsv` to `docs/benchmarks/`.
- [ ] **P5-11** *(Stretch if ahead of schedule)*: CSV bulk import `[FR-PM-06]`, PWA install/offline shell `[XF-11]`, abandoned-cart email `[XF-12]`, 3D/AR `<model-viewer>` `[XF-13]`, `⌘K` command palette `[XF-15]`.

---

## ⬜ 6. Phase 6 — Polish, Full QA Sign-Off & Submission Not Done Yet (8 items)

- [ ] **P6-01** (`04-ui-craftsman`): Final `design-review` sweep across 360/768/1024/1440 px × light/dark × Bangla/English × reduced-motion (`TC-UX-001..009`).
- [ ] **P6-02** (`07-tester-qa`): Full pre-release execution of [`docs/20-master-test-cases.md`](../plan/20-master-test-cases.md) (all 126 `TC-*` cases, 0 P0/P1 open) + live-site `firecrawl-qa` & `firecrawl-seo-audit`.
- [ ] **P6-03** (`11-benchmark-perf-engineer`): Run 5-tester timed checkout usability test (< 90s, ≤ 3 steps) `[B11, TC-UX-010]` and generate final `docs/benchmarks/REPORT.md`.
- [ ] **P6-04** (`01-orchestrator`): Finalize [README.md](../../README.md) with live Vercel demo link, screenshots/GIFs, setup steps, headline feature showcase, benchmark comparison table, and judge demo credentials (customer, BD seller, admin).
- [ ] **P6-05**: Record 2–3 minute demo video (featuring the 60-sec Bangla/English Concierge + visual search + bKash/Stripe checkout + external agent CLI demo) and presentation slides.
- [ ] **P6-06**: Verify 100% of secrets are test/sandbox only, DB & storage are well within \$0 free-tier ceilings (`TC-NFR-011`), and GitHub Actions keep-alive ping is green.
- [ ] **P6-07**: Export final AI session transcripts (`python3 scripts/export_ai_session.py --latest`) and verify `prompts/PROMPTS_LOG.md` + `prompts/sessions/` are 100% complete for faculty.
- [ ] **P6-08**: Clean-clone + **fresh-machine GHCR Docker pull-and-run test** (`docker pull ghcr.io/shtasin/haat-demo:latest && docker run -p 3000:3000` + `docker compose -f docker-compose.ghcr.yml up`), final release tag (`v1.0.0`), and submit repository link!
