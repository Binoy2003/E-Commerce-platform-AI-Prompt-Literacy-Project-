# STATUS.md — Haat Project Dashboard

> Single glance view of phases, active parallel branches, sub-agent assignments, and merge-gate health. Granular checklist: [`TODO.md`](./TODO.md).

## Phase Progress

| Phase | Name | Status | Owner / Orchestrator | Exit Criteria |
|---|---|---|---|---|
| 0 | Planning, Architecture, Skills, Hooks & Prompts Setup | ✅ Complete (`docs/plan/01`–`26`, Council `DEC-001`, 12 agents, 7 skills, 6 hooks) | Gemini 4 Neon | 26 plan docs, 139 `TC-*` tests, 5-tier routing, Docker/GHCR configs, prompt logs |
| 1 | Foundation (Next.js 15.5, Tokens, i18n, BD Geo, Postgres 16 21-table Force-RLS, Auth.js v5, Docker) | ✅ Core Complete (11/12 done; `P1-09` cloud deploy awaits free-tier accounts) | Gemini Neon | `VERIFIER: PASS`, `TESTER: PASS`, `BUG_FINDER: PASS (0 P0, 0 P1)`, 7/7 live RLS, 19/19 unit, ~105 MiB Docker |
| 1.5 | Pre-Frontend Visual Demo & Complete 45-Asset BD Editorial Media Pack (`P-012`, `P-025`) | 🎨 **Built, Verified & Live — Awaiting Human Visual Sign-Off (`http://localhost:3005/en`)** | `04-ui-craftsman` + Gemini Neon | All 45/45 planned assets (brands, OG, 5 categories, 3 makers + loops, 6×2 hero/macro products, desktop+mobile hero video, 4 Kantha SVGs) + self-hosted WOFF2 fonts + `VERIFIER`/`TESTER`/`BUG_FINDER` PASS |
| 2 | Core Commerce (BD Catalog, PDP, Cart, COD/SSLCommerz/Stripe, `/track`, Orders) | ⏳ Waiting on Phase 1.5 Visual Sign-Off (`P1.5-03`) | Gemini Neon | E2E journeys 1–2 pass, `FIN-01..10` pass |
| 3 | Messaging, Seller Portal & Consolidated Tabbed Admin Console | ⬜ Not started | Gemini Neon | All 7 required FRs complete |
| 4 | Headline, Mind-Bending Features (`XF-17..21`) & Commercial API (`XF-22..25`) | ⬜ Not started | Gemini Neon | E2E journeys 4, 6, 8 pass; eval ≥ 75 %; 23/23 `RT-*` pass |
| 5 | Autoresearch (Tracks A/B/C), Competitor Benchmarks & Cybersecurity (`SEC-01..11`) | ⬜ Not started | Gemini Neon | NFR targets met; competitor benchmark complete |
| 6 | Polish, Full QA Sign-Off (`TC-*`), Demo Video, GHCR Pull-Test & Submission | ⬜ Not started | Gemini Neon | All submission deliverables & fresh GHCR pull-run verified |

## Active Parallel Branches & Merge Gate

| Branch | Task / Req ID | Builder Model | Static (Lint/TS/Build) | Higher-Model Verifier | Clean-Session Tester | Clean-Session Bug Finder | Merged to `main`? |
|---|---|---|---|---|---|---|---|
| `main` | Phase 0 Planning | Gemini Neon + 4-Seat Council | N/A (docs/scripts) | ✅ Verified | ✅ Hook & script smoke-tested | ✅ 0 broken links / 0 `.md` in `app/` | Base branch |
| `feat/p1-next-scaffold` | Phase 1 Foundation + Phase 1.5 Visual Demo (`FR-AUTH-01..04`, `NFR-UX-03`, `ADR-008`) | Tier-1 `flash_lite` + Gemini Neon | ✅ 0 hex / 0 TS / 0 lint / Next 15.5 build / Docker ~105 MiB | ✅ `VERIFIER: PASS` | ✅ `TESTER: PASS` (19/19 unit + 7/7 live RLS + 25/25 CSP nonce) | ✅ `BUG_FINDER: PASS (0 P0, 0 P1)` | ✅ Merged & deleted |
| `feat/p1-5-complete-assets` | `P-025` Complete 45-Asset Pack, Self-Hosted WOFF2 Fonts, Migration `0003`, Localized 404 *(note: also carries concurrent `P-029`–`P-031` Colab worker WIP)* | Gemini Neon + `image-generator` | ✅ 45/45 `check:assets` / 0 hex / 0 TS / 0 lint / 100% offline build / Docker live | ✅ `VERIFIER: PASS` (`ef00864`) | ✅ `TESTER: PASS` (19/19 unit + 7/7 RLS + 45/45 HTTP 200 + Chromium 159 fonts) | ✅ `BUG_FINDER: PASS (0 P0, 0 P1)` | ⏸️ Paused (awaiting branch split from concurrent `P-029`–`P-031` Colab WIP) |
| `feat/p2-search-suggest` | `P2-03` Typo-tolerant EN/BN/Banglish search + `/api/search/suggest` typeahead (`FR-CAT-03`) | P-109 OpenCode DeepSeek Free (builder) + P-110 OpenCode mimo (verify/fix) | ✅ 0 hex / 0 TS / 0 lint / `next build` OK / 128 unit tests pass (incl. 10 new `search-normalize` tests) / live smoke: `shari`→`saree`, `nokshi`→`nakshi`, `teracota`→`terracotta`, Bangla queries | ⏳ Pending higher-model Verifier | ⏳ Pending clean-session Tester | ⏳ Pending clean-session Bug Finder | ⏳ Not merged (0 P0/P1 gate pending) |
| `feat/p2-cart-sync` | `P2-05`/`P3-11` DB-backed `/api/cart/sync` (GET+POST, RLS-scoped, stock-clamped merge) + per-seller ৳2,500 free-shipping progress bar in `BagDrawer` (`FR-CART-01`, `FR-CART-03`, `NFR-UX-05`) | P-120 OpenCode mimo Flash Free | ✅ 0 hex / 0 TS / 0 lint / 149 unit tests pass (incl. 15 new `cart-sync-schema` tests) | ⏳ Pending higher-model Verifier | ⏳ Pending clean-session Tester | ⏳ Pending clean-session Bug Finder | ⏳ Not merged (0 P0/P1 gate pending) |
| `feat/p2-reviews-wishlist` | `P2-09` Verified-buyer reviews + wishlist API & PDP UI (`/api/reviews`, `/api/wishlist`, `0012_reviews.sql`, `XF-04`/`XF-05` core) | P-130 OpenCode DeepSeek Flash Free | ✅ 0 hex / 0 TS / 0 lint / 177 unit tests pass (incl. 11 new schema tests) | ⏳ Pending higher-model Verifier | ⏳ Pending clean-session Tester | ⏳ Pending clean-session Bug Finder | ⏳ Not merged (0 P0/P1 gate pending) |

## Scheduled Independent Scouts

| Role | Model Policy | Last Run | Output |
|---|---|---|---|
| New Feature Finder (clean session) | Different AI model (`flash`) | 2026-12-15 (Scout #1 — End of Phase 1) | [`docs/proposals/2026-12-15-phase1-feature-scout.md`](../proposals/2026-12-15-phase1-feature-scout.md) (`XF-26`–`XF-29`) |
| Adversarial Decision Council ("No Yes Guys") | 4 diverse seats (triggered when human delegates ambiguity or major plan eval) | 2026-12-15 (`DEC-001` — 2 rounds, 4 seats) | [`docs/decisions/DEC-001-plan-eval-and-docker-portability.md`](../decisions/DEC-001-plan-eval-and-docker-portability.md) |
