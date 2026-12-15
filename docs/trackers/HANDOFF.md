# HANDOFF.md — Live Session Continuity State

> **Any new AI agent or AI model taking over this project: READ THIS FILE FIRST**, then check [`TODO.md`](./TODO.md), [`STATUS.md`](./STATUS.md), [`REMAINING.md`](./REMAINING.md), [`LESSONS_LEARNED.md`](./LESSONS_LEARNED.md), and [`AGENTS.md`](../../AGENTS.md). Do NOT redo completed work.

- **Last updated:** 2026-12-15 20:15 (+06:00)
- **Last session ID:** `4a5187bf-0ff0-4e8d-8973-f3c283aa2378` (P-026..P-029: built Tier-0 Colab Qwen4-35B-A3B worker — see [`docs/plan/27-colab-qwen4-worker.md`](../plan/27-colab-qwen4-worker.md); NOT yet run on Colab: next step = user runs the Colab cell, fills `app/.env.qwen-colab`, then `qwen-colab-check.py --label fp8` baseline; `opencode` binary is not installed on this laptop)
- **WIP note:** `P-025` asset-integration changes from session `173c116f…` were committed as-is in a `wip(handoff)` commit on `feat/p1-5-complete-assets` — they are **NOT yet verified** (run lint/typecheck/build + `check-assets-budget.mjs` + clean-session gates before merging). `P-025` Outcome is still `_pending_P025_`.
- **Last orchestrator model:** Gemini 4 Neon (XHigh)
- **Current Phase:** **Phase 1 Core Foundation & Phase 1.5 Pre-Frontend Visual Demo COMPLETE & MERGED TO `main`** → **Awaiting Human Visual Sign-Off (`P1.5-03`)** before starting Phase 2 Core Commerce
- **Live Local Docker Stack Running:** `http://localhost:3005/en`, `http://localhost:3005/bn`, `http://localhost:3005/en/account`, `http://localhost:3005/api/health` (`PORT=3005`, Postgres 16 on `127.0.0.1:5433`, ~105 MiB total RAM)
- **Git identity configured:** `ShahriarHasan <shahriarhasantasin85@gmail.com>`
- **Remote `origin`:** `https://github.com/SHTasin/E-Commerce-platform-AI-Prompt-Literacy-Project-.git` (push still awaits `gh auth switch --user SHTasin` — local `gh` is currently signed in as `hacksawn`)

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
3. **Phase 1.5 — Pre-Frontend Visual Demo (Built & Live — Awaiting Human Approval):**
   - 11 bespoke 35mm Kodak Portra Bangladeshi editorial & product `.webp` photographs (all under 80 KB / 140 KB budgets) + ambient `.webm`/`.mp4` hero loop + Frame-0 `.webp` poster under `app/public/assets/`.
   - Interactive clickable anti-AI-slop storefront Demo (`VisualDemoStorefront.tsx` + `AccountPortal.tsx`) live on `http://localhost:3005/en` and `http://localhost:3005/bn`.

---

## 2. Waiting on Human Input (DO NOT GUESS)

1. **`P1.5-03` — Human Visual Sign-Off on Phase 1.5 Demo:** Inspect `http://localhost:3005/en`, `http://localhost:3005/bn`, and `http://localhost:3005/en/account` (demo accounts: `ayesha@haat.demo`, `karim@haat.demo`, `admin@haat.demo` or 1-click Demo Persona Switcher) and approve visual direction (or request tweaks) BEFORE building Phase 2 full frontend routes.
2. **`H-01` — Push `main` to GitHub:** Run `gh auth login -h github.com -p https -w && gh auth switch --user SHTasin` (or add `hacksawn` as collaborator), then `git push -u origin main`.
3. **Optional Feature Scout #1 Selection:** Decide which of `XF-26` (Karigor Provenance Passport + QR), `XF-28` (COD-Smart Trust Shield), `XF-29` (30-Sec Bangla Voice-to-Listing), and `XF-27` (Eid Gift-Box Studio) from [`docs/proposals/2026-12-15-phase1-feature-scout.md`](../proposals/2026-12-15-phase1-feature-scout.md) to fold into Phase 2/3.
4. **Remaining Open Decisions (`H-02`–`H-06`):** Submission deadline (`D1`), free-tier cloud accounts for `P1-09` (`H-05`), and clicking **Add** on the Superpowers Marketplace plugin card (`H-06`).

---

## 3. Exact Next Steps (For the Next Agent / Model)

1. **Once the user approves the Phase 1.5 Visual Demo (`P1.5-03`):**
   - Launch **Phase 2 — Core Commerce (Bangladesh Market)** on parallel branches (`feat/p2-bd-catalog-search`, `feat/p2-cart-checkout-bd`, `feat/p2-orders-reviews`):
     - Expanded BD seed dataset (`P2-01`), SSR/ISR category & multi-facet filter PLP (`P2-02`), typo-tolerant EN/BN/Banglish search + suggest (`P2-03`), full PDP (`P2-04`), persistent guest+login merged Cart (`P2-05`), ≤ 3-step Checkout (`P2-06`), COD + SSLCommerz Sandbox + Stripe Test + Docker webhook simulator + `FIN-01..10` (`P2-07`), Order History + `/track` guest lookup (`P2-08`), Verified Reviews + Wishlist (`P2-09`).
   - Route easy mechanical tasks via Tier 0A (`run-opencode-deepseek.sh`) → Tier 0B (`run-cline-free.sh`) → Tier 1 (`flash_lite`/`flash`), and enforce clean-session Verifier + Tester + Bug Finder (0 P0/P1) before merging to `main`.
2. **Whenever `SHTasin` auth is active:** Run `git push -u origin main` to sync all local commits to GitHub.
