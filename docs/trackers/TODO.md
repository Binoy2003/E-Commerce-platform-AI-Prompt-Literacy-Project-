# TODO.md — Master Project Tracker (Haat)

> **Single source of truth for tracking every planning, engineering, multi-agent QA, benchmarking, autoresearch, and submission task.**
> Updated by the orchestrator (Gemini Neon) and every sub-agent as tasks move from `[ ]` → `[/]` (in progress) → `[x]` (done) or `[!]` (blocked on human).

**Legend:** `[x]` Done · `[/]` In Progress · `[ ]` Pending · `[!]` Blocked / Needs Human Input

---

## 🔴 Immediate Blockers (Human Input Required — Zero-Guessing Policy)

- [!] **D10 — Authenticate `SHTasin` & push `main`:** Remote `origin` is already configured to `https://github.com/SHTasin/E-Commerce-platform-AI-Prompt-Literacy-Project-.git`, but `git push` returned HTTP 403 (`Permission denied to hacksawn`) because `gh` CLI is currently signed in only as `hacksawn`. Run `gh auth login` for `SHTasin` (or add `hacksawn` as collaborator), then run `git push -u origin main`.
- [!] **D1 — Confirm submission deadline** (current roadmap assumes ~6 weeks; see [docs/14-roadmap.md](../plan/14-roadmap.md)).
- [x] **D2 & D6 — Target market & payments locked:** Bangladesh market (`BDT ৳`, COD + SSLCommerz bKash/Nagad/Rocket + Stripe test fallback; see [docs/21-bangladesh-market-spec.md](../plan/21-bangladesh-market-spec.md)).
- [!] **D3–D4 — Confirm project name (*Haat*) & headline feature** (Haat Concierge + Agent-Ready Storefront; see [docs/16-risks-and-open-decisions.md](../plan/16-risks-and-open-decisions.md)).
- [!] **D5 — Confirm solo vs team mode.**
- [!] **D9 — Provision free-tier accounts & API keys** (Supabase, Vercel, Stripe test, SSLCommerz sandbox, Google AI Studio / Gemini, Resend, Sentry, PostHog).
- [!] **Marketplace plugins (optional one-click installs by human):** Supabase, Stripe, Vercel, Chrome DevTools, Gemini API.

---

## ✅ Phase 0 — Planning, Architecture, Skills, Hooks & Prompts Setup

- [x] Convert project brief PDF verbatim to Markdown ([E-Commerce_Platform_Project_Proposal-v2.md](../proposal/E-Commerce_Platform_Project_Proposal-v2.md))
- [x] Research Andrej Karpathy's `karpathy/autoresearch` (`README.md` + `program.md`) and adapt for CPU hardware ([docs/12-autoresearch-plan.md](../plan/12-autoresearch-plan.md))
- [x] Research 2026 e-commerce trends, agentic commerce (UCP/ACP), conversion/abandonment & Core Web Vitals benchmarks ([docs/02-market-research.md](../plan/02-market-research.md))
- [x] Write full 26-document planning suite ([docs/plan/01](../plan/01-vision-and-concept.md) through [docs/plan/26](../plan/26-production-performance-and-visual-craft.md)) incl. Council Eval (`DEC-001`, `ADR-008`), pull-and-run Docker/GHCR, 5 Zero-GPU Mind-Bending Features (`XF-17`–`XF-21`), Commercial API Platform (`XF-22`–`XF-25`), and Production Performance & Visual Craft Charter (`app/lighthouserc.json`)
- [x] Create canonical Brand Colors, Assets & Anti-AI-Slop Bible ([BRAND_ASSETS.md](./BRAND_ASSETS.md)) enforced across all 12 agents & `design-review`
- [x] Create AI Mistake Log & Continuous Learning Memory ([LESSONS_LEARNED.md](./LESSONS_LEARNED.md) — pre-populated with 10 real Phase 0 learnings `L-001`–`L-010` and auto-injected on `SessionStart`)
- [x] Create live unfinished-backlog tracker ([REMAINING.md](./REMAINING.md) — 76 remaining tasks tracked with burn-down counts)
- [x] Write 20-year Senior QA Master Website Test Case Suite ([docs/20-master-test-cases.md](../plan/20-master-test-cases.md): 126 `TC-*` cases wired directly into [`agents/07-tester-qa.md`](../agents/07-tester-qa.md))
- [x] Add hard project guardrails & 11-suite cybersecurity test specs ([docs/18](../plan/18-guardrails-and-cybersecurity.md), [SECURITY.md](./SECURITY.md), [security/rls-matrix.md](../security/rls-matrix.md), [security/llm-redteam-cases.yaml](../security/llm-redteam-cases.yaml), [security/financial-security-cases.md](../security/financial-security-cases.md), [scripts/security/check-headers.mjs](../../app/scripts/security/check-headers.mjs))
- [x] Add 100% free-tier-only deployment & CI/security/backup files ([docs/19](../plan/19-free-tier-deployment.md), [.env.example](../../app/.env.example), [vercel.json](../../app/vercel.json), [render.yaml](../../app/render.yaml), [Dockerfile](../../app/Dockerfile), `.github/workflows/{ci,security,keepalive-and-backup}.yml`, [.github/dependabot.yml](../../.github/dependabot.yml))
- [x] Create 3 Karpathy-style autoresearch tracks ([autoresearch/README.md](../autoresearch/README.md))
- [x] Install 7 workspace skills in [`.agents/skills/`](../../.agents/skills/) (`log-ai-session`, `orchestrator-workflow`, `adversarial-council`, `session-handoff`, `autoresearch-loop`, `benchmark-runner`, `design-review`)
- [x] Configure multi-agent orchestration rules in [AGENTS.md](../../AGENTS.md) (Gemini Neon orchestrator, lower-model builders / higher-model verifiers, clean-session Tester / Bug Finder / different-model Feature Finder, parallel branches + merge gate, zero-guessing + "no yes guys" Adversarial Council)
- [x] Create zero-reminder cold-start & cross-tool rule files ([BOOT.md](./BOOT.md), [GEMINI.md](../../GEMINI.md), [CLAUDE.md](../../CLAUDE.md), [.github/copilot-instructions.md](../../.github/copilot-instructions.md))
- [x] Create 12 specialist AI agent definitions in [`agents/`](../agents/README.md) (`01-orchestrator-gemini-neon` through `12-adversarial-council`)
- [x] Implement & smoke-test full Git & Antigravity hook suite ([.githooks/pre-commit](../../.githooks/pre-commit), [.githooks/post-commit](../../.githooks/post-commit), [.agents/hooks.json](../../.agents/hooks.json): `SessionStart`, `PreInvocation` prompt-log + session-limit guards, `PreToolUse` safety guard, `Stop` checkpoint guard)
- [x] Create faculty prompt archive ([prompts/PROMPTS_LOG.md](../prompts/PROMPTS_LOG.md), [prompts/templates.md](../prompts/templates.md), [scripts/export_ai_session.py](../../app/scripts/export_ai_session.py)) and export Session 1 transcript
- [x] Create continuity trackers ([HANDOFF.md](./HANDOFF.md), [STATUS.md](./STATUS.md), `TODO.md`, [docs/handoffs/](../handoffs/))
- [x] Initialize local Git repo on `main` as `ShahriarHasan <shahriarhasantasin85@gmail.com>` and commit Phase 0 cleanly
- [x] Configure `origin` remote → `https://github.com/SHTasin/E-Commerce-platform-AI-Prompt-Literacy-Project-.git`
- [ ] Push Phase 0 to GitHub remote `origin` *(blocked on D10: `SHTasin` GitHub auth)*

---

## 🟡 Phase 1 — Foundation & Phase 1.5 Visual Demo (Core Complete → Awaiting Human Visual Sign-Off)

*Merged branch: `feat/p1-next-scaffold` → `main` (`VERIFIER: PASS`, `TESTER: PASS`, `BUG_FINDER: PASS (0 P0, 0 P1)`)*

- [x] Initialize Next.js 15.5.29 (App Router, TypeScript strict, pnpm 12.28.0, standalone) and record exact pinned versions in [docs/10-tech-stack-and-adrs.md](../plan/10-tech-stack-and-adrs.md)
- [x] Configure Tailwind CSS v4 + `BRAND_ASSETS.md` "Modern Haat" design tokens (`--bg`, `--surface`, `--primary`, `--accent`, `--marigold`, light/dark, Fraunces/Noto Serif Bengali/Inter/Hind Siliguri, nakshi kantha SVG texture, automated `check:no-hex` guard = 0 raw hex) `[XF-10]`
- [x] Set up `next-intl` bilingual routing (`/en/...`, `/bn/...`), integer `*_paisa` BDT (`৳`) formatter, `Asia/Dhaka` timezone helper, and 8-division / 64-district / 486-upazila `bd-geo.json` `[NFR-UX-03]`
- [x] Write Drizzle ORM schema + idempotent SQL migrations (`0000_init.sql`, `0001_rls.sql`, `0002_demo_seed.sql`) & `scripts/db-bootstrap.mjs` running on PostgreSQL 16 + `pgvector` (`ADR-008`)
- [x] Enable & FORCE RLS on all 21 public tables + column guards + triggers + `haat_anon`/`asUser()` + 7/7 live peer-tenant RLS integration tests passing `[NFR-SEC-03, SEC-05]`
- [x] Implement portable Auth.js v5 (`bcryptjs`, `HttpOnly` JWT, Postgres IP+email rate limiting, email verification gate, Google OAuth DB provisioning, fail-closed `demo-guard.ts`, Isolated Demo Persona Switcher, `/admin/dev-inbox`) `[FR-AUTH-01..03, ADR-008]`
- [x] Implement Customer Account & BD/International Address Book (`/account`, `/api/account/addresses` under `asUser()` RLS) `[FR-AUTH-04]`
- [x] Build global responsive shell, strict per-request nonce CSP `middleware.ts` (25/25 scripts nonced, 0 leaked headers), `error.tsx`, `global-error.tsx`, `not-found.tsx`, and `GET /api/health` (1ms DB latency) `[NFR-UX-01, SEC-04, NFR-REL-01]`
- [x] Verify zero-config Docker Compose pull-and-run (`docker compose up --build`, ~105 MiB total RAM) `[DEC-001]`
- [ ] Wire Vercel Hobby cloud deployment + GitHub Secrets (`DEPLOY_URL`, `DATABASE_URL`, `CRON_SECRET`, `BACKUP_PASSPHRASE`), Sentry Free & PostHog Free *(awaiting free-tier accounts `H-05`)*
- [x] Re-verify key ⚠️-marked statistics in [docs/02-market-research.md](../plan/02-market-research.md) against primary sources (Baymard 70.22% / 39–40%, Worldpay 56% wallets, Adobe Analytics +42%→+60% AI conversion)
- [x] **Phase 1 Gates:** Higher-Model Verifier (`VERIFIER: PASS`) + Clean-Session Tester (`TESTER: PASS`) + Clean-Session Bug Finder (`0 P0, 0 P1`) + Different-Model Feature Finder Scout #1 ([`docs/proposals/2026-12-15-phase1-feature-scout.md`](../proposals/2026-12-15-phase1-feature-scout.md))
- [x] **Phase 1.5 Complete 45-Asset Media Pack & Interactive Visual Demo Verified (`P-025`):** Populated & wired all 45/45 planned `BRAND_ASSETS.md` assets (5 brand SVGs + `1200×630` OG, 5 category banners, 3 maker portraits + lazy 4:5 loops with WCAG pause toggle, 12 hero+macro product WebPs, desktop+mobile hero videos + `<picture>` LCP art direction, 4 Nakshi Kantha empty-state SVGs), migrated 4 font families to 6 self-hosted `next/font/local` WOFF2s (`L-014`), added `0003_demo_seed_assets_and_makers.sql` (Banik Brass attribution), tightened CSP `font-src 'self'` + `/assets/*.svg` sandbox headers, and passed all 3 clean-session gates (`VERIFIER: PASS`, `TESTER: PASS`, `BUG_FINDER: PASS (0 P0, 0 P1)`) live on `http://localhost:3005/en` & `/bn`
- [x] **Phase 1.7 RLS/API Security Hardening (`P-071`):** Applied `0008_rls_security_hardening.sql` (hardened products_write_seller, variants_write_seller, inventory_write_seller, images_write_seller, shipments_update_seller policies + admin_audit_manager insert guard + manager update trigger restricting to status-only + seller approval check); updated admin/users/role/route.ts (suspend sellers/vendor_staff_members on demotion, return AuditRow); updated seller/products/route.ts (live profile.role check inside TX); updated staff-stock/route.ts (consumeRateLimit, onHand >= reserved check, 409/400 errors); updated moderate-product/route.ts (consumeRateLimit, seller-approved check, 409 error, log previousStatus); updated assertSameOriginJson (Origin + Sec-Fetch-Site same-origin for mutating); updated queries.ts (gate devEmailInbox with assertSafeRuntimeMode); updated VendorStaffPanel (display reserved count, min={item.reserved}, handle 409); synced docs 06-data-model.md, REMAINING.md, TODO.md (`VERIFIER: PASS`, `TESTER: PASS`, `BUG_FINDER: PASS (0 P0, 0 P1)` on `http://localhost:3005/en`)
- [x] **Phase 1.5 Human Visual Sign-Off (`P1.5-03`):** Approved by human on 2026-12-17 (`http://localhost:3005/en` & `/bn`); Phase 2+ full frontend unlocked.

---

## ✅ Phase 1.6 — Multi-Page Storefront & 6-Role RBAC (`DEC-002`)

*Merged migration: `app/src/db/migrations/0006_rbac_multi_roles_and_staff.sql` · Decision record: [DEC-002](../decisions/DEC-002.md)*

- [x] Extend authoritative `profiles.role` to six roles (`customer`, `seller`, `vendor_staff`, `manager`, `support`, `admin`) with Drizzle enum, Auth.js session typing, and pure `src/lib/rbac.ts` permission matrix/panel routes
- [x] Add `vendor_staff_members` (ENABLE + FORCE RLS) scoping vendor staff to an assigned `seller_id`, plus `haat_is_vendor_staff_for()` helper, manager moderation/order-read policies, support order + `dev_email_inbox` read policies, and admin role-update grant
- [x] Seed demo personas `rafiq@haat.demo` (`vendor_staff` → Karim Handloom), `nadia@haat.demo` (`manager`), `tariq@haat.demo` (`support`) and make migration 0006 idempotent/recorded in `_haat_migrations`
- [x] Build shared glassmorphic `SiteHeader` + updated `Footer` and multi-page storefront: `/shop` (108+ catalog with craft filters/search/load-more), `/products/[slug]` PDP, `/makers` verified directory
- [x] Build role panels: `/seller`, guarded `/seller/products/new`, `/vendor-staff` scoped inventory editor, `/manager` moderation + orders, `/support` read-only orders + dev inbox, `/admin` role manager + audit timeline
- [x] Extend `/account` persona switcher to all 6 roles with one-click switching and panel links
- [x] Add guarded API routes `POST /api/rbac/staff-stock`, `POST /api/rbac/moderate-product`, `POST /api/admin/users/role` (Zod + `auth()` + `asUser()` RLS)
- [x] Add EN/BN message keys, 14 RBAC unit tests, update docs `06`–`09`/`DEC-002`, and verify lint + typecheck + `check:no-hex` + `check:assets` + 64 unit tests + 7/7 RLS integration tests

## ⬜ Phase 2 — Core Commerce (Weeks 2–3)

*Recommended parallel branches: `feat/p2-catalog-search`, `feat/p2-cart-checkout`, `feat/p2-orders-reviews`*

- [ ] Seed database: 5 categories, ~25 subcategories (en/bn), 12 demo sellers, ~300 products with variants, stock, and studio demo imagery
- [ ] Build Category tree pages (SSR/ISR) `[FR-CAT-01]` and multi-facet filtering/sorting (category, price, rating, seller, in-stock) `[FR-CAT-02]`
- [x] Implement keyword search with typo tolerance (EN/BN/Banglish normalization + bigram/trigram fuzzy scoring) & typeahead `/api/search/suggest` `[FR-CAT-03]` — done on `feat/p2-search-suggest` 2026-12-19 (`lint`/`typecheck`/`check:no-hex`/`test:run` 128 passed, `next build` OK, live smoke-tested)
- [ ] Build Product Detail Page (gallery, variants, stock indicator, seller card, reviews, JSON-LD `Product`/`Offer`/`AggregateRating`) `[FR-CAT-05]`
- [ ] Build Shopping Cart: guest cookie cart + login merge `[FR-CART-01]`, stock-bounded optimistic quantity stepper `[FR-CART-02]`, upfront totals incl. shipping/tax/discounts `[FR-CART-03]`, per-seller shipment split `[FR-CART-04]`
- [ ] Build 3-step single-page Checkout + guest checkout `[FR-PAY-01, NFR-UX-04]`
- [ ] Integrate Payments behind `PaymentProvider` interface: Stripe test mode `[FR-PAY-02]`, SSLCommerz sandbox (bKash/Nagad/cards) `[FR-PAY-03]`, COD `[FR-PAY-04]`, webhook signature verification + idempotent order creation + 15-min stock reservation TTL `[FR-PAY-05, NFR-SEC-04]`
- [ ] Build Order history `[FR-ORD-01]` & Order status timeline `[FR-ORD-02]`
- [ ] Build Verified Reviews with photo uploads `[XF-04]` and Wishlist + back-in-stock alerts `[XF-05]` — **Partial (2026-12-19, `feat/p2-reviews-wishlist`):** verified-buyer reviews list/submit API + UI (migration `0012_reviews.sql`) and wishlist toggle/list API + PDP heart shipped; ⬜ photo uploads & back-in-stock alerts still open.
- [ ] **Phase 2 Gates:** E2E journeys 1–2 passing + Higher-Model Verifier + Clean-Session Tester + Clean-Session Bug Finder (0 P0/P1)

---

## ⬜ Phase 3 — Messaging, Seller Dashboard & Admin Console (Weeks 3–4)

*Recommended parallel branches: `feat/p3-seller-portal`, `feat/p3-realtime-messaging`, `feat/p3-admin-console`*

- [ ] Build "Become a seller" landing & onboarding flow with admin approval `[FR-AUTH-05]`
- [ ] Build Seller Product & Variant CRUD + drag-and-drop Supabase Storage image uploads `[FR-PM-01]`
- [ ] Build Seller Inventory management, low-stock alerts, and `stock_movements` audit log `[FR-PM-02]`
- [ ] Build Seller Order Queue (accept, mark shipped with tracking number) `[FR-PM-03]` and live buyer Realtime order updates + Resend emails `[FR-ORD-03]`
- [ ] Support pre-ship cancellation & post-delivery return request `[FR-ORD-04]`
- [ ] Build Real-Time Messaging (Supabase Realtime): buyer ↔ seller conversations `[FR-MSG-01]`, typing indicators & read receipts `[FR-MSG-02]`, product/order/image attachments `[FR-MSG-03]`, unread badges + 10-min email fallback `[FR-MSG-05]`
- [x] Build Coupons & seller discounts `[XF-06]` and Seller analytics dashboard `[XF-08]`
- [ ] Build Admin Console: seller approvals, product moderation, featuring `[FR-PM-04]`, support inbox, and order refunds
- [ ] **Phase 3 Gates:** All 7 required FRs 100% complete; E2E journeys 3, 5, 7 passing + Verifier + Clean-Session Tester + Clean-Session Bug Finder + Different-Model Feature Finder scout #2

---

## ⬜ Phase 4 — Headline Feature: Haat Concierge + Agent-Ready Storefront (Weeks 4–5)

*Recommended parallel branches: `feat/p4-embeddings-visual`, `feat/p4-concierge`, `feat/p4-agent-api`*

- [ ] Build embedding pipeline (`product_embeddings` text + image vectors via Gemini embeddings, HNSW indexes) and hybrid ranker (`src/modules/catalog/ranker.ts` + `ranker.config.ts`) `[FR-CAT-04]`
- [ ] Build Visual (Photo) Search `/search/visual` + `/api/search/visual` `[XF-02]`
- [ ] Build **Haat Concierge** streaming route (`/api/concierge`, Vercel AI SDK + Gemini) with all 8 tool contracts, generative UI cards, human-approved cart diffs (`applyProposedCartDiff`), prompt-injection delimiters, bilingual support, and per-user token/rate limits `[XF-01]`
- [ ] Wire Concierge human handoff to Seller/Support inbox `[FR-MSG-04]`
- [ ] Build AI-assisted seller listing generator from product photo `[FR-PM-05]`, AI review summary `[XF-04]`, recommendations `[XF-07]`, and district delivery estimator `[XF-14]`
- [ ] Build **Agent-Ready Storefront**: `/.well-known/ucp`-style manifest, `/llms.txt`, `/api/agent/v1/feed.json`, `/api/agent/v1/products`, `/api/agent/v1/checkout-sessions/*` (Bearer API keys, scopes, RFC 9457 errors, idempotency keys, mandatory buyer approval link), OpenAPI 3.1 + `/developers` docs page, and `pnpm agent:demo` CLI showcase `[XF-03]`
- [ ] Build **5 Mind-Bending Zero-GPU / \$0 Free-Cloud Features** ([docs/24](../plan/24-mind-bending-features-research.md)): AI Virtual Dress Trial (`XF-17`, HF ZeroGPU `CatVTON`), AI *Dor-Dam* BD Bargain Negotiator (`XF-18`, server-clamped floor price), Bangla Voice Shopping (`XF-19`, Web Speech API `bn-BD`), 60fps 2D Dhaka Room Visualizer (`XF-20`), and South Asian Smart Fit Predictor (`XF-21`)
- [ ] Build **Commercial API Platform & Developer Portal** ([docs/plan/25](../plan/25-api-monetization-platform.md)): scoped SHA-256 `api_keys`, Scalar OpenAPI 3.1 docs (`/developers`), tabbed `/developers/dashboard`, Postgres RPM + monthly quota metering, BDT/USD Sandbox/Starter/Growth test billing, and signed anti-SSRF outbound webhooks `[XF-22..25]`
- [ ] Build frozen evaluation harnesses (`evals/search/`, `evals/concierge/`, `evals/visual/`) with 20% held-out splits `[B7, B8, B9]`
- [ ] **Phase 4 Gates:** E2E journeys 4, 6, 8 passing; pre-autoresearch Concierge eval ≥ 75 % with 0 price hallucinations + Verifier + Clean-Session Tester + Clean-Session Bug Finder (incl. prompt-injection red-team)

---

## 🟨 Phase 4.5 — Haat Ad Market & Enriched Role Dashboards

*Spec: [docs/plan/28-role-dashboards-and-ad-market.md](../plan/28-role-dashboards-and-ad-market.md) · Placements: `home_hero`, `shop_top`, `search_sponsored`, `pdp_related`*

- [x] Write research-backed role dashboard matrix (Customer, Seller, Vendor Staff, Manager, Support, Super Admin, Advertiser/Ads Manager) and Haat Ad Market architecture (CPC auction ranking, daily/total budget caps, moderation workflow, fraud/rate-limit guardrails, BD revenue projections)
- [x] Build Advertiser / Seller `/ads` portal (`AdsManagerClient`: KPI row, Launch Campaign form calling `POST /api/ads/campaigns`, campaign table with statuses, pause/resume, 401/empty-safe) and dedicated `/login/advertiser` portal via `RoleLoginView` redirecting to `/${locale}/ads`
- [x] Build Manager / Admin `/ads/admin` moderation & revenue portal (`AdsAdminClient`: pending queue Approve / Reject-with-reason / Pause calling `POST /api/ads/moderate`, revenue KPIs, placement breakdown)
- [ ] Implement Ads backend: migration `0015_ads.sql` (`ad_campaigns`, `ad_events`, `ad_moderation_log` + forced RLS) and routes `GET/POST /api/ads/campaigns`, `PATCH /api/ads/campaigns/:id`, `POST /api/ads/moderate`, `GET /api/ads/admin/summary`
- [ ] Wire `home_hero`, `shop_top`, `search_sponsored`, `pdp_related` placement renderers with "Sponsored / স্পনসরড" labels, atomic click billing, click-fraud dedupe & frequency caps

---

## 🟡 Audit Follow-Ups (`P-159` / `P-160` — Live Site & UX Connections)

- [x] Fix 9 missing `#hash` anchor IDs referenced by `PortalOptionsNav` (`/admin#audit`, `/admin#staff`, `/ads#analytics`, `/ads#new-campaign`, `/manager#orders`, `/seller#inventory`, `/seller#shipments`, `/support#inbox`, `/vendor-staff#low-stock`)
- [x] Add active `#hash` tab highlighting inside `PortalOptionsNav.tsx`
- [x] Connect `/how-we-built-it` and `/developers` from `Footer.tsx` (keeps header clean)
- [x] Add subtle staff/partner portal hint on `/account` when signed out (keep `/login` customer-only)
- [x] Extract sticky right-side **Ask Haat** button + Concierge drawer into a shared `<FloatingConcierge />` mounted across storefront pages (currently homepage-only)
- [ ] Unify homepage header (`VisualDemoStorefront.tsx`) with `SiteHeader.tsx` (remove duplicate header implementation)
- [x] Fix missing `<SiteHeader />` & `<Footer />` on `/track` (order track page had zero navigation options)
- [x] Document local demo credentials for all 9 seeded role accounts in `docs/trackers/DEMO_CREDENTIALS.md`
- [x] Add "Trusted By" moving brand marquee carousel on homepage (`TrustedBrandsMarquee.tsx`)
- [x] Verify real-time `POST /api/concierge` against live Postgres catalog + add thumbnails, quick prompts & auto-scroll in `FloatingConcierge.tsx`
- [ ] **[USER ACTION]** Replace simulated bKash/SSLCommerz checkout records with real merchant API keys + webhook secret
- [ ] **[USER ACTION]** Provide SMTP host/credentials or Resend API key + verified sender domain for real email delivery
- [ ] **[USER ACTION]** Set `HAAT_ISOLATED_DEMO=false` in production env and remove demo seed accounts once keys above are active
- [x] Wire `/api/ads/sponsored` into `/shop` storefront so advertiser campaigns render live
- [x] Add admin/support UI trigger for `/api/admin/dev-inbox`

---


## ⬜ Phase 5 — Autoresearch & Comprehensive Benchmarking (Weeks 5–6)

- [ ] Record all initial baselines in `docs/benchmarks/BASELINES.md` (B1–B11)
- [ ] Run Karpathy-style **Track A (`search-relevance`)** on `autoresearch/search-<tag>` → verify held-out split → summarize in `docs/benchmarks/` → PR review & merge
- [ ] Run Karpathy-style **Track B (`concierge-prompt`)** (budget-capped) on `autoresearch/concierge-<tag>` → verify held-out split → summarize → PR review & merge
- [ ] Run Karpathy-style **Track C (`storefront-perf`)** on `autoresearch/perf-<tag>` → verify visual & a11y gates → summarize → PR review & merge
- [ ] *(Optional appendix)* Run original `karpathy/autoresearch` on Kaggle/Colab GPU and archive `results.tsv`
- [ ] Run competitor benchmark protocol (PageSpeed Insights + Lighthouse median of 5 on public pages of Daraz, Aarong, Etsy, Shopify Dawn vs Haat) `[B1, B5, B10]`
- [ ] Run k6 load tests (25/50/100 VUs) & 10,000-product scale test `[B3, B4, NFR-PERF-03, NFR-SCALE-03]`
- [ ] Run security verification (securityheaders.com grade A, OWASP ZAP baseline on Haat preview, `pnpm audit`, Supabase security advisor) `[B6, NFR-SEC-*]`
- [ ] Perform and document database backup restore drill (`docs/runbooks/restore.md`) `[NFR-REL-02]`
- [ ] Build `/how-we-built-it` showcase page (interactive prompt stats, autoresearch progress charts, competitor benchmark table) & Admin analytics funnel `[XF-09]`
- [ ] *(Stretch if on schedule)* CSV bulk import `[FR-PM-06]`, PWA `[XF-11]`, abandoned-cart email `[XF-12]`, 3D/AR `<model-viewer>` `[XF-13]`, command palette `⌘K` `[XF-15]`

---

## ⬜ Phase 6 — Polish, Demo & Final Submission (Week 6)

- [ ] Full `design-review` sweep across all screens (360/768/1024/1440 px, light/dark, en/bn, motion, reduced-motion, empty/error states)
- [ ] Run `firecrawl-qa` and `firecrawl-seo-audit` on live production deployment
- [ ] Run usability checkout timing test (5 testers, ≤ 3 steps, < 90 s) `[B11]`
- [ ] Generate final `docs/benchmarks/REPORT.md` (baseline vs final vs competitors)
- [ ] Polish final [README.md](../../README.md) (setup instructions, headline feature, architecture, benchmark summary, live demo link, judge demo accounts for customer/seller/admin)
- [ ] Record 2–3 minute demo video (incl. 60-sec Concierge + external agent live demo) & presentation slides
- [ ] Verify all secrets are test-mode only / rotated; export final AI session transcripts (`python3 scripts/export_ai_session.py --latest`); verify `prompts/PROMPTS_LOG.md` is 100% complete
- [ ] Final tag, push to GitHub, and verify clean clone + setup from scratch
